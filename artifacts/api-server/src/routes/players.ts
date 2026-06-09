import { Router } from "express";
import {
  db,
  playersTable,
  athleticMetricsTable,
  playerMediaTable,
  playerMediaCommentsTable,
  playerEditorsTable,
  usersTable,
  playerSeasonsTable,
  playerTournamentsTable,
  scoutAccessRequestsTable,
} from "@workspace/db";
import { eq, and, or, inArray, desc } from "drizzle-orm";
import {
  GetPlayerParams,
  GetPlayerMetricsParams,
  GetPlayerMediaParams,
  GetMediaCommentsParams,
  AddMediaCommentParams,
  AddMediaCommentBody,
  DeleteMediaCommentParams,
  CreatePlayerBody,
  UpdatePlayerBody,
  SetPlayerMetricsBody,
  AddPlayerMediaBody,
  InvitePlayerBody,
  ListPlayerSeasonsParams,
  CreatePlayerSeasonBody,
  UpdatePlayerSeasonParams,
  UpdatePlayerSeasonBody,
  DeletePlayerSeasonParams,
  AddPlayerTournamentParams,
  AddPlayerTournamentBody,
  UpdatePlayerTournamentParams,
  UpdatePlayerTournamentBody,
  DeletePlayerTournamentParams,
  SubmitAccessRequestBody,
} from "@workspace/api-zod";
import { requireAuth, attachUser, deriveRoles, SUPER_ADMIN_EMAIL } from "../lib/auth";
import { issueLoginToken } from "../lib/auth-tokens";
import { sendPlayerInvite, sendScoutAccessRequestNotification } from "../lib/mailer";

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

/**
 * Builds a coarse, blurred-shape teaser of a player's skill matrix for viewers
 * who lack full scouting access. Each score is quantized to the nearest 20 so
 * the radar keeps a representative silhouette while the exact values never leave
 * the server. The client renders this blurred behind an upgrade CTA.
 */
function toMetricsPreview(metrics: {
  playerId: number;
  updatedAt: Date;
} & Record<(typeof SKILL_KEYS)[number], number>) {
  const coarse = (v: number) => Math.round(v / 20) * 20;
  return {
    playerId: metrics.playerId,
    weakHandFinishing: coarse(metrics.weakHandFinishing),
    ballHandlingPressure: coarse(metrics.ballHandlingPressure),
    assistToTurnoverRatio: coarse(metrics.assistToTurnoverRatio),
    catchAndShootEfficiency: coarse(metrics.catchAndShootEfficiency),
    helpSideRotation: coarse(metrics.helpSideRotation),
    offBallSpacing: coarse(metrics.offBallSpacing),
    basketballIQ: coarse(metrics.basketballIQ),
    structuralGrit: coarse(metrics.structuralGrit),
    updatedAt: metrics.updatedAt,
    preview: true as const,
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

/** Whether a user has been granted shared edit access to a player profile. */
async function isPlayerEditor(playerId: number, userId: number): Promise<boolean> {
  const [row] = await db
    .select({ id: playerEditorsTable.id })
    .from(playerEditorsTable)
    .where(
      and(
        eq(playerEditorsTable.playerId, playerId),
        eq(playerEditorsTable.userId, userId),
      ),
    )
    .limit(1);
  return !!row;
}

/**
 * Normalizes a parsed birthday (zod coerces it to a Date) into the `YYYY-MM-DD`
 * string the Postgres `date` column stores. Date-only inputs parse to UTC
 * midnight, so slicing the ISO date keeps the calendar day intact.
 */
function toDateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** Player age in whole years from a stored `YYYY-MM-DD` birthday, or null. */
function ageFromBirthday(birthday: string | null): number | null {
  if (!birthday) return null;
  const dob = new Date(`${birthday}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDelta = now.getUTCMonth() - dob.getUTCMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age--;
  }
  return age;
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
  const isEditor = req.currentUser
    ? await isPlayerEditor(player.id, req.currentUser.id)
    : false;
  if (!isAdmin && !isOwner && !isEditor) {
    res.status(403).json({ error: "Not authorized to modify this player" });
    return null;
  }

  return player;
}

/**
 * Whether the requester may see a non-active player's full details.
 * Owners, invited editors, and admins may; the public may only see active players.
 */
async function canViewNonActive(
  req: Parameters<typeof requireAuth>[0],
  player: typeof playersTable.$inferSelect,
): Promise<boolean> {
  const user = req.currentUser;
  if (!user) return false;
  if (deriveRoles(user).isAdmin) return true;
  if (player.createdBy != null && player.createdBy === user.id) return true;
  return isPlayerEditor(player.id, user.id);
}

/**
 * Whether the requester may see a player's deep scouting intel (skill matrix +
 * film room). The anonymized roster summary stays public, but the valuable
 * scouting data is reserved for verified scouts (coach/trainer/agent), admins,
 * a player's own owner (a parent viewing their own athlete), and invited
 * editors (the player themselves).
 */
async function canViewScoutingIntel(
  req: Parameters<typeof requireAuth>[0],
  player: typeof playersTable.$inferSelect,
): Promise<boolean> {
  const user = req.currentUser;
  if (!user) return false;
  const derived = deriveRoles(user);
  if (derived.isScout) return true;
  if (player.createdBy != null && player.createdBy === user.id) return true;
  return isPlayerEditor(player.id, user.id);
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
    .where(and(eq(playersTable.status, "active"), eq(playersTable.isPublic, true)))
    .orderBy(playersTable.overallRating);

  return res.json(players);
});

router.post("/players", requireAuth, async (req, res) => {
  const parsed = CreatePlayerBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid player input" });
  }

  const { media, birthday, ...core } = parsed.data;

  const [created] = await db
    .insert(playersTable)
    .values({
      ...core,
      birthday: birthday ? toDateOnly(birthday) : null,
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
  const uid = req.currentUser!.id;

  // "My Prospects" spans profiles the caller created AND profiles they've been
  // invited to edit (shared multi-editor model: both parent and player see it).
  const editorRows = await db
    .select({ playerId: playerEditorsTable.playerId })
    .from(playerEditorsTable)
    .where(eq(playerEditorsTable.userId, uid));
  const editorIds = editorRows.map((r) => r.playerId);

  const where =
    editorIds.length > 0
      ? or(eq(playersTable.createdBy, uid), inArray(playersTable.id, editorIds))
      : eq(playersTable.createdBy, uid);

  const players = await db
    .select()
    .from(playersTable)
    .where(where)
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

  // Profiles that are non-active OR not opted into public visibility are only
  // accessible to their owner, invited editors, or admins.
  if ((player.status !== "active" || !player.isPublic) && !(await canViewNonActive(req, player))) {
    return res.status(404).json({ error: "Player not found" });
  }

  // Birthday is PII — never expose it on the public profile read. It is only
  // returned to owners/editors/admins via /players/mine and the admin reads.
  const publicPlayer: Record<string, unknown> = { ...player };
  delete publicPlayer["birthday"];
  return res.json(publicPlayer);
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

  // birthday is omitted when absent (no change) and stored as a date-only
  // string; an explicit null clears it.
  const { birthday, ...rest } = parsed.data;
  const [updated] = await db
    .update(playersTable)
    .set({
      ...rest,
      ...(birthday !== undefined
        ? { birthday: birthday === null ? null : toDateOnly(birthday) }
        : {}),
    })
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

router.post("/players/:id/invite", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid player id" });
  }

  const parsed = InvitePlayerBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "A valid email is required" });
  }

  const [player] = await db
    .select()
    .from(playersTable)
    .where(eq(playersTable.id, id))
    .limit(1);
  if (!player) {
    return res.status(404).json({ error: "Player not found" });
  }

  // Only an admin or the profile's creator may invite. Invited editors cannot
  // re-invite further people.
  const isAdmin = req.currentUser ? deriveRoles(req.currentUser).isAdmin : false;
  const isOwner =
    player.createdBy != null && player.createdBy === req.currentUser?.id;
  if (!isAdmin && !isOwner) {
    return res
      .status(403)
      .json({ error: "Not authorized to invite for this player" });
  }

  // Players may only be invited once they are old enough to manage their own
  // profile. Age is derived from the birthday on file.
  const age = ageFromBirthday(player.birthday);
  if (age == null) {
    return res
      .status(400)
      .json({ error: "Add the player's birthday before sending an invite." });
  }
  if (age < 12) {
    return res
      .status(400)
      .json({ error: "Players must be at least 12 years old to be invited." });
  }

  const email = parsed.data.email.trim().toLowerCase();

  try {
    let [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);
    if (!user) {
      [user] = await db.insert(usersTable).values({ email }).returning();
    }

    // Grant shared edit access (idempotent — re-inviting the same email is a no-op).
    await db
      .insert(playerEditorsTable)
      .values({ playerId: id, userId: user.id })
      .onConflictDoNothing();

    const { url, code } = await issueLoginToken(user.id);
    await sendPlayerInvite(email, url, code, player.alias);
  } catch (err) {
    req.log.error({ err }, "Failed to send player invite");
    return res.status(500).json({ error: "Failed to send invitation" });
  }

  return res.json({ email, message: "Invitation sent." });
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
  if (player.status !== "active" && !(await canViewNonActive(req, player))) {
    return res.status(404).json({ error: "Player not found" });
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

  // Verified scouts/owners/admins get the real breakdown; everyone else gets a
  // coarse, blurred teaser so the panel converts instead of hard-locking.
  if (!(await canViewScoutingIntel(req, player))) {
    return res.json(toMetricsPreview(metrics));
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
  if (playerCheck.status !== "active" && !(await canViewNonActive(req, playerCheck))) {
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

  // Non-scout viewers get a locked teaser: the clip count is exposed to entice,
  // but the actual film (URLs, thumbnails) is withheld until they upgrade.
  if (!(await canViewScoutingIntel(req, playerCheck))) {
    return res.json({ preview: true, total: media.length, items: [] });
  }

  return res.json({ preview: false, total: media.length, items: media });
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

// ─── Film Room Comments ──────────────────────────────────────────────────────

/**
 * Loads a player + its media item, verifies the caller may view scouting intel,
 * and returns both. Sends the appropriate error response and returns null on
 * any failure.
 */
async function loadMediaForComments(
  req: Parameters<typeof requireAuth>[0],
  res: Parameters<typeof requireAuth>[1],
  playerId: number,
  mediaId: number,
) {
  const [player] = await db
    .select()
    .from(playersTable)
    .where(eq(playersTable.id, playerId))
    .limit(1);
  if (!player) {
    res.status(404).json({ error: "Player not found" });
    return null;
  }

  const canSee = await canViewScoutingIntel(req, player);
  if (!canSee) {
    res.status(403).json({ error: "Insufficient role to view film room" });
    return null;
  }

  const [media] = await db
    .select()
    .from(playerMediaTable)
    .where(and(eq(playerMediaTable.id, mediaId), eq(playerMediaTable.playerId, playerId)))
    .limit(1);
  if (!media) {
    res.status(404).json({ error: "Media not found" });
    return null;
  }

  return { player, media };
}

router.get(
  "/players/:id/media/:mediaId/comments",
  requireAuth,
  async (req, res) => {
    const parsed = GetMediaCommentsParams.safeParse({
      id: Number(req.params.id),
      mediaId: Number(req.params.mediaId),
    });
    if (!parsed.success) return res.status(400).json({ error: "Invalid id" });
    const { id, mediaId } = parsed.data;

    const ctx = await loadMediaForComments(req, res, id, mediaId);
    if (!ctx) return;

    const comments = await db
      .select({
        id: playerMediaCommentsTable.id,
        mediaId: playerMediaCommentsTable.mediaId,
        userId: playerMediaCommentsTable.userId,
        authorEmail: playerMediaCommentsTable.authorEmail,
        body: playerMediaCommentsTable.body,
        createdAt: playerMediaCommentsTable.createdAt,
      })
      .from(playerMediaCommentsTable)
      .where(eq(playerMediaCommentsTable.mediaId, mediaId))
      .orderBy(playerMediaCommentsTable.createdAt);

    return res.json(comments);
  },
);

router.post(
  "/players/:id/media/:mediaId/comments",
  requireAuth,
  async (req, res) => {
    const paramsParsed = AddMediaCommentParams.safeParse({
      id: Number(req.params.id),
      mediaId: Number(req.params.mediaId),
    });
    if (!paramsParsed.success) return res.status(400).json({ error: "Invalid id" });
    const { id, mediaId } = paramsParsed.data;

    const bodyParsed = AddMediaCommentBody.safeParse(req.body);
    if (!bodyParsed.success) return res.status(400).json({ error: "Invalid comment body" });

    const ctx = await loadMediaForComments(req, res, id, mediaId);
    if (!ctx) return;

    const [created] = await db
      .insert(playerMediaCommentsTable)
      .values({
        mediaId,
        playerId: id,
        userId: req.currentUser!.id,
        authorEmail: req.currentUser!.email,
        body: bodyParsed.data.body.trim(),
      })
      .returning();

    return res.status(201).json({
      id: created.id,
      mediaId: created.mediaId,
      userId: created.userId,
      authorEmail: created.authorEmail,
      body: created.body,
      createdAt: created.createdAt,
    });
  },
);

router.delete(
  "/players/:id/media/:mediaId/comments/:commentId",
  requireAuth,
  async (req, res) => {
    const parsed = DeleteMediaCommentParams.safeParse({
      id: Number(req.params.id),
      mediaId: Number(req.params.mediaId),
      commentId: Number(req.params.commentId),
    });
    if (!parsed.success) return res.status(400).json({ error: "Invalid id" });
    const { id, mediaId, commentId } = parsed.data;

    const [comment] = await db
      .select()
      .from(playerMediaCommentsTable)
      .where(
        and(
          eq(playerMediaCommentsTable.id, commentId),
          eq(playerMediaCommentsTable.mediaId, mediaId),
          eq(playerMediaCommentsTable.playerId, id),
        ),
      )
      .limit(1);
    if (!comment) return res.status(404).json({ error: "Comment not found" });

    const isAdmin = deriveRoles(req.currentUser!).isAdmin;
    const isAuthor = comment.userId === req.currentUser!.id;
    if (!isAdmin && !isAuthor) {
      return res.status(403).json({ error: "Not authorized to delete this comment" });
    }

    await db
      .delete(playerMediaCommentsTable)
      .where(eq(playerMediaCommentsTable.id, commentId));

    return res.status(204).end();
  },
);

// ─── Season & Tournament History ─────────────────────────────────────────────

/** Fetch a single season row with its tournaments nested, or null. */
async function loadSeasonWithTournaments(playerId: number, seasonId: number) {
  const [season] = await db
    .select()
    .from(playerSeasonsTable)
    .where(and(eq(playerSeasonsTable.id, seasonId), eq(playerSeasonsTable.playerId, playerId)))
    .limit(1);
  if (!season) return null;
  const tournaments = await db
    .select()
    .from(playerTournamentsTable)
    .where(eq(playerTournamentsTable.seasonId, seasonId))
    .orderBy(playerTournamentsTable.createdAt);
  return { ...season, tournaments };
}

/** Build the full seasons list (newest year first) with nested tournaments. */
async function buildSeasonsPayload(playerId: number) {
  const seasons = await db
    .select()
    .from(playerSeasonsTable)
    .where(eq(playerSeasonsTable.playerId, playerId))
    .orderBy(desc(playerSeasonsTable.year));

  if (seasons.length === 0) return [];

  const seasonIds = seasons.map((s) => s.id);
  const tournaments = await db
    .select()
    .from(playerTournamentsTable)
    .where(inArray(playerTournamentsTable.seasonId, seasonIds))
    .orderBy(playerTournamentsTable.createdAt);

  const bySeasonId = new Map<number, typeof tournaments>();
  for (const t of tournaments) {
    const list = bySeasonId.get(t.seasonId) ?? [];
    list.push(t);
    bySeasonId.set(t.seasonId, list);
  }

  return seasons.map((s) => ({ ...s, tournaments: bySeasonId.get(s.id) ?? [] }));
}

// GET /players/:id/seasons — public for active players; non-active gated same as media
router.get("/players/:id/seasons", attachUser, async (req, res) => {
  const parsed = ListPlayerSeasonsParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });
  const { id } = parsed.data;

  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, id)).limit(1);
  if (!player) return res.status(404).json({ error: "Player not found" });

  if (player.status !== "active" && !(await canViewNonActive(req, player))) {
    return res.status(404).json({ error: "Player not found" });
  }

  return res.json(await buildSeasonsPayload(id));
});

// POST /players/:id/seasons — owner / editor / admin
router.post("/players/:id/seasons", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const player = await loadOwnedPlayer(req, res, id);
  if (!player) return;

  const parsed = CreatePlayerSeasonBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Validation error", details: parsed.error.flatten() });

  try {
    const [season] = await db
      .insert(playerSeasonsTable)
      .values({ playerId: id, year: parsed.data.year, matchesPlayed: parsed.data.matchesPlayed ?? null })
      .returning();
    return res.status(201).json({ ...season, tournaments: [] });
  } catch (err: unknown) {
    if ((err as { code?: string }).code === "23505") {
      return res.status(400).json({ error: `A season for ${parsed.data.year} already exists.` });
    }
    throw err;
  }
});

// PATCH /players/:id/seasons/:seasonId — owner / editor / admin
router.patch("/players/:id/seasons/:seasonId", requireAuth, async (req, res) => {
  const parsed = UpdatePlayerSeasonParams.safeParse({
    id: Number(req.params.id),
    seasonId: Number(req.params.seasonId),
  });
  if (!parsed.success) return res.status(400).json({ error: "Invalid params" });
  const { id, seasonId } = parsed.data;

  const player = await loadOwnedPlayer(req, res, id);
  if (!player) return;

  const bodyParsed = UpdatePlayerSeasonBody.safeParse(req.body);
  if (!bodyParsed.success) return res.status(400).json({ error: "Validation error" });

  const [updated] = await db
    .update(playerSeasonsTable)
    .set({ matchesPlayed: bodyParsed.data.matchesPlayed ?? null })
    .where(and(eq(playerSeasonsTable.id, seasonId), eq(playerSeasonsTable.playerId, id)))
    .returning();

  if (!updated) return res.status(404).json({ error: "Season not found" });

  const result = await loadSeasonWithTournaments(id, seasonId);
  return res.json(result);
});

// DELETE /players/:id/seasons/:seasonId — owner / editor / admin
router.delete("/players/:id/seasons/:seasonId", requireAuth, async (req, res) => {
  const parsed = DeletePlayerSeasonParams.safeParse({
    id: Number(req.params.id),
    seasonId: Number(req.params.seasonId),
  });
  if (!parsed.success) return res.status(400).json({ error: "Invalid params" });
  const { id, seasonId } = parsed.data;

  const player = await loadOwnedPlayer(req, res, id);
  if (!player) return;

  const [deleted] = await db
    .delete(playerSeasonsTable)
    .where(and(eq(playerSeasonsTable.id, seasonId), eq(playerSeasonsTable.playerId, id)))
    .returning();

  if (!deleted) return res.status(404).json({ error: "Season not found" });
  return res.status(204).end();
});

// POST /players/:id/seasons/:seasonId/tournaments — owner / editor / admin
router.post("/players/:id/seasons/:seasonId/tournaments", requireAuth, async (req, res) => {
  const parsed = AddPlayerTournamentParams.safeParse({
    id: Number(req.params.id),
    seasonId: Number(req.params.seasonId),
  });
  if (!parsed.success) return res.status(400).json({ error: "Invalid params" });
  const { id, seasonId } = parsed.data;

  const player = await loadOwnedPlayer(req, res, id);
  if (!player) return;

  const [season] = await db
    .select()
    .from(playerSeasonsTable)
    .where(and(eq(playerSeasonsTable.id, seasonId), eq(playerSeasonsTable.playerId, id)))
    .limit(1);
  if (!season) return res.status(404).json({ error: "Season not found" });

  const bodyParsed = AddPlayerTournamentBody.safeParse(req.body);
  if (!bodyParsed.success) return res.status(400).json({ error: "Validation error", details: bodyParsed.error.flatten() });

  const [entry] = await db
    .insert(playerTournamentsTable)
    .values({
      playerId: id,
      seasonId,
      name: bodyParsed.data.name,
      location: bodyParsed.data.location ?? null,
      result: bodyParsed.data.result ?? null,
    })
    .returning();

  return res.status(201).json(entry);
});

// PATCH /players/:id/seasons/:seasonId/tournaments/:entryId — owner / editor / admin
router.patch("/players/:id/seasons/:seasonId/tournaments/:entryId", requireAuth, async (req, res) => {
  const parsed = UpdatePlayerTournamentParams.safeParse({
    id: Number(req.params.id),
    seasonId: Number(req.params.seasonId),
    entryId: Number(req.params.entryId),
  });
  if (!parsed.success) return res.status(400).json({ error: "Invalid params" });
  const { id, seasonId, entryId } = parsed.data;

  const player = await loadOwnedPlayer(req, res, id);
  if (!player) return;

  const bodyParsed = UpdatePlayerTournamentBody.safeParse(req.body);
  if (!bodyParsed.success) return res.status(400).json({ error: "Validation error" });

  const updateData: Partial<{ name: string; location: string | null; result: string | null }> = {};
  if (bodyParsed.data.name !== undefined) updateData.name = bodyParsed.data.name;
  if ("location" in bodyParsed.data) updateData.location = bodyParsed.data.location ?? null;
  if ("result" in bodyParsed.data) updateData.result = bodyParsed.data.result ?? null;

  const [updated] = await db
    .update(playerTournamentsTable)
    .set(updateData)
    .where(
      and(
        eq(playerTournamentsTable.id, entryId),
        eq(playerTournamentsTable.seasonId, seasonId),
        eq(playerTournamentsTable.playerId, id),
      ),
    )
    .returning();

  if (!updated) return res.status(404).json({ error: "Tournament entry not found" });
  return res.json(updated);
});

// DELETE /players/:id/seasons/:seasonId/tournaments/:entryId — owner / editor / admin
router.delete("/players/:id/seasons/:seasonId/tournaments/:entryId", requireAuth, async (req, res) => {
  const parsed = DeletePlayerTournamentParams.safeParse({
    id: Number(req.params.id),
    seasonId: Number(req.params.seasonId),
    entryId: Number(req.params.entryId),
  });
  if (!parsed.success) return res.status(400).json({ error: "Invalid params" });
  const { id, seasonId, entryId } = parsed.data;

  const player = await loadOwnedPlayer(req, res, id);
  if (!player) return;

  const [deleted] = await db
    .delete(playerTournamentsTable)
    .where(
      and(
        eq(playerTournamentsTable.id, entryId),
        eq(playerTournamentsTable.seasonId, seasonId),
        eq(playerTournamentsTable.playerId, id),
      ),
    )
    .returning();

  if (!deleted) return res.status(404).json({ error: "Tournament entry not found" });
  return res.status(204).end();
});

const VALID_SCOUT_ROLES = ["coach", "trainer", "agent"] as const;

router.post("/players/:id/access-requests", requireAuth, async (req, res) => {
  const playerId = Number(req.params.id);
  if (!Number.isInteger(playerId) || playerId <= 0) return res.status(400).json({ error: "Invalid player id" });

  const parsed = SubmitAccessRequestBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid request" });

  const { role, message } = parsed.data;
  if (!VALID_SCOUT_ROLES.includes(role as (typeof VALID_SCOUT_ROLES)[number])) {
    return res.status(400).json({ error: "Role must be coach, trainer, or agent" });
  }

  const currentUser = req.currentUser!;
  if (deriveRoles(currentUser).isScout) {
    return res.status(400).json({ error: "You already have scout access" });
  }

  const [player] = await db
    .select()
    .from(playersTable)
    .where(and(eq(playersTable.id, playerId), eq(playersTable.status, "active")))
    .limit(1);

  if (!player) return res.status(404).json({ error: "Player not found" });

  const [existing] = await db
    .select({ id: scoutAccessRequestsTable.id })
    .from(scoutAccessRequestsTable)
    .where(
      and(
        eq(scoutAccessRequestsTable.playerId, playerId),
        eq(scoutAccessRequestsTable.requesterId, currentUser.id),
        eq(scoutAccessRequestsTable.status, "pending"),
      ),
    )
    .limit(1);

  if (existing) {
    return res.status(400).json({ error: "You already have a pending access request for this player" });
  }

  const [inserted] = await db
    .insert(scoutAccessRequestsTable)
    .values({ playerId, requesterId: currentUser.id, role, message: message ?? null })
    .returning();

  let ownerEmail: string | undefined;
  if (player.createdBy) {
    const [owner] = await db
      .select({ email: usersTable.email })
      .from(usersTable)
      .where(eq(usersTable.id, player.createdBy))
      .limit(1);
    ownerEmail = owner?.email;
  }

  sendScoutAccessRequestNotification({
    adminEmail: SUPER_ADMIN_EMAIL,
    ownerEmail,
    playerAlias: player.alias,
    requesterEmail: currentUser.email,
    role,
    message: message ?? null,
  }).catch((err) => req.log.error({ err }, "Failed to send scout access request notification"));

  return res.status(201).json({
    id: inserted.id,
    playerId: inserted.playerId,
    requesterId: inserted.requesterId,
    role: inserted.role,
    message: inserted.message,
    status: inserted.status,
    reviewedBy: inserted.reviewedBy,
    reviewedAt: inserted.reviewedAt ? inserted.reviewedAt.toISOString() : null,
    createdAt: inserted.createdAt.toISOString(),
  });
});

export default router;
