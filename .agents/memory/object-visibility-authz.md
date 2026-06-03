---
name: Object-level visibility & authz on player endpoints
description: How non-active player records are hidden and how object-level authz must bind parent+child IDs in the BXSelect API.
---

# Object-level visibility & authz (BXSelect player API)

## Rule 1 — list-filtering is not detail-filtering
Filtering a *collection* endpoint (e.g. `GET /players` → active only) does NOT protect the
*detail* endpoints. Each `GET /players/:id`, `/:id/metrics`, `/:id/media` must independently
enforce visibility, or anyone who guesses an id reads pending/inactive profiles.

**How to apply:** non-active records use optional auth (`attachUser` populates `req.currentUser`
without rejecting) and return **404** (not 403 — don't reveal existence) unless the requester is
the owner (`created_by === user.id`) or an admin.

## Rule 2 — nested-resource mutations must bind parent + child id
`DELETE /players/:id/media/:mediaId` originally looked up/deleted media by `mediaId` alone, so an
owner of player A could delete player B's media (IDOR). Always filter by BOTH ids:
`and(eq(media.id, mediaId), eq(media.playerId, id))` for the existence check AND the delete.

**Why:** ownership was checked on the parent (`:id`) but the child query ignored it, breaking the
binding between the authorized parent and the actual object mutated.

**How to apply:** any nested `/:parent/:child` write — verify the child belongs to the parent in
the same query, return 404 on mismatch.
