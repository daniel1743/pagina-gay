# SOURCE EVIDENCE

**Gate:** `V2_PRINCIPAL500_PRODUCTION_SCHEMA_LEDGER_ACCEPTANCE_CONTRACT_R1`
**Mode:** offline, read-only. No source was modified. No network call.

---

## 1. Sources read

All paths relative to `gay chat/v2-integration/preserved/` unless marked.

| Source | SHA-256 | Used for |
|---|---|---|
| `v2-principal500-production-import-preparation-r1-20261103/PRODUCTION_CONTRACT.mjs` | `c11bbfdb87e98b783626f3bcae80b0cb75078a4b63196b6f96e12089222fdfd3` | 14 required columns, forbidden `is_historical`, table/ledger names, room/source/batch, refs |
| `v2-principal500-production-import-preparation-r1-20261103/PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs` | `58f40e36f5e90bfe03c325ef52b9984f49889a501cb4486e10ca5a65bb097c6b` | 13 writable columns, insert row, reply PATCH, ledger upsert `on_conflict`, ledger row, precheck helpers |
| `v2-principal500-production-import-preparation-r1-20261103/PRODUCTION_VERIFIER_CHECKS.mjs` | `12ab79ab755f1ca34a3b7cf57e3f6031a8ae6c381e4e838a487f42a213c96799` | 31 checks; which columns are read |
| `v2-principal500-production-import-preparation-r1-20261103/PRINCIPAL500_PRODUCTION_PRECHECK_READONLY.mjs` | `3ab75b001c5ad64108bb1c6563fae8cb43e50f8f2da0ee78e41405dc49783e94` | required-column probe, ledger readability, classification |
| `v2-principal500-production-import-preparation-r1-20261103/WRITE_BOUNDARY.md` | `26957e73f4a30696355d78fa96b8cfa823e9134abe9dfa4c7d51fb5e9348cb33` | allowed objects and verbs |
| `v2-principal500-production-import-preparation-r1-20261103/PRODUCTION_BATCH_CONTRACT.md` | `3c6f56cc0107598ac5cb8db4761d9a614a665bf183aad9e4fb4f859ed56b9fce` | exact insert row and counts |
| `v2-principal500-production-import-preparation-r1-20261103/COLLISION_AND_IDEMPOTENCY_CONTRACT.md` | `17bf746a51465f625dffe47196d01798e9aa9150a2f9660530564430a023abfd` | RUN1/RUN2 classification and receipt rules |
| `v2-principal500-production-import-preparation-r1-20261103/PRECHECK_AND_VERIFIER_CONTRACT.md` | `bc3932d7d44d79942c770ea7a83d072b246340a1d5d775d5760c3cbfbbd07219` | precheck checks, 31 verifier checks |
| `v2-principal500-production-import-preparation-r1-20261103/PRODUCTION_DEPENDENCIES.md` | `db8be0df860ab9af266a56ace7af64522305a27b4bb8b587a502836db8f4f4be` | five dependency certificates |
| `v2-principal500-production-import-preparation-r1-20261103/FAILURE_AND_ROLLBACK_MATRIX.md` | `c88c629a0990a933b1d103775a33f4a997be577bffcfd87c0266d7d894dd5e18` | rollback and hard stops |
| `v2-principal500-production-import-preparation-r1-20261103/AUTHOR_MAP_TEMPLATE.json` | `410aabb774325187f2375aca2696394856ef2cff16d62f19c09579ff654da656` | empty map, `authoritative:false` |
| `v2-principal500-production-import-preparation-r1-20261103/LOCAL_DRY_RUN_OUTPUT.json` | `e8986f0fe84c45d831cbbe215f122679f5c1871e9c04207ddba080990c41c95d` | `authors_null=500`, `authors_mapped=0` |
| `v2-principal500-production-cutover-sequence-runbook-r1-20261103/IMPORT_BOUNDARY.md` | `d085e4cd2df5ffc65de2cff4336ca4ffc64bf39d119f94c3a2e307ff132b1433` | exact write boundary |
| `v2-principal500-production-cutover-sequence-runbook-r1-20261103/RUN1_RUN2_EXPECTATIONS.md` | `70d40add92782d450ba59d2d706b006554853927e5e0e702c6a856ef39c7d829` | RUN1/RUN2 exact expectations |
| `v2-production-catalog-canonical-migration-prep-r1-20261103/M02_MESSAGES_COMPAT_CANDIDATE.sql` | `98716528524a3f32e898fa920eb88de10b07793bc05d82ec04ea2b9db019215c` | existing candidate: 2 columns + username trigger |
| `v2-qa-messages-schema-principal500-reconciliation-r1-20261103/CANONICAL_COLUMN_CONTRACT.md` | `b36288dc8f60222f778f38bf747d94b7db63f609b6c722645667524085c9aec6` | canonical 19-column messages contract |
| `qa-chat-opin-migration-foundation-r1-20261031/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql` | `8b2e4b3a2fef55472bd96b42b6e6283bd77d7ba53e4d38a4445957d87d4524b7` | QA-certified messages alterations and `import_ledger` DDL |
| `v2-mvp-principal-production-preflight-r1-20261102/MESSAGES_RECON.md` | `c321f25bb17cdeb204d5604d5b9f042e7eec67a82fb787b4317b3eb24a5a80b7` | Production 27-column inventory, 0 rows |
| `supabase/migrations/202608270002_chat_private_moderation.sql` | `59529c7e2c402c2cdf4bf31d840f66e71adfaa55ba534a78bf564a261f113397` | canonical types, `author_id not null`, checks |
| `supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql` | `6a9b64390588bcbe6c67ecebad1fe2b7860ec5081f087232cc02ca984fae48b6` | `client_id`, `edited_at` reconciliation |

## 2. Key derived facts

| Fact | Source |
|---|---|
| 500 rows, 33 replies, 0 quarantine, 0 duplicates | `PRODUCTION_CONTRACT.mjs`; dry run |
| 500 null authors, 0 mapped | `LOCAL_DRY_RUN_OUTPUT.json` (`batch`, `guards`) |
| 14 required messages columns | `requiredColumns`; `IMPORT_BOUNDARY.md` §3 |
| 13 writable columns (`id` excluded) | executor `WRITABLE_COLUMNS`; `IMPORT_BOUNDARY.md` §3 |
| Ledger upsert key | executor `on_conflict=source_system,entity_type,legacy_id` |
| Ledger row values | executor `ledgerRowFor()` |
| Ledger DDL | QA foundation APPLY lines 390–405 |
| Production 27 columns, 0 rows | `MESSAGES_RECON.md` |
| Production missing `legacy_source`, `historical_author` | `MESSAGES_RECON.md` |
| `author_id` declared `not null` | migration 002 |
| `username` required per OpenAPI; M02 trigger raises without profile | `MESSAGES_RECON.md`; `M02_MESSAGES_COMPAT_CANDIDATE.sql` |
| `is_historical` forbidden | `contract.forbiddenColumns` |
| `client_id` written as null; verifier requires 0 non-null | executor insert row; verifier check 14 |
| `edited_at` written as null; verifier requires 0 non-null | executor insert row; verifier check 15 |
| RUN1 = 500 inserts / 33 replies / 500 ledger | runbook expectations |
| RUN2 = 0 inserts / 500 updates / 33 replies / 500 ledger | runbook expectations |

## 3. Nothing executed

```text
FILES_READ_ONLY          = YES
SOURCE_HASHES_MATCH      = YES (not re-verified after write; no source written)
NETWORK_CALLS            = 0
SQL_EXECUTED             = NO
PRODUCTION_CONTACTED     = NO
QA_CONTACTED             = NO
```
