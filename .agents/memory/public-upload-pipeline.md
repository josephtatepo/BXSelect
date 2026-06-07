---
name: Public upload pipeline security
description: When user uploads are served from a first-party public path, validate type/size server-side and prevent content sniffing.
---

# Public upload pipeline must be hardened server-side

When uploaded files are served publicly from a first-party origin path (e.g. an
object-storage download route mounted under the same domain as the app), the
presigned-URL request endpoint and the download endpoint together form a public
file-hosting surface.

**Rule:** enforce an allowlist of content types and a max size **on the server**
(the upload-URL request handler), independent of any client-side checks, and set
`X-Content-Type-Options: nosniff` on download responses.

**Why:** the storage skill's template leaves the upload endpoint accepting any
`contentType`/`size` and serves the stored `Content-Type` verbatim. Without
server-side restriction, an authenticated user can upload active HTML/JS and have
it served under the first-party origin → stored-XSS / abuse. Client-only checks
(file input `accept`, JS size guard) are trivially bypassed.

**How to apply:** any time you wire object storage with a publicly-served GET
route (uncommented ACL / no auth on the download path), add the type allowlist +
size cap in the request-url handler and `nosniff` on the download. Add API tests:
unauth upload-url = 401, authed non-image = 400, oversized = 400, public GET not
gated by 401/403. The GCS existence check can return 500 in the in-process test
harness (no live sidecar), so assert "not 401/403" for the public route rather
than an exact 404.
