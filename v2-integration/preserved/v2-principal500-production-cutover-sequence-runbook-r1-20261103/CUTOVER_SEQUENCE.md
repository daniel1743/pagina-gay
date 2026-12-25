# CUTOVER SEQUENCE

**Gate:** `V2_PRINCIPAL500_PRODUCTION_CUTOVER_SEQUENCE_RUNBOOK_R1`
**Mode:** offline preparation. This document does not authorize execution.

The sequence is fail-closed. Every step has a pass condition and a stop
condition. A step that is not explicitly authorized does not run. A failed
condition stops the sequence; it never triggers an automatic retry, a repair
write, or a rollback.

## 0. Ordered sequence

```text
PRECONDITIONS
  -> SCHEMA
  -> SECURITY
  -> REALTIME
  -> PRINCIPAL ROOM
  -> IMPORT PRECHECK
  -> PRINCIPAL500 IMPORT RUN1
  -> VERIFIER
  -> IDEMPOTENCE RUN2
  -> FINAL VERIFIER
  -> APPLICATION SMOKE
```

## 1. PRECONDITIONS

**Must pass before anything else.**

| # | Condition | Exact evidence / artifact | If not met |
|---|---|---|---|
| P-01 | Owner authorized a Production window for `PRINCIPAL500_CHAT_MESSAGES_ONLY` | Separate `OWNER_EXPLICIT_IMPORT_AUTHORIZATION`, status `AUTHORIZED`, batch equal to `--batch-id`, `credential_material: "NONE"` | STOP `PRODUCTION_AUTHORIZATION_*` |
| P-02 | Five technical dependencies are certified for `uvggszuvxdrdbaaedqyr` | `PRODUCTION_DEPENDENCIES.md` + `DEPENDENCY_CERTIFICATE_TEMPLATE.json` shape | STOP `PRODUCTION_DEPENDENCY_*` |
| P-03 | Frozen source hashes match | adapter `f536…918d`, chat `1ef4…2368`, OPIN empty `3751…b570`, plan `8a8a…5aa2` | STOP `SOURCE_HASH_MISMATCH` |
| P-04 | Catalog capture exists and is reconciled | `PRODUCTION_CATALOG_READONLY.sql` output + `CATALOG_EXPECTED_OUTPUT.md` | STOP `PRODUCTION_CATALOG_CAPTURED` not met |
| P-05 | Target is Production, never QA | `--target-ref` and `--confirm-target` both `uvggszuvxdrdbaaedqyr`; environment contains no QA ref | STOP `QA_TARGET_REJECTED` / `TARGET_REF_*` / `QA_REF_IN_ENVIRONMENT` |
| P-06 | Batch id matches `^principal500-prod-r1-\d{8}-\d{4}$` and is confirmed twice | `--batch-id` + `--confirm-batch` | STOP `BATCH_ID_INVALID` / `TARGET_CONFIRMATION_MISMATCH` |
| P-07 | Public switch is explicitly out of scope | This runbook + release ledger | STOP if anyone treats import as deploy authorization |

## 2. SCHEMA

**Must complete before SECURITY and before the import.**

| # | Unit | Existing artifact | Pass condition | Current state |
|---|---|---|---|---|
| S-01 | `rooms.is_public` | `M01_ROOMS_IS_PUBLIC_CANDIDATE.sql` + `M01_VERIFIER.sql` + `M01_ROLLBACK.sql` | `principal` exists and is active; exactly one active public room; all legacy rooms non-public; no room deleted or deactivated | `READY_NOT_EXECUTED` |
| S-02 | `messages` provenance compatibility | `M02_MESSAGES_COMPAT_CANDIDATE.sql` + `M02_VERIFIER.sql` + `M02_ROLLBACK.sql` | `legacy_source` and `historical_author` present; `username` preserved and populated; no backfill | `READY_NOT_EXECUTED` |
| S-03 | Remaining required `messages` columns | **No existing Production artifact adds them** | `legacy_message_id`, `import_batch`, `imported_at` present and compatible | **NAMED GAP** |
| S-04 | `public.import_ledger` | **No existing Production artifact creates it** | Table exists, is readable/writable by `service_role`, and supports the ledger upsert key | **NAMED GAP** |
| S-05 | Schema certification | `PRODUCTION_SCHEMA_CERTIFIED` + `MESSAGES_SCHEMA_COMPATIBLE` | Both statuses exactly as required | OPEN |

**Schema pass condition:**

```text
MESSAGES_SCHEMA_COMPATIBLE = COMPATIBLE
PRODUCTION_SCHEMA_CERTIFIED = CERTIFIED
SCHEMA_COLUMNS_REQUIRED = PASS (14/14)
IMPORT_LEDGER_READABLE = PASS
SCHEMA_IS_HISTORICAL_ABSENT = PASS
```

If S-03 or S-04 is unresolved, the sequence cannot reach RUN1. This is the
primary reason this runbook is `PARTIAL`.

## 3. SECURITY

**Must complete before the Principal room is declared operational.**

| # | Unit | Existing artifact | Pass condition |
|---|---|---|---|
| SEC-01 | RLS and grants | `PRODUCTION_RLS_GRANTS_CANDIDATE.sql` + `PRODUCTION_RLS_GRANTS_VERIFIER_READONLY.sql` + rollback | `messages` RLS enabled; `messages_select_public` and `messages_insert_author` present; `rooms_select_active`; `profiles_select_self_or_visible`; `authenticated` SELECT on messages; no permissive residual policies; no unintended grants |
| SEC-02 | Security certification | `PRODUCTION_RLS_GRANTS_CERTIFIED` | Exactly `CERTIFIED` |
| SEC-03 | Import-path safety | `PRODUCTION_CONTRACT.mjs` + `WRITE_BOUNDARY.md` | service-role path can write only `messages` and `import_ledger`; no write to auth, profiles, rooms, OPIN, photo, storage, reports, blocks |
| SEC-04 | No credential material | Dependency and authorization files | `credential_material: "NONE"`; no secret-like fields |

**Security pass condition:**

```text
PRODUCTION_RLS_GRANTS_CERTIFIED = CERTIFIED
RLS_MATCH = PASS
GRANTS_MATCH = PASS
NO_PERMISSIVE_RESIDUAL_POLICY = PASS
```

The import itself uses a service-role transport. RLS bypass for `service_role`
does **not** waive the contractual security certificate. A catalog or policy
mismatch is a blocker.

## 4. REALTIME

**This step may run before the import for window efficiency, but it is not a
precondition of the import.** It must be complete before `APPLICATION_SMOKE`
and before any V2 deploy.

| # | Unit | Existing artifact | Pass condition |
|---|---|---|---|
| RT-01 | Publication membership | `PRODUCTION_REALTIME_PUBLICATION_CANDIDATE.sql` + verifier + rollback | `supabase_realtime` exists, is not `FOR ALL TABLES`, and contains `public.messages` exactly once |
| RT-02 | No other table added | Same candidate | Only `public.messages` added; deferred tables remain out |
| RT-03 | Filtered product contract | Product contract: `postgres_changes` INSERT+UPDATE filtered by `room_id=eq.principal` | Filtered subscription accepted and delivery observed |
| RT-04 | Realtime certification | QA package `STATUS.json` | `MESSAGES_REALTIME_QA_DELIVERY_CERTIFIED`; run `rtrecert-20261103-fdbc94`; 35/35; authenticated subscriber |

**Current QA evidence (reconciled):**

```text
STATUS.json             = MESSAGES_REALTIME_QA_DELIVERY_CERTIFIED
run_id                  = rtrecert-20261103-fdbc94
filter_mode             = room
channel_suffix          = room_id=eq.principal
assertions              = 35
failed                  = 0
fatal                   = null
subscriber_role         = authenticated
INSERT / UPDATE         = PASS / PASS
combined / reconnect    = PASS / PASS
duplicates              = 0
cleanup                 = PASS (0 synthetic rows remaining)
SHA256SUMS.txt          = 30/30 OK
=> REALTIME_QA_CERTIFIED = YES
```

Anonymous filtered subscription rejection is informational and non-blocking;
the product contract uses an authenticated subscriber. Production still needs
the publication candidate applied and verified with an authenticated
subscriber. This does not change the ordering decision: the import can proceed
without Realtime, and app deploy cannot.

**Ordering decision:**

```text
REALTIME_REQUIRED_BEFORE_IMPORT = NO
REALTIME_REQUIRED_BEFORE_APP_DEPLOY = YES
RECOMMENDED_POSITION = BEFORE_APP_DEPLOY (may be executed in the REALTIME step)
```

A `FOR ALL TABLES` publication or a missing publication is a hard stop for the
Realtime step and for app deploy. It is not a write-path blocker for the
historical import. See `REALTIME_ORDERING.md`.

## 5. PRINCIPAL ROOM

| # | Condition | Pass condition | Current Production state |
|---|---|---|---|
| PR-01 | Principal room exists | Exactly one row `rooms.id = 'principal'` | Present, active (preflight) |
| PR-02 | Principal room is active | `is_active = true` | Present |
| PR-03 | Principal room visibility | After M01: `is_public = true`; exactly one active public room | `is_public` absent; M01 not applied |
| PR-04 | Legacy rooms | 9 legacy rooms remain, active, `is_public = false`; none deleted or deactivated | 10 active rooms; visibility absent |
| PR-05 | Operational certification | `PRINCIPAL_PRODUCTION_OPERATIONAL_CERTIFIED = CERTIFIED` | OPEN |

**Hard stop:**

```text
PRINCIPAL_ROOM_MISSING
PRINCIPAL_ROOM_WRONG_VISIBILITY
UNEXPECTED_ACTIVE_ROOM_SET
```

## 6. IMPORT PRECHECK

The precheck is read-only. It must run before RUN1 and before any write.

| # | Check | Expected |
|---|---|---|
| PC-01 | Target | `TARGET_IS_PRODUCTION = PASS`; `TARGET_IS_NOT_QA = PASS` |
| PC-02 | Room | `ROOM_PRINCIPAL_PRESENT = PASS` |
| PC-03 | Schema | `SCHEMA_COLUMNS_REQUIRED = PASS` (14/14); `SCHEMA_CLIENT_ID_PRESENT`; `SCHEMA_EDITED_AT_PRESENT`; `SCHEMA_IS_HISTORICAL_ABSENT` |
| PC-04 | Ledger | `IMPORT_LEDGER_READABLE = PASS` |
| PC-05 | Message state | `PRINCIPAL500_STATE_CLASSIFICATION = FIRST_AUTHORIZED_RUN` or `AUTHORIZED_IDEMPOTENCY_RERUN` |
| PC-06 | Collision | No partial batch, no foreign batch, no duplicate legacy id, no foreign room |
| PC-07 | OPIN | `OPIN_BATCH_ZERO = PASS` |
| PC-08 | Zero state | `ZERO_STATE_ASSUMED = false`; unrelated messages are allowed |
| PC-09 | Writes | `writes: 0` |

A precheck `FAIL` blocks RUN1. It never mutates.

## 7. PRINCIPAL500 IMPORT RUN1

**Authorized first run only.**

| Item | Expected |
|---|---|
| Run kind | `RUN1` |
| Mode | `FIRST_AUTHORIZED_RUN` |
| Prior receipt | None (`PRIOR_RECEIPT_NOT_ALLOWED` if present) |
| Inserts | 500 |
| Updates | 0 |
| Replies resolved | 33/33 |
| Ledger rows | 500 |
| Duplicates | 0 |
| Quarantine | 0 |
| Write tables | `messages`, `import_ledger` only |
| Write methods | `POST`, `PATCH` only |
| Deletes / DDL / RPC | None |

Exactly one batch id is generated in the authorized window. The batch id is
bound to every message row, every ledger row, the authorization file, and the
receipt.

## 8. VERIFIER

Read-only, 31 checks. `FINAL_VERDICT = PASS` only at 31/31.

Key checks: 500 batch rows, 500 principal rows, 500 unique legacy ids, 0
duplicates, timestamps preserved, 33 replies resolved, 0 self-replies, 0 replies
outside batch, 0 unrelated messages changed, 0 other rooms changed, 0 profiles
changed, 0 OPIN rows imported, 500 ledger rows, pre-snapshot batch match.

A verifier failure stops the sequence. Do not run RUN2. Do not delete or repair
rows.

## 9. IDEMPOTENCE RUN2

**Only after a PASS 31/31 from RUN1.**

| Item | Expected |
|---|---|
| Run kind | `RUN2` |
| Mode | `AUTHORIZED_IDEMPOTENCY_RERUN` |
| State | All 500 expected legacy ids present, same batch, same room, unique |
| Prior receipt | Valid RUN1 `PASS`, 500 inserts / 0 updates, four source hashes match |
| Inserts | 0 |
| Updates | 500 |
| Replies resolved | 33/33 |
| Ledger rows | 500 (updated, not duplicated) |
| Third run | Forbidden (`THIRD_RUN_FORBIDDEN`) |

A RUN2 mismatch stops the sequence. No third run, no alternate batch id.

## 10. FINAL VERIFIER

The same 31-check read-only verifier after RUN2. Pass condition: 31/31, 500
batch rows, 33 replies, 500 ledger rows, no unrelated change.

## 11. APPLICATION SMOKE

**Must not precede the import.**

Entry conditions:

```text
PRINCIPAL_APPLICATION_CONSUMPTION_CERTIFIED = CERTIFIED
ANTI_GRAVITY_REPAIR_REPORT = AVAILABLE_AND_ACCEPTED
CIAN_INDEPENDENT_CERTIFICATION = PASS (4/4)
REALTIME_FILTERED_CONTRACT = PASS (QA certified; Production verified after publication step)
PRODUCTION_RLS_GRANTS_CERTIFIED = CERTIFIED
```

Smoke scope, only in a separately authorized window:

- read 500/500 principal rows through the application contract;
- paginate to full corpus with 0 duplicates and 0 missing;
- render 33/33 historical replies;
- send/receive one authorized message in the principal room;
- delete the synthetic smoke rows by exact id;
- no V2 public deploy, no DNS switch, no public traffic switch.

Current state: `APPLICATION_SMOKE = NOT_RUNNABLE`. The four application defects
are still open. This does not invalidate the QA import or the Production import
data preparation.

## 12. Elements that must not precede the import

| Element | Rule | Reason |
|---|---|---|
| `APPLICATION_SMOKE` | Must follow FINAL VERIFIER | It consumes imported data; it is not part of the import. |
| `V2_DEPLOY` | Must not precede import | Deploy is a separate unauthorized release action. |
| `DNS_SWITCH` | Must not precede import | Out of scope. |
| `PUBLIC_TRAFFIC_SWITCH` | Must not precede import | Out of scope. |
| `G0_FREEZE` | Not part of import | G0 is not freeze-ready. |
| `RUN2` | Must follow RUN1 verifier PASS | Idempotence, not a first write. |
| `FINAL_VERIFIER` | Must follow RUN2 | Verifies final state. |

`REALTIME` is **not** in this table. It may run before or after the import; it
must be complete before app deploy/smoke.

## 13. Current sequence state

```text
PRECONDITIONS       = OPEN (authorization + certificates)
SCHEMA              = BLOCKED (S-03/S-04 named gaps)
SECURITY            = OPEN (candidate ready, not executed)
REALTIME            = OPEN (Production candidate ready, not executed; QA filtered contract certified)
PRINCIPAL ROOM      = OPEN (M01 not applied)
IMPORT PRECHECK     = NOT_RUN (would fail schema/ledger)
RUN1                = NOT_AUTHORIZED
VERIFIER            = NOT_RUN
RUN2                = NOT_AUTHORIZED
FINAL VERIFIER      = NOT_RUN
APPLICATION SMOKE   = NOT_RUNNABLE (application repair/certification pending)
```

**STOP.** No step above is authorized by this document.
