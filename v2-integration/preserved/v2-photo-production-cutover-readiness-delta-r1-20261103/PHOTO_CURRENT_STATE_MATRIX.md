# PHOTO CURRENT STATE MATRIX

```
fuente: preserved/ (paquetes citados) + approved/ (código leído)
medición Production: 2026-11-03T13:40:28Z (catálogo previo, read-only)
QA: cerrada; este gate no muta nada
```

Estados posibles de `PRODUCTION_STATE`: `ABSENT`, `NOT_APPLIED`,
`NOT_ASSIGNED`, `PREPARED_NOT_EXECUTED`, `READY_NOT_APPLIED`,
`PRESENT_UNCERTIFIED`, `DO_NOT_TOUCH`.

## Matriz

| COMPONENT | QA_STATE | PRODUCTION_CANDIDATE | PRODUCTION_STATE | BLOCKER | OWNER | NEXT_ACTION |
|---|---|---|---|---|---|---|
| **photo tables / schema** | Certificado (4 tablas P1 + superficie P2; `profile_photo_versions` con 15 columnas, invariantes `ready_requires_derivative`, `one_ready`, `one_inflight`) | `PHOTO_P1_CANONICAL_CANDIDATE.sql` SHA `6542b7aa…b3972`; 4 tablas | **ABSENT** — 0/4 P1 tables; 0/9 photo-domain tables. `profiles` difiere (faltan `email`, `access_restricted`, `age`, `age_rule_version`, `community_policy_*` — P2) | `PHOTO_CORE_NOT_APPLIED`; `PRODUCTION_AUTHORIZATION`; captura de catálogo pendiente | SCOTTX (SQL) / OWNER (ventana) | Captura de catálogo → preflight de esquema → aplicar P1A → P1C verifier |
| **RPCs** | 19 superficies foto certificadas en comportamiento; 9 son P1, 6 reveal son P2 | P1 crea 9 RPC (6 cliente + 2 service_role + 1 interna) | **ABSENT** — 0/19 photo RPCs; 25 RPCs totales, ninguna foto | `PHOTO_CORE_NOT_APPLIED` | SCOTTX / OWNER | Verificar firmas y grants tras P1A con el verifier (29 checks) |
| **storage buckets** | `profile-original` (10 485 760 B, jpeg/png/webp, privado) y `profile-blurred` (4 194 304 B, webp/jpeg, privado) | P1A los crea (2 buckets) | **ABSENT** — GET 404 ambos; sólo existe `user-media` (`DO_NOT_TOUCH`) | `PHOTO_CORE_NOT_APPLIED`; regla `BUCKET_PUBLIC = ABORT` | SCOTTX / OWNER | Preflight de Storage (3) → crear dentro de P1A → checks SB1–SB7 |
| **storage RLS** | Policy `profile_original_owner_insert` presente por comportamiento; sin SELECT/UPDATE/DELETE de cliente; anon y ruta ajena denegados. Texto no legible por falta de canal SQL (UNREADABLE) | Mismo bloque canónico `d1ce2d6b…` embebido en P1 | **ABSENT** — no hay `storage.objects` de foto (0 buckets) | `POLICY_TEXT_UNREADABLE` en QA/Prod; se cierra con el verifier en ventana | MORADO (verifier) / SCOTTX (bloque canónico) | Ejecutar `QA_PHOTO_CLIENT_UPLOAD_STORAGE_POLICY_VERIFIER_READONLY.sql` cuando exista canal SQL; **no crear policy nueva** |
| **`profile-original`** | Privado; INSERT propio 200; ajeno/anon/otro bucket 400; SELECT cliente 400; UPDATE (upsert) 400 | P1A | **ABSENT** | `PHOTO_CORE_NOT_APPLIED` | SCOTTX / OWNER | Igual que storage buckets |
| **`profile-blurred`** | Privado; sólo lo escribe el worker con `service_role`; sin policy de cliente | P1A | **ABSENT** | `PHOTO_CORE_NOT_APPLIED` | SCOTTX / OWNER | Igual que storage buckets |
| **worker patch** | Aplicable; `git apply --check` PASS; no cambia comportamiento ejecutable | `PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff` SHA `212de2d6…2678` (`payload.ref !== QA_ALLOWED_REF` → `payload.ref !== resolution.projectRef`) | **NOT_APPLIED** (P1D pendiente; release sin patch conserva el guard QA y no arranca en Production) | `WORKER_PATCH_NOT_APPLIED` | SCOTTX / OWNER | Aplicar P1D al release autorizado; verificar los dos greps específicos (no el grep genérico superseded) |
| **worker runtime (código)** | Typecheck 0 errores; 85/85 tests foto; apply local 2 archivos, sin commit | Release `approved/` + patch P1D | **READY_NOT_APPLIED** — cambios de type-safety en el workspace, sin commit; P1D no aplicado; worker no instalado ni arrancado | `WORKER_PATCH_NOT_APPLIED`; release no publicado | SCOTTX / OWNER | Congelar hashes del release autorizado; aplicar P1D; copiar árbol completo a `/opt/chactivo/release/approved` |
| **worker host** | n/a (local, Windows; `systemd-analyze verify` no ejecutado) | `PHOTO_WORKER_HOST_OPERATIONS_PACKAGE_READY` (12 artefactos, preflight self-test PASS) | **NOT_ASSIGNED** — sin host, sin contacto, sin instalación | `HOST_NOT_ASSIGNED` | OWNER | Asignar Linux (systemd ≥240, Bun 1.3.x, 2 GB RAM recomendado, ≥1 GB disco) y autorizar ventana |
| **replacement invalidation** | Certificada: V2 `ready`, V1 `retired`, `retired_at` seteado, exactamente una activa; V1 grant `invalidated`/`photo_replaced`; V2 no hereda grant | Trigger `photo_invalidate_on_version_retire` + índice único `profile_photo_one_ready` + `photo_set_derivative` en P1 | **NOT_APPLIED** | `PHOTO_CORE_NOT_APPLIED` | SCOTTX / OWNER | Verificar en ventana con actor autorizado (paso 16 de la secuencia) |
| **block invalidation** | `PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFIED` (20/20): baseline deny, grant allow, bloqueo de dueño y de viewer invalidan, unblock no resucita, grant nuevo sólo tras desbloquear; ventana residual ≤ 30 s nombrada | Trigger `photo_invalidate_on_block` en P1 (tabla `blocks` ya existe en Production, mismas columnas) | **NOT_APPLIED** — trigger no existe; P2 (`is_eligible`) tampoco | `PHOTO_CORE_NOT_APPLIED` | SCOTTX / OWNER | Aplicar P1; prueba de bloqueo en ventana con actores autorizados |
| **retired lifecycle** | `PHOTO_RETIREMENT_EXPIRY_CLEANUP_QA_CERTIFIED` (41/41): retiro lógico inmediato, original antiguo no autorizable, blur antiguo no presentado, sin resurrección | Mismo contrato P1; sin columnas de expiración | **NOT_APPLIED** | `PHOTO_CORE_NOT_APPLIED` | SCOTTX / OWNER | Documentado en `LIFECYCLE_PRODUCTION_TRUTH.md`; verificar en ventana |
| **cleanup semantics** | Operador opt-in: `--sweep --apply --profile <uuid> [--older-than-minutes n] [--purge-retired]`; borra sólo el original retirado; deriva y fila DB se conservan; idempotente | Worker real (`approved/tools/photo-worker/worker.ts`) + planner `maintenance.ts` | **NOT_ASSIGNED** (no hay worker corriendo) | `HOST_NOT_ASSIGNED`; deuda operativa post-lanzamiento | OWNER / OPS | No hay daemon ni purga automática; ver `PURGE_AND_EXPIRY_DEBT.md` |
| **presentation dependency (P2)** | `photo_operation_vm`/`person_card` certificados en QA; el handler exige `is_eligible` (fail-closed) | No incluido en P1; MORADO P2 | **ABSENT** — `is_eligible`, `person_card`, `product_rules`, `profile_privacy`, `presence_leases`, `onboarding_*` no existen | `P2_AUTH_SUBSTRATE_MISSING` | MORADO | No prometer presentación a terceros hasta P2; secuencia se detiene en el paso 15 con `P2_PRESENTATION_DEPENDENCY` |
| **reveal / original-photo request domain** | QA certificado en el dominio; frontend no | P2 (`photo_authorize_original` + `photo_*_reveal`) | **ABSENT** | `V2_1_DEFERRED` | MORADO / OWNER | No forma parte del corte V2.0; Reveal sigue V2.1 |

## Lectura de la matriz

1. **Nada de Photo existe en Production.** No es un déficit de configuración:
   es un vertical sin promover. La promoción es un único evento transaccional
   (P1A) más el worker.
2. **Lo que falta no es código ni certificación.** Es autorización, ventana,
   host y P2 de presentación.
3. **La policy de cliente no se toca.** `profile_original_owner_insert` viaja
   en P1; no se crea ninguna policy nueva, ni en QA ni en Production.
4. **El bloqueo de presentación por `is_eligible` es real.** El handler llama
   `POST /rest/v1/rpc/is_eligible`; si no existe, `sr()` no es ok y devuelve
   `false` → `403 ONBOARDING_REQUIRED`. Fail-closed, correcto, pero bloquea el
   paso de presentación del blur hasta P2.
