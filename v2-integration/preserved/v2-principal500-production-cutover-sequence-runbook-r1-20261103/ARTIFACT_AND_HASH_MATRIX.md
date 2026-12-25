# ARTIFACT AND HASH MATRIX

**Gate:** `V2_PRINCIPAL500_PRODUCTION_CUTOVER_SEQUENCE_RUNBOOK_R1`
**Mode:** offline reconciliation of existing artifacts only.
**Hash basis:** SHA-256 from each existing package's `SHA256SUMS.txt`, verified
locally with `sha256sum -c` where the manifest is present.

No hash in this document was invented. No existing artifact was modified.

## 1. Reading the matrix

- `QA STATE` describes the QA evidence for that artifact.
- `PRODUCTION STATE` describes Production, not the artifact's readiness.
- `MUTATION TYPE` describes what the artifact does or would do.
- `ROLLBACK OR RECOVERY PATH` is the existing path, not a new proposal.

## 2. Principal500 QA import — certified source

Package: `v2-principal500-qa-import-retry-after-schema-reconciliation-r1-20261103/`

| GATE/PACKAGE | FILE | SHA256 | OWNER | QA STATE | PRODUCTION STATE | DEPENDENCIES | MUTATION TYPE | ROLLBACK OR RECOVERY PATH |
|---|---|---|---|---|---|---|---|---|
| `V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1` | `README.md` | `1f1cede83f8c6d158f9c8c31d8af189d07e94749193c8a6f92b7b2b5d1e6df3b` | CIAN / AGENTE 1 | `PRINCIPAL500_QA_IMPORT_CERTIFIED` | Not contacted | QA foundation, schema reconciliation, frozen executor | Authorized QA import runbook | No automatic Production promotion; QA batch remains; separate owner review |
| Same | `STATUS.json` | `8d4419f6c2a0443cdb15edf9ce3541b6bc2b9a56abaf369df85330de6450bb6c` | CIAN / AGENTE 1 | 500 rows / 33 replies / 0 duplicates; RUN1 500/0; RUN2 0/500 | Not contacted | Foundation 38/38; schema repaired | Status evidence | Preserve; no rollback |
| Same | `RUN1_RECEIPT.json` | `51f5f730f743f748b3657ccf3d895948ef2306e41b89a8e2b4e7b4f020d022d4` | CIAN / AGENTE 1 | `PASS`; 500 inserts, 0 updates, 33 replies, 500 ledger | Not applicable | Four frozen source hashes | QA execute receipt | Superseded by no other run; batch-scoped reversal only by separate authorization |
| Same | `RUN2_RECEIPT.json` | `9d65476a4316795c89205645f753c8054816a96bc95565e8b2536191a45f0379` | CIAN / AGENTE 1 | `PASS`; 0 inserts, 500 updates, 33 replies, 500 ledger | Not applicable | Valid RUN1 receipt | QA idempotency receipt | No third run; preserve |
| Same | `QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql` | `c381dc19ef303f5ee06183f9585a56393dd587c7a209eb6d72488e0a324fc05b` | CIAN / AGENTE 1 | 25/25 PASS; 8/8 local fixture scenarios | Not executed | QA schema, batch contract | Read-only SQL verifier | None; read-only |

## 3. QA schema reconciliation

Package: `v2-qa-messages-schema-principal500-reconciliation-r1-20261103/`

| GATE/PACKAGE | FILE | SHA256 | OWNER | QA STATE | PRODUCTION STATE | DEPENDENCIES | MUTATION TYPE | ROLLBACK OR RECOVERY PATH |
|---|---|---|---|---|---|---|---|---|
| `V2_QA_MESSAGES_SCHEMA_PRINCIPAL500_RECONCILIATION_R1` | `STATUS.json` | `176974964a1e2f689e8030fa414344dd9bf9183d32634dfe9eafb508d3e835c7` | MORADO / AGENTE 2 | `QA_MESSAGES_SCHEMA_RECONCILED_FOR_PRINCIPAL500` | Not contacted | QA foundation | Status evidence | Preserve |
| Same | `QA_SCHEMA_REPAIR_CANDIDATE.sql` | `7eee1b0739a2576d05591a6f1ff47abbf00b76f852ad87783f12d29eaff26231` | MORADO / AGENTE 2 | Executed once by Owner; `client_id` + `edited_at` added; `is_historical` not added | Not applicable | QA only | QA DDL (already applied) | `QA_SCHEMA_REPAIR_ROLLBACK.sql` |
| Same | `QA_SCHEMA_REPAIR_VERIFIER.sql` | `3a3b85408961aa04c1ba6b9eefd259644e8a72aacba3254f77bcfef8dbbbe0f1` | MORADO / AGENTE 2 | 17 checks: 12 PASS, 5 INFO, 0 FAIL | Not applicable | QA only | Read-only verifier | None |
| Same | `QA_SCHEMA_REPAIR_ROLLBACK.sql` | `65b86ce1a1427bc2f7be9c76d679ffb9c8cf938a30f927fcecdc4289e198efa0` | MORADO / AGENTE 2 | Not executed | Not applicable | QA only | Rollback candidate | Apply only under separate QA authorization |

## 4. Principal500 Production import package

Package: `v2-principal500-production-import-preparation-r1-20261103/`

| GATE/PACKAGE | FILE | SHA256 | OWNER | QA STATE | PRODUCTION STATE | DEPENDENCIES | MUTATION TYPE | ROLLBACK OR RECOVERY PATH |
|---|---|---|---|---|---|---|---|---|
| `V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1` | `STATUS.json` | `4376c01fc0cf7e1406493c0e11f10b31567f907c18af4338211bca775ee51ec9` | CIAN / AGENTE 1 | Reuses certified frozen corpus; no QA write | Not contacted; not changed; no SQL | QA certified corpus; Production dependencies open | Status evidence | Preserve |
| Same | `PRODUCTION_CONTRACT.mjs` | `c11bbfdb87e98b783626f3bcae80b0cb75078a4b63196b6f96e12089222fdfd3` | CIAN / AGENTE 1 | n/a | Defines target, columns, batch, write tables | Frozen corpus; target guard | Contract / guard code | Source-controlled; no mutation |
| Same | `PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs` | `58f40e36f5e90bfe03c325ef52b9984f49889a501cb4486e10ca5a65bb097c6b` | CIAN / AGENTE 1 | Offline tests 64/64 PASS; 0 network | Not executed | Contract, dependencies, authorization, precheck | Production import executor candidate | No delete; failure matrix; batch-scoped reversal only by separate gate |
| Same | `PRINCIPAL500_PRODUCTION_PRECHECK_READONLY.mjs` | `3ab75b001c5ad64108bb1c6563fae8cb43e50f8f2da0ee78e41405dc49783e94` | CIAN / AGENTE 1 | Offline PASS; remote not run | Not executed | Target guard, schema, ledger, corpus | Read-only precheck | None; read-only |
| Same | `PRINCIPAL500_PRODUCTION_VERIFIER_READONLY.mjs` | `c4fc8109ec03119efe6c1f95c60fb05f9c18452678394decd5cca48c4bb62343` | CIAN / AGENTE 1 | Offline PASS | Not executed | Plan, pre snapshot | Read-only verifier | None; read-only |
| Same | `PRODUCTION_VERIFIER_CHECKS.mjs` | `12ab79ab755f1ca34a3b7cf57e3f6031a8ae6c381e4e838a487f42a213c96799` | CIAN / AGENTE 1 | 31 checks defined; negative fixtures fail | Not executed | Contract | Verifier check definitions | None; read-only |
| Same | `PRODUCTION_DEPENDENCIES.md` | `db8be0df860ab9af266a56ace7af64522305a27b4bb8b587a502836db8f4f4be` | CIAN / AGENTE 1 | n/a | All six conditions open | Technical certs + Owner authorization | Dependency contract | Stop before network |
| Same | `PRODUCTION_BATCH_CONTRACT.md` | `3c6f56cc0107598ac5cb8db4761d9a614a665bf183aad9e4fb4f859ed56b9fce` | CIAN / AGENTE 1 | 500/500/33/0/0 | Not executed | Corpus, row shape | Batch contract | Preserve; no mutation |
| Same | `COLLISION_AND_IDEMPOTENCY_CONTRACT.md` | `17bf746a51465f625dffe47196d01798e9aa9150a2f9660530564430a023abfd` | CIAN / AGENTE 1 | Collision / partial / duplicate / third-run tests | Not executed | Batch contract | Idempotency contract | Stop; manual review; no reassignment |
| Same | `WRITE_BOUNDARY.md` | `26957e73f4a30696355d78fa96b8cfa823e9134abe9dfa4c7d51fb5e9348cb33` | CIAN / AGENTE 1 | Offline boundary tests | Not executed | Contract | Write-boundary contract | No delete; no DDL; no RPC |
| Same | `FAILURE_AND_ROLLBACK_MATRIX.md` | `c88c629a0990a933b1d103775a33f4a997be577bffcfd87c0266d7d894dd5e18` | CIAN / AGENTE 1 | Failure modes tested offline | Not executed | Contract | Failure/rollback policy | Manual review; separate authorization |
| Same | `PRODUCTION_TARGET_GUARD.md` | `90950be76c8db2831fa82a3263ebf1bdae5e2ce43b270f5208269ea84b80c969` | CIAN / AGENTE 1 | QA ref rejected; unknown/empty rejected | Not contacted | Contract | Target guard contract | Stop |
| Same | `PRECHECK_AND_VERIFIER_CONTRACT.md` | `bc3932d7d44d79942c770ea7a83d072b246340a1d5d775d5760c3cbfbbd07219` | CIAN / AGENTE 1 | Precheck/verifier fixtures PASS | Not executed | Contract, plan, pre snapshot | Read-only contract | None |

## 5. Production catalog and schema candidates

Package: `v2-production-catalog-canonical-migration-prep-r1-20261103/`

| GATE/PACKAGE | FILE | SHA256 | OWNER | QA STATE | PRODUCTION STATE | DEPENDENCIES | MUTATION TYPE | ROLLBACK OR RECOVERY PATH |
|---|---|---|---|---|---|---|---|---|
| `V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1` | `STATUS.json` | `390b3df45d3e497a225353bcc44b70761a0d1e715841002cbee72533cea00e34` | MORADO (dependency owner; package does not declare agent) | n/a | `PARTIAL / CATALOG_CAPTURE_REQUIRED`; nothing applied | Catalog capture | Status evidence | Preserve |
| Same | `PRODUCTION_CATALOG_READONLY.sql` | `5fd51b685265906c4f35cc4e78ddcdcaef2b26ca3244e31bccc832bc8c8ae18f` | MORADO | Not executed | Not executed; policies/grants unverified | Owner SQL Editor | Read-only catalog SQL | None; read-only |
| Same | `M01_ROOMS_IS_PUBLIC_CANDIDATE.sql` | `3e00741ae620eacf3800e63174f5b6768a64c7d68290eaecd1f3c53e4f174de5` | MORADO | Local PostgreSQL PASS | Not applied | Catalog capture | Production DDL candidate (additive) | `M01_ROLLBACK.sql` |
| Same | `M01_VERIFIER.sql` | `a1f37461aad7f7fb0b13611763ae39d4dedf5f684ac426173e8af66191feb5bb` | MORADO | Local PASS | Not run | M01 | Read-only verifier | None |
| Same | `M01_ROLLBACK.sql` | `e0fe6469da5228067467e112c162e70f1735967ae036013033b1fb79370f4bad` | MORADO | Local PASS | Not executed | M01 snapshot | Rollback candidate | Independent rollback |
| Same | `M02_MESSAGES_COMPAT_CANDIDATE.sql` | `98716528524a3f32e898fa920eb88de10b07793bc05d82ec04ea2b9db019215c` | MORADO | Local PASS; adds only `legacy_source`, `historical_author`, `username` trigger | Not applied | Catalog capture | Production DDL candidate (additive) | `M02_ROLLBACK.sql` |
| Same | `M02_VERIFIER.sql` | `4159788f2b3dd6041a75cab8318cc76570cce7ad7e22f96d1e871f858ffc5a3f` | MORADO | Local PASS | Not run | M02 | Read-only verifier | None |
| Same | `M02_ROLLBACK.sql` | `e29adc1b7d247060708a9a221fcfcf4e7db3b1df0b0b41634b16bca857201f4c` | MORADO | Local PASS | Not executed | M02 snapshot | Rollback candidate | Blocks if new columns contain values |
| Same | `PRODUCTION_ORDER.md` | `ce223e20580c012e85172f241bde6d53d5d4a3c60fe2f04e1c4a1eef59630447` | MORADO | Documentation | Not applied | Catalog | Documentation only | None |

**Named schema gaps against the existing executor contract:**

```text
M02 adds: legacy_source, historical_author
Contract also requires: legacy_message_id, import_batch, imported_at
=> NO EXISTING PRODUCTION CANDIDATE ADDS THESE THREE

Contract writes: public.import_ledger
Measured Production OpenAPI 2026-11-02: import_ledger NOT LISTED
=> NO EXISTING PRODUCTION CANDIDATE CREATES IT
```

## 6. Production security and Realtime candidates

Package: `v2-production-rls-grants-realtime-candidate-prep-r1-20261103/`

| GATE/PACKAGE | FILE | SHA256 | OWNER | QA STATE | PRODUCTION STATE | DEPENDENCIES | MUTATION TYPE | ROLLBACK OR RECOVERY PATH |
|---|---|---|---|---|---|---|---|---|
| `V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1` | `STATUS.json` | `b837556bba9a9f39413bb85d4ef18ad09551cd063417f3a6a325a90b18ab4606` | MORADO / AGENTE 2 | n/a | `READY_NOT_EXECUTED` | Catalog capture; M01/M02 | Status evidence | Preserve |
| Same | `PRODUCTION_RLS_GRANTS_CANDIDATE.sql` | `a0721db05bb42e54534c117a3848fe78e18696ca1ee04595ddb9b17502abe109` | MORADO / AGENTE 2 | n/a | Not executed | Catalog capture; schema | RLS/grants DDL candidate | `PRODUCTION_RLS_GRANTS_ROLLBACK.sql` (manual review) |
| Same | `PRODUCTION_RLS_GRANTS_VERIFIER_READONLY.sql` | `85ef42475c8ae263f8d77e3a3685e37ec13a6e764dc6186c3c1f4c09a4529e69` | MORADO / AGENTE 2 | n/a | Not run | RLS candidate | Read-only verifier | None |
| Same | `PRODUCTION_RLS_GRANTS_ROLLBACK.sql` | `c7eec7d6194fda43e85609ade5da955ae4a7b887a7d277e85ac4f3ad1ee6175a` | MORADO / AGENTE 2 | n/a | Not executed | Catalog snapshot | Rollback candidate | Manual review; grants no automatic rollback |
| Same | `PRODUCTION_REALTIME_PUBLICATION_CANDIDATE.sql` | `f61bf88aeec55758b56c21ca1d9b06015d995eed3da45bf9b3bd900896f8fe2a` | MORADO / AGENTE 2 | n/a | Not executed | P04 RLS/grants | Realtime publication DDL candidate | `PRODUCTION_REALTIME_PUBLICATION_ROLLBACK.sql` (manual review) |
| Same | `PRODUCTION_REALTIME_PUBLICATION_VERIFIER_READONLY.sql` | `31c899290529f0cabaf49ac7ec70b46a1b5e878169f48bc4b341e6769d071265` | MORADO / AGENTE 2 | n/a | Not run | Publication candidate | Read-only verifier | None |
| Same | `PRODUCTION_REALTIME_PUBLICATION_ROLLBACK.sql` | `a47dd1431dde86ef043470953ab952d967ded1939e6d882829172b5b26c0b7ea` | MORADO / AGENTE 2 | n/a | Not executed | Publication state | Rollback candidate | Manual review; owner confirmation |
| Same | `REALTIME_REQUIREMENTS_MATRIX.md` | `ede1b7e08f9a51882d69f303397eb17459e8537fe83674a78f41bc6b7b1d77f4` | MORADO / AGENTE 2 | QA filtered contract certified (`rtrecert-20261103-fdbc94`) | Candidate only | Frontend contract | Requirements matrix | None |

## 7. QA Realtime evidence — certified

Package: `v2-messages-realtime-qa-publication-repair-recertification-r1-20261103/`

| GATE/PACKAGE | FILE | SHA256 | OWNER | QA STATE | PRODUCTION STATE | DEPENDENCIES | MUTATION TYPE | ROLLBACK OR RECOVERY PATH |
|---|---|---|---|---|---|---|---|---|
| `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1` | `STATUS.json` | `8d840b368075a36a523fffb7f2584112b60a61716b43b7b1f5c8d6bf5439c259` | MORADO / AGENTE 2 | `MESSAGES_REALTIME_QA_DELIVERY_CERTIFIED`; run `rtrecert-20261103-fdbc94` | Not contacted | QA publication | Status evidence | Preserve |
| Same | `POST_PUBLICATION_STATE.md` | `6e9b61c70b507d89ff95bff7c58041fa6459bd046f81a4a784511e9bf0a3a291` | MORADO / AGENTE 2 | `public.messages` member; `APPLIED + POST_VERIFIED` | Not applicable | QA repair | Evidence | Preserve |
| Same | `QA_MESSAGES_REALTIME_PUBLICATION_REPAIR.sql` | `ee974eab33a35b0c24f7be725f842a376d50c59e4e71fe7f9b418c36047fe133` | MORADO / AGENTE 2 | Applied once by Owner in QA | Not applicable | QA only | QA DDL (already applied) | `QA_MESSAGES_REALTIME_PUBLICATION_ROLLBACK.sql` |
| Same | `QA_MESSAGES_REALTIME_PUBLICATION_ROLLBACK.sql` | `e55e9a5b992863090afd032957dec4226c003f0e6c0f5cd202ec723d2acd8b72` | MORADO / AGENTE 2 | Not executed | Not applicable | QA only | Rollback candidate | Manual review |
| Same | `RECERT_RUN_RESULT.json` | `51eea3a418b5218f7349148e5bb82535b6c0352021c48069b6baaf52c67d30c7` | MORADO / AGENTE 2 | Run `rtrecert-20261103-fdbc94`: 35/35 assertions PASS with `room_id=eq.principal`; `fatal: null`; cleanup 0 remaining | Not applicable | QA only | Evidence | Preserve |
| Same | `FILTER_AUTH_PROBE.json` | `c3f0a6e070f1518d4fbdcde182c308c5e6bc9f7e1376c37ae5e9d8e65fbed0a4` | MORADO / AGENTE 2 | Authenticated filtered subscriptions accepted; anon filtered rejected (informational, non-blocking) | Not applicable | QA only | Probe evidence | Preserve |
| Same | `tools/qa-realtime-recert.mjs` | `2540ea351a8202fd835b676ea55d75abe9ca6e4a049fdaf33fd175705b276d74` | MORADO / AGENTE 2 | Harness that produced the certified run | Not applicable | QA only | Test harness | Preserve |
| Same | `SHA256SUMS.txt` | `93edf6d6e141277cf5c5e90a8a8047a09b03b70aca0eca2f38552a541cdcc12c` | MORADO / AGENTE 2 | 30 entries; all files verify `OK` | Not applicable | Package integrity | Manifest | Preserve |

**Hash reconciliation result for this package:** `OK` — all 30 manifest entries
verify. The package was updated by an external writer during this gate; the
final reconciled copy certifies the authenticated filtered contract. The
earlier FAIL state is recorded in this runbook's change history, not as a
current gap.

**Certified content:**

```text
run_id                 = rtrecert-20261103-fdbc94
filter_mode            = room
channel_suffix         = room_id=eq.principal
assertions             = 35
failed                 = 0
fatal                  = null
subscriber_role        = authenticated
INSERT                 = PASS
UPDATE                 = PASS
combined               = PASS
reconnect              = PASS
duplicates             = 0
cleanup                = PASS (2 messages / 2 users deleted; 0 remaining)
PRINCIPAL500 affected  = NO (500 / 33 / 0 before and after)
```

Anonymous filtered subscription rejection is explicitly classified
`ANON_FILTERED_SUBSCRIPTION_REJECTED`, `blocking: false`; the product contract
uses an authenticated subscriber.

## 8. Production preflight and promotion ledger

| GATE/PACKAGE | FILE | SHA256 | OWNER | QA STATE | PRODUCTION STATE | DEPENDENCIES | MUTATION TYPE | ROLLBACK OR RECOVERY PATH |
|---|---|---|---|---|---|---|---|---|
| `V2_MVP_PRINCIPAL_PRODUCTION_PREFLIGHT_R1` | `STATUS.json` | `4a6bd614b470f98fe1037428da6a2335fe30d4cc1f6055a4e5b4326d2c100bb3` | MORADO / AGENTE 2 | QA Principal certified 63/63 | `PARTIAL / NAMED_PRODUCTION_DEPENDENCIES`; not changed | Production catalog | Read-only preflight | Preserve |
| Same | `MESSAGES_RECON.md` | `c321f25bb17cdeb204d5604d5b9f042e7eec67a82fb787b4317b3eb24a5a80b7` | MORADO / AGENTE 2 | QA 20 rows at preflight; Production 0 rows | 27 columns; 5 required columns absent | Catalog | Recon evidence | None |
| Same | `PROMOTION_SEQUENCE_CANDIDATE.md` | `4014ff3ac4723843d0fc5ab3134f15bcc6a13291c2181fc352844b3803f9a78f` | MORADO / AGENTE 2 | Documentation | Not applied | Catalog | Documentation only | None |
| `V2_PRODUCTION_PROMOTION_MASTER_LEDGER_CURRENT_STATE_RECONCILIATION_R1` | `STATUS.json` | `a354a5d6de422041309941fa0a1ba4f50a742b9fb51be37ce6bb1258ee36b364` | MORADO / AGENTE 2 | Principal500 QA import `CERTIFIED` | Package `READY`; actual import `NOT_EXECUTED`; app consumption `PARTIAL` | All production gates | Ledger delta | Preserve |
| Same | `G0_BLOCKERS_CURRENT.md` | `7405b18fd670530fe19bd4954e477e255db0f3dbb4f8a1559b675b51374e1872` | MORADO / AGENTE 2 | n/a | G0 not freeze-ready | Release | Documentation | None |
| `V2_PRODUCTION_PROMOTION_LEDGER_R1` | `MASTER_LEDGER.json` | historical ledger; no manifest hash in this runbook | NOT_DECLARED | Historical | Superseded in part by reconciliation | Historical | Documentation | Do not execute |

## 9. Application consumption artifacts

| GATE/PACKAGE | FILE | SHA256 | OWNER | QA STATE | PRODUCTION STATE | DEPENDENCIES | MUTATION TYPE | ROLLBACK OR RECOVERY PATH |
|---|---|---|---|---|---|---|---|---|
| `V2_PRINCIPAL500_QA_APPLICATION_CONSUMPTION_CERTIFICATION_R1` | `STATUS.json` | `63c7d4f93843befe6a10d649e05a400eeb331a4fca7e186e42d44d5ad92b1def` | CIAN / AGENTE 1 | `PARTIAL / NAMED_PRINCIPAL500_CONSUMPTION_FAILURES`; 4 open defects | Not contacted | QA certified data | Read-only audit | Preserve |
| `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_VERIFIER_PREP_R1` | `STATUS.json` | `07d75383c4fb19a9db8157647a7ee58875385e76f7ad1400fbeb65ec5de7f861` | CIAN / AGENTE 1 | Verifier ready; current source 0/4 PASS; local tests 20/20 | Not contacted | 4 named defects | Read-only verifier prep | None |
| Same | `PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs` | `SHA256SUMS.txt` in package (not duplicated here) | CIAN / AGENTE 1 | Four checks; QA read-only mode implemented, not executed | Not contacted | Source under repair | Read-only verifier | None |

## 10. Other dependencies not on the import write path

| GATE/PACKAGE | FILE | SHA256 | OWNER | QA STATE | PRODUCTION STATE | DEPENDENCIES | MUTATION TYPE | ROLLBACK OR RECOVERY PATH |
|---|---|---|---|---|---|---|---|---|
| `V2_P0_AUTH_PROFILE_TRIGGER_QA_EVIDENCE_RECONCILIATION_R1` | `STATUS.json` | `7c24ca95bc47f8acff67e06a6e31d130aa2f1a558c7242b082fe2f5c61a34091` | NOT_DECLARED | `PARTIAL / EXACT_TRIGGER_EVIDENCE_GAP` | Candidate not applied | Auth/Profile | Read-only reconciliation | Preserve |
| `V2_G0_FREEZE_READINESS_PRECHECK_R1` | `STATUS.json` | `2640afd65dce7c1e1960d9af03d7edd0a3ceb99b9d7cfcc0bd4efcdd20a50e5d` | NOT_DECLARED | G0 entry package only | G0 not freeze-ready | Release | Read-only precheck | Preserve |

## 11. Hash reconciliation summary

| Manifest | Files verified | Result |
|---|---:|---|
| `v2-principal500-production-import-preparation-r1-20261103/SHA256SUMS.txt` | 22 | `OK` |
| `v2-principal500-qa-import-retry-after-schema-reconciliation-r1-20261103/SHA256SUMS.txt` | 37 | `OK` |
| `v2-production-catalog-canonical-migration-prep-r1-20261103/SHA256SUMS.txt` | 18 | `OK` |
| `v2-production-rls-grants-realtime-candidate-prep-r1-20261103/SHA256SUMS.txt` | 12 | `OK` after CRLF normalization |
| `v2-production-promotion-master-ledger-current-state-reconciliation-r1-20261103/SHA256SUMS.txt` | 9 | `OK` |
| `v2-mvp-principal-production-preflight-r1-20261102/SHA256SUMS.txt` | 9 | `OK` |
| `v2-principal500-qa-application-consumption-certification-r1-20261103/SHA256SUMS.txt` | 18 | `OK` |
| `v2-messages-realtime-qa-delivery-certification-r1-20261103/SHA256SUMS.txt` | 22 | `OK` |
| `v2-messages-realtime-qa-publication-repair-recertification-r1-20261103/SHA256SUMS.txt` | 30 | `OK` after external reconciliation |

```text
ARTIFACT_HASHES_RECONCILED = YES
REASON = all referenced manifests verify at gate close; the realtime package was reconciled by its writer during the gate
```

## 12. Import boundary confirmation

The existing executor confirms the boundary:

```text
ALLOWED_WRITE_TABLES = public.messages, public.import_ledger
ALLOWED_VERBS        = POST, PATCH
NO DELETE            = true
NO DDL               = true
NO RPC               = true
NO AUTH USERS        = true
NO PROFILES WRITES   = true
NO OPIN WRITES       = true
NO PHOTO/STORAGE     = true
NO UNRELATED ROWS    = true
```

See `IMPORT_BOUNDARY.md` for the exact row, column, and filter rules.
