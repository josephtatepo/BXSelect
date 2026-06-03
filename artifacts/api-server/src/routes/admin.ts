import { Router } from "express";
import {
  db,
  coachesTable,
  coachInvitationsTable,
  tournamentsTable,
  tournamentRosterEntriesTable,
  playersTable,
} from "@workspace/db";
import { count, eq } from "drizzle-orm";

const router = Router();

router.get("/admin/summary", async (_req, res) => {
  const [[coaches], [tournaments], [players], [pendingInvitations], [rosterEntries]] =
    await Promise.all([
      db.select({ value: count() }).from(coachesTable),
      db.select({ value: count() }).from(tournamentsTable),
      db.select({ value: count() }).from(playersTable),
      db
        .select({ value: count() })
        .from(coachInvitationsTable)
        .where(eq(coachInvitationsTable.status, "pending")),
      db.select({ value: count() }).from(tournamentRosterEntriesTable),
    ]);

  return res.json({
    coachCount: coaches.value,
    tournamentCount: tournaments.value,
    playerCount: players.value,
    pendingInvitationCount: pendingInvitations.value,
    rosterEntryCount: rosterEntries.value,
  });
});

export default router;
