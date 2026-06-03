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
- `artifacts/bxs/src/pages/` — Landing, Roster, PlayerProfile, Admin*, CoachInviteAccept pages
- `artifacts/bxs/src/components/player/` — SkillMatrix radar + FilmRoom video
- `artifacts/bxs/src/index.css` — theme tokens (dark-only, electric orange primary)

## Architecture decisions

- **Privacy-first aliases**: players exposed to scouts as "Flash", "Apex" — no PII in public endpoints. Full profile gated behind auth (future).
- **Skill matrix as radar chart**: 8 basketball-specific metrics (not generic stats) rendered with Recharts RadarChart.
- **Film Room tabs**: highlights / full_game / drills categories, public CDN mp4 URLs for mock data.
- **Contract-first API**: OpenAPI spec → Orval codegen → typed React Query hooks. Never hand-write types duplicating the spec.
- **host: true in Vite config**: Required for the workflow health checker to detect the port via IPv6 (see Gotchas).

## Product

- **Landing page** (`/`): marketing entry point — premium hero, ecosystem modules, role-based CTAs (Players/Parents, Coaches, Trainers, Agents/Scouts)
- **Roster page** (`/roster`): grid of anonymized prospect cards with position badge, overall rating, measurables
- **Player Profile** (`/players/:id`): bio, anthropometrics, 8-metric skill radar chart, tabbed film room
- **Film Room**: video player with category tabs (highlights, full game, drills)
- **Admin section**:
  - `/admin` — control center with live counts (players, coaches, tournaments, roster entries, pending invites)
  - `/admin/coaches` — manage active coaches; two onboarding paths: send invite (token link) or create directly
  - `/admin/tournaments` — create/list tournaments
  - `/admin/tournaments/:id` — manage a tournament's roster (add/remove players, jersey/short sizes, status)
- **Coach invite accept** (`/invite/:token`): public page where an invited coach completes their profile
- 2 seeded mock prospects: "Flash" (SG, class 2027) and "Apex" (PG, class 2028)

### Deferred (Master Vision follow-ups)

Not yet built — full role-based auth/RBAC (Parent/Coach/Agent/Public gating), branded gear e-commerce, smart opportunity matching, and PWA install. Admin pages are currently unauthenticated.

## User preferences

_Populate as you build._

## Gotchas

- **Vite `host: true` is required** — `host: "0.0.0.0"` only binds IPv4; the workflow health checker uses `localhost` which resolves to IPv6 (`::1`) first on this system. The checker probe fails → workflow stays FAILED. Always use `host: true` (dual-stack) and `vite dev` as the dev script.
- **`createArtifact` template generates `host: "0.0.0.0"`** — fix it immediately in `vite.config.ts` after every new react-vite scaffold.
- `pnpm --filter @workspace/db run push` must be re-run after any schema change before starting the API server.
- **Adding a constraint to a populated table fails non-interactively** — `drizzle-kit push` shows a TTY truncate prompt that errors out in the agent shell. If existing rows already satisfy the constraint, add it via `psql "$DATABASE_URL" -c "ALTER TABLE ..."` directly, then re-run `push` (it reports "No changes detected").
- API server runs on port 8080, proxied at `/api`. Do not call it directly; use `localhost:80/api/...` in curl tests.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
