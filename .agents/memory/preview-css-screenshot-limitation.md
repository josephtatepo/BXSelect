---
name: Preview screenshot can't verify theme-class CSS
description: The app-preview screenshot tool renders a stale stylesheet and cannot reflect runtime theme-class CSS changes; verify via curl instead.
---

The `screenshot` (app_preview) tool in this environment renders a **stale stylesheet** for the bxs Vite app and does not reflect CSS changes that depend on a runtime class toggle (e.g. `:root.light` light-mode tokens). Even an unlayered `:root { --background: ... !important }` appended to `index.css` did not change the rendered page, and a statically hardcoded `<html class="light">` (confirmed present via curl of the served HTML) did not apply either — across multiple workflow restarts.

**Why:** the browser the screenshot tool drives serves an out-of-date injected `<style>`/document; `curl` bypasses that path. In-place edits to an *already-matching* selector (e.g. changing `:root, .dark`'s value) sometimes do show up, which misleads you into thinking the pipeline is live.

**How to apply:** to verify CSS/theme correctness, `curl -s "localhost:80/src/index.css?direct"` and inspect the compiled rules (check selector layering and order) rather than trusting the screenshot. To verify a toggled theme visually you'd need to drive a real browser click, which the screenshot tool can't do. Don't burn time trying to screenshot toggled theme state — confirm via served-asset inspection + typecheck and trust standard CSS cascade.

**The `external_url` screenshot is ALSO stale**, not just `app_preview`. Forcing `html.light` as the default (via the no-flash inline script) + restart still rendered dark in BOTH screenshot paths — yet the React-driven toggle icon correctly showed the "light" state (Moon). **Diagnostic signature:** if the JS-derived UI reflects the theme class (correct icon) but the colors don't switch, that's a stale cached stylesheet in the screenshot browser, NOT a CSS/cascade bug. Trust the served CSS.

**Dev-preview-only Tailwind CDN red herring:** the served dev HTML contains a Replit-injected `loadTailwind()` script that lazy-loads `@tailwindcss/browser` on a `replit-init-tailwind` beacon. It uses default Tailwind config (no custom `@theme`), so it can't generate this app's `bg-background`/`text-foreground` utilities and does NOT clobber theme tokens. Not present in production builds. Don't chase it.
