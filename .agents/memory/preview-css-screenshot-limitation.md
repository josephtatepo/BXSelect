---
name: Preview screenshot can't verify theme-class CSS
description: The app-preview screenshot tool renders a stale stylesheet and cannot reflect runtime theme-class CSS changes; verify via curl instead.
---

The `screenshot` (app_preview) tool in this environment renders a **stale stylesheet** for the bxs Vite app and does not reflect CSS changes that depend on a runtime class toggle (e.g. `:root.light` light-mode tokens). Even an unlayered `:root { --background: ... !important }` appended to `index.css` did not change the rendered page, and a statically hardcoded `<html class="light">` (confirmed present via curl of the served HTML) did not apply either — across multiple workflow restarts.

**Why:** the browser the screenshot tool drives serves an out-of-date injected `<style>`/document; `curl` bypasses that path. In-place edits to an *already-matching* selector (e.g. changing `:root, .dark`'s value) sometimes do show up, which misleads you into thinking the pipeline is live.

**How to apply:** to verify CSS/theme correctness, `curl -s "localhost:80/src/index.css?direct"` and inspect the compiled rules (check selector layering and order) rather than trusting the screenshot. To verify a toggled theme visually you'd need to drive a real browser click, which the screenshot tool can't do. Don't burn time trying to screenshot toggled theme state — confirm via served-asset inspection + typecheck and trust standard CSS cascade.
