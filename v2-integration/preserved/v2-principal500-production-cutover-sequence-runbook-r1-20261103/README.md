# V2_PRINCIPAL500_PRODUCTION_CUTOVER_SEQUENCE_RUNBOOK_R1

**Gate:** `V2_PRINCIPAL500_PRODUCTION_CUTOVER_SEQUENCE_RUNBOOK_R1`
**Owner:** CIAN / AGENTE 1
**Date:** 2026-11-03
**Mode:** `STRICT READ_ONLY / OFFLINE PREPARATION`
**Production target (documentary identifier only):** `uvggszuvxdrdbaaedqyr`
**QA target:** `lbabocnkvdxjuddbaarn`

This package defines the exact ordered, fail-closed cutover sequence for the
Principal500 Production import. It uses only artifacts that already exist under
`v2-integration/preserved/`. It does not create a new executor, a new SQL
candidate, a new verifier, or a new dependency.

## 1. Verdict

```text
FINAL_VERDICT = PARTIAL / NAMED_CUTOVER_PREPARATION_GAPS
```

The **sequence and hard stops are defined**, but the sequence is **not
executable end-to-end** with the current artifacts. The named preparation gaps
are:

| Gap | Evidence | Effect |
|---|---|---|
| `MESSAGES_SCHEMA_COMPAT_INCOMPLETE` | `PRODUCTION_CONTRACT.mjs` requires 14 `messages` columns. Production exposes 9 of them. `M02_MESSAGES_COMPAT_CANDIDATE.sql` adds only `legacy_source` and `historical_author`. It explicitly excludes `legacy_message_id`, `import_batch`, and `imported_at`. | `MESSAGES_SCHEMA_COMPATIBLE` cannot be certified; the precheck check `SCHEMA_COLUMNS_REQUIRED` will fail. |
| `PRODUCTION_IMPORT_LEDGER_SUBSTRATE_MISSING` | The executor writes `public.import_ledger`. The measured Production PostgREST OpenAPI list (2026-11-02) does not expose `import_ledger`. No existing Production candidate creates or repairs it. | `IMPORT_LEDGER_READABLE` / `LEDGER_ROWS` cannot be satisfied. |
| `PRINCIPAL_APPLICATION_CONSUMPTION_NOT_CERTIFIED` | `V2_PRINCIPAL500_QA_APPLICATION_CONSUMPTION_CERTIFICATION_R1` = `PARTIAL / NAMED_PRINCIPAL500_CONSUMPTION_FAILURES` (4 failures). A verifier for the future repair exists; the repair is not applied. | Blocks `APPLICATION_SMOKE`, V2 deploy, and public switch. Does **not** invalidate the QA import. |

The QA Realtime filtered contract is no longer a gap: the reconciled package
`v2-messages-realtime-qa-publication-repair-recertification-r1-20261103/`
certifies it (`MESSAGES_REALTIME_QA_DELIVERY_CERTIFIED`, run
`rtrecert-20261103-fdbc94`, 35/35 assertions, authenticated subscriber). The
**Production** publication candidate remains `READY_NOT_EXECUTED`; that blocks
app deploy, not the import. See `REALTIME_ORDERING.md`.

None of these gaps existed as a result of this gate. This gate only reconciled
them.

## 2. Certified context used

| Item | State | Exact source |
|---|---|---|
| QA Principal500 import | `CERTIFIED` | `v2-principal500-qa-import-retry-after-schema-reconciliation-r1-20261103/` |
| QA corpus | 500 source rows, 500 importable, 33 replies, 0 quarantine, 0 duplicates | Same package, `STATUS.json` |
| QA RUN1 | 500 inserts, 0 updates, 33/33 replies, 500 ledger rows, verifier PASS 25/25 | Same package, `RUN1_RECEIPT.json` |
| QA RUN2 | 0 inserts, 500 updates, 33/33 replies, 500 ledger rows, verifier PASS 25/25 | Same package, `RUN2_RECEIPT.json` |
| Production import package | `PRINCIPAL500_PRODUCTION_IMPORT_PACKAGE_READY`; not executed | `v2-principal500-production-import-preparation-r1-20261103/STATUS.json` |
| Production dependency state | All six conditions open | Same package, `PRODUCTION_DEPENDENCIES.md` §4 |
| Production schema baseline | 10 rooms / 10 active / 1 principal active; 0 messages; 4 profiles; `rooms.is_public` absent; `messages.legacy_source` and `historical_author` absent | `v2-mvp-principal-production-preflight-r1-20261102/STATUS.json` |
| Production catalog | `PREPARED_NOT_EXECUTED`; policies and grants `CATALOG_UNVERIFIED` | `v2-production-catalog-canonical-migration-prep-r1-20261103/STATUS.json` |
| Production RLS/grants/Realtime candidates | `READY_NOT_EXECUTED` | `v2-production-rls-grants-realtime-candidate-prep-r1-20261103/STATUS.json` |
| Production promotion ledger | `PARTIAL / NAMED_LEDGER_RECONCILIATION_GAPS`; G0 `STILL_OPEN` | `v2-production-promotion-master-ledger-current-state-reconciliation-r1-20261103/STATUS.json` |
| Application consumption | `PARTIAL / NAMED_PRINCIPAL500_CONSUMPTION_FAILURES`; 4/4 current checks FAIL | `v2-principal500-qa-application-consumption-certification-r1-20261103/STATUS.json`, `v2-principal-application-consumption-repair-verifier-prep-r1-20261103/STATUS.json` |
| QA Realtime filtered contract | `CERTIFIED`: `MESSAGES_REALTIME_QA_DELIVERY_CERTIFIED`, run `rtrecert-20261103-fdbc94`, 35/35 authenticated filtered assertions | `v2-messages-realtime-qa-publication-repair-recertification-r1-20261103/STATUS.json` |

## 3. What this gate did not do

```text
PRODUCTION_CONTACTED   = NO
PRODUCTION_CHANGED     = NO
QA_CONTACTED           = NO
QA_CHANGED             = NO
SOURCE_CHANGED         = NO
SQL_EXECUTED           = NO
NETWORK_CALLS          = 0
DEPLOY                 = NO
PUSH                   = NO
PUBLIC_SWITCH          = NO
```

The existing package
`v2-principal500-production-import-preparation-r1-20261103/` was read only and
not modified.

## 4. Public switch exclusion

`PUBLIC_SWITCH IS NOT PART OF PRINCIPAL500 IMPORT`.

Importing and certifying data does **not** authorize:

- a V2 deploy;
- a DNS switch;
- a public traffic switch;
- any release, manifest, or G0 action.

Those remain separate, unauthorized gates. G0 is not freeze-ready in the current
ledger (`G0-B1`, `G0-B2`, `G0-B3`, `G0-B5` open).

## 5. Package index

| File | Purpose |
|---|---|
| `README.md` | This document. |
| `CUTOVER_SEQUENCE.md` | Exact ordered sequence and “must not precede import” rules. |
| `DEPENDENCY_GRAPH.md` | Dependency edges and non-edges. |
| `ARTIFACT_AND_HASH_MATRIX.md` | Existing artifacts, hashes, owners, states, mutation types, recovery paths. |
| `HARD_STOP_MATRIX.md` | Hard stops, abort codes, blocker vs non-blocker classification. |
| `IMPORT_BOUNDARY.md` | Exact write boundary and prohibited writes. |
| `RUN1_RUN2_EXPECTATIONS.md` | Exact RUN1/RUN2 expectations from the existing Production contract. |
| `APPLICATION_DEPENDENCY.md` | Pending Anti Gravity repair plus CIAN independent certification. |
| `REALTIME_ORDERING.md` | Realtime relationship: not `BEFORE_IMPORT`; required `BEFORE_APP_DEPLOY`. |
| `RECOVERY_AND_ABORT.md` | Abort, partial-failure, collision, and rollback policy. |
| `STATUS.json` | Machine-readable status. |
| `SHA256SUMS.txt` | Checksums for this package. |
