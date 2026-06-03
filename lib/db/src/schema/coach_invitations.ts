import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const coachInvitationsTable = pgTable("coach_invitations", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name"),
  token: text("token").notNull().unique(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
});

export const insertCoachInvitationSchema = createInsertSchema(coachInvitationsTable).omit({
  id: true,
  createdAt: true,
  acceptedAt: true,
});
export type InsertCoachInvitation = z.infer<typeof insertCoachInvitationSchema>;
export type CoachInvitation = typeof coachInvitationsTable.$inferSelect;
