import { pgTable, serial, text, integer, boolean, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const playersTable = pgTable("players", {
  id: serial("id").primaryKey(),
  alias: text("alias").notNull(),
  position: text("position").notNull(),
  ageGroup: text("age_group").notNull(),
  heightCm: integer("height_cm").notNull(),
  weightKg: integer("weight_kg").notNull(),
  wingspanCm: integer("wingspan_cm").notNull(),
  verticalLeapCm: integer("vertical_leap_cm").notNull(),
  graduationYear: integer("graduation_year").notNull(),
  birthday: date("birthday"),
  overallRating: integer("overall_rating").notNull().default(0),
  avatarUrl: text("avatar_url"),
  bio: text("bio").notNull(),
  status: text("status").notNull().default("active"),
  isPublic: boolean("is_public").notNull().default(false),
  location: text("location"),
  createdBy: integer("created_by").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPlayerSchema = createInsertSchema(playersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPlayer = z.infer<typeof insertPlayerSchema>;
export type Player = typeof playersTable.$inferSelect;
