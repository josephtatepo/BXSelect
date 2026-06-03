---
name: admin gating scope
description: When introducing a gated admin role, which backend routes must be protected (not just /admin/*)
---

# Gating a role means gating all of its operational endpoints

When you make admin a gated role in BXSelect, gating only the `/admin/*` routes is
insufficient. The admin UI sections (`/admin/coaches`, `/admin/tournaments`) drive
their work through resource routes that live *outside* `/admin/*` — `/coaches`,
`/coach-invitations`, `/tournaments`, and tournament roster routes. If those stay
unauthenticated, the admin capability is still fully reachable by direct API calls
(broken access control), defeating the point of the gate.

**Why:** A code review caught that frontend route guards + `/admin/*` middleware
looked complete, but the actual mutation/list endpoints powering the admin pages
were still open. Frontend guards are cosmetic; the server is the real boundary.

**How to apply:** When gating any role, enumerate every endpoint the role's UI
calls and protect them server-side. Keep genuinely public flows open — here the
public coach invite-accept endpoints (`GET /coach-invitations/:token`,
`POST /coach-invitations/:token/accept`) and public player reads must stay
unauthenticated. Reflect the auth requirement (401/403) in the OpenAPI spec so the
contract stays honest, then regenerate.

The super admin is derived from a fixed email constant (always admin, never
demotable), not a stored flag — so promote/demote logic must special-case it.
