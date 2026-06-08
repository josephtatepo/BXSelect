import { randomBytes, createHash, randomInt } from "node:crypto";
import { db, loginTokensTable } from "@workspace/db";

export const TOKEN_TTL_MS = 15 * 60 * 1000;

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function publicOrigin(): string {
  const domains = process.env.REPLIT_DOMAINS?.split(",")
    .map((d) => d.trim())
    .filter(Boolean);
  const domain = domains?.[0] ?? process.env.REPLIT_DEV_DOMAIN;
  return domain ? `https://${domain}` : "http://localhost:5000";
}

/**
 * Mints a single-use login token (magic link) plus a 6-digit code for a user,
 * persists the hashed token + code, and returns the callback URL and the plain
 * code to email. Centralized so the magic-link and player-invite flows issue
 * credentials identically (same TTL, hashing, single-use semantics).
 */
export async function issueLoginToken(
  userId: number,
): Promise<{ url: string; code: string }> {
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const codeHash = hashToken(code);
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

  await db
    .insert(loginTokensTable)
    .values({ userId, tokenHash, codeHash, expiresAt });

  const url = `${publicOrigin()}/api/auth/callback?token=${rawToken}`;
  return { url, code };
}
