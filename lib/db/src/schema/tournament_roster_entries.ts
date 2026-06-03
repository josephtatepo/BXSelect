import { pgTable, serial, text, integer, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tournamentsTable } from "./tournaments";
import { playersTable } from "./players";

export const tournamentRosterEntriesTable = pgTable(
  "tournament_roster_entries",
  {
    id: serial("id").primaryKey(),
    tournamentId: integer("tournament_id")
      .notNull()
      .references(() => tournamentsTable.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => playersTable.id, { onDelete: "cascade" }),
    jerseyNumber: integer("jersey_number"),
    jerseySize: text("jersey_size"),
    shortSize: text("short_size"),
    status: text("status").notNull().default("invited"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique().on(table.tournamentId, table.playerId)],
);

export const insertRosterEntrySchema = createInsertSchema(tournamentRosterEntriesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertRosterEntry = z.infer<typeof insertRosterEntrySchema>;
export type RosterEntry = typeof tournamentRosterEntriesTable.$inferSelect;
