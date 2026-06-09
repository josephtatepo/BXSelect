import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { playersTable } from "./players";
import { playerSeasonsTable } from "./player_seasons";

export const playerTournamentsTable = pgTable("player_tournaments", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id")
    .notNull()
    .references(() => playersTable.id, { onDelete: "cascade" }),
  seasonId: integer("season_id")
    .notNull()
    .references(() => playerSeasonsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  location: text("location"),
  result: text("result"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPlayerTournamentSchema = createInsertSchema(playerTournamentsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertPlayerTournament = z.infer<typeof insertPlayerTournamentSchema>;
export type PlayerTournament = typeof playerTournamentsTable.$inferSelect;
