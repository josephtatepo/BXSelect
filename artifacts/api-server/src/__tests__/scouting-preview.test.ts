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
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { buildTestApp } from "./test-app";

const app = buildTestApp();

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@bxselect.test`;
}

const createdUserIds: number[] = [];
async function createUser(role: string): Promise<User> {
  const [user] = await db
    .insert(usersTable)
    .values({ email: uniqueEmail(role), isAdmin: false, role })
    .returning();
  createdUserIds.push(user.id);
  return user;
}

// The eight real skill values used to seed metrics — deliberately NOT multiples
// of 20 so we can prove the preview path quantizes them.
const REAL_SKILLS = {
  weakHandFinishing: 73,
  ballHandlingPressure: 88,
  assistToTurnoverRatio: 61,
  catchAndShootEfficiency: 94,
  helpSideRotation: 47,
  offBallSpacing: 82,
  basketballIQ: 69,
  structuralGrit: 55,
};
const SKILL_KEYS = Object.keys(REAL_SKILLS) as (keyof typeof REAL_SKILLS)[];

let owner: User;
let scout: User;
let parent: User;
let playerId: number;

beforeAll(async () => {
  owner = await createUser("parent");
  scout = await createUser("coach");
  parent = await createUser("parent");

  const [player] = await db
    .insert(playersTable)
    .values({
      alias: `Preview-${Date.now()}`,
      position: "PG",
      ageGroup: "U16",
      heightCm: 185,
      weightKg: 78,
      wingspanCm: 190,
      verticalLeapCm: 70,
      graduationYear: 2027,
      bio: "Preview test prospect.",
      status: "active",
      overallRating: 70,
      createdBy: owner.id,
    })
    .returning();
  playerId = player.id;

  await db.insert(athleticMetricsTable).values({ playerId, ...REAL_SKILLS });
  await db.insert(playerMediaTable).values([
    { playerId, category: "highlights", title: "Mixtape", url: "https://youtu.be/abc123" },
    { playerId, category: "full_game", title: "State Final", url: "https://youtu.be/def456" },
  ]);
});

afterAll(async () => {
  await db.delete(playerMediaTable).where(eq(playerMediaTable.playerId, playerId));
  await db.delete(athleticMetricsTable).where(eq(athleticMetricsTable.playerId, playerId));
  await db.delete(playersTable).where(eq(playersTable.id, playerId));
  for (const id of createdUserIds) {
    await db.delete(usersTable).where(eq(usersTable.id, id));
  }
  await pool.end();
});

describe("GET /api/players/:id/metrics preview gating", () => {
  it("serves an anonymous viewer a coarse, quantized preview (no 403)", async () => {
    const res = await request(app).get(`/api/players/${playerId}/metrics`);
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(true);
    for (const key of SKILL_KEYS) {
      // Quantized to the nearest 20 — exact scores are never exposed.
      expect(res.body[key] % 20).toBe(0);
      expect(res.body[key]).not.toBe(REAL_SKILLS[key]);
    }
  });

  it("serves a non-owner parent the same preview", async () => {
    const res = await request(app)
      .get(`/api/players/${playerId}/metrics`)
      .set("x-test-user-id", String(parent.id));
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(true);
  });

  it("serves a verified scout the full, exact breakdown", async () => {
    const res = await request(app)
      .get(`/api/players/${playerId}/metrics`)
      .set("x-test-user-id", String(scout.id));
    expect(res.status).toBe(200);
    expect(res.body.preview).toBeFalsy();
    for (const key of SKILL_KEYS) {
      expect(res.body[key]).toBe(REAL_SKILLS[key]);
    }
  });

  it("serves the player's owner the full, exact breakdown", async () => {
    const res = await request(app)
      .get(`/api/players/${playerId}/metrics`)
      .set("x-test-user-id", String(owner.id));
    expect(res.status).toBe(200);
    expect(res.body.preview).toBeFalsy();
    expect(res.body.weakHandFinishing).toBe(REAL_SKILLS.weakHandFinishing);
  });
});

describe("GET /api/players/:id/media preview gating", () => {
  it("serves an anonymous viewer a locked teaser exposing only the count", async () => {
    const res = await request(app).get(`/api/players/${playerId}/media`);
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(true);
    expect(res.body.total).toBe(2);
    expect(res.body.items).toEqual([]);
  });

  it("serves a verified scout the full clip list", async () => {
    const res = await request(app)
      .get(`/api/players/${playerId}/media`)
      .set("x-test-user-id", String(scout.id));
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(false);
    expect(res.body.total).toBe(2);
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items[0].url).toBeTruthy();
  });

  it("serves the player's owner the full clip list", async () => {
    const res = await request(app)
      .get(`/api/players/${playerId}/media`)
      .set("x-test-user-id", String(owner.id));
    expect(res.status).toBe(200);
    expect(res.body.preview).toBe(false);
    expect(res.body.items).toHaveLength(2);
  });
});
