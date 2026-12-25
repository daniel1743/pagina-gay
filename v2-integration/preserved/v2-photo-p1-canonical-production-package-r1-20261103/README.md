# V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1

```
gate:        V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1
agente:      SCOTTX / AGENTE 3
fecha:       2026-11-03
target:      uvggszuvxdrdbaaedqyr (Production) — NO aplicado
base:        V2_PHOTO_PRODUCTION_SUBSTRATE_PREFLIGHT_R1
             = PARTIAL / NAMED_PHOTO_PRODUCTION_DEPENDENCIES
clase:       CANONICAL_CANDIDATE / PREPARED_NOT_EXECUTED
veredicto:   PHOTO_P1_CANONICAL_PACKAGE_READY
```

Este gate **no aplica nada**. Prepara el paquete canónico de P1 Photo y el
patch del worker para una ventana futura autorizada.

```
PRODUCTION_MUTATION = NO
QA_MUTATION         = NO
STORAGE_MUTATION    = NO
DEPLOY              = NO
PUSH                = NO
```

## Alcance

Se promueve **sólo P1**: subida, original privado, procesamiento, derivado
desenfocado, `ready`, invalidación por reemplazo y ciclo de vida del worker.

No se toca ni se duplica P2 (owner MORADO): `is_eligible`, `person_card`,
`current_policy_version`, `app_get_rules`, `photo_authorize_original`,
`photo_*_reveal`, `product_rules`, `profile_privacy`, `presence_leases`,
`onboarding_*`, ni ninguna columna de `public.profiles`.

## Las 4 tablas P1

| # | Tabla | Rol en P1 |
|---:|---|---|
| 1 | `public.platform_settings` | única fuente de `photo_rules` |
| 2 | `public.profile_photo_versions` | ciclo de vida y estados |
| 3 | `public.photo_reveal_requests` | **sólo almacenamiento** de grants; necesario para que el reemplazo invalide grants vivos |
| 4 | `public.photo_reveal_events` | **sólo auditoría** de esos cambios |

Las tablas 3 y 4 se promueven sin sus RPC. Sus funciones de reveal son P2 y no
existen en este paquete. Su presencia conserva la conducta certificada
`PHOTO_REPLACEMENT_INVALIDATES_OLD_GRANT`.

## Objetos: creación, dependencia, RLS, grants, rollback

| Objeto | Estrategia | Dependencia | RLS esperada | Grants esperados | Rollback |
|---|---|---|---|---|---|
| bucket `profile-original` | `insert` en `storage.buckets` | Storage API | n/a (bucket) | cliente sólo INSERT por policy | se elimina sólo si está vacío |
| bucket `profile-blurred` | `insert` en `storage.buckets` | Storage API | n/a (bucket) | sin acceso de cliente | se elimina sólo si está vacío |
| policy `profile_original_owner_insert` | `create policy` | `auth.uid()`, `storage.foldername` | única policy de Storage Photo | `authenticated` INSERT en su carpeta | `drop policy` |
| `platform_settings` | `create table` | ninguna | enabled, **0 policies** | `all` a `service_role` | `drop table` (aborta si hay filas) |
| `profile_photo_versions` | `create table` + 3 índices | `profiles(id)` | enabled, **0 policies** | `all` a `service_role` | `drop table` (aborta si hay filas) |
| `photo_reveal_requests` | `create table` + 4 índices | `profiles`, `profile_photo_versions` | enabled, **0 policies** | `all` a `service_role` | `drop table` (aborta si hay filas) |
| `photo_reveal_events` | `create table` + índice | `photo_reveal_requests`, `profiles` | enabled, **0 policies** | `all` + `usage,select` en secuencia | `drop table` (aborta si hay filas) |
| `photo_reveal_audit()` | `create function` | — | n/a | `revoke all` | `drop function` |
| `photo_invalidate_on_version_retire()` | `create function` | — | n/a | `revoke all` | `drop function` |
| `photo_invalidate_on_block()` | `create function` | `public.blocks` | n/a | `revoke all` | `drop function` |
| 3 triggers | `create trigger` | tablas P1 | n/a | n/a | `drop trigger` |

RPC:

| RPC | Ejecuta | Rollback |
|---|---|---|
| `photo_get_rules()`, `photo_rules()` | `authenticated`, `service_role` | `drop function` |
| `photo_begin_upload`, `photo_activate`, `photo_cancel`, `photo_get_operation` | `authenticated`, `service_role` | `drop function` |
| `photo_set_derivative`, `photo_fail` | sólo `service_role` | `drop function` |
| `photo_operation_vm(profile_photo_versions)` | interna (`revoke all`) | `drop function` |

## Lifecycle preservado

```
pending_upload --photo_activate--> processing --photo_set_derivative--> ready
                                       |                                    |
                                       +--photo_fail--> failed              +--reemplazo--> retired
```

Reglas duras del esquema:

- `ready_requires_derivative`: `state='ready'` exige `blurred_path` y `blurred_bytes`.
- `profile_photo_one_ready`: una sola versión `ready` por perfil.
- `profile_photo_one_inflight`: una sola versión en vuelo por perfil.
- `photo_set_derivative` retira la anterior e invalida sus grants (`photo_replaced`).
- `photo_fail` no publica original.

## RLS

`RLS_PRODUCTION_VERIFICATION_REQUIRED`. El paquete **no** declara RLS
certificado en Production: ningún catálogo real se leyó. El verifier
(`PHOTO_P1_VERIFIER_READONLY.sql`) comprueba policies, roles y grants cuando el
dueño lo ejecute en la ventana.

## Bloqueo

`BLOCK_INVALIDATION_CERTIFIED = NO`.

La evidencia actual certifica **sólo** la invalidación por reemplazo
(`OLD_GRANT_INVALIDATED reason=photo_replaced`). El trigger de bloqueo existe y
funciona en el arnés local, pero no está certificado. Ver
`BLOCK_GRANT_INVALIDATION_TEST_PLAN.md`. No se amplió P1 para depender de P2.

## Archivos del paquete

```
README.md

PHOTO_P1_CANONICAL_CANDIDATE.sql
PHOTO_P1_STORAGE_CONFIG.md

PHOTO_P1_VERIFIER_READONLY.sql
PHOTO_P1_ROLLBACK.sql

PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff
PHOTO_WORKER_ENV_CONTRACT.md
PHOTO_WORKER_SYSTEMD_CONTRACT.md

BLOCK_GRANT_INVALIDATION_TEST_PLAN.md
SECRET_BOUNDARY_RECHECK.md

LOCAL_VALIDATION.md
PRODUCTION_PROMOTION_ORDER.md

STATUS.json
SHA256SUMS.txt
```

## Validación local (no es evidencia de Production)

Se levantó un PostgreSQL 17 desechable en un directorio temporal, con mocks de
`auth`, `storage`, `anon`, `authenticated`, `service_role`. Resultados:

| Prueba | Resultado |
|---|---|
| Aplicar la migración | OK, `PHOTO_P1_CANONICAL_READY` |
| Reaplicar | aborta `PHOTO_ABORT[already-applied]`, sin cambios |
| Verifier | 29/29 `PASS` → `PHOTO_P1_VERIFIER_RESULT=PASS` |
| Rollback sin datos | `PHOTO_ROLLBACK_COMPLETE` |
| Rollback con filas | `ABORT_AND_REQUIRE_OWNER_DECISION` |
| Rollback con objetos | `ABORT_AND_REQUIRE_OWNER_DECISION` |
| Rollback sin aplicar | `PHOTO_ROLLBACK_NOOP_NOT_APPLIED` |
| Reemplazo invalida grant | `invalidated / photo_replaced` |
| `ready` sin derivado | bloqueado por constraint |
| Patch del worker | `git apply --check` PASS; sin errores TS nuevos |

Detalle y límites en `LOCAL_VALIDATION.md`.

## Límites declarados

- La migración **no** se ejecutó contra Supabase real (ni QA ni Production). Los
  mocks reproducen la forma, no el motor de Storage ni `auth.uid()` real.
- RLS y grants de Production siguen `UNREADABLE` hasta que el dueño ejecute el
  verifier.
- El host del worker sigue `NOT_ASSIGNED`.
- `tools/photo-worker/worker.ts` tiene 2 errores de tipos **preexistentes** que
  el patch no introduce ni corrige (Bun los elimina en runtime). No se tocaron
  para no ampliar el diff.

## Checkpoint

```text
GATE = V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1
PHOTO_P1_MIGRATION_READY = YES
STORAGE_CONFIG_READY = YES
VERIFIER_READY = YES
ROLLBACK_READY = YES
WORKER_PATCH_READY = YES
WORKER_ENV_READY = YES
SYSTEMD_CONTRACT_READY = YES

BLOCK_INVALIDATION_CERTIFIED = NO
REPLACEMENT_INVALIDATION_CERTIFIED = YES

LOCAL_VALIDATION = PASS (mock PostgreSQL 17; no Production evidence)
PRODUCTION_EVIDENCE = NOT_RUN
HOST_STATUS = NOT_ASSIGNED

QA_CHANGED = NO
PRODUCTION_CHANGED = NO
STORAGE_CHANGED = NO
SQL_REMOTE_EXECUTED = NO
WORKER_STARTED = NO
DEPLOY = NO
PUSH = NO

BLOCKED_BY = PRODUCTION_AUTHORIZATION; HOST_NOT_ASSIGNED
NEXT_EXACT_ACTION = owner autoriza la ventana; se aplica P1A→P1C y se ejecuta el verifier; P1D aplica el patch; P1E/P1F requieren host
FINAL_VERDICT = PHOTO_P1_CANONICAL_PACKAGE_READY
```
