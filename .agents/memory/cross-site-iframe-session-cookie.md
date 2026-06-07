---
name: Cross-site iframe session cookie
description: Why auth session cookies must be SameSite=None;Secure;Partitioned to survive the Replit preview iframe (and embedded contexts).
---

# Session cookie must be cross-site for the Replit preview iframe

Auth/session cookies set with `SameSite=Lax` (the common default) appear to work
right after login but the user is "logged out" on reload or when returning to the
tab in the Replit workspace **preview pane**.

**Why:** the preview pane embeds the app in a *cross-site iframe* (app domain
inside `replit.com`). Browsers do NOT send `SameSite=Lax`/`Strict` cookies on
requests originating from a cross-site iframe, and Chrome blocks third-party
cookies by default. So `GET /auth/me` (and every other request) goes out with no
cookie → 401 → looks logged out, even though the session row is still valid in the
store.

**How to apply:** for any cookie-based auth that must work in the preview iframe
(or any embedded context), set the session cookie to:
- `sameSite: "none"`
- `secure: true` — **always**, not just in prod. The Replit proxy terminates
  HTTPS in BOTH dev preview and production, and `app.set("trust proxy", 1)` lets
  express-session see it via `X-Forwarded-Proto`. `SameSite=None` is invalid
  without `Secure`.
- `partitioned: true` (CHIPS) so the cookie survives Chrome's third-party-cookie
  blocking while embedded. Supported by `cookie` ≥0.6 / express-session's cookie
  serializer (verified on cookie 0.7.2, @types/express-session 1.19).

**Gotchas when verifying:**
- `curl localhost:80/...` over plain HTTP shows **no Set-Cookie** with `secure:true`
  because express-session withholds secure cookies on a non-HTTPS-detected
  connection. Add `-H "X-Forwarded-Proto: https"` to simulate the proxy and see the
  real `Set-Cookie: ...; Secure; Partitioned; SameSite=None`.
- A direct plain-`http://localhost` run (no HTTPS, no proxy) will not set the
  cookie at all — fine here because the app only ever runs behind the Replit proxy.

**Tradeoff:** `SameSite=None` removes the browser's baseline CSRF protection for
authenticated cross-site requests. If this matters, add app-level CSRF defense
(double-submit token or synchronizer token) + Origin/Referer checks on
state-changing routes. Not added here — flagged as follow-up.
