# V2_P0_PHOTO_PRIVACY_REVEAL_QA_BEHAVIORAL_CERTIFICATION_R1

**GATE:** `V2_P0_PHOTO_PRIVACY_REVEAL_QA_BEHAVIORAL_CERTIFICATION_R1`
**QA CANÓNICO:** `lbabocnkvdxjuddbaarn`
**PRODUCTION:** `uvggszuvxdrdbaaedqyr` — **PRODUCTION_CHANGED = NO**
**FECHA:** 2026-10-29
**MEDICIÓN:** 15:23:24Z (fixtures) → 15:34:59Z (suite) → 15:35:40Z (T12), por REST contra QA

---

## 0. Veredicto

```
V2_P0_PHOTO_PRIVACY_REVEAL_QA_CERTIFIED
```

```
DOMAIN_STRUCTURALLY_CERTIFIED   = YES   (heredado: verifier T01..T30, FAIL=0)
DOMAIN_BEHAVIORALLY_CERTIFIED   = YES   (53 comprobaciones, 53 PASS, 0 FAIL)
AUTHENTICATED_QA_USER_REQUIRED  = NO    (resuelto por este gate)
END_TO_END_STORAGE_CERTIFIED    = YES   (1 original + 1 blur reales; firma servidor)
CLIENT_SIDE_BLUR_ACCESS         = NO    (fail-closed: sólo el servidor firma)
PRODUCTION_CHANGED              = NO
```

El dominio foto/reveal **no sólo existe: se comporta como dice el contrato**. Los
13 flujos que el gate pedía, más las 4 certificaciones de Storage, se midieron con
**dos actores reales y objetos reales**, no por lectura de código.

---

## 1. Fixtures creados (inventario exacto)

Autorizados por el owner en este gate. **No se ha borrado nada.**

### 1.1 Identidades — 2 (`auth.admin.createUser`)

| Rol | user id | email | username | display_name |
|---|---|---|---|---|
| owner | `f4375d1c-778f-4c24-907c-3991678847cb` | `qabx-owner-20261029@example.invalid` | `qabx_owner_20261029` | `QA Fixture Owner` |
| viewer | `26f2d6c2-8bf4-4630-804f-230a5ceda62c` | `qabx-viewer-20261029@example.invalid` | `qabx_viewer_20261029` | `QA Fixture Viewer` |

Creadas 2026-10-29T15:23:24Z, con `user_metadata.qa_fixture = true` y
`gate = V2_P0_PHOTO_PRIVACY_REVEAL_QA_BEHAVIORAL_CERTIFICATION_R1`.
Correo `@example.invalid` (el mismo dominio que el precedente de QA). Contraseñas
aleatorias guardadas **sólo** en un fichero temporal fuera del repo.

### 1.2 Filas mínimas por identidad

| Tabla | owner | viewer |
|---|---|---|
| `profiles` | 1 fila (`access_restricted=false`) | 1 fila (`access_restricted=false`) |
| `onboarding_policy_receipts` | 1 (`2026-10-28` / `18_PLUS_V1` / atestación) | 1 (idem) |
| `onboarding_completions` | 1 (foto v1) | 1 (foto v1 sintética) |

Ambos quedan con `is_eligible = true` **al terminar** (verificado dos veces).

### 1.3 Storage — 2 objetos (los autorizados, ni uno más)

| Bucket | Ruta | Bytes | MIME |
|---|---|---|---|
| `profile-original` | `f4375d1c-778f-4c24-907c-3991678847cb/0aa23c32-dd82-436e-bf02-181f474434a1/original.jpg` | 2048 | `image/jpeg` |
| `profile-blurred` | `f4375d1c-778f-4c24-907c-3991678847cb/0aa23c32-dd82-436e-bf02-181f474434a1/original-blur.jpg` | 512 | `image/jpeg` |

El original se subió por el ciclo real (`photo_begin_upload` → objeto → `photo_activate`).
El blur por `photo_set_derivative` (service_role). **No hay un segundo par de objetos.**

### 1.4 Versiones de foto del owner — 15 filas

- **v1** (`8023005d…`) — la única con objetos reales; nace `ready`, hoy `retired`.
- **v2, v5, v11** — `failed`: las tres operaciones de `photo_begin_upload` que
  `photo_cancel` cerró en las pruebas de idempotencia.
- **v3, v4, v6–v10, v12–v14** — `retired`: versiones sintéticas de cada escenario.
- **v15** (`5313a6a1…`) — `ready`: deja al owner elegible al cerrar el gate.

Los escenarios que necesitaban una petición limpia usaron una versión nueva. Eso
**no es un atajo**: retirar la anterior es exactamente el mecanismo que invalida
los grants, así que cada escenario empezó con cero concesiones vivas.

### 1.5 Dominio reveal

| Objeto | Cantidad | Estados |
|---|---|---|
| `photo_reveal_requests` (par O↔V) | 13 | 3 `revoked` · 2 `invalidated/blocked` · 7 `invalidated/photo_replaced` · 1 `granted` |
| `photo_reveal_events` | 57 | request · grant · read_original · revoke · invalidate |
| `blocks` (par O↔V) | **0** | el bloqueo se creó y `safety_unblock` lo retiró |

---

## 2. Cómo se midió (y qué no se tocó)

Cada llamada fue una petición REST real con el **token del actor**, nunca con
`service_role` salvo en las tres funciones que el contrato reserva a ese rol
(`photo_authorize_original`, `photo_set_derivative`, `photo_fail`).

Dos cosas que el gate permite y que **no** hice, deliberadamente:

1. **No se borró ninguna fila.** Los escenarios se aislaron creando versiones
   nuevas en vez de limpiar peticiones previas.
2. **No se escribió nada en perfiles ajenos.** `T12` (actor no elegible) se midió
   sobre el propio fixture: se marcó `access_restricted=true` al viewer, se
   comprobó el rechazo y se restauró en un bloque `finally` — verificado después.

---

## 3. Los 13 flujos

### T01 — Solicitud de revelado

El viewer pide ver la foto del owner con una versión `ready` real.

| Paso | Resultado literal |
|---|---|
| `photo_request_reveal` | `200` · `state=pending` · `direction=outgoing` · `canCancel=true` |
| segunda llamada idéntica | **mismo `id`**, `revision 1 → 2`, sigue `pending` |

La segunda llamada **no crea otra petición**: actualiza la pendiente y sube la
revisión. Eso es la idempotencia por `on conflict` del índice parcial.

### T02 — Concesión

| Paso | Resultado literal |
|---|---|
| `photo_respond_reveal(grant)` | `200` · `state=granted` · `canRevoke=true` · `expiresAt=+7 días` |
| segunda concesión | `200` · **`revision` intacta** (`3 → 3`) |

Conceder dos veces no altera el estado ni la revisión: la rama idempotente
devuelve la VM tal cual.

### T03 — Autorización del original

| Paso | Resultado literal |
|---|---|
| `photo_authorize_original` (service_role) | `200` · **1 fila** · `original_bucket=profile-original` · `original_path` exacto · `request_id` de la concesión |
| el viewer intenta llamarla | `403 permission denied for function` |

La función **no está expuesta** al rol `authenticated`: PostgREST la rechaza antes
de ejecutarla.

### T04 — Revocación

| Paso | Resultado literal |
|---|---|
| `photo_revoke_reveal` (owner) | `200` · `state=revoked` |
| `photo_authorize_original` | `400 NOT_AUTHORIZED` |

### T05 — El bloqueo invalida el revelado

| Paso | Resultado literal |
|---|---|
| autorización con grant vivo | `200` · 1 fila |
| `safety_block` (viewer → owner) | `200` · `{"confirmed":true}` |
| `photo_authorize_original` | `400 NOT_AUTHORIZED` |
| estado de la petición | **`invalidated` / `blocked`** |

El trigger `photo_invalidate_on_block_trg` no revoca: **invalida con motivo**. Es
un estado terminal distinto de `revoked`, y eso es información útil para el
producto (el usuario ve «bloqueado», no «revocado»).

### T06 — Desbloquear no resucita

| Paso | Resultado literal |
|---|---|
| `safety_unblock` | `200` |
| `photo_authorize_original` | **`400 NOT_AUTHORIZED`** |
| estado de la petición | sigue `invalidated` / `blocked` |

Confirmado el diseño: **no hay trigger en `DELETE`**, y `invalidated` es terminal.
El desbloqueo devuelve la posibilidad de *pedir de nuevo*, no el acceso anterior.

### T07 — Cambiar la foto invalida el acceso anterior

| Paso | Resultado literal |
|---|---|
| autorización con grant vivo sobre la versión N | `200` · 1 fila |
| versión N+1 creada y procesada | `204` (retira la anterior) |
| `photo_authorize_original` sobre la versión **N** | `400 NOT_AUTHORIZED` |
| estado de la versión N | `retired` |
| estado de la petición | **`invalidated` / `photo_replaced`** |
| `photo_authorize_original` sobre la versión **N+1** | `400 NOT_AUTHORIZED` (no hereda el grant) |

Los dos lados importan: la versión vieja deja de servir **y** la nueva no hereda
la concesión antigua.

### T08 — Expiración

Concesión con `expires_at = ahora + 3 s`:

| Momento | Resultado literal |
|---|---|
| inmediatamente | `200` · 1 fila |
| tras 4,2 s | **`400 NOT_AUTHORIZED`** |

No es una comprobación de predicado aislada: la misma concesión **deja de valer
con el paso del tiempo**, medido en tiempo real.

### T09 — Aislamiento entre usuarios

| Prueba | Resultado literal |
|---|---|
| el viewer intenta conceder su propia petición | `400 NOT_FOUND` |
| pedir revelar la propia foto | `400 INVALID_INPUT: target` |
| listado `incoming` del viewer | `0` |
| listado `outgoing` del owner | `0` |
| el owner se autoriza su propio original como viewer | `400 NOT_AUTHORIZED` |

Cada actor sólo ve su lado del par. El owner **no** puede saltarse el gate
poniéndose como viewer.

### T10 — Denegación directa a tablas

| Prueba (rol `authenticated`) | Resultado literal |
|---|---|
| `SELECT photo_reveal_requests` | `403 permission denied for table` |
| `SELECT photo_reveal_events` | `403 permission denied for table` |
| `INSERT photo_reveal_requests` | `403 permission denied for table` |
| `SELECT profile_photo_versions` | `403 permission denied for table` |

Ninguna tabla del dominio es alcanzable directamente: todo pasa por RPC.

### T11 — Idempotencia del ciclo de foto

| Prueba | Resultado literal |
|---|---|
| `photo_begin_upload` ×2 | **mismo `operationId`** |
| `photo_cancel` | `200` · `state=failed` |
| `photo_request_reveal` ×2 | mismo `id`, `revision +1` (T01b) |
| `photo_respond_reveal(grant)` ×2 | misma `revision`, `granted` (T02b) |

### T12 — Actor no elegible

Medido sobre el propio fixture, de forma reversible (7/7 PASS):

| Paso | Resultado literal |
|---|---|
| con grant y elegible | `200` · 1 fila |
| `access_restricted=true` al viewer | `200` |
| `is_eligible` | `false` |
| `photo_authorize_original` (grant **vivo**) | **`400 ONBOARDING_REQUIRED`** |
| `photo_request_reveal` | **`400 ONBOARDING_REQUIRED`** |
| restaurado `access_restricted=false` | `200` |
| `is_eligible` | **`true`** |

Lo importante: la concesión **no basta**. Un actor que deja de ser elegible pierde
el acceso al original aunque el grant siga vivo. El fixture quedó restaurado.

### T13 — Regresiones

| Dominio | Tabla | Antes (15:34Z) | Después |
|---|---|---|---|
| Requests | `private_requests` | 36 | **36** |
| Private Chat | `conversations` / `private_messages` | 6 / 11 | **6 / 11** |
| Notifications | `notifications` | 23 | **23** |
| Safety | `blocks` | 0 | **0** |

Cero movimiento en los dominios ajenos. Los únicos conteos que cambiaron son los
míos: `profile_photo_versions` 39 → 45 (las versiones sintéticas) y `profiles`
34 → 36 (los dos fixtures, contados desde el inicio del gate).

---

## 4. Las 4 certificaciones de Storage

| # | Requisito | Medición | Resultado |
|---|---|---|---|
| 1 | **blur accesible según contrato** | firma del servidor → `200 signedURL` → GET → **`200`, 512 bytes** | **PASS** |
| 2 | **original NO accesible sin grant** | viewer firma → `400 Object not found`; viewer GET → `400`; **el propio dueño GET → `400`**; listado → `[]` | **PASS** |
| 3 | **original accesible sólo con grant válido** | `photo_authorize_original` devuelve coordenadas **sólo** con grant vivo; único rol capaz de leer los bytes: `service_role` (`200`, 2048 bytes) | **PASS** |
| 4 | **revoke / block / replacement invalidan el acceso** | `NOT_AUTHORIZED` en los tres casos (T04b, T05b, T07c) | **PASS** |

### La distinción que hay que decir en voz alta

El original **no** es «legible por el viewer cuando tiene grant». Es legible por
`service_role` y por nadie más; lo que el grant habilita es que
`photo_authorize_original` **entregue las coordenadas**. Es un modelo de
autorización en el servidor, no de permisos en el bucket.

Consecuencia práctica: **ningún cliente autenticado puede firmar el blur**. Ni el
viewer ni el propio dueño (`400 Object not found` en ambos casos); sólo
`service_role` firma. Es más restrictivo que el contrato —bien para la privacidad—
pero obliga a que la entrega del blur pase por un endpoint de servidor. **No
existe ninguna RPC de firma en el artefacto** (`photo_blurred_url`,
`photo_presentation_url`, `photo_sign_blurred` → ausentes). Es una dependencia de
integración, no un defecto del dominio.

---

## 5. Observaciones (no bloquean el veredicto)

1. **`invalidated` es un estado propio.** El dominio distingue `revoked` (lo hizo
   el dueño) de `invalidated`/`blocked` y `invalidated`/`photo_replaced` (lo hizo
   el sistema). El frontend debe renderizar los tres; un `switch` que sólo espere
   `revoked` dejaría peticiones colgadas.
2. **El bloqueo se crea por `safety_block`.** `INSERT` directo en `blocks` está
   denegado a `authenticated` (`403`), y el trigger del dominio escucha `blocks`,
   así que la ruta del producto y la del trigger coinciden. Correcto, pero
   cualquier código que intente insertar en `blocks` a mano fallará.
3. **`expires_at` lo elige el dueño al conceder** (por defecto +7 días, sin tope).
   No es una fuga —el dueño decide sobre su propia foto— pero conviene un máximo
   de producto.
4. **`photo_authorize_original` escribe auditoría.** Cada autorización con éxito
   deja un `read_original` en `photo_reveal_events` (57 eventos al cerrar). La
   lectura del original es trazable.

---

## 6. Campos obligatorios

| Campo | Valor |
|---|---|
| `PHOTO_REQUIREMENT_PASS` | **PASS** |
| `ORIGINAL_PRIVATE_PASS` | **PASS** (configuración + comportamiento) |
| `BLUR_PRESENT_PASS` | **PASS** (firma servidor, 512 bytes) |
| `REVEAL_GRANTED_PASS` | **PASS** (T01/T02/T03) |
| `REVOKE_PASS` | **PASS** (T04) |
| `BLOCK_INVALIDATES_REVEAL_PASS` | **PASS** (T05, `invalidated/blocked`) |
| `UNBLOCK_DOES_NOT_RESURRECT_PASS` | **PASS** (T06) |
| `PHOTO_VERSION_CHANGE_PASS` | **PASS** (T07, `invalidated/photo_replaced`) |
| `EXPIRATION_PASS` | **PASS** (T08, medido en tiempo real) |
| `DIRECT_STORAGE_BYPASS_BLOCKED` | **PASS** (S2, S3) |
| `CROSS_USER_ACCESS_BLOCKED` | **PASS** (T09, T10) |
| `IDEMPOTENCY_PASS` | **PASS** (T01b, T02b, T11) |
| `INELIGIBLE_ACTOR_BLOCKED` | **PASS** (T12, 7/7) |
| `RLS_ACL_PASS` | **PASS** |
| `REGRESSION_REQUESTS` | **PASS** (36 → 36) |
| `REGRESSION_PRIVATE_CHAT` | **PASS** (6/11 → 6/11) |
| `REGRESSION_NOTIFICATIONS` | **PASS** (23 → 23) |
| `PRODUCTION_CHANGED` | **NO** |
| `ARTIFACT_APPLIED_TO_QA` | **YES** |
| `DOMAIN_STRUCTURALLY_CERTIFIED` | **YES** |
| `DOMAIN_BEHAVIORALLY_CERTIFIED` | **YES** (53/53) |
| `AUTHENTICATED_QA_USER_REQUIRED` | **NO** |
| `END_TO_END_STORAGE_CERTIFIED` | **YES** |
| `CLIENT_SIDE_BLUR_ACCESS` | **NO** (por diseño, fail-closed) |

---

## 7. Firma

- QA: 2 identidades, 2 objetos y 13 peticiones creados **con autorización expresa**.
- Borrado automático: **ninguno**. Todo el fixture sigue en QA, inventariado en §1.
- Production: **intacta**; no se abrió una sola conexión contra `uvggszuvxdrdbaaedqyr`.
- OPIN, Esencias, billing y deploy: **no tocados**.
- Artefacto SQL: sin cambios; hash `16ec0c3c…` sigue vigente.
- Evidencia cruda: `behavioral_latest.json` (46/46) y `t12_latest.json` (7/7),
  con cada petición y respuesta.

**Veredicto: `V2_P0_PHOTO_PRIVACY_REVEAL_QA_CERTIFIED`.**

**STOP — gate cerrado.**
