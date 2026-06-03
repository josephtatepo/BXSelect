# BXSelect

Elite youth basketball discovery platform — privacy-first prospect profiles with skill matrix radar charts, film room video, and scout-friendly anonymized roster.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/bxs run dev` — run the BXSelect frontend (port 24732)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS v4 + Recharts + wouter (`artifacts/bxs`)
- API: Express 5 (`artifacts/api-server`)
- DB: PostgreSQL + Drizzle ORM (`lib/db`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec in `lib/api-spec/openapi.yaml`)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle schema (players, athletic_metrics, player_media, coaches, coach_invitations, tournaments, tournament_roster_entries)
- `lib/api-client-react/src/generated/` — generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — generated Zod schemas (do not edit)
- `artifacts/api-server/src/routes/players.ts` — player API routes
- `artifacts/api-server/src/routes/coaches.ts` — coaches + coach-invitations (incl. token accept) routes
- `artifacts/api-server/src/routes/tournaments.ts` — tournaments + roster routes
- `artifacts/api-server/src/routes/admin.ts` — admin summary route
- `artifacts/api-server/src/routes/auth.ts` — passwordless magic-link auth (request-link, callback, me, logout)
- `artifacts/api-server/src/lib/session.ts` — express-session + connect-pg-simple store (+ `ensureSessionTable`)
- `artifacts/api-server/src/lib/mailer.ts` — magic-link email via Resend connector (dev fallback logs link)
- `artifacts/bxs/src/pages/` — Landing, Roster, PlayerProfile, Admin*, CoachInviteAccept, Login, Dashboard pages
- `artifacts/bxs/src/components/player/` — SkillMatrix radar + FilmRoom video
- `artifacts/bxs/src/index.css` — theme tokens (dark-only, electric orange primary)

## Architecture decisions

- **Privacy-first aliases**: players exposed to scouts as "Flash", "Apex" — no PII in public endpoints. Full profile gated behind auth (future).
- **Skill matrix as radar chart**: 8 basketball-specific metrics (not generic stats) rendered with Recharts RadarChart.
- **Film Room tabs**: highlights / full_game / drills categories, public CDN mp4 URLs for mock data.
- **Contract-first API**: OpenAPI spec → Orval codegen → typed React Query hooks. Never hand-write types duplicating the spec.
- **host: true in Vite config**: Required for the workflow health checker to detect the port via IPv6 (see Gotchas).
- **Admin is a gated role**: `users.is_admin` boolean flag. The super admin is *derived* from a fixed email constant (`SUPER_ADMIN_EMAIL` in `api-server/src/lib/auth.ts` — always admin, never demotable), NOT stored. `deriveRoles()` + `requireAuth`/`requireAdmin`/`requireSuperAdmin` middleware enforce 401 (unauth) / 403 (non-admin). All admin-operational backend routes (`/admin/*`, all of `/coaches` + `/coach-invitations` list/create/get, all of `/tournaments` + roster) require admin; only the public invite-accept endpoints (`GET /coach-invitations/:token`, `POST /coach-invitations/:token/accept`) and public player reads stay open.

## Product

- **Landing page** (`/`): marketing entry point — premium hero, ecosystem modules, role-based CTAs (Players/Parents, Coaches, Trainers, Agents/Scouts)
- **Roster page** (`/roster`): grid of anonymized prospect cards with position badge, overall rating, measurables
- **Player Profile** (`/players/:id`): bio, anthropometrics, 8-metric skill radar chart, tabbed film room
- **Film Room**: video player with category tabs (highlights, full game, drills)
- **Admin section** (gated — admins only; `/admin/*` routes wrapped in `RequireAdmin`, redirect non-admins to `/login` or `/`):
  - `/admin` — control center with live counts (players, coaches, tournaments, roster entries, pending invites); shows a super-admin-only "Manage Admins" card
  - `/admin/coaches` — manage active coaches; two onboarding paths: send invite (token link) or create directly
  - `/admin/tournaments` — create/list tournaments
  - `/admin/tournaments/:id` — manage a tournament's roster (add/remove players, jersey/short sizes, status)
  - `/admin/users` — **super admin only**; promote/demote other users to/from admin (super admin cannot be demoted)
- **Coach invite accept** (`/invite/:token`): public page where an invited coach completes their profile
- **Auth** (passwordless magic link):
  - `/login` — single email field, neutral anti-enumeration message; requests a magic link
  - magic-link email — 15-min single-use token (sha256-hashed at rest), JIT user creation on first login
  - `/dashboard` — protected page (redirects to `/login` if unauthenticated), greets by email, logout
  - `/auth/me` returns `{ id, email, isAdmin, isSuperAdmin }`; Navbar is auth-aware (shows "Sign In" when logged out / non-admin, "Admin" link only for admins, "Dashboard" + "Sign Out" when logged in); logout clears the cached current-user query so role UI updates immediately
  - Session: HTTP-only, SameSite=Lax, 7-day cookie; `secure` in production; stored in Postgres `session` table
- 2 seeded mock prospects: "Flash" (SG, class 2027) and "Apex" (PG, class 2028)

### Deferred (Master Vision follow-ups)

Not yet built — full role-based auth/RBAC (Parent/Coach/Agent/Public gating beyond admin), branded gear e-commerce, smart opportunity matching, and PWA install. Admin access is now gated (admin role + derived super admin); broader non-admin role tiers remain future work.

## User preferences

_Populate as you build._

## Gotchas

- **Vite `host: true` is required** — `host: "0.0.0.0"` only binds IPv4; the workflow health checker uses `localhost` which resolves to IPv6 (`::1`) first on this system. The checker probe fails → workflow stays FAILED. Always use `host: true` (dual-stack) and `vite dev` as the dev script.
- **`createArtifact` template generates `host: "0.0.0.0"`** — fix it immediately in `vite.config.ts` after every new react-vite scaffold.
- `pnpm --filter @workspace/db run push` must be re-run after any schema change before starting the API server.
- **Adding a constraint to a populated table fails non-interactively** — `drizzle-kit push` shows a TTY truncate prompt that errors out in the agent shell. If existing rows already satisfy the constraint, add it via `psql "$DATABASE_URL" -c "ALTER TABLE ..."` directly, then re-run `push` (it reports "No changes detected").
- API server runs on port 8080, proxied at `/api`. Do not call it directly; use `localhost:80/api/...` in curl tests.
- **`connect-pg-simple`'s `createTableIfMissing` does NOT work under esbuild bundling** — it reads a bundled `table.sql` via `__dirname` that no longer resolves once the server is bundled, so the session table is silently never created and `req.session.save` fails. We create the `session` table explicitly with idempotent DDL in `ensureSessionTable()` (called at startup before `app.listen`).
- **Magic-link email needs the Resend connector** in production — `lib/mailer.ts` falls back to logging the link (dev only) when Resend is not connected. Connect Resend via the integrations panel to send real emails.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
