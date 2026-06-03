import { Router } from "express";
import { randomBytes } from "node:crypto";
import {
  db,
  coachesTable,
  coachInvitationsTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateCoachBody,
  GetCoachParams,
  CreateCoachInvitationBody,
  GetCoachInvitationParams,
  AcceptCoachInvitationBody,
  AcceptCoachInvitationParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/auth";

const router = Router();

router.get("/coaches", requireAdmin, async (_req, res) => {
  const coaches = await db.select().from(coachesTable).orderBy(coachesTable.createdAt);
  return res.json(coaches);
});

router.post("/coaches", requireAdmin, async (req, res) => {
  const parsed = CreateCoachBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid coach input" });
  }

  try {
    const [coach] = await db
      .insert(coachesTable)
      .values({ ...parsed.data, status: "active" })
      .returning();
    return res.status(201).json(coach);
  } catch {
    return res.status(400).json({ error: "A coach with that email already exists" });
  }
});

router.get("/coaches/:id", requireAdmin, async (req, res) => {
  const parsed = GetCoachParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid coach id" });
  }

  const [coach] = await db
    .select()
    .from(coachesTable)
    .where(eq(coachesTable.id, parsed.data.id))
    .limit(1);

  if (!coach) {
    return res.status(404).json({ error: "Coach not found" });
  }

  return res.json(coach);
});

router.get("/coach-invitations", requireAdmin, async (_req, res) => {
  const invitations = await db
    .select()
    .from(coachInvitationsTable)
    .orderBy(coachInvitationsTable.createdAt);
  return res.json(invitations);
});

router.post("/coach-invitations", requireAdmin, async (req, res) => {
  const parsed = CreateCoachInvitationBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid invitation input" });
  }

  const token = randomBytes(16).toString("hex");
  const [invitation] = await db
    .insert(coachInvitationsTable)
    .values({ email: parsed.data.email, name: parsed.data.name ?? null, token, status: "pending" })
    .returning();

  return res.status(201).json(invitation);
});

router.get("/coach-invitations/:token", async (req, res) => {
  const parsed = GetCoachInvitationParams.safeParse({ token: req.params.token });
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid token" });
  }

  const [invitation] = await db
    .select()
    .from(coachInvitationsTable)
    .where(eq(coachInvitationsTable.token, parsed.data.token))
    .limit(1);

  if (!invitation) {
    return res.status(404).json({ error: "Invitation not found" });
  }

  return res.json(invitation);
});

router.post("/coach-invitations/:token/accept", async (req, res) => {
  const paramsParsed = AcceptCoachInvitationParams.safeParse({ token: req.params.token });
  if (!paramsParsed.success) {
    return res.status(400).json({ error: "Invalid token" });
  }

  const bodyParsed = AcceptCoachInvitationBody.safeParse(req.body);
  if (!bodyParsed.success) {
    return res.status(400).json({ error: "Invalid input" });
  }

  const [invitation] = await db
    .select()
    .from(coachInvitationsTable)
    .where(eq(coachInvitationsTable.token, paramsParsed.data.token))
    .limit(1);

  if (!invitation) {
    return res.status(404).json({ error: "Invitation not found" });
  }

  if (invitation.status !== "pending") {
    return res.status(400).json({ error: "Invitation is no longer valid" });
  }

  try {
    const coach = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(coachesTable)
        .values({
          name: bodyParsed.data.name,
          email: invitation.email,
          certification: bodyParsed.data.certification ?? null,
          organization: bodyParsed.data.organization ?? null,
          bio: bodyParsed.data.bio ?? null,
          avatarUrl: bodyParsed.data.avatarUrl ?? null,
          status: "active",
        })
        .returning();

      await tx
        .update(coachInvitationsTable)
        .set({ status: "accepted", acceptedAt: new Date() })
        .where(eq(coachInvitationsTable.id, invitation.id));

      return created;
    });

    return res.status(201).json(coach);
  } catch {
    return res.status(400).json({ error: "A coach with that email already exists" });
  }
});

export default router;
