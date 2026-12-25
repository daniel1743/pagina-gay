# CHACTIVO V2 — PHOTO PRIVACY / STORAGE QA ACTOR CERTIFICATION R1

```text
GATE = V2_PHOTO_PRIVACY_STORAGE_QA_ACTOR_CERTIFICATION_R1
TARGET_PROJECT_REF = lbabocnkvdxjuddbaarn
TARGET_ENVIRONMENT = QA ONLY
PRODUCTION = uvggszuvxdrdbaaedqyr (NOT TOUCHED)
EXECUTION_DATE = 2026-11-01
```

## Alcance y aislamiento

Se ejecutó la matriz contra QA con dos actores nuevos y etiquetados exclusivamente para este gate. No se usaron los UUID sintéticos de Chat/OPIN. Se crearon perfiles/actores y objetos sintéticos, se ejecutaron las pruebas y se hizo cleanup exacto. No se usaron fotografías reales, no se modificaron schema/policies, no se tocó Production y no se hizo deploy.

```text
PHOTO_ORIGINAL_BUCKET = profile-original
PHOTO_BLURRED_BUCKET = profile-blurred
QA_TEST_ACTORS_AVAILABLE = YES (owner + unrelated viewer)
OWNER_ACTOR = disposable photo-cert-r1 owner
UNRELATED_ACTOR = disposable photo-cert-r1 viewer
REVEAL_ACTOR = same unrelated viewer, with explicit owner grant
TEST_ACTORS_DISPOSABLE = YES
COLLISION_WITH_CHAT_OPIN_FIXTURE_UUIDS = NO
```

### Fixture accounting

| Item | Before | Created by gate | After cleanup |
|---|---:|---:|---:|
| Auth users | 0 | 2 | 0 |
| `profiles` | 0 | 2 | 0 |
| `profile_photo_versions` | 0 for these actors | 3 (2 owner versions + 1 viewer) | 0 |
| original objects | 0 for these actors | 3 | 0 |
| blurred objects | 0 for these actors | 3 | 0 |
| reveal requests | 0 for these actors | 4 | 0 |
| onboarding completions | 0 for these actors | 2 | 0 |
| policy receipts | 0 for these actors | 2 | 0 |
| block rows | 0 | 1 temporary | 0 |

Post-cleanup verification returned zero for profiles, photo versions, reveal requests, onboarding rows, policy receipts and both bucket prefixes; the Auth admin list returned `PHOTO_CERT_AUTH_USERS_REMAINING=0`.

## Result matrix

| Test | Resultado | Evidencia QA ejecutada |
|---|---|---|
| PHOTO-01 — anon original | **PASS** | handler real: `401`, `0` bytes |
| PHOTO-02 — unrelated original | **PASS** | viewer sin grant: `403`, `0` bytes |
| PHOTO-03 — owner original | **PASS** | owner bearer por endpoint server-side: `200`, `2048` bytes; no direct public URL |
| PHOTO-04 — blurred derivative | **PASS** | `200`, `512` bytes desde `profile-blurred`, `private, no-store` |
| PHOTO-05 — authorized reveal | **PASS** | viewer request → owner grant → original `200`, `2048` bytes; `signedURL`, bucket/path y service role ausentes |
| PHOTO-06 — unauthorized reveal | **PASS** | sin grant/revocado: `403`, `0` bytes |
| PHOTO-07 — revoked/expired | **PASS revocation** / **NOT_CERTIFIED expiry** | revoke real: siguiente petición `403`; no existe productor certificado de `expired` |
| PHOTO-08 — block | **PASS** | grant `200` → block → `403`; unblock → sigue `403` |
| PHOTO-09 — foreign overwrite | **PASS** | viewer recibió `400`; hash SHA-256 del original permaneció idéntico |
| PHOTO-10 — foreign delete | **PASS** | viewer recibió `400`; objeto siguió accesible al service role y hash no cambió |
| PHOTO-11 — signed URL/cache | **PASS** | endpoint devuelve bytes proxied, `cache-control: private, no-store`; no URL firmada expuesta; TTL contractual 30 s |
| PHOTO-12 — CSS blur | **PASS** | blur `200` pero solicitud directa no autorizada al original `403`; no es CSS-only |
| PHOTO-13 — enumeration | **PASS** | anon list `200 []`; viewer list `200 []`; viewer HEAD directo `400` |
| PHOTO-14 — replacement invalidation | **PARTIAL** | old owner version `404`, nueva owner version `200`; trigger invalidó versión anterior; viewer post-replacement no se pudo repetir tras cleanup |
| PHOTO-15 — processing/orphan | **NOT_CERTIFIED** | worker/consumer no desplegado en QA; no se fabricó PASS |
| PHOTO-16 — deletion | **PASS cleanup only** / **NOT_CERTIFIED account deletion** | todos los objetos/metadata de este gate eliminados; account deletion sigue design-only |
| PHOTO-17 — service-role boundary | **FAIL** | `profile-original`, `profile-blurred`, `signedURL` y claves no aparecen; el literal `service_role` aparece en 1 asset cliente (`runtime-*.js`) |
| PHOTO-18 — regression | **BLOCKED** | no se obtuvo Content-Range fiable para todas las tablas QA en la consulta post-cleanup; no se marcará PASS por inferencia |

### PHOTO-17 — detalle de exposición

El escaneo actual de `v2-integration/approved/.output/public` devuelve:

```text
service_role = 1 asset (literal de clasificación/capability, no valor secreto)
SUPABASE_SERVICE_ROLE_KEY = 0
serviceRoleKey = 0
profile-original = 0
profile-blurred = 0
signedURL = 0
```

No se observó una clave real ni una ruta de objeto en el cliente. Aun así, el gate exige `SERVICE_ROLE_IN_PUBLIC_BUNDLE = 0`; por eso el resultado formal es `FAIL`, aunque el riesgo observado sea un literal no secreto.

## Actor/access evidence

```text
ANON_ORIGINAL = DENY (401, 0 bytes)
UNRELATED_ORIGINAL = DENY (403, 0 bytes)
OWNER_ORIGINAL = ALLOW only through authenticated server endpoint (200, 2048 bytes)
BLURRED_DERIVATIVE = ALLOW for eligible bearer (200, 512 bytes)
AUTHORIZED_REVEAL = ALLOW after explicit grant (200, 2048 bytes)
REVOKED_REVEAL = DENY on next request (403)
BLOCKED_VIEWER = DENY (403)
UNBLOCK_DOES_NOT_RESURRECT = YES (403 remains)
FOREIGN_OVERWRITE = DENY (400)
FOREIGN_DELETE = DENY (400)
ANON_ENUMERATION = EMPTY / no objects returned
UNRELATED_ENUMERATION = EMPTY / no objects returned
```

The original and blur were separate synthetic objects in separate private buckets. The handler validated bearer identity, `ready` state and authorization on each original request; it consumed any Storage signature server-side and returned bytes only.

## Expiry, processing and deletion boundaries

`photo_revoke_reveal`, block invalidation and version replacement were exercised. Expiry remains `EXPIRY_NOT_IMPLEMENTED_OR_NOT_CERTIFIED`: the schema/state exists, but no certified producer/clock path was available in this gate. The processing worker and orphan cleanup consumer are not deployed, so PHOTO-15 is `NOT_CERTIFIED`. Account deletion is separately design-only; only gate-owned synthetic fixtures were deleted.

## Regression boundary

No Chat/OPIN fixtures were read for mutation, updated, deleted or reused. The gate-owned actor/profile/object/reveal/onboarding rows were isolated by metadata and removed. Because the final REST count probe for all unrelated tables did not return a reliable range, PHOTO-18 remains `BLOCKED`, not PASS.

## Required output

```text
GATE = V2_PHOTO_PRIVACY_STORAGE_QA_ACTOR_CERTIFICATION_R1

PHOTO_01 = PASS
PHOTO_02 = PASS
PHOTO_03 = PASS
PHOTO_04 = PASS
PHOTO_05 = PASS
PHOTO_06 = PASS
PHOTO_07 = PASS_REVOKE / EXPIRY_NOT_IMPLEMENTED_OR_NOT_CERTIFIED
PHOTO_08 = PASS
PHOTO_09 = PASS
PHOTO_10 = PASS
PHOTO_11 = PASS
PHOTO_12 = PASS
PHOTO_13 = PASS
PHOTO_14 = PARTIAL
PHOTO_15 = NOT_CERTIFIED
PHOTO_16 = PASS_CLEANUP_ONLY / ACCOUNT_DELETION_NOT_CERTIFIED
PHOTO_17 = FAIL (literal service_role in 1 public asset; no secret value)
PHOTO_18 = BLOCKED (unrelated-table count evidence incomplete)

ORIGINAL_PRIVATE_QA = YES for tested runtime path
BLURRED_SEPARATE_QA = YES
REVEAL_AUTHORIZATION_QA = YES
BLOCK_INVALIDATION_QA = YES
FOREIGN_OVERWRITE_DENIED = YES
FOREIGN_DELETE_DENIED = YES
SERVICE_ROLE_CLIENT_LEAK = FAIL_LITERAL_ONLY / SECRET_VALUE_NOT_FOUND

TEST_FIXTURES_REMAINING = 0
CHAT_OPIN_FIXTURES_TOUCHED = NO

QA_CHANGED = YES (authorized disposable fixtures only; cleanup complete)
PRODUCTION_CHANGED = NO
DEPLOY = NO

REAL_FAILURES =
1. PHOTO-17: public bundle contains literal `service_role`; no credential/path leak observed.
2. PHOTO-14: viewer non-inheritance after replacement not repeated after cleanup.

UNIMPLEMENTED_NONBLOCKING_ITEMS =
1. Expiry producer/clock path.
2. Processing worker/orphan consumer.
3. Account deletion end-to-end.
4. Independent unrelated-table regression count probe.

FINAL_VERDICT = V2_PHOTO_PRIVACY_STORAGE_QA_ACTOR_PARTIAL
```

STOP.
