import { pgTable, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { playersTable } from "./players";

export const athleticMetricsTable = pgTable("athletic_metrics", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull().references(() => playersTable.id, { onDelete: "cascade" }),
  weakHandFinishing: real("weak_hand_finishing").notNull().default(0),
  ballHandlingPressure: real("ball_handling_pressure").notNull().default(0),
  assistToTurnoverRatio: real("assist_to_turnover_ratio").notNull().default(0),
  catchAndShootEfficiency: real("catch_and_shoot_efficiency").notNull().default(0),
  helpSideRotation: real("help_side_rotation").notNull().default(0),
  offBallSpacing: real("off_ball_spacing").notNull().default(0),
  basketballIQ: real("basketball_iq").notNull().default(0),
  structuralGrit: real("structural_grit").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAthleticMetricsSchema = createInsertSchema(athleticMetricsTable).omit({ id: true, updatedAt: true });
export type InsertAthleticMetrics = z.infer<typeof insertAthleticMetricsSchema>;
export type AthleticMetrics = typeof athleticMetricsTable.$inferSelect;
