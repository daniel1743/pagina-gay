# V2_P0_EXISTING_QA_FUNCTIONAL_CERTIFICATION_R1

- **Fecha:** 2026-10-28
- **Target:** `lbabocnkvdxjuddbaarn` — «Chactivo QA temporal» (único)
- **Modo:** `QA_ONLY / FUNCTIONAL_CERTIFICATION / NO_PRODUCTION`
- **Precondición aceptada:** verifier `ZZ_TOTAL = PASS`, 223 checks, `FAIL = 0` (R2 aplicado por el owner)
- **Veredicto:** `V2_P0_EXISTING_QA_FUNCTIONAL_CERTIFICATION_BLOCKED`

> Certificación ejecutada de verdad contra el QA: **149 checks, 148 PASS, 1 FAIL**.
> El único fallo es un defecto real de `requests_send` (§3). Los otros ocho dominios
> certifican. `PRESENCE_QA_CERTIFIED = YES`.

---

## §0 · Campos mandados

| Campo | Valor |
|---|---|
| `APP_RULES_PASS` | **YES** (4/4) |
| `SAFETY_PASS` | **YES** (28/28 primitivas) |
| `PRESENCE_PASS` | **YES** (17/17) |
| `PHOTO_RULES_PASS` | **YES** (2/2) |
| `FULL_PHOTO_BLUR_REVEAL_PASS` | **NO** — no ejercitado; no existe superficie de revelado en el QA (§6) |
| `ONBOARDING_PASS` | **YES** (17/17) |
| `ELIGIBILITY_REACHABLE` | **YES** |
| `PROFILE_PRIVACY_PASS` | **YES** (7/7) |
| `REQUESTS_PASS` | **NO** — 28/28 en su bloque, pero el camino bloqueo→desbloqueo→reenvío devuelve `409` (§3) |
| `PRIVATE_CHAT_PASS` | **YES** (21/21) |
| `QA_ART07_42702` | **NOT_REPRODUCED** |
| `PRIVATE_REQUEST_NOTIFICATION_COUNT` | **0** |
| `C06_STATUS` | **`C06_BLOCKED_MISSING_PRODUCER`** |
| `PRESENCE_QA_CERTIFIED` | **YES** |
| `PRESENCE_READY_FOR_FRONTEND_REACTIVATION_REVIEW` | **YES** |
| `PHOTO_BLUR_REVEAL_READY_FOR_FRONTEND_CERTIFICATION` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `NOTIFICATIONS_DOMAIN_MUTATIONS` | **0** |

**Evidencia:** `v2-integration/preserved/p0-qa-functional-r1/`
`FUNCTIONAL_RUN.json` (149 checks + 200+ llamadas con petición y respuesta),
`QA_OPENAPI_POST_R2.json` (22 relaciones, 38 RPC), `02-functional.mjs` (arnés reproducible).

---

## §1 · Qué se ejecutó

Dos pasadas sobre las mismas tablas y el mismo QA. La primera (22:23 UTC) sirvió
para encontrar un defecto **en mi propio arnés**: `seedPhoto` devolvía `undefined`
porque PostgREST envuelve la respuesta en un array, así que B y D se quedaban sin
foto y su onboarding no podía cerrarse. Se corrigió y se repitió la pasada
completa (22:26:49 → 22:27:27 UTC), que es la que se certifica.

**Identidades QA controladas** (creadas por la Admin API, correo confirmado;
ninguna es de Production, ninguna de Firebase):

| id | correo | papel |
|---|---|---|
| `d9c35e28…` (A) | `qafunc-20261028222649-a@example.invalid` | actor elegible |
| `2880d002…` (B) | `…-b@example.invalid` | receptor elegible |
| `95c60d3f…` (C) | `…-c@example.invalid` | identidad incompleta (sin foto) |
| `e8b28177…` (D) | `…-d@example.invalid` | no miembro + privacidad restrictiva |

**Fixtures por `service_role`** (la ruta que R4 declara: «los perfiles los siembra
el owner con service_role»): 4 perfiles, 3 fotos en `ready` con derivado,
`profile_privacy` de D (`allow_private_requests = false`), 3 salas (una inactiva).
A nace **sin** foto a propósito: la ausencia de foto es parte del recorrido.

**Sin SQL.** Todo por PostgREST y GoTrue con las claves del `.env.qa-temp.local`.
No se cambió esquema, ni RLS, ni policies, ni funciones, ni triggers.

---

## §2 · Dominio por dominio

### APP_RULES — 4/4
`app_get_rules()` devuelve 8 claves con los valores sembrados
(`revision 2026-10-28`, `requestMessageMax 500`, `pageLimitMax 20`,
`commentBody.max 1000`, 7 categorías de reporte). `photo_get_rules()` devuelve
exactamente 7 claves (`maxBytes 10485760`, `minWidth 320`, `recipeVersion blur-v1`).
`anon` recibe `401` en ambas.

### ONBOARDING — 17/17
Recorrido completo, en el orden real:

1. `onboarding_get_state` → `stage = age_policy`, `canComplete = false`.
2. `accept_policy_age` con versión caducada → `POLICY_REQUIRED`.
3. `accept_policy_age` con `age_attestation = false` → `CONSENT_REQUIRED`.
4. `client_mutation_id` de 3 caracteres → `INVALID_INPUT`.
5. Aceptación correcta → `stage = photo`; `age` y `policy` `satisfied`.
6. `onboarding_complete` **sin foto** → `ONBOARDING_REQUIRED: requisitos sin cumplir`.
7. Con foto `ready`: `canComplete = true`, `photoVersion` = la foto viva.
8. `onboarding_complete` con versión de foto ajena → `PHOTO_VERSION_CHANGED`.
9. `onboarding_complete` con la versión correcta → `stage = complete`.
10. `is_eligible` → `true`. B y D repiten el recorrido y llegan a `complete`.

RLS: el cliente **no** puede leer `onboarding_policy_receipts` (`401`); sí lee su
propia fila de `onboarding_completions` y **no** la de otro (`0` filas).

**Observación de contrato:** un cierre de incorporación sin foto no distingue
«faltan recibos» de «falta foto»; el mensaje es el mismo `ONBOARDING_REQUIRED`.
El contrato no pide códigos distintos, pero conviene saberlo para la UI.

### ELIGIBILITY — 5/5
`is_eligible` es **false** antes del cierre y **true** después, para A, B y D.
C —sin foto y sin recibo— es `false` y su `stage` sigue en `age_policy`.
La identidad incompleta **no** pasa.

### PROFILE_PRIVACY — 7/7
`person_card` proyecta la foto como `blurred` con `photoVersion` real y
`presentationHandle pv:<id>`. `canRequestPrivateChat` responde a las tres
condiciones: `false` con la tarjeta propia, `true` con B (elegible), `false` con D
(`allow_private_requests = false`) y `false` con D en `hidden_from_discovery`.
Perfil inexistente → `NOT_FOUND`; `anon` → `401`.

### REQUESTS — 28/28 en su bloque, más 1 fallo cruzado (§3)
`send` → `pending`/`outgoing` con contraparte; idempotencia por
`client_mutation_id`; sin duplicar pendiente hacia el mismo destino;
autosolicitud → `INVALID_INPUT`; actor no elegible → `ONBOARDING_REQUIRED`;
destino con privacidad restrictiva → `FORBIDDEN`; `direction` inválida →
`INVALID_INPUT`; revisión obsoleta → `CONFLICT`; quien no es destinatario →
`NOT_FOUND`; **`accept` → `accepted` y crea conversación**; repetir `accept` es
idempotente; `cancel` → `cancelled` e idempotente; responder a una cancelada →
`CONFLICT`; cancelar ajena → `NOT_FOUND`.

**`QA_ART07_42702 = NOT_REPRODUCED`.** La aceptación —el punto exacto donde el
`42702` de Production rompía— respondió `200 accepted` dos veces, y
`get_or_create_direct_conversation` devolvió la misma conversación con
`created = false`. `ART07_PRODUCTION_42702_RISK` sigue `OPEN`: aquí se mide el
QA, no Production.

**`authenticated` no necesita escritura de tabla.** UPDATE, INSERT y DELETE
directos sobre `private_requests` → `401`. El `SELECT` directo funciona y está
acotado por RLS (un tercero ve `0` filas). Todas las operaciones del dominio
pasaron por RPC.

### PRIVATE_CHAT — 21/21
`send` devuelve `MessageVM` con `isOwn`; idempotencia por `client_id`; `client_id`
distinto crea mensaje nuevo; `reply_to_message_id` se proyecta con `preview`,
`authorName` y `unavailable: false`. Recibos: el remitente ve `sent` → `delivered`
→ `read`, y **no retrocede** (un `mark_delivered` posterior a `mark_read` deja
`read`). El receptor ve `receipt: unknown` — por diseño, el recibo es la vista del
remitente. Un no miembro recibe `NOT_FOUND` tanto al leer como al enviar; un no
elegible, `ONBOARDING_REQUIRED`; respuesta fuera del hilo, contenido vacío y
`client_id` corto → `INVALID_INPUT`. `anon` → `401`; los recibos no son legibles
por el cliente (`401`).

### SAFETY — 28/28
`block` confirmado e idempotente; `blocked_between` **simétrica** (true para A→B y
para B→A); autobloqueo e inexistente → error de dominio; `blocks` y `reports` sin
INSERT directo (`401`), lectura propia acotada por RLS y ajena invisible.
`report` → `received`, idempotente por `client_mutation_id`, categoría fuera de
`product_rules` → `INVALID_INPUT`, `target_type` inválido → `INVALID_INPUT`;
`list_blocked` incluye a B; `anon` → `401`.

**Efecto sobre REQUESTS, verificado:** una pendiente entre A y B pasa a
`invalidated` en cuanto A bloquea a B, con `canAccept` y `canReject` en `false`;
`respond` → `BLOCKED`; `requests_send` y `private_chat_send` mientras dura el
bloqueo → `BLOCKED`. Desbloquear **no** resucita la invalidada (la fila sigue
`status = pending` + `reason_code = blocked`, por diseño declarado).

**Desviación de ACL (§4):** `safety_report_status` es ejecutable por
`authenticated`, cuando ART02 sólo lo concedía a `service_role`.

### PRESENCE — 17/17 → `PRESENCE_QA_CERTIFIED = YES`
`join` devuelve `leaseId` y `expiresAt`; un segundo `join` a la misma sala
reemplaza el lease (queda **uno** vivo por usuario y sala); a otra sala se suma
(`room scoping`, dos leases). `heartbeat` renueva y estira `expiresAt`. Un lease
ajeno no se puede renovar (`NOT_FOUND`) ni borrar: `leave` de B sobre el lease de A
devuelve `confirmed` pero **no** lo elimina — el borrado va acotado por
`user_id`, así que no hay fuga de información. `leave` propio → el `heartbeat`
posterior da `NOT_FOUND`. Sala inexistente y sala inactiva → `NOT_FOUND: room`.
`anon` → `401`; `presence_leases` no es legible por el cliente (`401`).

**Caducidad medida:** con un lease vencido y sin otros, `person_card` pasa de
`online` a `offline`; sin ningún lease, a `unknown`. Con
`show_online_status = false`, a `hidden`. Los cuatro estados se observaron.
`ttl` se acota a un mínimo de 30 s (pedí 5, obtuve ≈30).

### NOTIFICATIONS — medición de sólo lectura
Ver §5.

### ACL — 17/17
`anon` recibe `401` en 8 RPC (`requests_list`, `requests_send`, `safety_block`,
`safety_blocked_between`, `is_eligible`, `onboarding_accept_policy_age`,
`presence_heartbeat`, `get_or_create_direct_conversation`) y en `GET` directo de
`private_requests`, `blocks`, `reports`, `presence_leases`, `product_rules`,
`platform_settings`, `profile_photo_versions`, `conversations`,
`private_messages`. El ACL corregido en R2 se sostiene.

---

## §3 · DEFECTO: bloqueo → desbloqueo → nueva solicitud = `409`

**REPRODUCCIÓN** (predecible, sin condiciones de carrera):

1. A envía solicitud a B → `pending`.
2. A **bloquea** a B. La pendiente se invalida: `status` sigue `pending`,
   `reason_code = 'blocked'`, `revision` sube.
3. A **desbloquea** a B.
4. A vuelve a enviar solicitud a B con un `client_mutation_id` nuevo:

```
HTTP 409  code 23505
duplicate key value violates unique constraint "private_requests_open_pair_idx"
Key (from_user_id, to_user_id)=(d9c35e28…, 2880d002…) already exists.
```

**CAUSA.** `private_requests_open_pair_idx` (`CREATE UNIQUE INDEX … ON
private_requests (from_user_id, to_user_id) WHERE status = 'pending'`) sigue
viendo la fila invalidada porque su `status` nunca dejó de ser `pending`.
**Corrección (2026-10-28, gate `…_BLOCK_INVALIDATION_SEMANTICS_FIX_R1`):** este
informe afirmaba que el índice era «preexistente, no creado por ART07». Es
**falso**: lo crea ART07, línea 104 de R1 / 115 de R2, dentro del propio
artefacto. La afirmación salió de un `grep | head -10` truncado. Consecuencia: el
arreglo pertenece a ART07 y se entrega como ART07 **R3** (R1 y R2 no se tocan).
`requests_send` la descarta
explícitamente en su deduplicación (`coalesce(reason_code,'') <> 'blocked'`),
intenta el `INSERT` y el índice lo rechaza. El `on conflict` del RPC apunta a
`(from_user_id, client_mutation_id)`, así que no cubre esta colisión.

**IMPACTO.** Después de cualquier ciclo bloqueo/desbloqueo con una solicitud
pendiente, **esa pareja queda con el envío roto en esa dirección**, de forma
permanente: la fila invalidada no se puede aceptar, cancelar ni reciclar, y el
cliente recibe un error de base de datos sin código de dominio
(`23505`), que la UI no sabe mapear.

**No es un artefacto de la prueba**: es la interacción de tres piezas correctas
por separado (invalidación sin escribir `status`, dedupe que ignora lo bloqueado,
índice único de par abierto).

**Opciones de corrección** (ninguna aplicada; decisión del owner):

- **A.** `requests_send` devuelve la fila existente también cuando
  `reason_code = 'blocked'` (una línea: quitar la condición), dejando que el
  desbloqueo decida si se reabre.
- **B.** `safety_unblock` limpia `reason_code` y baja `revision` de las pendientes
  de la pareja — reabre la solicitud que el usuario ya había enviado.
- **C.** `requests_send` captura `unique_violation` y devuelve un error de dominio
  (`CONFLICT: ya existe una solicitud`) en vez de `23505`.

B es la única que devuelve el comportamiento que el usuario espera; A y C evitan
el 409 pero dejan la solicitud muerta. **Afectación en Production: `UNKNOWN`** —
no se ha medido si ese índice existe allí, y este gate no prepara el diferencial.

---

## §4 · DESVIACIÓN: `safety_report_status` ejecutable por `authenticated`

`ART02` hace `revoke all … from public, anon` y concede sólo a `service_role`.
Medido: `authenticated` la ejecuta y obtiene `200 'received'`. Es la **misma clase
de defecto** que ya se midió en `private_requests` (una revocación que no nombra a
`authenticated` deja viva la concesión por defecto de Supabase); aquí la causa
exacta no se ha leído del catálogo, se infiere del patrón.

**Riesgo material: ninguno.** La función es `immutable`, traduce un `text` a otro
`text` y no lee tablas. No expone datos ni permite escrituras. Queda registrado
para que ART02 (o su R3) revoque también a `authenticated` cuando se toque.

---

## §5 · C-06 / Notifications

Medido con `service_role` en **sólo lectura**, ventana desde el inicio de la
pasada:

| Evento | Filas |
|---|---|
| `private_request*` | **0** |
| `private_message` | 4 |

`PRIVATE_REQUEST_NOTIFICATION_COUNT = 0` → **`C06_BLOCKED_MISSING_PRODUCER`**.
Cuatro solicitudes (`send`, `accept`, invalidación, cancelación) produjeron **cero**
avisos. Coincide con lo estructuralmente sabido: las funciones
`notifications_produce_private_request()` y
`notifications_produce_private_request_status()` no están en el esquema (tampoco
aparecen entre los 38 RPC del OpenAPI). **No se declara C-06 PASS.**

Hallazgo colateral **positivo**: el productor de mensajes privados **sí existe y
funciona bien** — 4 mensajes, 4 avisos, `dedupe_key` único por mensaje y
destinatario, sin duplicados. Ese dominio no estaba en el encargo; se reporta
porque desmiente la hipótesis de que «no hay ningún productor».

`NOTIFICATIONS_DOMAIN_MUTATIONS = 0`: no se insertó, actualizó ni borró nada en
`notifications`, ni se tocaron sus funciones.

---

## §6 · Photo: dos cosas distintas

- **`PHOTO_RULES_PASS = YES`** — el plano de control responde con las 7 claves
  exactas y los valores sembrados.
- **`FULL_PHOTO_BLUR_REVEAL_PASS = NO`** — no se ha probado original, blurred,
  revelado ni invalidación del revelado por bloqueo, porque **no hay superficie
  para hacerlo en el QA**: no existe RPC de revelado, el pipeline de derivación no
  corre (las fotos se sembraron ya en `ready`) y `person_card` devuelve siempre
  `kind: 'blurred'`. `PHOTO_BLUR_REVEAL_READY_FOR_FRONTEND_CERTIFICATION = NO`.

---

## §7 · Lo que esta certificación NO cubre

- **Nada de Production.** No se tocó, no se comparó, no se preparó el diferencial.
- **C-06**: no certificable sin el productor de `private_requests`.
- **Revelado de foto**: sin superficie en el QA.
- **Escala, concurrencia y carga**: una pasada secuencial.
- **Insert directo de mensajes**: R4 declara la policy
  `private_messages_insert_sender` (sender propio + miembro + elegible), así que la
  escritura directa es una superficie **deliberada**; no se ejercitó y no se
  modificó.
- **Frontend**: no se activó nada. `PRESENCE_READY_FOR_FRONTEND_REACTIVATION_REVIEW`
  es un pase para revisar, no para encender.

---

## §8 · Estado en que queda el QA

Creado por esta certificación, **sin borrar nada** (no hubo DROP, TRUNCATE ni
DELETE). Cifras leídas del QA al cierre (`QA_RESIDUAL_STATE.json`), sumando las dos
pasadas:

| Objeto | Filas |
|---|---|
| `profiles` (`qafunc-*@example.invalid`) | 8 |
| `profile_photo_versions` | 6 |
| `onboarding_policy_receipts` | 6 |
| `onboarding_completions` | 4 |
| `rooms` (`qa-room-*`) | 6 |
| `profile_privacy` | 2 |
| `private_requests` | 6 |
| `conversations` directas | 2 |
| `private_messages` | 7 |
| `private_message_receipts` | 2 |
| `blocks` | **0** (todo bloqueo de prueba quedó deshecho) |
| `reports` | 2 |
| `presence_leases` | 2 |
| `notifications` | 7 — **0** de ellos `private_request*` |

Si el owner quiere el QA limpio para el siguiente gate, ese borrado es una
decisión suya: no entraba en este mandato.

---

## §9 · Veredicto

```
V2_P0_EXISTING_QA_FUNCTIONAL_CERTIFICATION_BLOCKED
```

**Causa:** `REQUESTS_OPEN_PAIR_AFTER_UNBLOCK` (§3) — un `409` reproducible en el
camino bloqueo → desbloqueo → reenvío.

**Lo que sí queda certificado:** APP_RULES, ONBOARDING, ELIGIBILITY,
PROFILE_PRIVACY, PRIVATE_CHAT, SAFETY, PHOTO_RULES y **PRESENCE**, que además
queda `PRESENCE_QA_CERTIFIED = YES` y lista para la revisión de reactivación del
frontend. `QA_ART07_42702 = NOT_REPRODUCED`.

**Lo que no:** `REQUESTS_PASS = NO` hasta que se elija una de las tres opciones del
§3; `C06_STATUS = C06_BLOCKED_MISSING_PRODUCER`; revelado de foto sin superficie.

Detenido aquí. **No se prepara el diferencial de Production.**
