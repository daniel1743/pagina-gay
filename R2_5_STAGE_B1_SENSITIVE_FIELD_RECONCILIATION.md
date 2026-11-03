# R2_5 Stage B1 — Sensitive field reconciliation

`last_seen_at` is replaced by derived state in the adapter. `in_private_with` is never returned. `comuna` is not read from presence. `city` remains optional only in the approved profile projection. The existing list/discovery callers still require a safe server-side list/search contract before wiring can be certified.
