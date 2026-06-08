import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { db, usersTable, adminAuditLogTable, pool, type User } from "@workspace/db";
import { eq } from "drizzle-orm";
import { SUPER_ADMIN_EMAIL } from "../lib/auth";
import { buildTestApp } from "./test-app";

const app = buildTestApp();

// Track every user row we create so we can remove it afterwards and leave the
// (shared dev) database as we found it.
const createdUserIds: number[] = [];

async function createUser(overrides: {
  email: string;
  isAdmin?: boolean;
  role?: string;
}): Promise<User> {
  const [user] = await db
    .insert(usersTable)
    .values({
      email: overrides.email,
      isAdmin: overrides.isAdmin ?? false,
      role: overrides.role ?? "parent",
    })
    .returning();
  createdUserIds.push(user.id);
  return user;
}

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@bxselect.test`;
}

let nonAdmin: User;
let admin: User;
let superAdmin: User;
// Only delete the super admin row if this test created it (it may already exist
// in the dev database, in which case we must not remove the real account).
let createdSuperAdmin = false;

beforeAll(async () => {
  nonAdmin = await createUser({ email: uniqueEmail("nonadmin"), isAdmin: false });
  admin = await createUser({ email: uniqueEmail("admin"), isAdmin: true });

  const [existingSuper] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, SUPER_ADMIN_EMAIL))
    .limit(1);

  if (existingSuper) {
    superAdmin = existingSuper;
  } else {
    superAdmin = await createUser({ email: SUPER_ADMIN_EMAIL, isAdmin: false });
    createdSuperAdmin = true;
  }
});

afterAll(async () => {
  const idsToDelete = createdSuperAdmin
    ? createdUserIds
    : createdUserIds.filter((id) => id !== superAdmin.id);

  // Remove audit rows that reference any user this test created, so we leave the
  // shared dev database as we found it.
  for (const id of createdUserIds) {
    await db.delete(adminAuditLogTable).where(eq(adminAuditLogTable.targetUserId, id));
    await db.delete(adminAuditLogTable).where(eq(adminAuditLogTable.actorUserId, id));
  }

  for (const id of idsToDelete) {
    await db.delete(usersTable).where(eq(usersTable.id, id));
  }
  await pool.end();
});

// Read-only endpoints that must be gated to admins (and super admin, who is an
// admin by virtue of the derived super-admin email).
const ADMIN_GET_ENDPOINTS = [
  "/api/admin/summary",
  "/api/admin/users",
  "/api/admin/players",
  "/api/coaches",
  "/api/coach-invitations",
  "/api/tournaments",
];

describe("admin endpoint gating", () => {
  describe.each(ADMIN_GET_ENDPOINTS)("%s", (path) => {
    it("rejects unauthenticated requests with 401", async () => {
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
    });

    it("rejects non-admin users with 403", async () => {
      const res = await request(app)
        .get(path)
        .set("x-test-user-id", String(nonAdmin.id));
      expect(res.status).toBe(403);
    });

    it("allows admin users", async () => {
      const res = await request(app)
        .get(path)
        .set("x-test-user-id", String(admin.id));
      expect(res.status).toBe(200);
    });

    it("allows the super admin", async () => {
      const res = await request(app)
        .get(path)
        .set("x-test-user-id", String(superAdmin.id));
      expect(res.status).toBe(200);
    });
  });
});

describe("super-admin promote/demote (PATCH /api/admin/users/:id)", () => {
  it("rejects unauthenticated requests with 401", async () => {
    const target = await createUser({ email: uniqueEmail("target") });
    const res = await request(app)
      .patch(`/api/admin/users/${target.id}`)
      .send({ isAdmin: true });
    expect(res.status).toBe(401);
  });

  it("rejects a plain admin (non-super) with 403", async () => {
    const target = await createUser({ email: uniqueEmail("target") });
    const res = await request(app)
      .patch(`/api/admin/users/${target.id}`)
      .set("x-test-user-id", String(admin.id))
      .send({ isAdmin: true });
    expect(res.status).toBe(403);
  });

  it("rejects a non-admin with 403", async () => {
    const target = await createUser({ email: uniqueEmail("target") });
    const res = await request(app)
      .patch(`/api/admin/users/${target.id}`)
      .set("x-test-user-id", String(nonAdmin.id))
      .send({ isAdmin: true });
    expect(res.status).toBe(403);
  });

  it("lets the super admin promote another user", async () => {
    const target = await createUser({ email: uniqueEmail("target"), isAdmin: false });
    const res = await request(app)
      .patch(`/api/admin/users/${target.id}`)
      .set("x-test-user-id", String(superAdmin.id))
      .send({ isAdmin: true });
    expect(res.status).toBe(200);
    expect(res.body.isAdmin).toBe(true);
  });

  it("lets the super admin demote another user", async () => {
    const target = await createUser({ email: uniqueEmail("target"), isAdmin: true });
    const res = await request(app)
      .patch(`/api/admin/users/${target.id}`)
      .set("x-test-user-id", String(superAdmin.id))
      .send({ isAdmin: false });
    expect(res.status).toBe(200);
    expect(res.body.isAdmin).toBe(false);
  });

  it("lets the super admin change another user's role", async () => {
    const target = await createUser({ email: uniqueEmail("target"), role: "parent" });
    const res = await request(app)
      .patch(`/api/admin/users/${target.id}`)
      .set("x-test-user-id", String(superAdmin.id))
      .send({ role: "coach" });
    expect(res.status).toBe(200);
    expect(res.body.role).toBe("coach");
  });

  it("forbids demoting the super admin", async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${superAdmin.id}`)
      .set("x-test-user-id", String(superAdmin.id))
      .send({ isAdmin: false });
    expect(res.status).toBe(403);
  });

  it("rejects a non-integer id with 400", async () => {
    const res = await request(app)
      .patch("/api/admin/users/not-a-number")
      .set("x-test-user-id", String(superAdmin.id))
      .send({ isAdmin: true });
    expect(res.status).toBe(400);
  });

  it("rejects a non-positive id with 400", async () => {
    const res = await request(app)
      .patch("/api/admin/users/0")
      .set("x-test-user-id", String(superAdmin.id))
      .send({ isAdmin: true });
    expect(res.status).toBe(400);
  });

  it("rejects an empty body with 400", async () => {
    const target = await createUser({ email: uniqueEmail("target") });
    const res = await request(app)
      .patch(`/api/admin/users/${target.id}`)
      .set("x-test-user-id", String(superAdmin.id))
      .send({});
    expect(res.status).toBe(400);
  });

  it("returns 404 for a missing user id", async () => {
    const res = await request(app)
      .patch("/api/admin/users/999999999")
      .set("x-test-user-id", String(superAdmin.id))
      .send({ isAdmin: true });
    expect(res.status).toBe(404);
  });
});

describe("admin access audit log (GET /api/admin/users/audit)", () => {
  it("rejects unauthenticated requests with 401", async () => {
    const res = await request(app).get("/api/admin/users/audit");
    expect(res.status).toBe(401);
  });

  it("rejects a plain admin (non-super) with 403", async () => {
    const res = await request(app)
      .get("/api/admin/users/audit")
      .set("x-test-user-id", String(admin.id));
    expect(res.status).toBe(403);
  });

  it("rejects a non-admin with 403", async () => {
    const res = await request(app)
      .get("/api/admin/users/audit")
      .set("x-test-user-id", String(nonAdmin.id));
    expect(res.status).toBe(403);
  });

  it("allows the super admin to read the history", async () => {
    const res = await request(app)
      .get("/api/admin/users/audit")
      .set("x-test-user-id", String(superAdmin.id));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("records a grant when the super admin promotes a user", async () => {
    const target = await createUser({ email: uniqueEmail("audit-grant"), isAdmin: false });
    await request(app)
      .patch(`/api/admin/users/${target.id}`)
      .set("x-test-user-id", String(superAdmin.id))
      .send({ isAdmin: true });

    const res = await request(app)
      .get("/api/admin/users/audit")
      .set("x-test-user-id", String(superAdmin.id));
    const entry = res.body.find(
      (e: { targetUserId: number }) => e.targetUserId === target.id,
    );
    expect(entry).toBeDefined();
    expect(entry.action).toBe("grant_admin");
    expect(entry.targetEmail).toBe(target.email);
    expect(entry.actorUserId).toBe(superAdmin.id);
    expect(entry.actorEmail).toBe(superAdmin.email);
  });

  it("records a revoke when the super admin demotes a user", async () => {
    const target = await createUser({ email: uniqueEmail("audit-revoke"), isAdmin: true });
    await request(app)
      .patch(`/api/admin/users/${target.id}`)
      .set("x-test-user-id", String(superAdmin.id))
      .send({ isAdmin: false });

    const res = await request(app)
      .get("/api/admin/users/audit")
      .set("x-test-user-id", String(superAdmin.id));
    const entry = res.body.find(
      (e: { targetUserId: number }) => e.targetUserId === target.id,
    );
    expect(entry).toBeDefined();
    expect(entry.action).toBe("revoke_admin");
  });

  it("does not record an entry when only the role changes", async () => {
    const target = await createUser({ email: uniqueEmail("audit-role"), role: "parent" });
    await request(app)
      .patch(`/api/admin/users/${target.id}`)
      .set("x-test-user-id", String(superAdmin.id))
      .send({ role: "coach" });

    const res = await request(app)
      .get("/api/admin/users/audit")
      .set("x-test-user-id", String(superAdmin.id));
    const entry = res.body.find(
      (e: { targetUserId: number }) => e.targetUserId === target.id,
    );
    expect(entry).toBeUndefined();
  });

  it("does not record an entry when isAdmin is unchanged", async () => {
    const target = await createUser({ email: uniqueEmail("audit-noop"), isAdmin: true });
    await request(app)
      .patch(`/api/admin/users/${target.id}`)
      .set("x-test-user-id", String(superAdmin.id))
      .send({ isAdmin: true });

    const res = await request(app)
      .get("/api/admin/users/audit")
      .set("x-test-user-id", String(superAdmin.id));
    const entry = res.body.find(
      (e: { targetUserId: number }) => e.targetUserId === target.id,
    );
    expect(entry).toBeUndefined();
  });
});

describe("public endpoints remain accessible without auth", () => {
  it("GET /api/healthz", async () => {
    const res = await request(app).get("/api/healthz");
    expect(res.status).toBe(200);
  });

  it("GET /api/players (public roster read)", async () => {
    const res = await request(app).get("/api/players");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("GET /api/coach-invitations/:token is reachable (404 for unknown token, not 401/403)", async () => {
    const res = await request(app).get("/api/coach-invitations/unknown-token-xyz");
    expect(res.status).toBe(404);
  });

  it("POST /api/coach-invitations/:token/accept is reachable (404 for unknown token, not 401/403)", async () => {
    const res = await request(app)
      .post("/api/coach-invitations/unknown-token-xyz/accept")
      .send({ name: "Prospective Coach" });
    expect(res.status).toBe(404);
  });
});
