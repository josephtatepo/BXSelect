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
import { count, eq, asc, desc } from "drizzle-orm";
import { UpdateAdminUserBody, UpdatePlayerStatusBody } from "@workspace/api-zod";
import {
  requireAdmin,
  requireSuperAdmin,
  deriveRoles,
  isSuperAdminEmail,
} from "../lib/auth";

const router = Router();

function toAdminUser(user: User) {
  const { isAdmin, isSuperAdmin, role } = deriveRoles(user);
  return {
    id: user.id,
    email: user.email,
    isAdmin,
    isSuperAdmin,
    role,
    createdAt: user.createdAt.toISOString(),
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
  };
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
    birthday: p.birthday,
    status: p.status,
    location: p.location,
    createdBy: p.createdBy,
    createdAt: p.createdAt.toISOString(),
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
    return res.status(400).json({ error: "isAdmin and/or role are required" });
  }

  const { isAdmin, role } = parsed.data;
  if (isAdmin === undefined && role === undefined) {
    return res.status(400).json({ error: "Nothing to update" });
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

  const updates: Partial<typeof usersTable.$inferInsert> = {};
  if (isAdmin !== undefined) updates.isAdmin = isAdmin;
  if (role !== undefined) updates.role = role;

  const [updated] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, id))
    .returning();

  return res.json(toAdminUser(updated));
});

router.get("/admin/players", requireAdmin, async (_req, res) => {
  const players = await db
    .select()
    .from(playersTable)
    .orderBy(desc(playersTable.createdAt));

  return res.json(players.map(toAdminPlayer));
});

router.patch("/admin/players/:id/status", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid player id" });
  }

  const parsed = UpdatePlayerStatusBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "status is required" });
  }

  const [player] = await db
    .select({ id: playersTable.id })
    .from(playersTable)
    .where(eq(playersTable.id, id))
    .limit(1);
  if (!player) {
    return res.status(404).json({ error: "Player not found" });
  }

  const [updated] = await db
    .update(playersTable)
    .set({ status: parsed.data.status })
    .where(eq(playersTable.id, id))
    .returning();

  return res.json(toAdminPlayer(updated));
});

export default router;
