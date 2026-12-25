# MASTER PROMOTION MANIFEST — CHACTIVO V2

```text
GATE            = V2_PRODUCTION_PROMOTION_MASTER_BUNDLE_PREP_R1
MODE            = LOCAL / READ_ONLY / PRESERVED_ARTIFACTS_ONLY
DATE            = 2026-11-03
AGENT           = MORADO / AGENTE 2
QA              = lbabocnkvdxjuddbaarn
PRODUCTION      = uvggszuvxdrdbaaedqyr
QA_CHANGED      = NO
PRODUCTION_CHANGED = NO
SQL_EXECUTED    = NO
DEPLOY          = NO
PUSH            = NO
VERDICT         = PARTIAL / NAMED_PRODUCTION_BUNDLE_GAPS
```

Este bundle **referencia** artefactos existentes. No crea una migración
gigante, no fusiona SQL, no cambia la semántica de ningún candidato y no
autoriza ninguna ejecución. Cada unidad conserva su propio preflight,
migración, verifier y rollback.

## 1. Reglas del bundle

1. Un artefacto por fila; la ruta y el SHA-256 son la identidad.
2. Ningún fixture, recibo QA, import Principal500, import OPIN, Norms, copy
   legal ni evidencia QA entra en la secuencia de Production.
3. El orden sale del DAG de dependencias (`DEPENDENCY_ORDER.md`), no del
   ejemplo del gate.
4. Todo `SUPERSEDED` queda listado con `DO_NOT_EXECUTE`.
5. Production sigue `NOT_APPLIED` en todas las unidades.
6. Este bundle no resuelve los blockers; sólo los registra.

## 2. Contrato vigente de `messages`

Actualizado con el resultado certificado de
`V2_QA_MESSAGES_SCHEMA_PRINCIPAL500_RECONCILIATION_R1` y el estado de
Production medido en el preflight:

```text
client_id      = CANONICAL (text, nullable, check 8..160, índice único parcial)
edited_at      = CANONICAL (timestamptz, nullable)
is_historical  = NOT A messages COLUMN
```

- `is_historical` sólo existe en `opin_posts` / `opin_comments`.
- El verifier R2 que consulta `messages.is_historical` es
  `R2_VERIFIER_CONTRACT_DRIFT` (propiedad de CIAN) y no se corrige aquí.
- Production ya tiene `client_id` y `edited_at`; M02 no las recrea.
- M02 sólo añade `legacy_source` y `historical_author`, más el trigger
  `KEEP_AND_POPULATE` de `username`.

## 3. Registro de artefactos por dominio

### 3.1 Preflight y captura de catálogo

| ID | GATE | COMPONENT | ARTIFACT_PATH | SHA256 | CLASS | DEPENDENCIES | ORDER | QA_CERTIFICATION | PRODUCTION_STATUS |
|---|---|---|---|---|---|---|---|---|---|
| PRE-01 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | Catálogo read-only | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/PRODUCTION_CATALOG_READONLY.sql` | `5fd51b685265906c4f35cc4e78ddcdcaef2b26ca3244e31bccc832bc8c8ae18f` | READ_ONLY_VERIFIER | Autorización de ventana | P00 | N/A (read-only) | PREPARED_NOT_EXECUTED |
| PRE-02 | V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1 | Master verifier P0 | `preserved/p0-canonical-backend-sql-r1/V2_P0_MASTER_VERIFIER_R1_READ_ONLY.sql` | `f3a41df909ffd1d747a02522cae6ba9a929140086b5ffc4caec7b760022d33c3` | READ_ONLY_VERIFIER | AUTH-01/02, PPS-06/07/08 | P07 | N/A (read-only) | NOT_EXECUTED |
| PRE-03 | V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1 | Verifier P0 | `preserved/p0-canonical-backend-sql-r1/V2_P0_VERIFIER_R1_READ_ONLY.sql` | `4d00b51842412dca500da39ca67e61592c4dbaf60a1360758adbfe5088bd4796` | READ_ONLY_VERIFIER | AUTH-01/02, PPS-06/07/08 | P07 | N/A (read-only) | NOT_EXECUTED |
| PRE-04 | V2_MVP_PRINCIPAL_PRODUCTION_PREFLIGHT_R1 | Plan de verifier Principal | `preserved/v2-mvp-principal-production-preflight-r1-20261102/PRODUCTION_VERIFIER_PLAN.md` | `e1947305d26f6904d7055376c48cf831d58a1fc879e265eaa570cee3510d8fa7` | READ_ONLY_VERIFIER | PRIN-01..12 | P07 | N/A (read-only) | NOT_EXECUTED |
| PRE-05 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | Interpretación del catálogo | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/CATALOG_EXPECTED_OUTPUT.md` | `f0de7e2685ecd1f568e0344ed2eb1fc8dcc04b7476b74b2926af6ba0049a4629` | READ_ONLY_VERIFIER | PRE-01 | P00 | N/A | REFERENCE |
| PRE-06 | V2_MVP_PRINCIPAL_PRODUCTION_PREFLIGHT_R1 | Secuencia Principal | `preserved/v2-mvp-principal-production-preflight-r1-20261102/PROMOTION_SEQUENCE_CANDIDATE.md` | `4014ff3ac4723843d0fc5ab3134f15bcc6a13291c2181fc352844b3803f9a78f` | READ_ONLY_VERIFIER | PRE-01 | P00 | N/A | REFERENCE |
| PRE-07 | V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1 | Orden P0 | `preserved/p0-canonical-backend-sql-r1/00_APPLY_ORDER.md` | `cba888393debda5d7cd247a48756638c4028f5c8b09ae6ea5be437dc2a1f2216` | READ_ONLY_VERIFIER | PRE-01 | P00 | N/A | REFERENCE |

### 3.2 Auth / eligibility

| ID | GATE | COMPONENT | ARTIFACT_PATH | SHA256 | CLASS | DEPENDENCIES | ORDER | QA_CERTIFICATION | PRODUCTION_STATUS |
|---|---|---|---|---|---|---|---|---|---|
| AUTH-01 | V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1 | `product_rules` + `app_get_rules()` | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART01_APP_RULES_R1.sql` | `94024d34783da510734661bc9d0ed418716132893318839bd50d7ee67a1700bd` | PRODUCTION_CANDIDATE | AUTH role; PRE-01 | P03A | NOT_EXECUTED_DESIGN_ONLY | NOT_APPLIED |
| AUTH-02 | V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1 | Onboarding / `is_eligible` | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql` | `aefa9bf3f25a9875b4259f8572a5ed2bdc7e61eb375ad002fda2829c0cb1a064` | PRODUCTION_CANDIDATE | PHOTO-01 (P1A), PRIN-12 (M04), AUTH-01 | P03D | NOT_EXECUTED_DESIGN_ONLY | NOT_APPLIED |
| AUTH-03 | V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1 | Trigger de alta de perfil | `preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` | `c279612ae45e82537c7ecd3ad942a7f735909897c830a5fb5dcf02048a4753aa` | PRODUCTION_CANDIDATE | PRIN-10 (M03), AUTH-02 | P03G | QA_EVIDENCE_MISSING | NOT_APPLIED |
| AUTH-04 | V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1 | Verifier del trigger | `preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/READ_ONLY_VERIFIER.sql` | `8d398ec288f1bd2c4487dfe13d3610c19637c15b88d1a1de42bdf485464f7517` | READ_ONLY_VERIFIER | AUTH-03 | P03G | N/A (read-only) | NOT_EXECUTED |
| AUTH-05 | V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1 | Rollback del trigger | `preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/ROLLBACK.sql` | `9dd84b65b56dbd6950619b910ef5a3fd249beb8586aa06423bf0e283cfd8460f` | PRODUCTION_CANDIDATE | AUTH-03 | P03G | N/A | READY |

`V2_P0_ART03_PHOTO_RULES_R1.sql` queda **SUPERSEDED** por PHOTO-01 (P1A), que
crea `platform_settings`, siembra `photo_rules` y publica `photo_get_rules()` /
`photo_rules()` en la misma unidad. No se ejecuta ART03 después de P1A.

### 3.3 Profile / People / Safety

| ID | GATE | COMPONENT | ARTIFACT_PATH | SHA256 | CLASS | DEPENDENCIES | ORDER | QA_CERTIFICATION | PRODUCTION_STATUS |
|---|---|---|---|---|---|---|---|---|---|
| PPS-01 | V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1 | Privilegios de columna de `profiles` | `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` | `8cdb65f73640a00dc4ca0275676b83324c7b3300dd9aa0d59c74ef6059ff8fbe` | PRODUCTION_CANDIDATE | PRE-01 (snapshot de grants) | P01A | QA_REPAIR_EQUIVALENT_97/97; CANDIDATE_NOT_EXECUTED | NOT_APPLIED |
| PPS-02 | V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1 | Verifier de privilegios y safety | `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/READ_ONLY_VERIFIER.sql` | `a092f38c0cd323b417c71cf3f03a1bfff2d8f635427478d09a22f3a2e531b925` | READ_ONLY_VERIFIER | PPS-01, PPS-04 | P01A / P03F | N/A (read-only) | NOT_EXECUTED |
| PPS-03 | V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1 | Rollback de privilegios | `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/ROLLBACK_PROFILE_PRIVILEGES.sql` | `665c879110b5c03aad6bc5dc3ebe1d01bd5bb2244b784235bbc761f837256021` | PRODUCTION_CANDIDATE | PPS-01 | P01A | N/A | READY |
| PPS-04 | V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1 | `safety_report` target-aware | `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_SAFETY_REPORT_TARGET.sql` | `461a930cdfc1930001b1ddbff53478265651b64836d5cb77c65d7e062c85ab1a` | PRODUCTION_CANDIDATE | AUTH-01, PPS-06, AUTH-02, PRIN-06 (M01), PRIN-12 (M04) | P03F | QA_BEHAVIOR_97/97; CANDIDATE_NOT_EXECUTED | NOT_APPLIED |
| PPS-05 | V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1 | Rollback safety target | `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/ROLLBACK_SAFETY_REPORT_TARGET.sql` | `6c1f2cdd2a397f9c46f6fc63fd5556dd304b2eb66052eb486a0a52d280a4fab0` | PRODUCTION_CANDIDATE | PPS-04 | P03F | N/A | READY |
| PPS-06 | V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1 | `blocks` + columnas `reports` + safety RPC | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART02_SAFETY_R1.sql` | `a638ff5e8c89ca614bdaa97892a7f88b50b0695e7805fd6224b962ff8dade319` | PRODUCTION_CANDIDATE | AUTH-01 | P03B | NOT_EXECUTED_DESIGN_ONLY | NOT_APPLIED |
| PPS-07 | V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1 | `presence_leases` + presence RPC | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART04_PRESENCE_R1.sql` | `d33f8b33dc1dd5786819b425a9cf079a0cd72063f2cc12bc6d6119052fad3c00` | PRODUCTION_CANDIDATE | PRE-01; `rooms`/`profiles` existentes | P03C | NOT_EXECUTED_DESIGN_ONLY | NOT_APPLIED |
| PPS-08 | V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1 | `profile_privacy` + `person_card()` | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART06_PROFILE_PRIVACY_R1.sql` | `87965e42879f3ceff3a3a0608b8e14461c7d2655408f1fb0bcfe18c3e7eee72b` | PRODUCTION_CANDIDATE | PPS-06, PPS-07, AUTH-02 | P03E | NOT_EXECUTED_DESIGN_ONLY | NOT_APPLIED |

`PPS-07` se incluye porque `PPS-08` (`person_card`) depende de
`presence_leases`; excluirlo dejaría una arista rota en el DAG.

### 3.4 Principal

| ID | GATE | COMPONENT | ARTIFACT_PATH | SHA256 | CLASS | DEPENDENCIES | ORDER | QA_CERTIFICATION | PRODUCTION_STATUS |
|---|---|---|---|---|---|---|---|---|---|
| PRIN-01 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M01 candidate `rooms.is_public` | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M01_ROOMS_IS_PUBLIC_CANDIDATE.sql` | `3e00741ae620eacf3800e63174f5b6768a64c7d68290eaecd1f3c53e4f174de5` | PRODUCTION_CANDIDATE | PRE-01 | P01D | LOCAL_VALIDATION_PASS; QA_NOT_APPLIED | NOT_APPLIED |
| PRIN-02 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M01 verifier | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M01_VERIFIER.sql` | `a1f37461aad7f7fb0b13611763ae39d4dedf5f684ac426173e8af66191feb5bb` | READ_ONLY_VERIFIER | PRIN-01 | P01D | N/A | NOT_EXECUTED |
| PRIN-03 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M01 rollback | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M01_ROLLBACK.sql` | `e0fe6469da5228067467e112c162e70f1735967ae036013033b1fb79370f4bad` | PRODUCTION_CANDIDATE | PRIN-01 | P01D | N/A | READY |
| PRIN-04 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M02 candidate `messages` compat | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M02_MESSAGES_COMPAT_CANDIDATE.sql` | `98716528524a3f32e898fa920eb88de10b07793bc05d82ec04ea2b9db019215c` | PRODUCTION_CANDIDATE | PRE-01 | P01E | LOCAL_VALIDATION_PASS; QA_NOT_APPLIED | NOT_APPLIED |
| PRIN-05 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M02 verifier | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M02_VERIFIER.sql` | `4159788f2b3dd6041a75cab8318cc76570cce7ad7e22f96d1e871f858ffc5a3f` | READ_ONLY_VERIFIER | PRIN-04 | P01E | N/A | NOT_EXECUTED |
| PRIN-06 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M02 rollback | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M02_ROLLBACK.sql` | `e29adc1b7d247060708a9a221fcfcf4e7db3b1df0b0b41634b16bca857201f4c` | PRODUCTION_CANDIDATE | PRIN-04 | P01E | N/A | READY |
| PRIN-07 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M03 candidate `profiles.email` | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M03_PROFILES_EMAIL_CANDIDATE.sql` | `80f0bea178327e68dc8a1de8b484fdda7e13f934032aa4e745313eba9bac010f` | PRODUCTION_CANDIDATE | PPS-01, PRE-01 | P01B | LOCAL_VALIDATION_PASS; QA_NOT_APPLIED | NOT_APPLIED |
| PRIN-08 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M03 verifier | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M03_VERIFIER.sql` | `233afefecbdd3052a727ac50d21208232d3702b760761ca9e96134eadef92441` | READ_ONLY_VERIFIER | PRIN-07 | P01B | N/A | NOT_EXECUTED |
| PRIN-09 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M03 rollback | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M03_ROLLBACK.sql` | `9eed4e3cbe28b3e0c33de173476567613d8b80e8937f257717872580a67f31cf` | PRODUCTION_CANDIDATE | PRIN-07 | P01B | N/A | READY |
| PRIN-10 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M04 candidate `profiles.access_restricted` | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M04_PROFILES_ACCESS_RESTRICTED_CANDIDATE.sql` | `12e60d6b219156a23cb7480e41941a9075cccb0872b77f95d282752f0815c307` | PRODUCTION_CANDIDATE | PPS-01, PRE-01 | P01C | LOCAL_VALIDATION_PASS; QA_NOT_APPLIED | NOT_APPLIED |
| PRIN-11 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M04 verifier | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M04_VERIFIER.sql` | `c8b23cbcf94dcd18ae4e5f4bc5aa0f7c7c94cbfa4c7a4861e3ad12bdc012afe8` | READ_ONLY_VERIFIER | PRIN-10 | P01C | N/A | NOT_EXECUTED |
| PRIN-12 | V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1 | M04 rollback | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M04_ROLLBACK.sql` | `e824410d19f400b3ee9015bdc4d33b51218c586acbfd3b519c8238d84f293fc8` | PRODUCTION_CANDIDATE | PRIN-10 | P01C | N/A | READY |

Corrección de orden respecto de `PRODUCTION_ORDER.md`: el trigger de alta
(AUTH-03) se coloca **después** de AUTH-02, porque su propia lista de
dependencias exige ART05. El orden anterior (C4 antes de D3) era circular.

### 3.5 Photo P1 y worker

| ID | GATE | COMPONENT | ARTIFACT_PATH | SHA256 | CLASS | DEPENDENCIES | ORDER | QA_CERTIFICATION | PRODUCTION_STATUS |
|---|---|---|---|---|---|---|---|---|---|
| PHOTO-01 | V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1 | P1A schema + Storage | `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_CANONICAL_CANDIDATE.sql` | `6542b7aae12ffdc835fdd0479cae0a10848a65179497d57dbfa01c82701b3972` | PRODUCTION_CANDIDATE | PRE-01; `user-media` marker | P02A | LOCAL_MOCK_PASS_29/29; QA_STRUCTURAL_CERTIFIED | NOT_APPLIED |
| PHOTO-02 | V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1 | P1C verifier | `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_VERIFIER_READONLY.sql` | `cd0f04568ab40c398b15b9e1531b3f676c73e434b174a10325b3d2237034d021` | READ_ONLY_VERIFIER | PHOTO-01 | P02C | N/A (read-only) | NOT_EXECUTED |
| PHOTO-03 | V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1 | P1 rollback | `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_ROLLBACK.sql` | `2fbab03bce8ac8d1ada16ee3fd39d2282cdb08d8ca2879b9998489ba0a2bf008` | PRODUCTION_CANDIDATE | PHOTO-01 | P02A | N/A | READY |
| PHOTO-04 | V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1 | P1D worker production patch | `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff` | `212de2d61e95f4d0213c9bb81fac34143a9f9adeaf10beab989a69f9f30d2678` | PRODUCTION_CANDIDATE | Release `approved`; PHOTO-05 (disjunto) | P02D | APPLY_CHECK_PASS; NOT_APPLIED | NOT_APPLIED |
| PHOTO-05 | V2_PHOTO_WORKER_TYPE_SAFETY_CLOSURE_R1 | Type-safety build patch | `preserved/v2-photo-worker-type-safety-closure-r1-20261103/PHOTO_WORKER_TYPE_SAFETY_CANDIDATE.diff` | `14664c0f6b7047bba6f97823480c418db57ae44f19185dffe79e1267d2723348` | PRODUCTION_CANDIDATE | Release tree | P02D | LOCAL_APPLY_CERTIFIED; 85/85 | APPLIED_TO_WORKSPACE_NOT_COMMITTED |
| PHOTO-06 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | Runtime package manifest | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/MANIFEST.json` | `b151783b628d94b1d2b8fd72a4be5a5376d6e8d12da2b1c385fd60dd3a33094a` | PRODUCTION_CANDIDATE | P1D | P02E | READY_NOT_INSTALLED | NOT_APPLIED |
| PHOTO-07 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | Runbook operativo | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/RUNBOOK.md` | `936706a31d3f9b3199bdc4a11c6df3533479f5f9fb1f83d8c2f53120f29bccd7` | PRODUCTION_CANDIDATE | Host | P02E | READY | NOT_APPLIED |
| PHOTO-08 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | systemd unit | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/systemd/chactivo-photo-worker.service` | `a45b70d6411687b15e28b3d8201cc7a2ebf66ff72aa64c1a742261b7a7407cb9` | PRODUCTION_CANDIDATE | Host | P02E | READY_NOT_INSTALLED | NOT_APPLIED |
| PHOTO-09 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | Env template (sin secretos) | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/env/photo-worker.env.example` | `31c46b264c04004cf4b8de601495b6974794fe18604e97782b1bca374581b420` | PRODUCTION_CANDIDATE | Host | P02E | READY_NO_SECRETS | NOT_APPLIED |
| PHOTO-10 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | `apply-patch.sh` | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/apply-patch.sh` | `b01d8a0cab1992b4017313a87606126511362c99e28953d2905179efdeb9b3a4` | PRODUCTION_CANDIDATE | PHOTO-04 | P02E | READY_NOT_EXECUTED | NOT_APPLIED |
| PHOTO-11 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | `install.sh` | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/install.sh` | `ee6c834854db80077a1834e45948ecd1150b90bcebbdc2d11f03e470d1ca866b` | PRODUCTION_CANDIDATE | Host | P02E | READY_NOT_EXECUTED | NOT_APPLIED |
| PHOTO-12 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | `precheck.sh` | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/precheck.sh` | `1ec3535e028677f9fc2750ca9dc535bf6d05024be66ff8c7942a71ab422eeb95` | PRODUCTION_CANDIDATE | Host | P02E | READY_NOT_EXECUTED | NOT_APPLIED |
| PHOTO-13 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | `env-verify.sh` | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/env-verify.sh` | `3d57cc66a078e23eb26b69c8b7fc08de1fdb7499f3a8d0f333f7a685dc0c1ca2` | PRODUCTION_CANDIDATE | Host | P02E | READY_NOT_EXECUTED | NOT_APPLIED |
| PHOTO-14 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | `ready-check.sh` | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/ready-check.sh` | `0db6c2aaddca595d1f006b590d398291f1b2271fefed6f61464f7719a132c57c` | PRODUCTION_CANDIDATE | Worker start | P02F | READY_NOT_EXECUTED | NOT_APPLIED |
| PHOTO-15 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | `health-check.sh` | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/health-check.sh` | `9fd703d9133aaa1cadc09808f97a5c28825ea87a868b216c1a45b2736bf3698d` | PRODUCTION_CANDIDATE | Worker start | P02F | READY_NOT_EXECUTED | NOT_APPLIED |
| PHOTO-16 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | `backlog-check.sh` | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/backlog-check.sh` | `adc73ac4b0f6bf5592633fff9eddc78e77a9baf77c6c06ec911df31971c0b0ed` | PRODUCTION_CANDIDATE | Worker start | P02F | READY_NOT_EXECUTED | NOT_APPLIED |
| PHOTO-17 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | `stop-worker.sh` | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/stop-worker.sh` | `c92fe58a2e88c3b6a57fd97921eccc32a0213325b37d05ffa24a472a26e7222a` | PRODUCTION_CANDIDATE | Worker start | P02F | READY_NOT_EXECUTED | NOT_APPLIED |
| PHOTO-18 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | `rollback-operativo.sh` | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/rollback-operativo.sh` | `fff90f07c5b5eb65f786d6d4f91c1ac9d2ea07d98a7ce1f99d26404c103e5119` | PRODUCTION_CANDIDATE | PHOTO-08 | P02F | READY_NOT_EXECUTED | NOT_APPLIED |
| PHOTO-19 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | `smoke.sh` | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/smoke.sh` | `0d69442a668e27518f212f79b0168deaff0d17ca3e4080d8375564df532befbe` | PRODUCTION_CANDIDATE | P1F | P02G | READY_NOT_EXECUTED | NOT_APPLIED |
| PHOTO-20 | V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1 | `smoke-production.ts` | `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/smoke-production.ts` | `a16c539035b2163202fc9d1263fd6a7f6513918ba379a308805a75079fed2708` | PRODUCTION_CANDIDATE | P1F | P02G | READY_NOT_EXECUTED | NOT_APPLIED |
| PHOTO-21 | V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1 | Storage config (P1B) | `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_STORAGE_CONFIG.md` | `321f949029ce6c10938c21f3f7c0997dc5e80b2dedc1c78605bcfa8ff03fdcec` | READ_ONLY_VERIFIER | PHOTO-01 | P02B | N/A (read-only) | NOT_EXECUTED |
| PHOTO-22 | V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1 | Worker env contract | `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_WORKER_ENV_CONTRACT.md` | `e84a7f03f192f055f13636515327ab64d32acb97cb2c4a32a678e9d82f5e87dc` | PRODUCTION_CANDIDATE | PHOTO-04 | P02D | READY | NOT_APPLIED |
| PHOTO-23 | V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1 | systemd contract | `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_WORKER_SYSTEMD_CONTRACT.md` | `217de099ed54bb9c48895e4fd36f37608589174987572faa871d60a2794aedac` | PRODUCTION_CANDIDATE | Host | P02E | READY | NOT_APPLIED |
| PHOTO-24 | V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1 | Block invalidation test plan | `preserved/v2-photo-p1-canonical-production-package-r1-20261103/BLOCK_GRANT_INVALIDATION_TEST_PLAN.md` | `c0829b6e93cc474263db2c79165f0f0ab8bb8d38fcf93d5cb9202191fcf31447` | READ_ONLY_VERIFIER | PPS-06 (`blocks`) | P02C | NOT_CERTIFIED | NOT_EXECUTED |
| PHOTO-25 | V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1 | Secuencia P1 | `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PRODUCTION_PROMOTION_ORDER.md` | `21798e2e4743cadcf7f55014a37a88cd745a3595b15f70c23f1d2df35f396a3f` | READ_ONLY_VERIFIER | PHOTO-01 | P02 | N/A | REFERENCE |

### 3.6 Storage

| Component | Artefacto | Orden | Nota |
|---|---|---|---|
| Buckets `profile-original`, `profile-blurred` | PHOTO-01 (P1A) | P02A | Se crean en la **misma transacción** que el schema Photo |
| Policy `profile_original_owner_insert` | PHOTO-01 (P1A) | P02A | INSERT only para `authenticated` en su carpeta |
| Verificación SB1–SB7 | PHOTO-21 (P1B) | P02B | Sólo lectura; fallo ⇒ rollback P1A |
| `user-media` | — | — | `DO_NOT_TOUCH`; sólo marcador de target |

No hay un candidato de Storage separado. El orden real es
**P1A (schema + buckets en una transacción) → P1B (verificación)**. No se debe
crear el bucket a mano ni antes de P1A.

### 3.7 RLS / grants

```text
NAMESPACE = RLS_GRANTS_ROOMS_MESSAGES_PROFILES_ONBOARDING
ARTIFACT  = NONE
STATUS    = NAMED_GAP
```

No existe candidato de policies/grants de Production. `PRODUCTION_ORDER.md` lo
deja `BLOCKED_BY_CATALOG_CAPTURE`; este bundle no lo inventa. Ver `NAMED_GAPS.md`.

### 3.8 Realtime / publication

```text
NAMESPACE = REALTIME_PUBLICATION
ARTIFACT  = NONE
STATUS    = NAMED_GAP
```

El ledger marca Realtime `NOT_CERTIFIED`; no hay SQL certificado de
publicación. No se promueve nada.

## 4. Artefactos superados (DO_NOT_EXECUTE)

| ID | ARTIFACT_PATH | SHA256 | CLASS | Sustituido por | Motivo |
|---|---|---|---|---|---|
| SUP-01 | `preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql` | `82b3c0369008c6c9a651fc19ab21aae34707032eb6cf58192667d179f27a9fc2` | SUPERSEDED | PHOTO-01 | P1 canónico es posterior, misma superficie P1, verifier 29/29 |
| SUP-02 | `preserved/v2-photo-production-promotion-preflight-r1-20261102/WORKER_PRODUCTION_PATCH.diff` | `0b212eee1a4c5d15d61f0efde07ac8de6fbb1d4c27670ba07ff1145b67d58c4f` | SUPERSEDED | PHOTO-04 | Diferencia sólo de espacios finales; P1 es la ruta canónica actual |
| SUP-03 | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART03_PHOTO_RULES_R1.sql` | `1c01b85d9e0c11d11fc8fd96b91e7dc686fb0c3160a696d370ef15dedadfd1ca` | SUPERSEDED | PHOTO-01 | P1A crea `platform_settings`, seed `photo_rules`, `photo_get_rules()` y `photo_rules()` |

## 5. Exclusiones explícitas

No entran en la secuencia de Production:

```text
QA fixtures / qa-room-* / actores desechables
QA receipts / QA evidence / proof rows
Principal500 QA import (corpus, executor, adapter, tests)
OPIN historical import
Norms draft / legal copy / public copy
SOCIAL / REQUESTS / PRIVATE_CHAT (ART07/ART08) — fuera de este bundle
root migrations 001–040 — no certificadas para Production
QA_SCHEMA_REPAIR_* y QA_CHAT_OPIN_* — QA-only
```

## 6. Lectura del bundle

- `DEPENDENCY_ORDER.md` — DAG y fases reales.
- `ARTIFACT_HASH_MATRIX.md` — hash, tamaño y clase de cada archivo.
- `QA_TO_PRODUCTION_CLASSIFICATION.md` — por qué cada artefacto es (o no)
  promovible.
- `PREFLIGHT_VERIFIER_ROLLBACK_MATRIX.md` — pre/post/rollback/STOP por paso.
- `NAMED_GAPS.md` — bloqueos registrados, no resueltos.
- `STATUS.json` — estado estructurado.
