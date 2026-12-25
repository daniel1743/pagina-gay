# R2_5 Stage B4 — Safe ranking, history and polling (local report)

- Agent: `SPECCY_CLEANER`
- Phase: `R2_5` · Stage: `STAGE_B_CALLER_MIGRATION` · Step: `B4`
- Mode: `AUTHORIZED_LOCAL_ONLY_IMPLEMENTATION_AND_QA`
- Production: **not mutated** · **not deployed** · no rollback
- Stage C: **not executed** · raw read retirement: **not executed**
- No commit, no push.

## 1. Result

`R2_5_STAGE_B_CALLER_MIGRATION_CANDIDATE_V1` is **FROZEN_LOCAL** with every gate
passing:

| Gate | Evidence | Result |
| --- | --- | --- |
| Ranking parity (8 cases) | `R2_5_STAGE_B4_RANKING_PARITY.json` | `PARITY_PASS` |
| Historical author QA | `R2_5_STAGE_B4_HISTORICAL_AUTHOR_IMPLEMENTATION.md` + tests | PASS |
| Safe polling QA | `R2_5_STAGE_B4_SAFE_POLLING_IMPLEMENTATION.md` + tests | PASS |
| Raw dependency scan | `R2_5_STAGE_B4_RAW_DEPENDENCY_SCAN_AFTER.json` | `RAW_DEPENDENCY_SCAN_PASS` |
| Local E2E | `R2_5_STAGE_B4_LOCAL_E2E_RESULTS.json` | 6/6 PASS |
| Tests | `R2_5_STAGE_B4_TEST_RESULTS.json` | 90/90 PASS |
| Build | `R2_5_STAGE_B4_BUILD_RESULT.json` | PASS (exit 0) |
| Negative controls | `R2_5_STAGE_B4_NEGATIVE_CONTROLS.json` | 7/7 PASS |

Aggregate candidate hash: `bead985ff1f040c29cf36c37e21063862242224ce90e14d68d074a366e66ddc2`
(sha256 over the sorted `path\0sha256\n` manifest of `candidate_files`).

## 2. Top Participants — exact ranking preserved

`R2_5_STAGE_B4_SAFE_TOP_PARTICIPANTS_LOCAL.sql` computes the ranking entirely
server-side:

- viewer is `auth.uid()`; a `viewer_id` argument that does not match it returns
  zero rows; unauthenticated callers get zero rows;
- inclusion requires `is_online = true`, `last_seen_at >= now() - interval '2
  minutes'`, `profile_visible = true`, `is_guest = false`;
- messages are counted in the 30-minute window, non-deleted, scoped to the room;
- order is `messages_count DESC, lower(username) ASC, id ASC`;
- bilateral blocks are applied as an owner-approved privacy filter;
- output is `id, username, avatar_url, city, messages_count, activity_score,
  presence_state` — no raw column leaves the database;
- `SECURITY DEFINER`, pinned `search_path`, `REVOKE` from `PUBLIC, anon`,
  `GRANT` to `authenticated, service_role`.

Parity was measured against a faithful JavaScript port of the retired browser
algorithm on a throwaway PostgreSQL 17.11 cluster (port 55432, temp dir removed,
production untouched). The 2-minute boundary is covered twice: the top-6 case and
a full-list case (`result_limit` 20) where `119 s` and exactly `120 s` are
included and `121 s` is excluded. In the top-6 case the zero-message `120 s`
fixture is cut by the ranking itself, which is why the dedicated full-list case
exists.

One documented, intentional divergence: the legacy client ranking had no block
filter; the safe RPC excludes blocked users in both directions. Cases 2 and 3
recompute the reference ranking with the blocked user removed before slicing, so
ordering of the remaining participants is still byte-identical.

## 3. Historical author

Messages keep `messages.author_id` and their content untouched; there is no
snapshot column and no backfill. Visibility is resolved at render time through
`r25_safe_profile_read`:

- visible profile → current display name and avatar;
- hidden, blocked (either direction), inactive, unknown, unauthenticated or RPC
  failure → `Usuario no disponible`, avatar `null`, `authorAvailable: false`,
  and **no presence lookup**;
- `id` is preserved from the stored author id so message identity survives.

Details: `R2_5_STAGE_B4_HISTORICAL_AUTHOR_IMPLEMENTATION.md`.

## 4. Realtime replacement

Raw `room_presence` Realtime is gone from the browser sources. Top Participants,
room users, the active-user counter and the self profile use the shared
`subscribeSafePolling` registry at a 30-second cadence, one timer per key, no
overlapping ticks, fail-closed errors and last-unsubscribe cleanup. R7 owns the
certified realtime replacement.

Details: `R2_5_STAGE_B4_SAFE_POLLING_IMPLEMENTATION.md`.

## 5. Caller migration

All supported cross-user callers are migrated. The scan found **8 direct raw
references, all self-only**: three `profiles` accesses behind
`assertSelfProfileAccess` (`profile_getOwn`) and five `room_presence` writes
scoped to the caller's own `actor.id`. Cross-user raw references: **0**. Raw
Realtime subscriptions: **0**.

Details: `R2_5_STAGE_B4_REMAINING_CALLER_MIGRATION.md`.

## 6. Backend delta

Only the expected additions are referenced:

- new: `r25_safe_profile_list`, `r25_safe_top_participants`
- already in production: `r25_safe_profile_read`, `r25_safe_presence_read`
- unexpected new RPCs: none

No DDL, DML or RPC was executed against production.

## 7. Explicitly not done

Production DDL/DML/RPC creation, production deploy, Stage C, raw read retirement,
Stage A rollback, commit, push, R3, R7 implementation, unrelated product changes.
The following states are **not** emitted: `R2_5_STAGE_B_DEPLOYED`,
`R2_5_STAGE_B_RUNTIME_PASS`, `READY_FOR_R2_5_STAGE_C_PREPARATION`,
`R2_5_APPLIED`, `R2_5_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY`,
`PRODUCTION_READY`.

## 8. Emitted states

- `R2_5_STAGE_B_REMAINING_CALLERS_MIGRATED_LOCAL`
- `R2_5_STAGE_B_RAW_CALLER_DEPENDENCY_RESOLVED`
- `R2_5_STAGE_B_LOCAL_QA_PASS`
- `READY_FOR_R2_5_STAGE_B2A_BACKEND_EXECUTABLE_PREPARATION`
