import { Router } from "express";
import { db, playersTable, athleticMetricsTable, playerMediaTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  GetPlayerParams,
  GetPlayerMetricsParams,
  GetPlayerMediaParams,
  CreatePlayerBody,
  UpdatePlayerBody,
  SetPlayerMetricsBody,
  AddPlayerMediaBody,
} from "@workspace/api-zod";
import { requireAuth, attachUser, deriveRoles } from "../lib/auth";

const router = Router();

const SKILL_KEYS = [
  "weakHandFinishing",
  "ballHandlingPressure",
  "assistToTurnoverRatio",
  "catchAndShootEfficiency",
  "helpSideRotation",
  "offBallSpacing",
  "basketballIQ",
  "structuralGrit",
] as const;

function computeOverallRating(skills: Record<(typeof SKILL_KEYS)[number], number>): number {
  const sum = SKILL_KEYS.reduce((acc, key) => acc + skills[key], 0);
  return Math.round(sum / SKILL_KEYS.length);
}

function toAdminPlayer(p: typeof playersTable.$inferSelect) {
  return {
    id: p.id,
    alias: p.alias,
    position: p.position,
    ageGroup: p.ageGroup,
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    wingspanCm: p.wingspanCm,
    verticalLeapCm: p.verticalLeapCm,
    graduationYear: p.graduationYear,
    overallRating: p.overallRating,
    avatarUrl: p.avatarUrl,
    bio: p.bio,
    status: p.status,
    location: p.location,
    createdBy: p.createdBy,
    createdAt: p.createdAt.toISOString(),
  };
}

/**
 * Loads a player and verifies the current user may mutate it (owner or admin).
 * Returns the player on success, otherwise sends the appropriate error response.
 */
async function loadOwnedPlayer(
  req: Parameters<typeof requireAuth>[0],
  res: Parameters<typeof requireAuth>[1],
  playerId: number,
): Promise<typeof playersTable.$inferSelect | null> {
  const [player] = await db
    .select()
    .from(playersTable)
    .where(eq(playersTable.id, playerId))
    .limit(1);

  if (!player) {
    res.status(404).json({ error: "Player not found" });
    return null;
  }

  const isAdmin = req.currentUser ? deriveRoles(req.currentUser).isAdmin : false;
  const isOwner = player.createdBy != null && player.createdBy === req.currentUser?.id;
  if (!isAdmin && !isOwner) {
    res.status(403).json({ error: "Not authorized to modify this player" });
    return null;
  }

  return player;
}

/**
 * Whether the requester may see a non-active player's full details.
 * Owners and admins may; the public may only see active players.
 */
function canViewNonActive(
  req: Parameters<typeof requireAuth>[0],
  player: typeof playersTable.$inferSelect,
): boolean {
  const user = req.currentUser;
  if (!user) return false;
  if (deriveRoles(user).isAdmin) return true;
  return player.createdBy != null && player.createdBy === user.id;
}

/**
 * Whether the requester may see a player's deep scouting intel (skill matrix +
 * film room). The anonymized roster summary stays public, but the valuable
 * scouting data is reserved for verified scouts (coach/trainer/agent), admins,
 * and a player's own owner (a parent viewing their own athlete).
 */
function canViewScoutingIntel(
  req: Parameters<typeof requireAuth>[0],
  player: typeof playersTable.$inferSelect,
): boolean {
  const user = req.currentUser;
  if (!user) return false;
  const derived = deriveRoles(user);
  if (derived.isScout) return true;
  return player.createdBy != null && player.createdBy === user.id;
}

router.get("/players", async (_req, res) => {
  const players = await db
    .select({
      id: playersTable.id,
      alias: playersTable.alias,
      position: playersTable.position,
      ageGroup: playersTable.ageGroup,
      heightCm: playersTable.heightCm,
      weightKg: playersTable.weightKg,
      graduationYear: playersTable.graduationYear,
      overallRating: playersTable.overallRating,
      avatarUrl: playersTable.avatarUrl,
    })
    .from(playersTable)
    .where(eq(playersTable.status, "active"))
    .orderBy(playersTable.overallRating);

  return res.json(players);
});

router.post("/players", requireAuth, async (req, res) => {
  const parsed = CreatePlayerBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid player input" });
  }

  const { media, ...core } = parsed.data;

  const [created] = await db
    .insert(playersTable)
    .values({
      ...core,
      location: core.location ?? null,
      avatarUrl: core.avatarUrl ?? null,
      status: "pending",
      overallRating: 0,
      createdBy: req.currentUser!.id,
    })
    .returning();

  if (media && media.length > 0) {
    await db.insert(playerMediaTable).values(
      media.map((m) => ({
        playerId: created.id,
        category: m.category,
        title: m.title,
        url: m.url,
        thumbnailUrl: m.thumbnailUrl ?? null,
        durationSeconds: m.durationSeconds ?? 0,
        recordedAt: m.recordedAt ? new Date(m.recordedAt) : new Date(),
      })),
    );
  }

  return res.status(201).json(toAdminPlayer(created));
});

router.get("/players/mine", requireAuth, async (req, res) => {
  const players = await db
    .select()
    .from(playersTable)
    .where(eq(playersTable.createdBy, req.currentUser!.id))
    .orderBy(playersTable.createdAt);

  return res.json(players.map(toAdminPlayer));
});

router.get("/players/:id", attachUser, async (req, res) => {
  const parsed = GetPlayerParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid player id" });
  }

  const [player] = await db
    .select()
    .from(playersTable)
    .where(eq(playersTable.id, parsed.data.id))
    .limit(1);

  if (!player) {
    return res.status(404).json({ error: "Player not found" });
  }

  // Non-active profiles are visible only to their owner or an admin.
  if (player.status !== "active" && !canViewNonActive(req, player)) {
    return res.status(404).json({ error: "Player not found" });
  }

  return res.json(player);
});

router.patch("/players/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid player id" });
  }

  const parsed = UpdatePlayerBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid player input" });
  }

  const player = await loadOwnedPlayer(req, res, id);
  if (!player) return;

  const [updated] = await db
    .update(playersTable)
    .set(parsed.data)
    .where(eq(playersTable.id, id))
    .returning();

  return res.json(toAdminPlayer(updated));
});

router.delete("/players/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid player id" });
  }

  const player = await loadOwnedPlayer(req, res, id);
  if (!player) return;

  await db.delete(playersTable).where(eq(playersTable.id, id));
  return res.status(204).end();
});

router.get("/players/:id/metrics", attachUser, async (req, res) => {
  const parsed = GetPlayerMetricsParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid player id" });
  }

  const [player] = await db
    .select()
    .from(playersTable)
    .where(eq(playersTable.id, parsed.data.id))
    .limit(1);
  if (!player) {
    return res.status(404).json({ error: "Player not found" });
  }
  if (player.status !== "active" && !canViewNonActive(req, player)) {
    return res.status(404).json({ error: "Player not found" });
  }
  if (!canViewScoutingIntel(req, player)) {
    return res
      .status(403)
      .json({ error: "Scout, trainer, or agent access required" });
  }

  const [metrics] = await db
    .select({
      playerId: athleticMetricsTable.playerId,
      weakHandFinishing: athleticMetricsTable.weakHandFinishing,
      ballHandlingPressure: athleticMetricsTable.ballHandlingPressure,
      assistToTurnoverRatio: athleticMetricsTable.assistToTurnoverRatio,
      catchAndShootEfficiency: athleticMetricsTable.catchAndShootEfficiency,
      helpSideRotation: athleticMetricsTable.helpSideRotation,
      offBallSpacing: athleticMetricsTable.offBallSpacing,
      basketballIQ: athleticMetricsTable.basketballIQ,
      structuralGrit: athleticMetricsTable.structuralGrit,
      updatedAt: athleticMetricsTable.updatedAt,
    })
    .from(athleticMetricsTable)
    .where(eq(athleticMetricsTable.playerId, parsed.data.id))
    .limit(1);

  if (!metrics) {
    return res.status(404).json({ error: "Metrics not found for player" });
  }

  return res.json(metrics);
});

router.post("/players/:id/metrics", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid player id" });
  }

  // Skills are admin-only.
  if (!req.currentUser || !deriveRoles(req.currentUser).isAdmin) {
    return res.status(403).json({ error: "Admin access required" });
  }

  const parsed = SetPlayerMetricsBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid skill input (each 0-100)" });
  }

  const [player] = await db
    .select({ id: playersTable.id })
    .from(playersTable)
    .where(eq(playersTable.id, id))
    .limit(1);
  if (!player) {
    return res.status(404).json({ error: "Player not found" });
  }

  const skills = parsed.data;

  const [existing] = await db
    .select({ id: athleticMetricsTable.id })
    .from(athleticMetricsTable)
    .where(eq(athleticMetricsTable.playerId, id))
    .limit(1);

  let metrics;
  if (existing) {
    [metrics] = await db
      .update(athleticMetricsTable)
      .set(skills)
      .where(eq(athleticMetricsTable.playerId, id))
      .returning();
  } else {
    [metrics] = await db
      .insert(athleticMetricsTable)
      .values({ playerId: id, ...skills })
      .returning();
  }

  // OVR auto-computed as the rounded average of the 8 skills.
  await db
    .update(playersTable)
    .set({ overallRating: computeOverallRating(skills) })
    .where(eq(playersTable.id, id));

  return res.json({
    playerId: metrics.playerId,
    weakHandFinishing: metrics.weakHandFinishing,
    ballHandlingPressure: metrics.ballHandlingPressure,
    assistToTurnoverRatio: metrics.assistToTurnoverRatio,
    catchAndShootEfficiency: metrics.catchAndShootEfficiency,
    helpSideRotation: metrics.helpSideRotation,
    offBallSpacing: metrics.offBallSpacing,
    basketballIQ: metrics.basketballIQ,
    structuralGrit: metrics.structuralGrit,
    updatedAt: metrics.updatedAt,
  });
});

router.get("/players/:id/media", attachUser, async (req, res) => {
  const parsed = GetPlayerMediaParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid player id" });
  }

  const [playerCheck] = await db
    .select()
    .from(playersTable)
    .where(eq(playersTable.id, parsed.data.id))
    .limit(1);

  if (!playerCheck) {
    return res.status(404).json({ error: "Player not found" });
  }
  if (playerCheck.status !== "active" && !canViewNonActive(req, playerCheck)) {
    return res.status(404).json({ error: "Player not found" });
  }
  if (!canViewScoutingIntel(req, playerCheck)) {
    return res
      .status(403)
      .json({ error: "Scout, trainer, or agent access required" });
  }

  const media = await db
    .select({
      id: playerMediaTable.id,
      playerId: playerMediaTable.playerId,
      category: playerMediaTable.category,
      title: playerMediaTable.title,
      url: playerMediaTable.url,
      thumbnailUrl: playerMediaTable.thumbnailUrl,
      durationSeconds: playerMediaTable.durationSeconds,
      recordedAt: playerMediaTable.recordedAt,
    })
    .from(playerMediaTable)
    .where(eq(playerMediaTable.playerId, parsed.data.id))
    .orderBy(playerMediaTable.recordedAt);

  return res.json(media);
});

router.post("/players/:id/media", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid player id" });
  }

  const parsed = AddPlayerMediaBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid media input" });
  }

  const player = await loadOwnedPlayer(req, res, id);
  if (!player) return;

  const m = parsed.data;
  const [created] = await db
    .insert(playerMediaTable)
    .values({
      playerId: id,
      category: m.category,
      title: m.title,
      url: m.url,
      thumbnailUrl: m.thumbnailUrl ?? null,
      durationSeconds: m.durationSeconds ?? 0,
      recordedAt: m.recordedAt ? new Date(m.recordedAt) : new Date(),
    })
    .returning();

  return res.status(201).json({
    id: created.id,
    playerId: created.playerId,
    category: created.category,
    title: created.title,
    url: created.url,
    thumbnailUrl: created.thumbnailUrl,
    durationSeconds: created.durationSeconds,
    recordedAt: created.recordedAt,
  });
});

router.delete("/players/:id/media/:mediaId", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const mediaId = Number(req.params.mediaId);
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(mediaId) || mediaId <= 0) {
    return res.status(400).json({ error: "Invalid id" });
  }

  const player = await loadOwnedPlayer(req, res, id);
  if (!player) return;

  const [media] = await db
    .select({ id: playerMediaTable.id })
    .from(playerMediaTable)
    .where(and(eq(playerMediaTable.id, mediaId), eq(playerMediaTable.playerId, id)))
    .limit(1);
  if (!media) {
    return res.status(404).json({ error: "Media not found" });
  }

  await db
    .delete(playerMediaTable)
    .where(and(eq(playerMediaTable.id, mediaId), eq(playerMediaTable.playerId, id)));
  return res.status(204).end();
});

export default router;
