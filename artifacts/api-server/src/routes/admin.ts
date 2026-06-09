import { Router } from "express";
import {
  db,
  usersTable,
  coachesTable,
  coachInvitationsTable,
  tournamentsTable,
  tournamentRosterEntriesTable,
  playersTable,
  adminAuditLogTable,
  scoutAccessRequestsTable,
  type User,
  type AdminAuditLogEntry,
} from "@workspace/db";
import { count, eq, asc, desc, and } from "drizzle-orm";
import { UpdateAdminUserBody, UpdatePlayerStatusBody, ReviewAccessRequestBody } from "@workspace/api-zod";
import { sendScoutAccessDecision } from "../lib/mailer";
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

function toAuditEntry(entry: AdminAuditLogEntry) {
  return {
    id: entry.id,
    actorUserId: entry.actorUserId,
    actorEmail: entry.actorEmail,
    targetUserId: entry.targetUserId,
    targetEmail: entry.targetEmail,
    action: entry.action,
    createdAt: entry.createdAt.toISOString(),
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
    isPublic: p.isPublic,
    location: p.location,
    createdBy: p.createdBy,
    createdAt: p.createdAt.toISOString(),
  };
}

router.get("/admin/summary", requireAdmin, async (_req, res) => {
  const [[coaches], [tournaments], [players], [pendingPlayers], [pendingInvitations], [rosterEntries], [pendingAccessRequests]] =
    await Promise.all([
      db.select({ value: count() }).from(coachesTable),
      db.select({ value: count() }).from(tournamentsTable),
      db.select({ value: count() }).from(playersTable),
      db.select({ value: count() }).from(playersTable).where(eq(playersTable.status, "pending")),
      db
        .select({ value: count() })
        .from(coachInvitationsTable)
        .where(eq(coachInvitationsTable.status, "pending")),
      db.select({ value: count() }).from(tournamentRosterEntriesTable),
      db.select({ value: count() }).from(scoutAccessRequestsTable).where(eq(scoutAccessRequestsTable.status, "pending")),
    ]);

  return res.json({
    coachCount: coaches.value,
    tournamentCount: tournaments.value,
    playerCount: players.value,
    pendingPlayerCount: pendingPlayers.value,
    pendingInvitationCount: pendingInvitations.value,
    rosterEntryCount: rosterEntries.value,
    pendingAccessRequestCount: pendingAccessRequests.value,
  });
});

router.get("/admin/users", requireAdmin, async (_req, res) => {
  const users = await db
    .select()
    .from(usersTable)
    .orderBy(asc(usersTable.id));

  return res.json(users.map(toAdminUser));
});

router.get("/admin/users/audit", requireSuperAdmin, async (_req, res) => {
  const entries = await db
    .select()
    .from(adminAuditLogTable)
    .orderBy(desc(adminAuditLogTable.createdAt), desc(adminAuditLogTable.id));

  return res.json(entries.map(toAuditEntry));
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

  const adminAccessChanged = isAdmin !== undefined && isAdmin !== user.isAdmin;

  const [updated] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, id))
    .returning();

  // Record an audit trail entry whenever admin access is actually granted or
  // revoked, so the super admin can later see who changed whom and when.
  if (adminAccessChanged) {
    const actor = req.currentUser!;
    await db.insert(adminAuditLogTable).values({
      actorUserId: actor.id,
      actorEmail: actor.email,
      targetUserId: updated.id,
      targetEmail: updated.email,
      action: isAdmin ? "grant_admin" : "revoke_admin",
    });
  }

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

router.get("/admin/access-requests", requireAdmin, async (req, res) => {
  const status = typeof req.query["status"] === "string" ? req.query["status"] : undefined;

  const baseQuery = db
    .select({
      id: scoutAccessRequestsTable.id,
      playerId: scoutAccessRequestsTable.playerId,
      playerAlias: playersTable.alias,
      requesterId: scoutAccessRequestsTable.requesterId,
      requesterEmail: usersTable.email,
      role: scoutAccessRequestsTable.role,
      message: scoutAccessRequestsTable.message,
      status: scoutAccessRequestsTable.status,
      reviewedBy: scoutAccessRequestsTable.reviewedBy,
      reviewedAt: scoutAccessRequestsTable.reviewedAt,
      createdAt: scoutAccessRequestsTable.createdAt,
    })
    .from(scoutAccessRequestsTable)
    .leftJoin(playersTable, eq(scoutAccessRequestsTable.playerId, playersTable.id))
    .leftJoin(usersTable, eq(scoutAccessRequestsTable.requesterId, usersTable.id));

  const rows = await (status
    ? baseQuery.where(eq(scoutAccessRequestsTable.status, status))
    : baseQuery
  ).orderBy(desc(scoutAccessRequestsTable.createdAt));

  return res.json(
    rows.map((r) => ({
      id: r.id,
      playerId: r.playerId,
      playerAlias: r.playerAlias ?? "",
      requesterId: r.requesterId,
      requesterEmail: r.requesterEmail ?? "",
      role: r.role,
      message: r.message,
      status: r.status,
      reviewedBy: r.reviewedBy,
      reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

router.patch("/admin/access-requests/:requestId", requireAdmin, async (req, res) => {
  const requestId = Number(req.params.requestId);
  if (!Number.isInteger(requestId) || requestId <= 0) return res.status(400).json({ error: "Invalid request id" });

  const parsed = ReviewAccessRequestBody.safeParse(req.body);
  if (!parsed.success || !["approved", "denied"].includes(parsed.data.status)) {
    return res.status(400).json({ error: "Status must be approved or denied" });
  }

  const { status } = parsed.data;
  const reviewer = req.currentUser!;
  const now = new Date();

  const [row] = await db
    .select({
      id: scoutAccessRequestsTable.id,
      playerId: scoutAccessRequestsTable.playerId,
      playerAlias: playersTable.alias,
      requesterId: scoutAccessRequestsTable.requesterId,
      requesterEmail: usersTable.email,
      role: scoutAccessRequestsTable.role,
      message: scoutAccessRequestsTable.message,
      status: scoutAccessRequestsTable.status,
    })
    .from(scoutAccessRequestsTable)
    .leftJoin(playersTable, eq(scoutAccessRequestsTable.playerId, playersTable.id))
    .leftJoin(usersTable, eq(scoutAccessRequestsTable.requesterId, usersTable.id))
    .where(eq(scoutAccessRequestsTable.id, requestId))
    .limit(1);

  if (!row) return res.status(404).json({ error: "Request not found" });
  if (row.status !== "pending") return res.status(400).json({ error: "Request has already been reviewed" });

  if (status === "approved" && row.requesterId) {
    await db
      .update(usersTable)
      .set({ role: row.role })
      .where(eq(usersTable.id, row.requesterId));
  }

  const [updated] = await db
    .update(scoutAccessRequestsTable)
    .set({ status, reviewedBy: reviewer.id, reviewedAt: now })
    .where(eq(scoutAccessRequestsTable.id, requestId))
    .returning();

  if (row.requesterEmail) {
    sendScoutAccessDecision(row.requesterEmail, row.playerAlias ?? "your prospect", status === "approved").catch(
      (err) => req.log.error({ err }, "Failed to send scout access decision email"),
    );
  }

  return res.json({
    id: updated.id,
    playerId: updated.playerId,
    playerAlias: row.playerAlias ?? "",
    requesterId: updated.requesterId,
    requesterEmail: row.requesterEmail ?? "",
    role: updated.role,
    message: updated.message,
    status: updated.status,
    reviewedBy: updated.reviewedBy,
    reviewedAt: updated.reviewedAt ? updated.reviewedAt.toISOString() : null,
    createdAt: updated.createdAt.toISOString(),
  });
});

export default router;
