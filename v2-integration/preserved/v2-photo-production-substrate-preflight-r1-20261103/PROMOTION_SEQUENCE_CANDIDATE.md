# PROMOTION SEQUENCE — CANDIDATE

Este documento **no se ejecuta**. Es la secuencia propuesta para que el dueño
apruebe. Ningún paso fue aplicado; todo está en estado `PROPOSED / NOT_EXECUTED`.

## 0. Regla de origen

Production **no recibe** el estado de QA. No se copia SQL histórico de QA, no se
copian filas, no se copian fixtures. Production recibe únicamente:

- migraciones canónicas limpias (creadas para Production, no extraídas de QA);
- datos de configuración mínimos (`photo_rules`), no datos de usuario.

Fixtures y datos QA: `NEVER_PRODUCTION`.
Normas: `SEPARATE_PENDING_OWNER_DECISION` — no bloquean Photo y no se incluyen.

## 1. Fase A — P1 núcleo Photo (SCOTTX)

| Paso | Acción | Artefacto | Owner | Gate de salida |
|---:|---|---|---|---|
| A1 | Crear migración canónica P1 limpia para Production | nuevo `.sql`, basado en el candidato `82b3c036…`, revisado línea a línea | SCOTTX | `SHA256` registrado; sin referencias a QA |
| A2 | Crear `VERIFIER_READ_ONLY.sql` P1 | consultas de solo lectura | SCOTTX | verifier ejecutable por el dueño |
| A3 | Crear `ROLLBACK.sql` P1 | teardown pre-lanzamiento | SCOTTX | aborta si hay filas u objetos |
| A4 | Aprobación del dueño | — | OWNER | `OWNER_APPROVED = YES` |
| A5 | Ventana de Production | — | OWNER | `WINDOW_OPEN = YES` |
| A6 | Aplicar P1 | A1 | OWNER / DBA | `APPLIED = YES` |
| A7 | Ejecutar verifier | A2 | SCOTTX (read-only) | `P1_VERIFIED = YES` |

P1 incluye:

```
buckets      profile-original (10 MB, jpeg/png/webp, privado)
             profile-blurred  (4 MB, webp/jpeg, privado)
tablas       platform_settings, profile_photo_versions,
             photo_reveal_requests, photo_reveal_events
policy       profile_original_owner_insert (INSERT sólo, carpeta propia)
trigger      photo_reveal_audit, photo_invalidate_on_version_retire
RPC          photo_get_rules, photo_rules, photo_begin_upload, photo_activate,
             photo_cancel, photo_get_operation, photo_operation_vm,
             photo_set_derivative, photo_fail
seed         platform_settings('photo_rules', revision 2026-10-28)
```

> Nota de dependencia: `photo_reveal_*` y el trigger
> `photo_invalidate_on_block` referencian superficies P2 (`blocks` existe;
> `person_card` / `is_eligible` no). La migración P1 debe declarar esas
> dependencias de forma que **el esquema pueda crearse aunque P2 no exista**,
> pero las RPC que las usan no se expongan hasta P2. Si el DDL no lo permite
> sin P2, el paso A1 se divide y se replantea con MORADO.

## 2. Fase B — Worker (SCOTTX)

| Paso | Acción | Owner | Gate de salida |
|---:|---|---|---|
| B1 | Aplicar `WORKER_PRODUCTION_PATCH.diff` (`0b212eee…58c4f`) | SCOTTX | `grep QA_ALLOWED_REF` sin coincidencias |
| B2 | Confirmar guard `payload.ref !== resolution.projectRef` | SCOTTX | `grep` con coincidencia |
| B3 | Asignar host Linux persistente | OWNER | `HOST_READY = YES` |
| B4 | Instalar Bun 1.3.x y release `approved` | OWNER | `RELEASE_READY = YES` |
| B5 | Crear `/etc/chactivo/photo-worker.env` con los 3 nombres | OWNER | `ENV_READY = YES`, sin valores en git |
| B6 | `env-verify.sh` | OWNER | `PASS` |
| B7 | Arrancar unidad | OWNER | `worker.ready` |

`HOST_READY` y `ENV_READY` son acciones del dueño; no se ejecutan desde este
frente.

## 3. Fase C — P2 superficie de lectura/reveal (MORADO)

**No es de este frente.** Se enumera sólo para dejar claro el orden:

| Paso | Objeto | Owner |
|---:|---|---|
| C1 | columnas `profiles.email`, `access_restricted`, `age`, `age_rule_version`, `community_policy_*` | MORADO |
| C2 | `product_rules`, `profile_privacy`, `presence_leases`, `onboarding_*` | MORADO |
| C3 | `is_eligible`, `person_card`, `current_policy_version`, `app_get_rules` | MORADO |
| C4 | `photo_authorize_original` y RPC `*_reveal` | MORADO (consumen P1) |

Sin C, la foto se sube y se procesa, pero no se muestra a terceros. Eso es el
`PARTIAL` del veredicto.

## 4. Orden y paralelismo

```
A1-A3 (SCOTTX, ahora)
   └─ A4-A7 (owner)
         └─ B1-B2 (SCOTTX, depende de ventana? no: es patch local)
B3-B7 (owner)  ── paralelo a A4-A7, pero B7 no arranca sin A6
C1-C4 (MORADO) ── paralelo; necesario para exhibición, no para upload
```

El worker **puede** arrancar sin P2: procesa y deja `ready`. Lo que no puede
hacerse sin P2 es servir la foto a terceros.

## 5. Estado de este documento

```
OWNER_APPROVED       = NO
WINDOW_OPEN          = NO
P1_APPLIED           = NO
WORKER_PATCH_APPLIED = NO
HOST_READY           = NO
P2_APPLIED           = NO
EXECUTED             = NO
```

Ningún artefacto de esta secuencia se aplicó, se subió ni se desplegó.
