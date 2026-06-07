import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createHash } from "node:crypto";
import { db, usersTable, loginTokensTable, pool, type User } from "@workspace/db";
import { eq } from "drizzle-orm";
import { buildTestApp } from "./test-app";

const app = buildTestApp();

const createdUserIds: number[] = [];

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@bxselect.test`;
}

function hash(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

async function createUser(email: string): Promise<User> {
  const [user] = await db
    .insert(usersTable)
    .values({ email, isAdmin: false, role: "parent" })
    .returning();
  createdUserIds.push(user.id);
  return user;
}

async function issueCode(
  userId: number,
  code: string,
  opts: { expired?: boolean } = {},
): Promise<void> {
  const expiresAt = new Date(
    Date.now() + (opts.expired ? -60_000 : 15 * 60_000),
  );
  // tokenHash is unique + irrelevant to the code path; randomize it.
  const tokenHash = hash(`tok-${userId}-${Math.random()}`);
  await db
    .insert(loginTokensTable)
    .values({ userId, tokenHash, codeHash: hash(code), expiresAt });
}

afterAll(async () => {
  for (const id of createdUserIds) {
    await db.delete(usersTable).where(eq(usersTable.id, id));
  }
  await pool.end();
});

describe("POST /api/auth/verify-code", () => {
  it("logs in with the correct code and burns it for reuse", async () => {
    const user = await createUser(uniqueEmail("code-ok"));
    await issueCode(user.id, "123456");

    const ok = await request(app)
      .post("/api/auth/verify-code")
      .send({ email: user.email, code: "123456" });

    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ id: user.id, email: user.email });

    // Single-use: the same code no longer works.
    const reuse = await request(app)
      .post("/api/auth/verify-code")
      .send({ email: user.email, code: "123456" });
    expect(reuse.status).toBe(400);
  });

  it("rejects a wrong code with a generic error and tracks attempts", async () => {
    const user = await createUser(uniqueEmail("code-wrong"));
    await issueCode(user.id, "111111");

    const res = await request(app)
      .post("/api/auth/verify-code")
      .send({ email: user.email, code: "222222" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("That code is invalid or has expired.");

    const [row] = await db
      .select()
      .from(loginTokensTable)
      .where(eq(loginTokensTable.userId, user.id))
      .limit(1);
    expect(row.attempts).toBe(1);
    expect(row.usedAt).toBeNull();
  });

  it("burns the code after too many wrong attempts, even if the code is right", async () => {
    const user = await createUser(uniqueEmail("code-bruteforce"));
    await issueCode(user.id, "654321");

    for (let i = 0; i < 5; i++) {
      const res = await request(app)
        .post("/api/auth/verify-code")
        .send({ email: user.email, code: "000000" });
      expect(res.status).toBe(400);
    }

    // 6th attempt with the correct code must still fail — the code is burned.
    const correct = await request(app)
      .post("/api/auth/verify-code")
      .send({ email: user.email, code: "654321" });
    expect(correct.status).toBe(400);
  });

  it("returns a generic error for an unknown email", async () => {
    const res = await request(app)
      .post("/api/auth/verify-code")
      .send({ email: uniqueEmail("nobody"), code: "123456" });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("That code is invalid or has expired.");
  });

  it("rejects an expired code", async () => {
    const user = await createUser(uniqueEmail("code-expired"));
    await issueCode(user.id, "424242", { expired: true });

    const res = await request(app)
      .post("/api/auth/verify-code")
      .send({ email: user.email, code: "424242" });
    expect(res.status).toBe(400);
  });

  it("rejects a malformed code (not 6 digits)", async () => {
    const user = await createUser(uniqueEmail("code-malformed"));
    await issueCode(user.id, "123456");

    const res = await request(app)
      .post("/api/auth/verify-code")
      .send({ email: user.email, code: "12ab" });
    expect(res.status).toBe(400);
  });
});
