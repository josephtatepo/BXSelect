---
name: Verified-correct feature reported broken only on the live/published site
description: When a merged, code-verified feature "doesn't work" on the published site, suspect a stale deploy or cached client, not the code.
---

When a user reports a feature that is **merged and verifiable-correct in the served dev assets** "isn't working" specifically on the **published/live site** (not the dev preview), the cause is almost always environmental, not the code:

- The live deployment predates the feature (it was merged but never re-published), OR
- The client is serving a stale build (browser HTTP cache, or an installed PWA / old service worker).

**Why:** content-hashed Vite assets bust themselves, but `index.html` and service-worker-controlled clients can pin a returning visitor to an old bundle indefinitely. This presents identically to a "broken feature."

**How to apply:** First confirm the code is correct by inspecting *served* assets (curl) + typecheck — don't trust screenshots (see preview-css-screenshot-limitation.md). Then the fix is to **re-publish**, not to rewrite code. For PWAs, make the service worker purge all `caches.keys()` on `activate` (plus `skipWaiting()` + `clients.claim()`) so returning/installed users can't be stuck on a stale build. The bxs `public/sw.js` is intentionally non-caching (network pass-through) for exactly this reason.