---
name: Pino request-URL token redaction
description: Secret tokens passed as URL path params get persisted to logs by the pino-http req serializer unless explicitly redacted.
---

The api-server's `pino-http` request serializer logs the request path
(`req.url` minus the query string). Any secret that travels as a **path
parameter** — e.g. a coach-invitation accept token at
`/coach-invitations/:token` — therefore lands in plaintext logs. These tokens
are credentials (they authorize profile/account creation), so this is a real
leak.

**Rule:** when a route embeds a secret/token in its path, redact it in the pino
serializer before returning the `url` field, e.g.
`path.replace(/\/coach-invitations\/[^/]+/, "/coach-invitations/[redacted]")`.

**Why:** logs are persisted and may be shipped/retained; a bearer-style token in
a log line is equivalent to leaking the credential.

**How to apply:** audit the req serializer whenever you add a route with a
secret path param. Prefer redaction over moving the token to a query string
(query strings are already stripped but are also commonly logged elsewhere; a
header or POST body is the most defensible transport for true secrets).
