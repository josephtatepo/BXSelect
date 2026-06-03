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
404. BXSelect currently uses (a) for metrics/film via 403 + a locked panel; the
profile shell (bio, anthropometrics) stays public. If product wants a teaser,
that's a frontend change on top of the existing 403 contract.
