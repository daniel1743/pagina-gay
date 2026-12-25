# Principal500 · Production schema + ledger acceptance contract R1

**Gate:** `V2_PRINCIPAL500_PRODUCTION_SCHEMA_LEDGER_ACCEPTANCE_CONTRACT_R1`
**Owner:** CIAN / AGENTE 1
**Date:** 2026-11-03
**Mode:** STRICT READ ONLY / OFFLINE CONTRACT PREPARATION
**Production:** `uvggszuvxdrdbaaedqyr` (not contacted)
**QA:** `lbabocnkvdxjuddbaarn` (not contacted; closed gate, not reopened)

---

## 1. Objective

Close the exact contract MORADO must satisfy to unblock the
`Principal500 Production import`. Two gaps, both open:

```text
MESSAGES_SCHEMA_COMPAT_INCOMPLETE
PRODUCTION_IMPORT_LEDGER_SUBSTRATE_MISSING
```

This package defines *what must be true*. It does not create SQL, does not
apply anything and does not contact Production or QA.

## 2. Derivation rule

Every element below is derived from frozen artifacts only:

- `preserved/v2-principal500-production-import-preparation-r1-20261103/`
  - `PRODUCTION_CONTRACT.mjs`
  - `PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs`
  - `PRINCIPAL500_PRODUCTION_PRECHECK_READONLY.mjs`
  - `PRODUCTION_VERIFIER_CHECKS.mjs`
  - `IMPORT_BOUNDARY.md`, `RUN1_RUN2_EXPECTATIONS.md` (referenced package)
  - `PRODUCTION_BATCH_CONTRACT.md`, `COLLISION_AND_IDEMPOTENCY_CONTRACT.md`
  - `PRECHECK_AND_VERIFIER_CONTRACT.md`, `PRODUCTION_DEPENDENCIES.md`
  - `WRITE_BOUNDARY.md`, `FAILURE_AND_ROLLBACK_MATRIX.md`
- `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M02_MESSAGES_COMPAT_CANDIDATE.sql`
- `preserved/v2-qa-messages-schema-principal500-reconciliation-r1-20261103/CANONICAL_COLUMN_CONTRACT.md`
- `preserved/qa-chat-opin-migration-foundation-r1-20261031/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql`
  (canonical messages/import_ledger DDL already certified in QA)
- `preserved/v2-mvp-principal-production-preflight-r1-20261102/MESSAGES_RECON.md`
- `supabase/migrations/202608270002_chat_private_moderation.sql`,
  `202608270040_ch01_legacy_schema_reconciliation.sql`

No schema was invented. Where an artifact pins behavior only partially, the
element is marked `UNKNOWN_REQUIRES_CATALOG`, never guessed.

## 3. Result

```text
MESSAGES_REQUIRED_COLUMNS           = 14
MESSAGES_MISSING_COLUMNS            = 5  (+2 compatibility repairs)
EXISTING_MESSAGES_CANDIDATE_COVERAGE = 2/5 columns (M02), ledger 0/1
IMPORT_LEDGER_REQUIRED              = YES
IMPORT_LEDGER_CONTRACT_DEFINED      = YES
IMPORT_LEDGER_CANDIDATE_EXISTS      = NO
MINIMUM_REPAIR_BOUNDARY_DEFINED     = YES
ACCEPTANCE_CONTRACT_READY           = YES
MORADO_HANDOFF_READY                = YES
```

Critical findings beyond the three originally named columns:

1. **`author_id` must be nullable.** The dry run certifies `authors_null = 500`,
   `authors_mapped = 0`. The Production artifact `202608270002` declares
   `author_id uuid not null`; the OpenAPI required list omits it. Catalog must
   confirm, but the contract requires NULL acceptance regardless.
2. **`username` is a write blocker.** Production OpenAPI marks it required. The
   M02 trigger fills it from `profiles.username` and raises
   `M02_USERNAME_UNAVAILABLE` when `author_id` has no profile — which is all 500
   rows. M02 as written cannot import this corpus.
3. **The legacy identity unique index is required** for RUN2 classification and
   duplicate safety: `(legacy_source, legacy_message_id)` partial unique.
4. **`import_ledger` has no Production candidate at all**; the executor's
   `on_conflict=source_system,entity_type,legacy_id` needs a unique constraint
   in the Production catalog before RUN1.

## 4. Package

| File | Content |
|---|---|
| `MESSAGES_COLUMN_MATRIX.md` | 14 contract columns + compatibility rows |
| `IMPORT_LEDGER_CONTRACT.md` | exact ledger contract and classification |
| `MINIMUM_REPAIR_BOUNDARY.md` | MUST / NOT_NEEDED / V2_1_OR_POSTLAUNCH |
| `MORADO_HANDOFF.md` | create/repair spec, pre/postchecks, rollback, stops |
| `ACCEPTANCE_CONTRACT.md` | future verification, 11 criteria, not executed |
| `SOURCE_EVIDENCE.md` | source inventory and SHA-256 |
| `STATUS.json` | machine-readable result |
| `SHA256SUMS.txt` | package integrity |

## 5. Safety

```text
SOURCE_CHANGED        = NO
QA_CONTACTED          = NO
QA_CHANGED            = NO
PRODUCTION_CONTACTED  = NO
PRODUCTION_CHANGED    = NO
SQL_EXECUTED          = NO
SQL_CANDIDATE_CREATED = NO
NETWORK_CALLS         = 0
```

No raw logs, no builds, no full suite, no copies of existing packages.

## 6. Closed gates (not reopened)

```text
PRINCIPAL_APPLICATION_CONSUMPTION = PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFIED
REALTIME_QA                        = MESSAGES_REALTIME_QA_DELIVERY_CERTIFIED
```

Neither is a gap in this contract and neither was re-tested.

## 7. Verdict

```text
PRINCIPAL500_PRODUCTION_SCHEMA_LEDGER_ACCEPTANCE_CONTRACT_READY
```

Pending catalog confirmations are named and carried as MORADO prechecks, not as
contract gaps. No SQL was written or applied by CIAN.
