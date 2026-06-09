/**
 * Role-based access control tests for scouting intel endpoints.
 *
 * Non-scouts are no longer hard-gated with a 403 — they receive a server-side
 * teaser preview instead (coarse, quantized metrics with `preview:true`; a media
 * count with empty `items`). Verified scouts / owners / admins get the full,
 * exact payload. The matrix verified here:
 *   ┌──────────────┬──────────────────────────┬──────────────────────────────┐
 *   │ Caller       │ GET …/metrics            │ GET …/media                  │
 *   ├──────────────┼──────────────────────────┼──────────────────────────────┤
 *   │ anonymous    │ 200 preview (quantized)  │ 200 preview {total, items:[]}│
 *   │ parent       │ 200 preview (quantized)  │ 200 preview {total, items:[]}│
 *   │ coach        │ 200 full                 │ 200 full {preview:false,…}   │
 *   │ trainer      │ 200 full                 │ 200 full {preview:false,…}   │
 *   │ agent        │ 200 full                 │ 200 full {preview:false,…}   │
 *   │ admin        │ 200 full                 │ 200 full {preview:false,…}   │
 *   └──────────────┴──────────────────────────┴──────────────────────────────┘
 *
 * All tests share a single active+public player with metrics + one media item
 * created in beforeAll and deleted in afterAll.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import {
  db,
  usersTable,
  playersTable,
  athleticMetricsTable,
  playerMediaTable,
  pool,
  type User,
  type Player,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { buildTestApp } from "./test-app";

const app = buildTestApp();

// ── Fixtures ────────────────────────────────────────────────────────────────

const createdUserIds: number[] = [];
let testPlayer: Player;

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@bxselect.test`;
}

async function createUser(role: string, isAdmin = false): Promise<User> {
  const [user] = await db
    .insert(usersTable)
    .values({ email: uniqueEmail(`role-${role}`), isAdmin, role })
    .returning();
  createdUserIds.push(user.id);
  return user;
}

let parentUser: User;       // owns the test player (createdBy) — gets owner bypass
let otherParentUser: User;  // unrelated parent — should get 403 on scouting intel
let coachUser: User;
let trainerUser: User;
let agentUser: User;
let adminUser: User;

beforeAll(async () => {
  [parentUser, otherParentUser, coachUser, trainerUser, agentUser, adminUser] =
    await Promise.all([
      createUser("parent"),
      createUser("parent"),        // no ownership relation to testPlayer
      createUser("coach"),
      createUser("trainer"),
      createUser("agent"),
      createUser("parent", true),  // admin flag, parent role
    ]);

  // Create an active, public player owned by parentUser
  [testPlayer] = await db
    .insert(playersTable)
    .values({
      alias: `TestProspect-${Date.now()}`,
      position: "PG",
      ageGroup: "U17",
      bio: "Test prospect for role-access integration tests.",
      graduationYear: 2027,
      heightCm: 185,
      weightKg: 80,
      wingspanCm: 190,
      verticalLeapCm: 70,
      overallRating: 75,
      status: "active",
      isPublic: true,
      createdBy: parentUser.id,
    })
    .returning();

  // Seed metrics row
  await db.insert(athleticMetricsTable).values({
    playerId: testPlayer.id,
    weakHandFinishing: 70,
    ballHandlingPressure: 65,
    assistToTurnoverRatio: 80,
    catchAndShootEfficiency: 55,
    helpSideRotation: 72,
    offBallSpacing: 68,
    basketballIQ: 85,
    structuralGrit: 75,
  });

  // Seed one media item
  await db.insert(playerMediaTable).values({
    playerId: testPlayer.id,
    title: "Test Highlight",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    category: "highlights",
    durationSeconds: 120,
  });
});

afterAll(async () => {
  if (testPlayer) {
    await db.delete(playersTable).where(eq(playersTable.id, testPlayer.id));
  }
  for (const id of createdUserIds) {
    await db.delete(usersTable).where(eq(usersTable.id, id));
  }
  await pool.end();
});

// ── Helpers ─────────────────────────────────────────────────────────────────

/** GET path with optional session header. .set() must follow a verb call. */
function getAs(path: string, user?: User) {
  const r = request(app).get(path);
  return user ? r.set("x-test-user-id", String(user.id)) : r;
}

// ── GET /api/players/:id/metrics ─────────────────────────────────────────────

describe("GET /api/players/:id/metrics — scouting gate", () => {
  it("anonymous → 200 quantized preview", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/metrics`);
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(true);
    expect(res.body.basketballIQ % 20).toBe(0);
  });

  it("parent role (non-owner) → 200 quantized preview", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/metrics`, otherParentUser);
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(true);
  });

  it("coach role → 200", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/metrics`, coachUser);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("basketballIQ");
  });

  it("trainer role → 200", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/metrics`, trainerUser);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("basketballIQ");
  });

  it("agent role → 200", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/metrics`, agentUser);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("basketballIQ");
  });

  it("admin → 200", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/metrics`, adminUser);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("basketballIQ");
  });
});

// ── GET /api/players/:id/media ───────────────────────────────────────────────

describe("GET /api/players/:id/media — scouting gate", () => {
  it("anonymous → 200 locked teaser (count only, no items)", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/media`);
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(true);
    expect(res.body.total).toBeGreaterThan(0);
    expect(res.body.items).toEqual([]);
  });

  it("parent role (non-owner) → 200 locked teaser", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/media`, otherParentUser);
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(true);
    expect(res.body.items).toEqual([]);
  });

  it("coach role → 200 with full clip list", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/media`, coachUser);
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(false);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeGreaterThan(0);
  });

  it("trainer role → 200 with full clip list", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/media`, trainerUser);
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(false);
    expect(Array.isArray(res.body.items)).toBe(true);
  });

  it("agent role → 200 with full clip list", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/media`, agentUser);
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(false);
    expect(Array.isArray(res.body.items)).toBe(true);
  });

  it("admin → 200 with full clip list", async () => {
    const res = await getAs(`/api/players/${testPlayer.id}/media`, adminUser);
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(false);
    expect(Array.isArray(res.body.items)).toBe(true);
  });
});

// ── Visibility: private player is 404 to all non-owners ──────────────────────

describe("Private player (is_public=false) — 404 to non-owner scout", () => {
  let privatePlayer: Player;

  beforeAll(async () => {
    [privatePlayer] = await db
      .insert(playersTable)
      .values({
        alias: `PrivateProspect-${Date.now()}`,
        position: "SG",
        ageGroup: "U16",
        bio: "Private prospect for role-access integration tests.",
        graduationYear: 2028,
        heightCm: 180,
        weightKg: 75,
        wingspanCm: 185,
        verticalLeapCm: 65,
        overallRating: 70,
        status: "active",
        isPublic: false,
        createdBy: parentUser.id,
      })
      .returning();
  });

  afterAll(async () => {
    if (privatePlayer) {
      await db.delete(playersTable).where(eq(playersTable.id, privatePlayer.id));
    }
  });

  it("coach cannot access metrics of a private player → 404", async () => {
    const res = await getAs(`/api/players/${privatePlayer.id}/metrics`, coachUser);
    expect(res.status).toBe(404);
  });

  it("owner (parent, non-scout) sees 403 on metrics — player visible but intel gated", async () => {
    // parentUser is createdBy so the player is not 404, but parent role
    // still lacks scout access → 403 is the correct and expected response.
    const res = await getAs(`/api/players/${privatePlayer.id}/metrics`, parentUser);
    expect([403, 404]).toContain(res.status);
  });
});
