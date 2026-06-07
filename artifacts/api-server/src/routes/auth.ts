import { Router, type Request, type Response } from "express";
import { randomBytes, createHash, randomInt, timingSafeEqual } from "node:crypto";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { db, usersTable, loginTokensTable } from "@workspace/db";
import { eq, and, isNull, gt, lt, desc, sql } from "drizzle-orm";
import {
  RequestLoginLinkBody,
  UpdateMyRoleBody,
  VerifyLoginCodeBody,
} from "@workspace/api-zod";
import { sendMagicLink } from "../lib/mailer";
import { deriveRoles } from "../lib/auth";

const router = Router();

const TOKEN_TTL_MS = 15 * 60 * 1000;

// Cap how many wrong guesses a single emailed code tolerates before it is burned.
// Combined with the short TTL and per-email rate limit, this makes brute-forcing
// the 6-digit (1M-space) code infeasible.
const MAX_CODE_ATTEMPTS = 5;

const RATE_LIMIT_WINDOW_MS = 60 * 1000;

// Neutral response shared by success and rate-limit paths so excess requests
// cannot be used to probe whether an email exists.
const TOO_MANY_MESSAGE =
  "Too many login requests. Please wait a minute and try again.";

function emailKey(req: Request): string | null {
  const raw = (req.body as { email?: unknown } | undefined)?.email;
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  return email.length > 0 ? email : null;
}

function tooManyHandler(_req: Request, res: Response): void {
  res.status(429).json({ message: TOO_MANY_MESSAGE });
}

// Per-IP limiter: blunts blanket hammering of the endpoint.
const ipRateLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: tooManyHandler,
});

// Per-email limiter: stops email bombing a single address from many IPs.
// Falls back to the IP key when no email is present so the limiter stays valid.
const emailRateLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => emailKey(req) ?? ipKeyGenerator(req.ip ?? ""),
  handler: tooManyHandler,
});

// Verify-code limiters are deliberately looser than the per-email cap so the
// per-code attempt counter (MAX_CODE_ATTEMPTS) is the binding constraint that
// burns a code, while these still blunt blanket hammering of the endpoint.
const verifyIpRateLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: tooManyHandler,
});

const verifyEmailRateLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => emailKey(req) ?? ipKeyGenerator(req.ip ?? ""),
  handler: tooManyHandler,
});

function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

function publicOrigin(): string {
  const domains = process.env.REPLIT_DOMAINS?.split(",")
    .map((d) => d.trim())
    .filter(Boolean);
  const domain = domains?.[0] ?? process.env.REPLIT_DEV_DOMAIN;
  return domain ? `https://${domain}` : "http://localhost:5000";
}

const NEUTRAL_MESSAGE =
  "If that email is valid, a login link is on its way. Check your inbox.";

router.post("/auth/request-link", ipRateLimiter, emailRateLimiter, async (req, res) => {
  const parsed = RequestLoginLinkBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "A valid email is required" });
  }

  const email = parsed.data.email.trim().toLowerCase();

  try {
    let [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (!user) {
      [user] = await db.insert(usersTable).values({ email }).returning();
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = hashToken(rawToken);
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const codeHash = hashToken(code);
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

    await db
      .insert(loginTokensTable)
      .values({ userId: user.id, tokenHash, codeHash, expiresAt });

    const url = `${publicOrigin()}/api/auth/callback?token=${rawToken}`;
    await sendMagicLink(email, url, code);
  } catch (err) {
    req.log.error({ err }, "Failed to process login link request");
  }

  return res.json({ message: NEUTRAL_MESSAGE });
});

router.get("/auth/callback", async (req, res) => {
  const raw = typeof req.query["token"] === "string" ? req.query["token"] : "";
  if (!raw) return res.redirect("/login?error=invalid");

  const tokenHash = hashToken(raw);
  const now = new Date();

  const [token] = await db
    .select()
    .from(loginTokensTable)
    .where(
      and(
        eq(loginTokensTable.tokenHash, tokenHash),
        isNull(loginTokensTable.usedAt),
        gt(loginTokensTable.expiresAt, now),
      ),
    )
    .limit(1);

  if (!token) return res.redirect("/login?error=invalid");

  // Single-use: only succeed if we are the one to flip usedAt from NULL.
  const [claimed] = await db
    .update(loginTokensTable)
    .set({ usedAt: now })
    .where(
      and(eq(loginTokensTable.id, token.id), isNull(loginTokensTable.usedAt)),
    )
    .returning();

  if (!claimed) return res.redirect("/login?error=invalid");

  await db
    .update(usersTable)
    .set({ lastLoginAt: now })
    .where(eq(usersTable.id, token.userId));

  req.session.userId = token.userId;
  return req.session.save((err) => {
    if (err) {
      req.log.error({ err }, "Failed to persist session after login");
      return res.redirect("/login?error=invalid");
    }
    return res.redirect("/dashboard");
  });
});

// Generic failure shared by every verify-code error path so a caller cannot
// distinguish "no such email", "wrong code", "expired", or "too many attempts".
const INVALID_CODE_MESSAGE = "That code is invalid or has expired.";

function codesMatch(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

router.post(
  "/auth/verify-code",
  verifyIpRateLimiter,
  verifyEmailRateLimiter,
  async (req, res) => {
    const parsed = VerifyLoginCodeBody.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: INVALID_CODE_MESSAGE });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const codeHash = hashToken(parsed.data.code);
    const now = new Date();

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (!user) {
      return res.status(400).json({ error: INVALID_CODE_MESSAGE });
    }

    // The newest still-pending code for this user. Older ones stay claimable by
    // their link but a fresh request supersedes the previous code.
    const [token] = await db
      .select()
      .from(loginTokensTable)
      .where(
        and(
          eq(loginTokensTable.userId, user.id),
          isNull(loginTokensTable.usedAt),
          gt(loginTokensTable.expiresAt, now),
        ),
      )
      .orderBy(desc(loginTokensTable.createdAt))
      .limit(1);

    if (!token || !token.codeHash) {
      return res.status(400).json({ error: INVALID_CODE_MESSAGE });
    }

    if (!codesMatch(codeHash, token.codeHash)) {
      // Atomic increment + threshold-burn in a single statement so concurrent
      // wrong guesses cannot lose updates and slip past MAX_CODE_ATTEMPTS. The
      // increment is computed in the DB; the row is burned the moment the new
      // attempt count reaches the cap.
      await db
        .update(loginTokensTable)
        .set({
          attempts: sql`${loginTokensTable.attempts} + 1`,
          usedAt: sql`CASE WHEN ${loginTokensTable.attempts} + 1 >= ${MAX_CODE_ATTEMPTS} THEN ${now} ELSE ${loginTokensTable.usedAt} END`,
        })
        .where(
          and(
            eq(loginTokensTable.id, token.id),
            isNull(loginTokensTable.usedAt),
            gt(loginTokensTable.expiresAt, now),
          ),
        );
      return res.status(400).json({ error: INVALID_CODE_MESSAGE });
    }

    // Single-use + attempt-cap claim, all enforced atomically: succeed only if
    // we are the one to flip usedAt from NULL while still within the attempt
    // budget and TTL. If a concurrent attacker already burned the row (used or
    // attempts maxed), this claims nothing and we return the generic error.
    const [claimed] = await db
      .update(loginTokensTable)
      .set({ usedAt: now })
      .where(
        and(
          eq(loginTokensTable.id, token.id),
          isNull(loginTokensTable.usedAt),
          gt(loginTokensTable.expiresAt, now),
          lt(loginTokensTable.attempts, MAX_CODE_ATTEMPTS),
        ),
      )
      .returning();

    if (!claimed) {
      return res.status(400).json({ error: INVALID_CODE_MESSAGE });
    }

    await db
      .update(usersTable)
      .set({ lastLoginAt: now })
      .where(eq(usersTable.id, user.id));

    req.session.userId = user.id;
    return req.session.save((err) => {
      if (err) {
        req.log.error({ err }, "Failed to persist session after code login");
        return res.status(400).json({ error: INVALID_CODE_MESSAGE });
      }
      const { isAdmin, isSuperAdmin, role, isScout } = deriveRoles(user);
      return res.json({
        id: user.id,
        email: user.email,
        isAdmin,
        isSuperAdmin,
        role,
        isScout,
      });
    });
  },
);

router.get("/auth/me", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) return res.status(401).json({ error: "Not authenticated" });

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user) {
    return req.session.destroy(() =>
      res.status(401).json({ error: "Not authenticated" }),
    );
  }

  const { isAdmin, isSuperAdmin, role, isScout } = deriveRoles(user);
  return res.json({
    id: user.id,
    email: user.email,
    isAdmin,
    isSuperAdmin,
    role,
    isScout,
  });
});

// Self-service member tier selection. Lets a signed-in user pick their own
// role (parent/coach/trainer/agent); admin status is never changed here.
router.patch("/auth/me", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) return res.status(401).json({ error: "Not authenticated" });

  const parsed = UpdateMyRoleBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "A valid role is required" });
  }

  const [updated] = await db
    .update(usersTable)
    .set({ role: parsed.data.role })
    .where(eq(usersTable.id, userId))
    .returning();

  if (!updated) {
    return req.session.destroy(() =>
      res.status(401).json({ error: "Not authenticated" }),
    );
  }

  const { isAdmin, isSuperAdmin, role, isScout } = deriveRoles(updated);
  return res.json({
    id: updated.id,
    email: updated.email,
    isAdmin,
    isSuperAdmin,
    role,
    isScout,
  });
});

router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    return res.status(204).end();
  });
});

export default router;
