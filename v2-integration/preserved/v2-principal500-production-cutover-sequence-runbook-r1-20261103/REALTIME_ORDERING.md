# REALTIME ORDERING

**Gate:** `V2_PRINCIPAL500_PRODUCTION_CUTOVER_SEQUENCE_RUNBOOK_R1`
**Question:** must Realtime be active `BEFORE_IMPORT`, `AFTER_IMPORT`, or
`BEFORE_APP_DEPLOY` for the Principal500 historical import?

## 1. Direct answer

```text
REALTIME_REQUIRED_BEFORE_IMPORT    = NO
REALTIME_REQUIRED_AFTER_IMPORT     = NO
REALTIME_REQUIRED_BEFORE_APP_DEPLOY = YES
DEADLINE                           = BEFORE_APPLICATION_SMOKE / BEFORE_V2_DEPLOY
```

Realtime is a **consumer** dependency, not an import dependency. The import
writes rows through PostgREST. Realtime does not create, validate, or count
those rows. A missing publication cannot block RUN1, and an active publication
does not make RUN1 valid.

## 2. Why it is not a predecessor of the import

- Historical rows are read by the application with a normal query; Realtime
  does not replay history.
- `postgres_changes` delivers changes after subscription; it does not backfill
  the 500 imported rows.
- The import writes with `POST`/`PATCH` to `public.messages` and
  `public.import_ledger`; it never subscribes, publishes, or alters a
  publication.
- The Production executor has no Realtime client and no publication operation.
- `public.messages` membership in `supabase_realtime` changes event delivery,
  not row acceptance.

Therefore:

```text
IMPORT -> REALTIME = NO_DATA_DEPENDENCY
REALTIME -> IMPORT = NO_DATA_DEPENDENCY
```

## 3. Why it is a predecessor of app deploy

The product contract for the Principal room uses `postgres_changes` on
`public.messages` with `INSERT` and `UPDATE`, filtered by room. The existing
candidate cites `src/services/supabaseChatService.js:295-331` as the consumer.

For the application to observe new Principal messages live:

```text
1. `supabase_realtime` publication must exist.
2. It must not be `FOR ALL TABLES`.
3. `public.messages` must be a member.
4. RLS and grants from P04 must be in place.
5. The filtered subscription `room_id=eq.principal` must be accepted.
```

Items 1–4 are the Production candidate and verifier in
`v2-production-rls-grants-realtime-candidate-prep-r1-20261103/`. Item 5 is
certified in QA (`rtrecert-20261103-fdbc94`) and must be verified again in
Production after the candidate is applied.

## 4. Exact position in the sequence

The runbook's step order is:

```text
PRECONDITIONS -> SCHEMA -> SECURITY -> REALTIME -> PRINCIPAL ROOM
  -> IMPORT PRECHECK -> RUN1 -> VERIFIER -> RUN2 -> FINAL VERIFIER
  -> APPLICATION SMOKE
```

The `REALTIME` slot is after `SECURITY` because the publication candidate
requires P04 (messages RLS + `messages_select_public` + authenticated SELECT).

Two compliant executions exist:

| Execution | When the publication SQL runs | Ordering status | Trade-off |
|---|---|---|---|
| A. Listed slot | After SECURITY, before IMPORT PRECHECK | Compliant; no import edge | Publication is active during RUN1/RUN2, so up to 500 INSERT events and updates can be emitted to any existing subscriber |
| B. Deferred | After FINAL VERIFIER, before APPLICATION SMOKE | Compliant; no import edge | No historical import event fan-out; publication is active for the first live message |

**Preferred for fail-closed cutover:** execution B, unless the Owner explicitly
wants the listed slot. Both satisfy the only hard constraint:

```text
REALTIME_AFTER_SECURITY = YES
REALTIME_BEFORE_APP_DEPLOY = YES
```

Do not move Realtime before SECURITY. The publication candidate aborts if
`messages` RLS, `messages_select_public`, or authenticated SELECT is missing.

## 5. Production candidate exact behaviour

`PRODUCTION_REALTIME_PUBLICATION_CANDIDATE.sql`
(`f61bf88aeec55758b56c21ca1d9b06015d995eed3da45bf9b3bd900896f8fe2a`):

- target: `public.messages` only;
- aborts if `supabase_realtime` is missing;
- aborts if `supabase_realtime` is `FOR ALL TABLES`;
- aborts if `messages` RLS, `messages_select_public`, or authenticated SELECT is
  missing;
- no-op if `messages` is already a member;
- one transaction; postflight verifies membership before commit;
- does not add `message_reactions`, `blocks`, `notifications`,
  `room_presence`, private-chat tables, or any V2.1 table.

`PRODUCTION_REALTIME_PUBLICATION_VERIFIER_READONLY.sql`
(`31c899290529f0cabaf49ac7ec70b46a1b5e878169f48bc4b341e6769d071265`) checks
publication existence, not-`FOR ALL TABLES`, `messages` membership, RLS,
policy, authenticated grant, anon grant revoked, replica identity (INFO), and
deferred-table status (INFO).

Production state: **not executed**. Both are `READY_NOT_EXECUTED`.

## 6. QA evidence state: certified

The realtime QA repair package was reconciled by its writer during this gate and
now certifies the authenticated filtered contract.

| Evidence | Value |
|---|---|
| `STATUS.json` verdict | `MESSAGES_REALTIME_QA_DELIVERY_CERTIFIED` |
| Certified run | `rtrecert-20261103-fdbc94` |
| Filter | `postgres_changes` with `room_id=eq.principal`, channel suffix `room_id=eq.principal` |
| Assertions | 35 total, 0 failed, `fatal: null` |
| Subscriber | `authenticated` |
| INSERT | PASS, event received |
| UPDATE | PASS, event received |
| Combined INSERT+UPDATE | PASS |
| Reconnect | PASS, event received |
| Async system errors | 0 |
| Duplicates | 0 |
| Cleanup | PASS; 2 synthetic messages and 2 users deleted; 0 remaining |
| Principal500 protection | 500 rows / 33 replies / 0 duplicates before and after |
| `SHA256SUMS.txt` | 30/30 entries verify `OK` |

Anonymous filtered subscriptions are rejected, but this is recorded as
`ANON_FILTERED_SUBSCRIPTION_REJECTED`, `blocking: false`. The product contract
uses an authenticated subscriber; the anonymous path is outside it.

```text
REALTIME_QA_CERTIFIED      = YES
REALTIME_QA_CERTIFIED_RUN  = rtrecert-20261103-fdbc94
REALTIME_QA_EVIDENCE       = RECONCILED
```

This certifies the **QA** contract. It does not execute or certify the
**Production** publication. Production remains `READY_NOT_EXECUTED` and must be
verified with an authenticated subscriber after the publication candidate is
applied.

## 7. Ordering matrix

| Item | Before import? | After import? | Before app deploy? |
|---|---|---|---|
| `supabase_realtime` exists | Not required | Not required | **Required** |
| `public.messages` is a member | Not required | Not required | **Required** |
| `messages` RLS + grants | Import contract requires security certification separately | — | **Required** |
| Filtered `room_id=eq.principal` accepted | Not required | Not required | **Required** |
| Historical 500 rows visible via query | **Required** after import (query path) | — | **Required** |
| Live INSERT/UPDATE delivery | Not applicable | Not applicable | **Required** |

## 8. Relation to PUBLIC_SWITCH

Realtime being active does not authorize deploy. The release chain remains:

```text
APPLICATION_SMOKE -> V2 deploy -> DNS -> public traffic
```

Every arrow requires a separate authorization. `PUBLIC_SWITCH IS NOT PART OF
PRINCIPAL500 IMPORT`.

## 9. Failure classification

| Failure | Import | App deploy |
|---|---|---|
| Publication missing | No effect | STOP |
| Publication `FOR ALL TABLES` | No effect | STOP |
| `messages` not a member | No effect | STOP |
| RLS/grant prerequisite missing | Import security dependency already blocks | STOP |
| Filtered subscription rejected | No effect | STOP |
| QA evidence hash mismatch | No effect | Resolved: package reconciled and certified |

## 10. Conclusion

```text
REALTIME_ORDERING = AFTER_SECURITY_AND_BEFORE_APP_DEPLOY
REALTIME_REQUIRED_BEFORE_IMPORT = NO
REALTIME_REQUIRED_AFTER_IMPORT = NO
REALTIME_REQUIRED_BEFORE_APP_DEPLOY = YES
PREFERRED_PUBLICATION_SLOT = AFTER_FINAL_VERIFIER, BEFORE_APPLICATION_SMOKE
ALTERNATE_ALLOWED_SLOT = LISTED REALTIME STEP AFTER SECURITY
PRODUCTION_CANDIDATE_EXECUTED = NO
QA_FILTERED_CONTRACT = CERTIFIED (rtrecert-20261103-fdbc94)
```
