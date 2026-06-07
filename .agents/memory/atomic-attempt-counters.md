---
name: Atomic attempt counters for code/OTP burn
description: Why brute-force attempt counters and single-use claims on auth codes must be atomic SQL, not read-modify-write.
---

# Atomic attempt counters for one-time codes

A per-code attempt cap (e.g. burn an emailed 6-digit code after N wrong guesses)
must be enforced with a single atomic SQL statement, never read-modify-write in
app code.

**Why:** read row → check `attempts >= MAX` in JS → `set attempts = attempts + 1`
loses updates under concurrent requests. Parallel wrong guesses can each read the
same low count and overwrite each other, so an attacker fires many guesses that
collectively count as one. That defeats the cap, which is the binding brute-force
constraint (rate limiters are only a fallback).

**How to apply:**
- Increment in the DB: `set({ attempts: sql\`attempts + 1\`, usedAt: sql\`CASE WHEN attempts + 1 >= MAX THEN now ELSE used_at END\` })` guarded by `id = ? AND used_at IS NULL AND expires_at > now`. Burns the row in the same statement that crosses the threshold.
- Success path is a conditional claim: `update ... set used_at = now where id = ? AND used_at IS NULL AND expires_at > now AND attempts < MAX returning *`. If nothing is returned, the row was already burned/used/expired → return the generic error. This makes single-use + attempt-cap one race-free operation.
- Keep the response generic (anti-enumeration) on every failure branch.
