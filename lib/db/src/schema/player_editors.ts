import { pgTable, serial, integer, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { playersTable } from "./players";
import { usersTable } from "./users";

export const playerEditorsTable = pgTable(
  "player_editors",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id")
      .notNull()
      .references(() => playersTable.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("player_editors_player_user_unique").on(t.playerId, t.userId)],
);

export const insertPlayerEditorSchema = createInsertSchema(playerEditorsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertPlayerEditor = z.infer<typeof insertPlayerEditorSchema>;
export type PlayerEditor = typeof playerEditorsTable.$inferSelect;
