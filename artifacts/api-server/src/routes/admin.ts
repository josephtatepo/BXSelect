import { Router } from "express";
import {
  db,
  usersTable,
  coachesTable,
  coachInvitationsTable,
  tournamentsTable,
  tournamentRosterEntriesTable,
  playersTable,
  type User,
} from "@workspace/db";
import { count, eq, asc } from "drizzle-orm";
import { UpdateAdminUserBody } from "@workspace/api-zod";
import {
  requireAdmin,
  requireSuperAdmin,
  deriveRoles,
  isSuperAdminEmail,
} from "../lib/auth";

const router = Router();

function toAdminUser(user: User) {
  const { isAdmin, isSuperAdmin } = deriveRoles(user);
  return {
    id: user.id,
    email: user.email,
    isAdmin,
    isSuperAdmin,
    createdAt: user.createdAt.toISOString(),
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
  };
}

router.get("/admin/summary", requireAdmin, async (_req, res) => {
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

router.get("/admin/users", requireAdmin, async (_req, res) => {
  const users = await db
    .select()
    .from(usersTable)
    .orderBy(asc(usersTable.id));

  return res.json(users.map(toAdminUser));
});

router.patch("/admin/users/:id", requireSuperAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid user id" });
  }

  const parsed = UpdateAdminUserBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "isAdmin (boolean) is required" });
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .limit(1);

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  // The super admin is always an admin and cannot be demoted.
  if (isSuperAdminEmail(user.email)) {
    return res
      .status(403)
      .json({ error: "The super admin cannot be modified" });
  }

  const [updated] = await db
    .update(usersTable)
    .set({ isAdmin: parsed.data.isAdmin })
    .where(eq(usersTable.id, id))
    .returning();

  return res.json(toAdminUser(updated));
});

export default router;
