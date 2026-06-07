---
name: Verifying auth-gated pages in the preview browser
description: How to log the preview/screenshot browser into a magic-link (passwordless) app to screenshot gated pages
---

To visually verify an auth-gated page (Dashboard, Admin*) in the Replit preview/screenshot
browser for the passwordless magic-link app:

1. Mint a token directly in Postgres (the email step is not needed):
   - raw = `openssl rand -hex 32`; hash = sha256 hex of raw (`hashToken` in auth.ts).
   - Ensure a `users` row exists for the target email (super admin email is the easiest —
     it is always admin). Insert into `login_tokens (user_id, token_hash, expires_at)` with
     `expires_at = now() + interval '15 minutes'`.
2. Drive the **screenshot tool** (app_preview, dir `bxs`) to the callback path:
   `/api/auth/callback?token=<raw>`. Hitting it through the proxy sets the HTTP-only session
   cookie in the screenshot browser, then redirects to the dashboard.
3. Subsequent screenshots of `/dashboard`, `/admin`, etc. are now authenticated.

**Why:** the preview proxy uses mTLS and the cookie is HTTP-only; you can't set it from curl
and reuse it in the browser. Navigating the screenshot browser through the real callback is the
only reliable way to authenticate that browser session.

**How to apply:** to verify owner-only UI (e.g. "My Prospects" cards), the signed-in user must
*own* a player (`players.created_by = user.id`). If they own none, insert a temporary `pending`
player owned by that user, screenshot, then delete it. `UID` is a readonly bash var — name your
shell variable something else (e.g. `USERID`).
