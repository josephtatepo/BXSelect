---
name: Prod schema drift surfaces as a failed publish, not a build error
description: When a schema change is applied only to the dev DB, the next publish is the path to migrate prod — and drift shows up as a promote/publish failure.
---

# Prod schema drift on publish

When a Drizzle schema change is applied **only** to the development database
(e.g. via direct `psql` to dodge the `drizzle-kit push` TTY prompt / its wanting
to drop the runtime-created `session` table), production does NOT get the change.
The supported way to migrate production is the **Publish flow itself** — it diffs
dev-DB vs prod-DB and applies the diff during publish.

**Why this matters:** prod schema drift does not fail the *build phase*. The build
(typecheck + per-artifact compile) succeeds and layers push fine; the deploy still
ends in `failed` because the failure is in the **promote/publish** phase (schema
migration / health). Debugging only the build logs is misleading — check the build
phase vs promote phase distinction, then compare dev vs prod schema with
`executeSql({ environment: "production" })` (read-only) against
`information_schema.columns`.

**How to apply / fix:**
- Never run DDL against the production DB, never add a deploy-build `db:push` hook,
  never add startup-time DDL to "self-heal" prod. (See the database skill's
  migrations-on-publish reference.)
- Ensure the change is in the Drizzle schema source of truth and applied to the
  dev DB; verify the feature in dev; then **re-publish**. Adding a `NOT NULL`
  column can surface a confirmation/warning in the Publish UI — that is expected.
- Confirm the drift first: query `information_schema.columns` in both environments
  to see exactly which columns prod is missing.
