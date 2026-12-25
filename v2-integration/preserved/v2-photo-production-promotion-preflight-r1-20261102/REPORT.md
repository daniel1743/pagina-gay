# V2_PHOTO_PRODUCTION_PROMOTION_PREFLIGHT_R1

**Fecha:** 2026-11-02
**Producción:** `uvggszuvxdrdbaaedqyr` — **NO TOCADA**
**QA de referencia:** `lbabocnkvdxjuddbaarn` — **sólo lectura**
**Estado:** paquete preparado, **NO aplicado**, **NO desplegado**

---

## 0 · Veredicto

```text
V2_PHOTO_PRODUCTION_PROMOTION_PREFLIGHT_BLOCKED
```

El paquete mínimo está completo, es aplicable y está verificado estáticamente.
La promoción **no puede certificarse todavía** por dos P0 independientes:

1. **Worker**: el binario actual rechaza Producción por un guard QA hardcodeado.
   Hay parche preparado, **sin aplicar**.
2. **Superficie de lectura**: el núcleo deja subir, procesar y marcar `ready`,
   pero `/api/photo/blur` y el reveal dependen de `is_eligible`, `person_card`,
   `product_rules`, `profile_privacy` y `presence_leases`, que **no existen en
   Producción**. Sin ellos, la foto no se puede mostrar a terceros.

Promover sólo el núcleo produciría “subida que funciona, foto invisible”. No se
recomienda y no se declara listo.

---

## 1 · Límites respetados

| Restricción | Resultado |
|---|---|
| `PRODUCTION_CHANGED` | **NO** — sólo GET/HEAD de recon; cero escrituras |
| `DEPLOY` | **NO** — ningún worker, SQL ni bundle desplegado |
| `SHARED_APPROVED_SRC_CHANGED` | **NO** — este gate no escribió `approved/` |
| SQL ejecutado en Producción | **NO** |
| Chat / OPIN | **NO TOCADO** |
| Clave de servicio en cliente | **NO** — no se generó build ni se tocó runtime |

Nota de transparencia: `approved/src` tiene 48 archivos con mtime de hoy por los
gates de foto/auth anteriores y un gate concurrente (perfil/people). No son
escrituras de este gate. Los cuatro archivos críticos de foto conservan
exactamente los SHA-256 registrados antes del preflight (ver §9).

---

## 2 · Recon QA vs Producción (read-only)

### 2.1 Producción

| Métrica | Valor |
|---|---|
| Proyecto | `uvggszuvxdrdbaaedqyr` |
| PostgREST paths | 57 |
| Definiciones OpenAPI | 31 |
| Tablas | 31 |
| Fingerprint de esquema | `b47e720008d6acc82774278af48e744ff3761afae2dda15ee958cab77c7ec794` |
| Buckets | 1: `user-media` (privado, sin límites) |
| `profiles` | 4 filas |
| `rooms` | 10 filas |
| `auth_identity_links` | 2 filas |
| Resto de tablas | 0 filas |

Método del fingerprint:
`sha256(JSON.stringify({paths: claves OpenAPI ordenadas, columns: {definición: [{column,format,type,required}] ordenado}}))`.

### 2.2 Delta relevante

| Pieza | Producción | QA |
|---|---|---|
| Buckets `profile-original` / `profile-blurred` | **AUSENTES** | presentes, privados |
| `platform_settings` + `photo_rules` | **AUSENTE** | presente |
| `profile_photo_versions` | **AUSENTE** | presente |
| `photo_reveal_requests` / `_events` | **AUSENTES** | presentes |
| RPC de ciclo de vida (`photo_begin_upload` … `photo_fail`) | **AUSENTES** | presentes |
| RPC de reveal y `photo_authorize_original` | **AUSENTES** | presentes |
| `is_eligible`, `person_card`, `current_policy_version` | **AUSENTES** | presentes |
| `product_rules`, `profile_privacy`, `presence_leases` | **AUSENTES** | presentes |
| `onboarding_policy_receipts`, `onboarding_completions` | **AUSENTES** | presentes |
| `profiles.email`, `access_restricted`, `age`, `community_policy_*` | **AUSENTES** | presentes |
| `blocks` (`blocker_id`, `blocked_id`) | presente y compatible | presente |

Producción es un proyecto prelanzamiento con el esquema de chat/OPIN, no el
esquema V2 de auth/onboarding/privacidad. El detalle está en
`PRODUCTION_RECON.json` y `SURFACE_DIFF.json`.

### 2.3 Consecuencia de diseño

El paquete se parte en dos:

- **P1 · NÚCLEO (este paquete):** buckets, tabla de versiones, reglas, ciclo de
  vida, tablas de auditoría/invalidación. No requiere el sustrato auth.
- **P2 · LECTURA/REVEAL (fuera de este paquete):** `is_eligible`, `person_card`,
  `product_rules`, `profile_privacy`, `presence_leases`, onboarding y RPC de
  reveal. Sin P2, el blur responde `403 ONBOARDING_REQUIRED` (fail-closed) y el
  original ajeno responde `403`.

Inventar un `is_eligible` mínimo en este gate habría violado la separación de
gates y el contrato de onboarding. No se hizo.

---

## 3 · Paquete

Directorio:
`v2-integration/preserved/v2-photo-production-promotion-preflight-r1-20261102/`

| Archivo | Función |
|---|---|
| `PHOTO_CORE_PRODUCTION_CANDIDATE.sql` | P1 completo, con interlock de Producción y postcondiciones |
| `VERIFIER_READ_ONLY.sql` | 10 comprobaciones, sin mutaciones persistentes |
| `ROLLBACK.sql` | teardown de esquema **sólo pre-lanzamiento** |
| `WORKER_PRODUCTION_PATCH.diff` | elimina el guard QA del worker (sin aplicar) |
| `WORKER_DEPLOYMENT.md` | entorno, systemd, salud, orden y rollback operativo |
| `SMOKE_TEST.md` | E2E con actor desechable y limpieza |
| `PROMOTION_MANIFEST.json` | orden, entorno, bloqueos, hashes |
| `PRODUCTION_RECON.json` | superficie y conteos medidos |
| `SURFACE_DIFF.json` | delta QA ↔ Producción |
| `SHA256SUMS.txt` | integridad del paquete |

`PHOTO_CORE_PRODUCTION_CANDIDATE.sql` crea, en una sola transacción:

- buckets `profile-original` (privado, 10 MB, jpeg/png/webp) y `profile-blurred`
  (privado, 4 MB, webp/jpeg);
- policy `profile_original_owner_insert` (sólo INSERT del dueño en su carpeta) y
  elimina una policy draft-era de DELETE si existiera;
- `platform_settings` + semilla `photo_rules` (7 campos, revisión `2026-10-28`);
- `profile_photo_versions` con `ready_requires_derivative`,
  `profile_photo_one_ready` y `profile_photo_one_inflight`;
- `photo_reveal_requests` / `photo_reveal_events` con triggers de auditoría,
  invalidación por reemplazo y por bloqueo;
- `photo_get_rules`, `photo_rules`, `photo_begin_upload`, `photo_activate`,
  `photo_cancel`, `photo_get_operation`, `photo_operation_vm`,
  `photo_set_derivative` y `photo_fail`.

Garantías del SQL:

- interlock `v2.photo.confirm_target = uvggszuvxdrdbaaedqyr`;
- aborta si ya existe un bucket/tabla de foto (no reaplica a ciegas);
- aborta si faltan `profiles` o `blocks`, o columnas mínimas;
- aborta si ya hay políticas de cliente SELECT/UPDATE/DELETE sobre los buckets;
- `photo_set_derivative` y `photo_fail` sólo `service_role`;
- `photo_operation_vm` no ejecutable por cliente;
- postcondiciones dentro del mismo batch: buckets, límites, policies, índices,
  ACL, reglas y ausencia de `ready` sin derivado.

No crea `product_rules`, `is_eligible`, `person_card`, `profile_privacy`,
`presence_leases`, onboarding ni RPC de reveal. No toca `user-media`, Chat,
OPIN, salas ni perfiles.

---

## 4 · Superficie resultante

### Habilitado por P1 + worker parcheado

```text
photo_begin_upload → subida privada → photo_activate → processing
worker (sharp) → derivado en profile-blurred → photo_set_derivative → ready
photo_get_operation / photo_cancel / photo_get_rules
original propio vía /api/photo/original (con auditoría read_original)
reemplazo: versión anterior retired
barrido manual por perfil
```

### Sigue cerrado

```text
/api/photo/blur ........................ 403 ONBOARDING_REQUIRED
original ajeno ......................... 403
photo_request_reveal / respond / cancel / revoke / list ... 404 (no instalados)
foto en tarjetas de persona ............ no disponible
```

Por eso el veredicto es **BLOCKED** y no “promoción lista”.

---

## 5 · Worker de Producción (P0)

**Bloqueo actual (`worker.ts:99`):**

```ts
if (payload.ref !== QA_ALLOWED_REF) throw new Error(...);
```

**Parche preparado (`WORKER_PRODUCTION_PATCH.diff`):**

```ts
if (payload.ref !== resolution.projectRef) throw new Error(...);
```

`resolution` proviene de `resolveRuntimeEnvironment`, que ya aplica:
ausencia de `RUNTIME_TARGET` = Producción; `qa` exige `RUNTIME_TARGET=qa` +
`QA_ALLOWED_REF`; URL y anon key deben ser exactamente del ref resuelto. No se
añade una puerta nueva; se conecta la validación de la clave de servicio a la
resolución existente.

Verificación: `git apply --check` → **PASS** (sin aplicar).

**Entorno**

| Variable | Producción |
|---|---|
| `VITE_SUPABASE_URL` / `SUPABASE_URL` | `https://uvggszuvxdrdbaaedqyr.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` / `SUPABASE_ANON_KEY` | anon pública del mismo ref |
| `SUPABASE_SERVICE_ROLE_KEY` | secreto de servidor, `service_role`, mismo ref |
| `RUNTIME_TARGET` | ausente o `production` |
| `QA_ALLOWED_REF` | ausente |

**Supervisión**

- un solo proceso (dos workers duplican trabajo; el segundo recibe
  `PHOTO_VERSION_CHANGED`);
- systemd `Restart=always`, env file `0640`, logs JSON a journald;
- salud: `worker.ready` con `target=production`, `worker.idle`/`worker.drain`
  cada ~2 s; alerta si no hay logs >60 s o aparece `worker.refused/fatal`;
- backlog: `processing` con `created_at` antiguo; el barrido es manual por
  perfil, sin cron.

**Orden:** SQL → verifier → worker → smoke. Arrancar el worker antes del SQL
sólo produce errores de tabla inexistente cada 2 s.

---

## 6 · Verifier

`VERIFIER_READ_ONLY.sql` no crea objetos persistentes ni modifica filas.

| ID | Comprueba | Antes | Después |
|---|---|---|---|
| V01 | target Producción (no QA) | PASS | PASS |
| V02 | buckets privados, límites y MIME | FAIL | PASS |
| V03 | cuatro tablas del núcleo | FAIL | PASS |
| V04 | constraint e índices de versiones | FAIL | PASS |
| V05 | RLS en las cuatro tablas | FAIL | PASS |
| V06 | ACL: cliente sin SELECT ni ejecución de servicio | FAIL | PASS |
| V07 | Storage: sólo INSERT del dueño | FAIL | PASS |
| V08 | `photo_get_rules` = 7 campos exactos | FAIL | PASS |
| V09 | dependencias P2 ausentes | BLOCKED_EXPECTED | BLOCKED_EXPECTED |
| V10 | baseline de datos | INFO | INFO |

Resumen: `VERIFIER_PASS` sólo si `failures = 0`.

---

## 7 · Smoke test

`SMOKE_TEST.md`, **no ejecutado**. Requiere autorización de mutación en
Producción y un actor desechable.

Cubre: alta de usuario/perfil con la forma real de Producción, subida a la ruta
emitida, `processing → ready`, derivado distinto del original, lectura directa
denegada a dueño/anon/tercero, original propio 200 con evento `read_original`,
anónimo 401, ajeno 403, blur 403 `EXPECTED_BLOCKED`, reemplazo, limpieza total y
no regresión de conteos (`profiles 4`, `rooms 10`, `blocks 0`,
`auth_identity_links 2`).

Criterio: `SMOKE_PASS` exige también limpieza y no regresión; un `ready` sin
worker o un original legible directamente por el cliente ⇒ `SMOKE_FAIL`.

---

## 8 · Rollback

Dos capas, deliberadamente separadas:

1. **Operativo (con usuarios):** detener worker, revertir bundle del servidor,
   devolver capacidades `photo.*` a `NOT_IMPLEMENTED_YET`, **conservar** buckets
   y tablas. Las versiones en `processing` quedan no-listas (fail-closed).
2. **Teardown de esquema (`ROLLBACK.sql`, sólo pre-lanzamiento):** exige tablas
   de foto vacías y buckets vacíos; aborta si hay filas u objetos. No borra bytes
   de usuarios. Elimina triggers, funciones, tablas, policies y buckets en ese
   orden y verifica que no quede nada.

---

## 9 · SHA-256

### Paquete

| Archivo | SHA-256 |
|---|---|
| `PHOTO_CORE_PRODUCTION_CANDIDATE.sql` | `82b3c0369008c6c9a651fc19ab21aae34707032eb6cf58192667d179f27a9fc2` |
| `VERIFIER_READ_ONLY.sql` | `96282eee214b066dec816d19567e44a73e08daa771d4ba53b4457f24545bcafd` |
| `ROLLBACK.sql` | `019b24918feb0802f79bc58b5e9cd2dc8108a49d07d2b975180e469d56af215d` |
| `WORKER_PRODUCTION_PATCH.diff` | `0b212eee1a4c5d15d61f0efde07ac8de6fbb1d4c27670ba07ff1145b67d58c4f` |
| `WORKER_DEPLOYMENT.md` | `ea3dafd645186b4f7e1fe49e9a14333fcc5163e83648b2a90f96e5ea1a614a32` |
| `SMOKE_TEST.md` | `0ec843c284fc324044eaf046a7dce86d64c3bb5492cb53c1b95cb236ea3c08cf` |
| `PROMOTION_MANIFEST.json` | en `SHA256SUMS.txt` |
| `PRODUCTION_RECON.json` | `667e8cfa97404316b0bc10e808dff1e44d6c29f893694d13a306a737cb08ea6f` |
| `SURFACE_DIFF.json` | `c1022673a3eef9fddbcb8d3a46034db8db0d4dbef489208263e9cd7c3202e37d` |
| `REPORT.md` | en `SHA256SUMS.txt` |

### Fuentes

| Fuente | SHA-256 |
|---|---|
| `approved/tools/photo-worker/worker.ts` | `94b62c64b544c2879ded3a1d7b1133cdcbca5f29cebc1e273b3584a1e0874992` |
| `approved/src/shared/runtime-environment.ts` | `f0b163766cc70154fbdb4f5fe985adcb9b869f64a411c4cc7846e940b7c4ce4d` |
| `approved/src/server/photo/handler.ts` | `9f544811f24a0ca45889230862ff3eb05c35d6e9b6940b247d1934a7239773bf` |
| `approved/src/server/photo/derivative/supabase-io.ts` | `08934eb6685a5623bd7d62ba4bf7b736b6996e9d11a1266fe03046985768674a` |
| QA domain SQL | `16ec0c3c6ea2fc4e1b20280761691a3353a973bb0b4b06cfa001da8c8cf18dcc` |
| ART03 photo rules | `1c01b85d9e0c11d11fc8fd96b91e7dc686fb0c3160a696d370ef15dedadfd1ca` |
| agent1 001 photo storage | `27fe5c82b6d9d219116cfc976e603973f7f0e07f62cd3ab1b1f690cb2deb1b78` |

Árbol `approved/src` recalculado con método explícito:
`e49bccbd769fae236756ee58662cad39f9637b917774826b61d318b0d963d9ac` (341
archivos). El valor registrado antes del gate (`d1ecb6de…`) no es reproducible
porque su método no quedó documentado; los hashes de los archivos críticos de
foto coinciden y este gate no escribió en `approved/src`.

---

## 10 · Bloqueos y decisión

| ID | Severidad | Bloqueo | Resolución |
|---|---|---|---|
| B1 | P0 | `is_eligible`, onboarding y `current_policy_version` ausentes | promover el gate auth/onboarding a Producción |
| B2 | P0 | worker rechaza Producción por guard QA | aplicar `WORKER_PRODUCTION_PATCH.diff` y desplegar |
| B3 | P0 | `product_rules`, `profile_privacy`, `presence_leases`, `person_card` ausentes | promover ART01/ART06 a Producción |
| B4 | P0 adyacente | `profiles.email` no existe; el alta de perfil del gate auth fallaría | reconciliar esquema de perfiles antes del lanzamiento conjunto |

**Decisión:** no promover foto todavía. El paquete P1 queda listo para ejecutarse
**en el mismo gate** que resuelva B1/B3 y aplique B2, para que el smoke test
pueda cubrir la UX completa (blur + original propio + reveal) y no una superficie
parcial.

---

## 11 · Salida final

```text
GATE: V2_PHOTO_PRODUCTION_PROMOTION_PREFLIGHT_R1
PRODUCTION_REF: uvggszuvxdrdbaaedqyr
QA_REF: lbabocnkvdxjuddbaarn

PRODUCTION_CHANGED: NO
DEPLOY: NO
SHARED_APPROVED_SRC_CHANGED: NO
SQL_EXECUTED: NO
WORKER_DEPLOYED: NO
PRODUCTION_WRITES: NONE

PRODUCTION_FINGERPRINT: b47e720008d6acc82774278af48e744ff3761afae2dda15ee958cab77c7ec794
PRODUCTION_TABLES: 31 · PATHS: 57 · PROFILES: 4 · ROOMS: 10 · BLOCKS: 0
PRODUCTION_BUCKETS: user-media
PROFILE_BUCKETS_IN_PRODUCTION: 0
PHOTO_CORE_OBJECTS_IN_PRODUCTION: 0

PACKAGE: PREPARED_NOT_EXECUTED
CORE_SQL: PHOTO_CORE_PRODUCTION_CANDIDATE.sql
VERIFIER: VERIFIER_READ_ONLY.sql (V01..V08 PASS esperado tras aplicar)
SMOKE: SMOKE_TEST.md (NO ejecutado)
ROLLBACK: ROLLBACK.sql (sólo pre-lanzamiento) + rollback operativo documentado
WORKER_PATCH: WORKER_PRODUCTION_PATCH.diff (git apply --check = PASS, NO aplicado)

ENABLED_AFTER_P1: upload · processing · ready · original propio auditado
BLOCKED_AFTER_P1: blur · original ajeno · reveal · foto en tarjetas

BLOCKERS: B1 auth/onboarding · B2 worker patch · B3 profile/privacy · B4 profiles.email
WORKER_PRODUCTION_DEPLOY: P0

VERDICT: V2_PHOTO_PRODUCTION_PROMOTION_PREFLIGHT_BLOCKED
```
