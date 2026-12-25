# INTERRUPTED GATE CHECKPOINT

**Interrupted gate:** `V2_PRINCIPAL500_PRODUCTION_SCHEMA_LEDGER_ACCEPTANCE_CONTRACT_R1`
**Interruption cause:** priority switch to
`V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1`.
**Checkpoint time:** 2026-11-03, before the certification gate began.

## 1. State preserved

```text
TARGET_PACKAGE =
  v2-integration/preserved/v2-principal500-production-schema-ledger-acceptance-contract-r1-20261103/

PACKAGE_CREATED = NO
FILES_WRITTEN = 0
EXISTING_FILES_OVERWRITTEN = 0
SOURCE_MODIFIED = NO
SQL_WRITTEN = NO
QA_CONTACTED = NO
PRODUCTION_CONTACTED = NO
```

The interrupted gate was in the evidence-gathering phase. No file had been
created in its target package, so there is nothing to lose or restore. Its
target directory was not created by this gate and remains available for the
resumed work.

## 2. Evidence already gathered

The following existing artifacts were read and are still available unchanged:

- `preserved/v2-principal500-production-import-preparation-r1-20261103/PRODUCTION_CONTRACT.mjs`
- `preserved/v2-principal500-production-import-preparation-r1-20261103/PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs`
- `preserved/v2-principal500-production-import-preparation-r1-20261103/PRODUCTION_VERIFIER_CHECKS.mjs`
- `preserved/v2-principal500-production-import-preparation-r1-20261103/PRINCIPAL500_PRODUCTION_PRECHECK_READONLY.mjs`
- `preserved/v2-principal500-production-import-preparation-r1-20261103/IMPORT_BOUNDARY.md`
- `preserved/v2-principal500-production-cutover-sequence-runbook-r1-20261103/RUN1_RUN2_EXPECTATIONS.md`
- `preserved/qa-chat-opin-migration-foundation-r1-20261031/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql`
- `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M02_MESSAGES_COMPAT_CANDIDATE.sql`
- `preserved/v2-mvp-principal-production-preflight-r1-20261102/MESSAGES_RECON.md`

Findings carried forward:

- `messages` contract requires 14 columns; Production exposes 9 of them.
- Missing in Production: `legacy_source`, `historical_author`,
  `legacy_message_id`, `import_batch`, `imported_at`.
- `client_id` and `edited_at` already exist in Production.
- `public.import_ledger` is absent from the measured Production surface and has
  no existing Production candidate.
- M02 covers only `legacy_source` and `historical_author`; its rationale for
  excluding the other three is stale relative to the executor contract.
- Canonical ledger shape and unique identity
  `(source_system, entity_type, legacy_id)` come from the QA foundation SQL.

These findings are notes only. No contract package, SQL, candidate, or source
was generated or modified.

## 3. Resume rule

When the priority gate closes, resume
`V2_PRINCIPAL500_PRODUCTION_SCHEMA_LEDGER_ACCEPTANCE_CONTRACT_R1` from the
evidence-gathering phase. Re-verify the artifacts above before writing, because
their owners may have updated them while this gate was paused.
