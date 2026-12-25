# Firebase Auth Artifact Inventory

| FILE | PACKAGE / ROLE | GATE | DATE | STATUS |
|---|---|---|---|---|
| `V2_FIREBASE_AUTH_TO_SUPABASE_IDENTITY_MIGRATION_AUDIT_R1.md` | Root audit; identity, hash and map analysis | `V2_FIREBASE_AUTH_TO_SUPABASE_IDENTITY_MIGRATION_AUDIT_R1` | 2026-10-31 | `COMPLETE / EXECUTION_BLOCKED` |
| `V2_REGISTERED_FIREBASE_USERS_MIGRATION_FOUNDATION_R1.md` | Root foundation; synthetic QA and owner decision | `V2_REGISTERED_FIREBASE_USERS_MIGRATION_FOUNDATION_R1` | 2026-10-31 | `USE_REREGISTRATION` |
| `V2_IDENTITY_MIGRATION_QA_SYNTHETIC_EVIDENCE_R1.md` | Root preserved QA evidence | foundation dependency | 2026-10-31 | `PASSWORD_QA_PROVEN / TRIGGER_NOT_CERTIFIED / QA_RESTORED` |
| `V2_IDENTITY_MIGRATION_RUNBOOK_R1.md` | Root procedure, not execution | runbook | 2026-10-31 | `FOUNDATION / NOT_EXECUTED` |
| `V2_IDENTITY_MIGRATION_MAPPING_VERIFIER_R1.sql` | Read-only map verifier | identity migration | 2026-10-31 | `READ_ONLY / NOT_RUN_BY_THIS_GATE` |
| `V2_IDENTITY_MIGRATION_PRODUCTION_PREREQUISITES_R1.sql` | Proposed map/trigger patch | identity migration | 2026-10-31 | `PROPOSED / NOT_EXECUTED` |
| `V2_IDENTITY_MIGRATION_ROLLBACK_PLAN_R1.md` | Future import rollback plan | identity migration | 2026-10-31 | `R0 / NO_REAL_IMPORT` |
| `V2_FIREBASE_TO_SUPABASE_CODE_PATH_MAPPING_R1.md` | Runtime reader/writer and adapter audit | code path mapping | 2026-10-31 | `COMPLETE / NO_FRONTEND_MIGRATOR` |
| `V2_FIREBASE_PRINCIPAL500_AND_OPIN_EXPORT_PREP_R1.md` | Historical export preparation | export prep | 2026-10-31 | `QUOTA_BLOCKED / AUTH_EXPORT_NOT_RETAINED` |
| `V2_FIREBASE_LEGACY_DATA_CENSUS_R1.md` | Historical Firebase census | census | 2026-10-31 | `BLOCKED_OR_PARTIAL; AUTH_COUNTS_NOT_CURRENTLY_REUSED` |
| `supabase/migrations/202608270001_identity_profiles.sql` | `user_migration_map` DDL and Supabase profile foundation | canonical migration | 2026-08-27 | `LOCAL_PREPARED / NOT PROOF OF EXECUTION` |
| `src/config/firebase.js` | Legacy Firebase compatibility client | runtime source | current | `COMPATIBILITY_PATH / NO NEW WRITES INTENDED` |
| `src/config/authProvider.js` | Auth provider selector | CH-01 A4 | 2026-10-16 | `DEFAULT_FIREBASE` |
| `src/bridges/chat2/authBridge.js` | Session normalization bridge | Chat2 runtime | current | `SUPABASE_PROVENANCE_ONLY / NOT MIGRATION` |

## Important counts

The 2026-10-31 foundation artifact records an export read outside the repo: `17,743` total Firebase Auth records, `1,518` email/password, `16,225` anonymous, `0` `emailVerified=true`, `1,518` `emailVerified=false`, `1,518` with `passwordHash`, `6` duplicate normalized-email groups covering `18` accounts, and `0` real users imported. The export was deleted and is not retained in the repository. These counts are historical evidence from that artifact, not a current live query.
