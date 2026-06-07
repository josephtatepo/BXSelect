---
name: Verifying auth-gated pages in the preview browser
description: How (and why you currently CANNOT) log the screenshot browser into the magic-link app to see gated pages
---

**Current limitation (important):** the session cookie is configured `secure: true` +
`sameSite: "none"` + Partitioned (CHIPS) in `api-server/src/lib/session.ts` so it survives
Replit's cross-origin iframe. The `screenshot` tool drives the browser over **http
`localhost:80`**, and browsers refuse to store a `Secure` cookie over plain http. So driving
the screenshot browser through `/api/auth/callback?token=…` consumes the token (sets
`used_at`) but the session cookie is never stored — the next screenshot is still anonymous
and gated content (skill matrix, film room, dashboard) stays 401/403/locked.

Consequences:
- You cannot visually screenshot auth-gated UI through the normal preview/screenshot path
  while the cookie is `secure`-only.
- For gated **frontend** changes (e.g. the SkillMatrix EN/FR toggle + legend, which live
  inside the metrics-success branch), verify via `pnpm --filter @workspace/bxs run typecheck`
  + architect code review, and state plainly that the gated view couldn't be screenshotted.
- To actually render a gated component visually, seed a QueryClient cache in the
  mockup-sandbox so the data hook resolves without a network/auth call.

**Why:** a previous fix switched the cookie to `secure`/`sameSite=none` for the cross-site
iframe; the older "mint a token → hit callback → cookie set in screenshot browser" recipe
silently stopped working because http localhost can't hold a Secure cookie.

**How to apply:** don't burn time re-trying the callback-login trick for screenshots. Either
seed the query cache in a sandbox mockup, or rely on typecheck + code review and disclose the
screenshot gap.
