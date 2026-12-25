# ARTIFACT HASH MATRIX — V2 PRODUCTION PROMOTION

```text
GATE      = V2_PRODUCTION_PROMOTION_MASTER_BUNDLE_PREP_R1
ALGORITHM = SHA-256
BASE      = v2-integration/preserved/
VERIFIED  = 2026-11-03 (local, read-only)
```

Cada fila identifica un archivo por ruta relativa a `preserved/` y SHA-256.
Los bytes se incluyen para detectar cambios de tamaño aunque el contenido
compile. Ningún archivo de este documento fue modificado.

## 1. Preflight / catálogo

| ID | Ruta | Bytes | SHA-256 |
|---|---|---:|---|
| PRE-01 | `v2-production-catalog-canonical-migration-prep-r1-20261103/PRODUCTION_CATALOG_READONLY.sql` | 11135 | `5fd51b685265906c4f35cc4e78ddcdcaef2b26ca3244e31bccc832bc8c8ae18f` |
| PRE-05 | `v2-production-catalog-canonical-migration-prep-r1-20261103/CATALOG_EXPECTED_OUTPUT.md` | 9633 | `f0de7e2685ecd1f568e0344ed2eb1fc8dcc04b7476b74b2926af6ba0049a4629` |
| — | `v2-production-catalog-canonical-migration-prep-r1-20261103/PRODUCTION_ORDER.md` | 9932 | `ce223e20580c012e85172f241bde6d53d5d4a3c60fe2f04e1c4a1eef59630447` |
| PRE-02 | `p0-canonical-backend-sql-r1/V2_P0_MASTER_VERIFIER_R1_READ_ONLY.sql` | 12086 | `f3a41df909ffd1d747a02522cae6ba9a929140086b5ffc4caec7b760022d33c3` |
| PRE-03 | `p0-canonical-backend-sql-r1/V2_P0_VERIFIER_R1_READ_ONLY.sql` | 18162 | `4d00b51842412dca500da39ca67e61592c4dbaf60a1360758adbfe5088bd4796` |
| PRE-04 | `v2-mvp-principal-production-preflight-r1-20261102/PRODUCTION_VERIFIER_PLAN.md` | 8424 | `e1947305d26f6904d7055376c48cf831d58a1fc879e265eaa570cee3510d8fa7` |
| PRE-06 | `v2-mvp-principal-production-preflight-r1-20261102/PROMOTION_SEQUENCE_CANDIDATE.md` | 8801 | `4014ff3ac4723843d0fc5ab3134f15bcc6a13291c2181fc352844b3803f9a78f` |
| PRE-07 | `p0-canonical-backend-sql-r1/00_APPLY_ORDER.md` | 6890 | `cba888393debda5d7cd247a48756638c4028f5c8b09ae6ea5be437dc2a1f2216` |

## 2. Principal M01–M04

| ID | Ruta | Bytes | SHA-256 |
|---|---|---:|---|
| PRIN-01 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M01_ROOMS_IS_PUBLIC_CANDIDATE.sql` | 3719 | `3e00741ae620eacf3800e63174f5b6768a64c7d68290eaecd1f3c53e4f174de5` |
| PRIN-02 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M01_VERIFIER.sql` | 3531 | `a1f37461aad7f7fb0b13611763ae39d4dedf5f684ac426173e8af66191feb5bb` |
| PRIN-03 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M01_ROLLBACK.sql` | 2655 | `e0fe6469da5228067467e112c162e70f1735967ae036013033b1fb79370f4bad` |
| PRIN-04 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M02_MESSAGES_COMPAT_CANDIDATE.sql` | 4784 | `98716528524a3f32e898fa920eb88de10b07793bc05d82ec04ea2b9db019215c` |
| PRIN-05 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M02_VERIFIER.sql` | 5980 | `4159788f2b3dd6041a75cab8318cc76570cce7ad7e22f96d1e871f858ffc5a3f` |
| PRIN-06 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M02_ROLLBACK.sql` | 2467 | `e29adc1b7d247060708a9a221fcfcf4e7db3b1df0b0b41634b16bca857201f4c` |
| PRIN-07 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M03_PROFILES_EMAIL_CANDIDATE.sql` | 2535 | `80f0bea178327e68dc8a1de8b484fdda7e13f934032aa4e745313eba9bac010f` |
| PRIN-08 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M03_VERIFIER.sql` | 2333 | `233afefecbdd3052a727ac50d21208232d3702b760761ca9e96134eadef92441` |
| PRIN-09 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M03_ROLLBACK.sql` | 1281 | `9eed4e3cbe28b3e0c33de173476567613d8b80e8937f257717872580a67f31cf` |
| PRIN-10 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M04_PROFILES_ACCESS_RESTRICTED_CANDIDATE.sql` | 2904 | `12e60d6b219156a23cb7480e41941a9075cccb0872b77f95d282752f0815c307` |
| PRIN-11 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M04_VERIFIER.sql` | 2508 | `c8b23cbcf94dcd18ae4e5f4bc5aa0f7c7c94cbfa4c7a4861e3ad12bdc012afe8` |
| PRIN-12 | `v2-production-catalog-canonical-migration-prep-r1-20261103/M04_ROLLBACK.sql` | 1378 | `e824410d19f400b3ee9015bdc4d33b51218c586acbfd3b519c8238d84f293fc8` |

## 3. Auth / eligibility y Profile / People / Safety

| ID | Ruta | Bytes | SHA-256 |
|---|---|---:|---|
| AUTH-01 | `p0-canonical-backend-sql-r1/V2_P0_ART01_APP_RULES_R1.sql` | 7984 | `94024d34783da510734661bc9d0ed418716132893318839bd50d7ee67a1700bd` |
| AUTH-02 | `p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql` | 18944 | `aefa9bf3f25a9875b4259f8572a5ed2bdc7e61eb375ad002fda2829c0cb1a064` |
| AUTH-03 | `v2-mvp-auth-rules-eligibility-qa-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` | 3691 | `c279612ae45e82537c7ecd3ad942a7f735909897c830a5fb5dcf02048a4753aa` |
| AUTH-04 | `v2-mvp-auth-rules-eligibility-qa-r1-20261102/READ_ONLY_VERIFIER.sql` | 4611 | `8d398ec288f1bd2c4487dfe13d3610c19637c15b88d1a1de42bdf485464f7517` |
| AUTH-05 | `v2-mvp-auth-rules-eligibility-qa-r1-20261102/ROLLBACK.sql` | 1156 | `9dd84b65b56dbd6950619b910ef5a3fd249beb8586aa06423bf0e283cfd8460f` |
| PPS-01 | `v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` | 5542 | `8cdb65f73640a00dc4ca0275676b83324c7b3300dd9aa0d59c74ef6059ff8fbe` |
| PPS-02 | `v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/READ_ONLY_VERIFIER.sql` | 15577 | `a092f38c0cd323b417c71cf3f03a1bfff2d8f635427478d09a22f3a2e531b925` |
| PPS-03 | `v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/ROLLBACK_PROFILE_PRIVILEGES.sql` | 1718 | `665c879110b5c03aad6bc5dc3ebe1d01bd5bb2244b784235bbc761f837256021` |
| PPS-04 | `v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_SAFETY_REPORT_TARGET.sql` | 6467 | `461a930cdfc1930001b1ddbff53478265651b64836d5cb77c65d7e062c85ab1a` |
| PPS-05 | `v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/ROLLBACK_SAFETY_REPORT_TARGET.sql` | 2878 | `6c1f2cdd2a397f9c46f6fc63fd5556dd304b2eb66052eb486a0a52d280a4fab0` |
| PPS-06 | `p0-canonical-backend-sql-r1/V2_P0_ART02_SAFETY_R1.sql` | 14712 | `a638ff5e8c89ca614bdaa97892a7f88b50b0695e7805fd6224b962ff8dade319` |
| PPS-07 | `p0-canonical-backend-sql-r1/V2_P0_ART04_PRESENCE_R1.sql` | 6778 | `d33f8b33dc1dd5786819b425a9cf079a0cd72063f2cc12bc6d6119052fad3c00` |
| PPS-08 | `p0-canonical-backend-sql-r1/V2_P0_ART06_PROFILE_PRIVACY_R1.sql` | 10307 | `87965e42879f3ceff3a3a0608b8e14461c7d2655408f1fb0bcfe18c3e7eee72b` |
| SUP-03 | `p0-canonical-backend-sql-r1/V2_P0_ART03_PHOTO_RULES_R1.sql` | 4445 | `1c01b85d9e0c11d11fc8fd96b91e7dc686fb0c3160a696d370ef15dedadfd1ca` |

## 4. Photo P1 (schema, Storage, verifier, rollback)

| ID | Ruta | Bytes | SHA-256 |
|---|---|---:|---|
| PHOTO-01 | `v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_CANONICAL_CANDIDATE.sql` | 34232 | `6542b7aae12ffdc835fdd0479cae0a10848a65179497d57dbfa01c82701b3972` |
| PHOTO-02 | `v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_VERIFIER_READONLY.sql` | 19406 | `cd0f04568ab40c398b15b9e1531b3f676c73e434b174a10325b3d2237034d021` |
| PHOTO-03 | `v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_ROLLBACK.sql` | 7011 | `2fbab03bce8ac8d1ada16ee3fd39d2282cdb08d8ca2879b9998489ba0a2bf008` |
| PHOTO-21 | `v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_STORAGE_CONFIG.md` | 3515 | `321f949029ce6c10938c21f3f7c0997dc5e80b2dedc1c78605bcfa8ff03fdcec` |
| PHOTO-22 | `v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_WORKER_ENV_CONTRACT.md` | 4674 | `e84a7f03f192f055f13636515327ab64d32acb97cb2c4a32a678e9d82f5e87dc` |
| PHOTO-23 | `v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_WORKER_SYSTEMD_CONTRACT.md` | 3723 | `217de099ed54bb9c48895e4fd36f37608589174987572faa871d60a2794aedac` |
| PHOTO-24 | `v2-photo-p1-canonical-production-package-r1-20261103/BLOCK_GRANT_INVALIDATION_TEST_PLAN.md` | 3435 | `c0829b6e93cc474263db2c79165f0f0ab8bb8d38fcf93d5cb9202191fcf31447` |
| PHOTO-25 | `v2-photo-p1-canonical-production-package-r1-20261103/PRODUCTION_PROMOTION_ORDER.md` | 4416 | `21798e2e4743cadcf7f55014a37a88cd745a3595b15f70c23f1d2df35f396a3f` |

## 5. Worker — código y parches

| ID | Ruta | Bytes | SHA-256 |
|---|---|---:|---|
| PHOTO-04 | `v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff` | 2216 | `212de2d61e95f4d0213c9bb81fac34143a9f9adeaf10beab989a69f9f30d2678` |
| PHOTO-05 | `v2-photo-worker-type-safety-closure-r1-20261103/PHOTO_WORKER_TYPE_SAFETY_CANDIDATE.diff` | 3258 | `14664c0f6b7047bba6f97823480c418db57ae44f19185dffe79e1267d2723348` |
| SUP-01 | `v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql` | 30195 | `82b3c0369008c6c9a651fc19ab21aae34707032eb6cf58192667d179f27a9fc2` |
| SUP-02 | `v2-photo-production-promotion-preflight-r1-20261102/WORKER_PRODUCTION_PATCH.diff` | 2218 | `0b212eee1a4c5d15d61f0efde07ac8de6fbb1d4c27670ba07ff1145b67d58c4f` |

`PHOTO-04` y `SUP-02` difieren en **2 bytes** de espacios finales. El parche
vigente es `PHOTO-04`.

## 6. Worker — runtime package

| ID | Ruta | Bytes | SHA-256 |
|---|---|---:|---|
| PHOTO-06 | `v2-photo-worker-production-runtime-package-r1-20261102/MANIFEST.json` | 4565 | `b151783b628d94b1d2b8fd72a4be5a5376d6e8d12da2b1c385fd60dd3a33094a` |
| PHOTO-07 | `v2-photo-worker-production-runtime-package-r1-20261102/RUNBOOK.md` | 9813 | `936706a31d3f9b3199bdc4a11c6df3533479f5f9fb1f83d8c2f53120f29bccd7` |
| PHOTO-08 | `v2-photo-worker-production-runtime-package-r1-20261102/systemd/chactivo-photo-worker.service` | 856 | `a45b70d6411687b15e28b3d8201cc7a2ebf66ff72aa64c1a742261b7a7407cb9` |
| PHOTO-09 | `v2-photo-worker-production-runtime-package-r1-20261102/env/photo-worker.env.example` | 402 | `31c46b264c04004cf4b8de601495b6974794fe18604e97782b1bca374581b420` |
| PHOTO-10 | `v2-photo-worker-production-runtime-package-r1-20261102/scripts/apply-patch.sh` | 1555 | `b01d8a0cab1992b4017313a87606126511362c99e28953d2905179efdeb9b3a4` |
| PHOTO-11 | `v2-photo-worker-production-runtime-package-r1-20261102/scripts/install.sh` | 2540 | `ee6c834854db80077a1834e45948ecd1150b90bcebbdc2d11f03e470d1ca866b` |
| PHOTO-12 | `v2-photo-worker-production-runtime-package-r1-20261102/scripts/precheck.sh` | 1924 | `1ec3535e028677f9fc2750ca9dc535bf6d05024be66ff8c7942a71ab422eeb95` |
| PHOTO-13 | `v2-photo-worker-production-runtime-package-r1-20261102/scripts/env-verify.sh` | 1696 | `3d57cc66a078e23eb26b69c8b7fc08de1fdb7499f3a8d0f333f7a685dc0c1ca2` |
| PHOTO-14 | `v2-photo-worker-production-runtime-package-r1-20261102/scripts/ready-check.sh` | 912 | `0db6c2aaddca595d1f006b590d398291f1b2271fefed6f61464f7719a132c57c` |
| PHOTO-15 | `v2-photo-worker-production-runtime-package-r1-20261102/scripts/health-check.sh` | 904 | `9fd703d9133aaa1cadc09808f97a5c28825ea87a868b216c1a45b2736bf3698d` |
| PHOTO-16 | `v2-photo-worker-production-runtime-package-r1-20261102/scripts/backlog-check.sh` | 1776 | `adc73ac4b0f6bf5592633fff9eddc78e77a9baf77c6c06ec911df31971c0b0ed` |
| PHOTO-17 | `v2-photo-worker-production-runtime-package-r1-20261102/scripts/stop-worker.sh` | 518 | `c92fe58a2e88c3b6a57fd97921eccc32a0213325b37d05ffa24a472a26e7222a` |
| PHOTO-18 | `v2-photo-worker-production-runtime-package-r1-20261102/scripts/rollback-operativo.sh` | 1548 | `fff90f07c5b5eb65f786d6d4f91c1ac9d2ea07d98a7ce1f99d26404c103e5119` |
| PHOTO-19 | `v2-photo-worker-production-runtime-package-r1-20261102/scripts/smoke.sh` | 901 | `0d69442a668e27518f212f79b0168deaff0d17ca3e4080d8375564df532befbe` |
| PHOTO-20 | `v2-photo-worker-production-runtime-package-r1-20261102/scripts/smoke-production.ts` | 16760 | `a16c539035b2163202fc9d1263fd6a7f6513918ba379a308805a75079fed2708` |

## 7. Verificación de integridad

Desde `v2-integration/preserved/`, cada fila se puede comprobar con:

```bash
sha256sum <ruta>
```

Ejemplo:

```bash
sha256sum v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_CANONICAL_CANDIDATE.sql
# 6542b7aa...  PHOTO_P1_CANONICAL_CANDIDATE.sql
```

`SHA256SUMS.txt` cubre los archivos de **este gate**; las tablas anteriores
cubren los artefactos **referenciados**. No se modificó ninguno.

## 8. Invariantes

```text
ARTIFACTS_REFERENCED = 61
ARTIFACTS_SUPERSEDED = 3
ARTIFACTS_MODIFIED   = 0
HASH_ALGORITHM       = SHA-256
```
