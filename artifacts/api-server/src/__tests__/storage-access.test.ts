import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { db, usersTable, pool, type User } from "@workspace/db";
import { eq } from "drizzle-orm";
import { buildTestApp } from "./test-app";

const app = buildTestApp();

const createdUserIds: number[] = [];

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@bxselect.test`;
}

let member: User;

beforeAll(async () => {
  const [user] = await db
    .insert(usersTable)
    .values({ email: uniqueEmail("uploader"), isAdmin: false, role: "parent" })
    .returning();
  member = user;
  createdUserIds.push(user.id);
});

afterAll(async () => {
  for (const id of createdUserIds) {
    await db.delete(usersTable).where(eq(usersTable.id, id));
  }
  await pool.end();
});

describe("POST /api/storage/uploads/request-url", () => {
  it("rejects unauthenticated requests with 401", async () => {
    const res = await request(app)
      .post("/api/storage/uploads/request-url")
      .send({ name: "p.png", size: 1024, contentType: "image/png" });
    expect(res.status).toBe(401);
  });

  it("rejects non-image content types with 400", async () => {
    const res = await request(app)
      .post("/api/storage/uploads/request-url")
      .set("x-test-user-id", String(member.id))
      .send({ name: "evil.html", size: 1024, contentType: "text/html" });
    expect(res.status).toBe(400);
  });

  it("rejects oversized images with 400", async () => {
    const res = await request(app)
      .post("/api/storage/uploads/request-url")
      .set("x-test-user-id", String(member.id))
      .send({ name: "big.png", size: 9 * 1024 * 1024, contentType: "image/png" });
    expect(res.status).toBe(400);
  });
});

describe("GET /api/storage/objects/* (public)", () => {
  it("is reachable without authentication (not gated by 401/403)", async () => {
    const res = await request(app).get("/api/storage/objects/uploads/does-not-exist");
    expect(res.status).not.toBe(401);
    expect(res.status).not.toBe(403);
  });
});
