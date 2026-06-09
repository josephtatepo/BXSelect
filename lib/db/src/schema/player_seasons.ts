import { pgTable, serial, integer, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { playersTable } from "./players";

export const playerSeasonsTable = pgTable(
  "player_seasons",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id")
      .notNull()
      .references(() => playersTable.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    matchesPlayed: integer("matches_played"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique().on(table.playerId, table.year)],
);

export const insertPlayerSeasonSchema = createInsertSchema(playerSeasonsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertPlayerSeason = z.infer<typeof insertPlayerSeasonSchema>;
export type PlayerSeason = typeof playerSeasonsTable.$inferSelect;
