import { Router } from "express";
import { db, playersTable, athleticMetricsTable, playerMediaTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  GetPlayerParams,
  GetPlayerMetricsParams,
  GetPlayerMediaParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/players", async (req, res) => {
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
    .orderBy(playersTable.overallRating);

  return res.json(players);
});

router.get("/players/:id", async (req, res) => {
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

  return res.json(player);
});

router.get("/players/:id/metrics", async (req, res) => {
  const parsed = GetPlayerMetricsParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid player id" });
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

router.get("/players/:id/media", async (req, res) => {
  const parsed = GetPlayerMediaParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid player id" });
  }

  const [playerCheck] = await db
    .select({ id: playersTable.id })
    .from(playersTable)
    .where(eq(playersTable.id, parsed.data.id))
    .limit(1);

  if (!playerCheck) {
    return res.status(404).json({ error: "Player not found" });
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

export default router;
