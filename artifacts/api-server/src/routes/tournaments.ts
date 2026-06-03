import { Router } from "express";
import {
  db,
  tournamentsTable,
  tournamentRosterEntriesTable,
  playersTable,
} from "@workspace/db";
import { and, eq } from "drizzle-orm";
import {
  CreateTournamentBody,
  GetTournamentParams,
  GetTournamentRosterParams,
  AddRosterEntryBody,
  RemoveRosterEntryParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/auth";

const router = Router();

router.get("/tournaments", requireAdmin, async (_req, res) => {
  const tournaments = await db.select().from(tournamentsTable).orderBy(tournamentsTable.createdAt);
  return res.json(tournaments);
});

router.post("/tournaments", requireAdmin, async (req, res) => {
  const parsed = CreateTournamentBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid tournament input" });
  }

  const [tournament] = await db
    .insert(tournamentsTable)
    .values({
      name: parsed.data.name,
      location: parsed.data.location ?? null,
      startDate: parsed.data.startDate ?? null,
      endDate: parsed.data.endDate ?? null,
      ageGroup: parsed.data.ageGroup ?? null,
      description: parsed.data.description ?? null,
      status: parsed.data.status ?? "upcoming",
    })
    .returning();

  return res.status(201).json(tournament);
});

router.get("/tournaments/:id", requireAdmin, async (req, res) => {
  const parsed = GetTournamentParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid tournament id" });
  }

  const [tournament] = await db
    .select()
    .from(tournamentsTable)
    .where(eq(tournamentsTable.id, parsed.data.id))
    .limit(1);

  if (!tournament) {
    return res.status(404).json({ error: "Tournament not found" });
  }

  return res.json(tournament);
});

router.get("/tournaments/:id/roster", requireAdmin, async (req, res) => {
  const parsed = GetTournamentRosterParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid tournament id" });
  }

  const [tournament] = await db
    .select({ id: tournamentsTable.id })
    .from(tournamentsTable)
    .where(eq(tournamentsTable.id, parsed.data.id))
    .limit(1);

  if (!tournament) {
    return res.status(404).json({ error: "Tournament not found" });
  }

  const roster = await db
    .select({
      id: tournamentRosterEntriesTable.id,
      tournamentId: tournamentRosterEntriesTable.tournamentId,
      playerId: tournamentRosterEntriesTable.playerId,
      playerAlias: playersTable.alias,
      playerPosition: playersTable.position,
      playerAvatarUrl: playersTable.avatarUrl,
      jerseyNumber: tournamentRosterEntriesTable.jerseyNumber,
      jerseySize: tournamentRosterEntriesTable.jerseySize,
      shortSize: tournamentRosterEntriesTable.shortSize,
      status: tournamentRosterEntriesTable.status,
      createdAt: tournamentRosterEntriesTable.createdAt,
    })
    .from(tournamentRosterEntriesTable)
    .innerJoin(playersTable, eq(tournamentRosterEntriesTable.playerId, playersTable.id))
    .where(eq(tournamentRosterEntriesTable.tournamentId, parsed.data.id))
    .orderBy(tournamentRosterEntriesTable.createdAt);

  return res.json(roster);
});

router.post("/tournaments/:id/roster", requireAdmin, async (req, res) => {
  const paramsParsed = GetTournamentRosterParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    return res.status(400).json({ error: "Invalid tournament id" });
  }

  const bodyParsed = AddRosterEntryBody.safeParse(req.body);
  if (!bodyParsed.success) {
    return res.status(400).json({ error: "Invalid roster entry input" });
  }

  const [tournament] = await db
    .select({ id: tournamentsTable.id })
    .from(tournamentsTable)
    .where(eq(tournamentsTable.id, paramsParsed.data.id))
    .limit(1);

  if (!tournament) {
    return res.status(404).json({ error: "Tournament not found" });
  }

  const [player] = await db
    .select()
    .from(playersTable)
    .where(eq(playersTable.id, bodyParsed.data.playerId))
    .limit(1);

  if (!player) {
    return res.status(400).json({ error: "Player not found" });
  }

  const [existing] = await db
    .select({ id: tournamentRosterEntriesTable.id })
    .from(tournamentRosterEntriesTable)
    .where(
      and(
        eq(tournamentRosterEntriesTable.tournamentId, paramsParsed.data.id),
        eq(tournamentRosterEntriesTable.playerId, bodyParsed.data.playerId),
      ),
    )
    .limit(1);

  if (existing) {
    return res.status(409).json({ error: "Player already on this tournament roster" });
  }

  const [entry] = await db
    .insert(tournamentRosterEntriesTable)
    .values({
      tournamentId: paramsParsed.data.id,
      playerId: bodyParsed.data.playerId,
      jerseyNumber: bodyParsed.data.jerseyNumber ?? null,
      jerseySize: bodyParsed.data.jerseySize ?? null,
      shortSize: bodyParsed.data.shortSize ?? null,
      status: bodyParsed.data.status ?? "invited",
    })
    .returning();

  return res.status(201).json({
    id: entry.id,
    tournamentId: entry.tournamentId,
    playerId: entry.playerId,
    playerAlias: player.alias,
    playerPosition: player.position,
    playerAvatarUrl: player.avatarUrl,
    jerseyNumber: entry.jerseyNumber,
    jerseySize: entry.jerseySize,
    shortSize: entry.shortSize,
    status: entry.status,
    createdAt: entry.createdAt,
  });
});

router.delete("/tournaments/:id/roster/:entryId", requireAdmin, async (req, res) => {
  const parsed = RemoveRosterEntryParams.safeParse({
    id: Number(req.params.id),
    entryId: Number(req.params.entryId),
  });
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid parameters" });
  }

  const [deleted] = await db
    .delete(tournamentRosterEntriesTable)
    .where(
      and(
        eq(tournamentRosterEntriesTable.id, parsed.data.entryId),
        eq(tournamentRosterEntriesTable.tournamentId, parsed.data.id),
      ),
    )
    .returning({ id: tournamentRosterEntriesTable.id });

  if (!deleted) {
    return res.status(404).json({ error: "Roster entry not found" });
  }

  return res.status(204).send();
});

export default router;
