import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const ADMIN_AUDIT_ACTIONS = ["grant_admin", "revoke_admin"] as const;
export type AdminAuditAction = (typeof ADMIN_AUDIT_ACTIONS)[number];

export const adminAuditLogTable = pgTable("admin_audit_log", {
  id: serial("id").primaryKey(),
  actorUserId: integer("actor_user_id").references(() => usersTable.id, {
    onDelete: "set null",
  }),
  actorEmail: text("actor_email").notNull(),
  targetUserId: integer("target_user_id").references(() => usersTable.id, {
    onDelete: "set null",
  }),
  targetEmail: text("target_email").notNull(),
  action: text("action").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AdminAuditLogEntry = typeof adminAuditLogTable.$inferSelect;
