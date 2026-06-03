---
name: API server auth/route testing pattern
description: How to integration-test auth-gated Express routes in artifacts/api-server without the magic-link login flow.
---

# Testing auth-gated routes (api-server)

Tests live in `artifacts/api-server/src/__tests__/` and run with vitest (`pnpm --filter @workspace/api-server run test`).

The reusable pattern is `test-app.ts#buildTestApp()`: it mounts the **real** router (so the real `requireAdmin`/`requireSuperAdmin`/`requireRole` middleware runs) but replaces the Postgres-backed session middleware with a stub that reads `x-test-user-id` and sets `req.session.userId`. Tests then seed real user rows in the real DB and pick the caller via that header.

**Why:** the security boundary is the auth middleware + route handlers, not cookie/session storage. Faking only how the userId arrives lets tests exercise the genuine gating against the real database without standing up magic-link login.

**How to apply:** reuse `buildTestApp()` for any new route tests. Seed rows with unique `*@bxselect.test` emails and clean them up in `afterAll`; for the super admin, find-or-create by `SUPER_ADMIN_EMAIL` and only delete it if the test created it. Tests share one pg pool — call `pool.end()` once in the final `afterAll`. Keep "success" assertions on read-only (GET) endpoints where possible to avoid mutating shared data.
