---
name: Audit / event log table design
description: How to design accountability/audit tables so records survive related-row deletion
---

# Audit / event log table design

When adding an audit or event-log table that references actors/targets (e.g. admin
grant/revoke history), store **snapshot copies** of the human-readable identifiers
(e.g. `actor_email`, `target_email`) alongside the FK ids.

**Why:** FKs to `users` here are `ON DELETE SET NULL` (mirrors the `players.created_by`
convention). If a referenced user is later deleted, the FK id becomes NULL — without
the email snapshot the audit record becomes useless ("someone granted admin to
someone"). The snapshot keeps the record meaningful forever.

**How to apply:** audit/event rows = FK id (nullable, set-null) + denormalized
snapshot of the field a human needs to read it back. Only write a row when the
tracked thing actually changed (e.g. admin grant/revoke writes nothing on a
role-only edit or a no-op), so the history reflects real transitions, not every PATCH.
