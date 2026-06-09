---
name: Role-tiered content gating
description: Gating scouting content (skill matrix, film) behind member roles changes the public/anonymous experience — a product tradeoff, not just authz.
---

# Role-tiered content gating

When premium content (skill matrix metrics, film room media) is gated behind
scout roles (coach/trainer/agent) + owner + admin, **anonymous and parent-tier
visitors now see "locked / upgrade" panels** where they previously saw full data.

**Why:** Privacy-first tiering is the product intent, but it silently changes the
public landing/demo experience. The first reaction to "the profile page looks
empty for logged-out users" is usually a bug report, not a feature.

**How to apply:** Whenever you add or tighten a content gate, decide explicitly
whether anonymous users get (a) a locked CTA, (b) a teaser/preview, or (c) a hard
404. BXSelect now uses (b): the metrics/media GET endpoints no longer 403 for
non-scouts — they return a `preview:true` payload instead (metrics quantized to a
coarse silhouette server-side; media exposes only `total`, never clip urls/thumbs).
The client blurs the radar / shows a count behind an upgrade CTA. **Key principle:
a "blurred preview" must be blurred at the API boundary, not just in CSS** — never
ship the real values and rely on a client-side blur, or DevTools/network tab reveal
them. The profile shell (bio, anthropometrics) stays public.
