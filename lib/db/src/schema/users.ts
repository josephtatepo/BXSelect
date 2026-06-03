import { pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";

export const MEMBER_ROLES = ["parent", "coach", "trainer", "agent"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  isAdmin: boolean("is_admin").notNull().default(false),
  role: text("role").notNull().default("parent"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export type User = typeof usersTable.$inferSelect;
