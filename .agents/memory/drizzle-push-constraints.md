---
name: Drizzle push constraints on populated tables
description: Why `drizzle-kit push` fails when adding a constraint to a table that already has rows, and how to apply it non-interactively.
---

When you add a unique (or other) constraint to a Drizzle table that already
contains rows, `pnpm --filter @workspace/db run push` renders an **interactive
TUI prompt** ("Do you want to truncate <table>?") before applying. In the agent
shell there is no TTY, so it throws `Interactive prompts require a TTY terminal`
and the push aborts.

**Rule:** If the existing rows already satisfy the new constraint, do NOT try to
force the push (force may truncate data). Instead:

1. Apply the constraint directly:
   `psql "$DATABASE_URL" -c "ALTER TABLE <t> ADD CONSTRAINT <name> UNIQUE (<cols>);"`
2. Re-run `pnpm --filter @workspace/db run push` — it should report
   "No changes detected", confirming the Drizzle schema now matches the DB.

**Why:** the prompt is a defensive data-loss guard; it fires even when no data
loss would actually occur. Applying the DDL manually keeps existing data and
leaves drizzle's schema view in sync.

**How to apply:** any schema change that adds a constraint/index/NOT NULL to a
table with seeded or live rows. Fresh/empty tables push fine without this.
