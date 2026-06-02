---
name: Vite host binding for workflow health check
description: react-vite artifacts must use host:true in vite.config.ts or the workflow health checker never marks them RUNNING.
---

## The Rule

In any `react-vite` artifact's `vite.config.ts`, set:

```ts
server: {
  host: true,   // NOT "0.0.0.0"
  ...
}
```

And use `vite dev` as the dev script (no `--host 0.0.0.0` CLI arg).

**Why:** `localhost` on this system resolves to IPv6 (`::1`) first. `host: "0.0.0.0"` only binds IPv4, so the workflow health checker's TCP probe to `::1:<port>` returns "Connection refused" and the workflow is never marked RUNNING — even though Vite is running and serving correctly on IPv4. `host: true` enables dual-stack (IPv4 + IPv6) binding, so the health check succeeds.

**How to apply:** Any time you create or modify a `react-vite` artifact scaffold, ensure `host: true` in both `server` and `preview` blocks. The `createArtifact` template generates `host: "0.0.0.0"` which is wrong — always fix it immediately after scaffolding.

**Also:** Remove `--host 0.0.0.0` from the dev/serve npm scripts to match the working mockup-sandbox pattern (`vite dev`).

**Confirmed broken pattern:**
```ts
server: { host: "0.0.0.0" }  // ← breaks health check
```
dev script: `vite --config vite.config.ts --host 0.0.0.0`  // ← same problem

**Confirmed working pattern:**
```ts
server: { host: true }
```
dev script: `vite dev`
