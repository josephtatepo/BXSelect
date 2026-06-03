---
name: connect-pg-simple under esbuild
description: Why connect-pg-simple's createTableIfMissing fails in a bundled Node server and how to make the session table reliable.
---

# connect-pg-simple `createTableIfMissing` fails when the server is bundled

When a Node server using `express-session` + `connect-pg-simple` is bundled
(esbuild, in this repo the api-server builds to a single `dist/index.mjs`),
`createTableIfMissing: true` silently does nothing. connect-pg-simple loads its
canonical `table.sql` from disk relative to `__dirname`; after bundling that
path no longer resolves, so the session table is never created. The first
`req.session.save` then fails with `relation "session" does not exist`, the
session is never persisted, and login appears to "succeed" but the user is
never authenticated.

**Why:** Symptom is misleading — the token/callback logic looked broken
(redirected to `/login?error=invalid`) when the real cause was the missing
session store table. Cost multiple debugging passes.

**How to apply:** Don't rely on `createTableIfMissing` in a bundled server.
Create the session table yourself with idempotent DDL and run it at startup
before `app.listen`:

```sql
CREATE TABLE IF NOT EXISTS "session" (
  "sid" varchar NOT NULL,
  "sess" json NOT NULL,
  "expire" timestamp(6) NOT NULL,
  CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);
CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");
```

Also: connect-pg-simple's bundled DDL hardcodes the table name `session`, so a
custom `tableName` plus `createTableIfMissing` is doubly broken — match the
default `session` name (or own the DDL entirely, as above).
