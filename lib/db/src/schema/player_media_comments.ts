import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { playersTable } from "./players";
import { playerMediaTable } from "./player_media";
import { usersTable } from "./users";

export const playerMediaCommentsTable = pgTable("player_media_comments", {
  id: serial("id").primaryKey(),
  mediaId: integer("media_id")
    .notNull()
    .references(() => playerMediaTable.id, { onDelete: "cascade" }),
  playerId: integer("player_id")
    .notNull()
    .references(() => playersTable.id, { onDelete: "cascade" }),
  userId: integer("user_id").references(() => usersTable.id, { onDelete: "set null" }),
  authorEmail: text("author_email").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPlayerMediaCommentSchema = createInsertSchema(
  playerMediaCommentsTable,
).omit({ id: true, createdAt: true });
export type InsertPlayerMediaComment = z.infer<typeof insertPlayerMediaCommentSchema>;
export type PlayerMediaComment = typeof playerMediaCommentsTable.$inferSelect;
