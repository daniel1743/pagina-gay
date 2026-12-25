# V2_P0_C06_PRIVATE_REQUEST_NOTIFICATIONS_QA_RECERTIFICATION_R1

- **Fecha:** 2026-10-28
- **Target:** `lbabocnkvdxjuddbaarn` — «Chactivo QA temporal» (único)
- **Modo:** `QA_ONLY / POST_APPLY_RECERTIFICATION / C06`
- **Precondición aceptada:** el owner ejecutó manualmente
  `V2_P0_C06_PRIVATE_REQUEST_NOTIFICATIONS_QA_R1.sql`
  (sha256 `f506152787b3c90109d6054802ee0b765ab35763eb7c430138a0240be6fe3693`)
- **Veredicto:** `V2_P0_C06_QA_RECERTIFIED`

> Una pasada del arnés, **43/43 checks**, 0 fallos.
> Los dos productores de solicitud existen en QA y se comportan exactamente
> como el contrato canónico: **1 aviso al enviar, 1 al aceptar, 0 en
> rechazar/cancelar/invalidar por bloqueo/par bloqueado/preferencia apagada**,
> sin duplicados y sin tocar los productores ya certificados de mensajes ni OPIN.
> Producción intacta. **No se prepara todavía el diferencial de Production.**

---

## §0 · Campos mandados

| Campo | Valor |
|---|---|
| `REQUEST_SEND_NOTIFICATION_COUNT` | **1** |
| `REQUEST_ACCEPT_NOTIFICATION_COUNT` | **1** |
| `REQUEST_REJECT_NOTIFICATION_COUNT` | **0** |
| `REQUEST_CANCEL_NOTIFICATION_COUNT` | **0** |
| `REQUEST_BLOCK_INVALIDATION_NOTIFICATION_COUNT` | **0** |
| `DUPLICATE_NOTIFICATION_COUNT` | **0** |
| `PRIVATE_MESSAGE_NOTIFICATION_REGRESSION` | **NO** |
| `OPIN_NOTIFICATION_MUTATIONS` | **0** |
| `C06_STATUS` | **`C06_VERIFIED_IN_QA`** |
| `PRODUCTION_CHANGED` | **NO** |

Campos auxiliares medidos por el mismo arnés:

| Campo | Valor |
|---|---|
| `BLOCKED_PAIR_NOTIFICATION_COUNT` | **0** |
| `EMIT_CLIENT_CALLABLE` | **NO** (403 — `notification_emit` no es invocable desde el cliente) |
| `PREFERENCE_MODE` | **`rpc`** (ruta del producto, sin atajo de `service_role`) |
| `PREFERENCE_STORED_PATH` | **`false`** (guardado donde el emisor lee) |
| `PREFERENCE_SEND_NOTIFICATION_COUNT` | **0** |
| `TOTAL_CHECKS` | **43** — `PASS = 43  FAIL = 0` |
| `QA_CHANGED` | `YES_QA_ONLY_FIXTURES` |

**Evidencia reproducible:** `v2-integration/preserved/p0-c06-private-request-notifications-r1/`

| Archivo | sha256 |
|---|---|
| `qa-recert.mjs` (arnés de los 12 tests) | `5aa09a6849a80cc694e7838c40915a0429291257a2976d1d8b1f745f48b48266` |
| `C06_RECERT_RUN.json` (pasada certificada, `20261028233159`) | `7bbb228c826449d646cd7985af47cfcd6f9c86e1eb2622c3e1ed646c3d745703` |
| `qa-preference-e2e.mjs` (§5, cierre del ítem 8 por la ruta del producto) | `a341b0b02878df689d5acfaa644c50abccf5754b5789e88294d0f1f24ccb8b43` |
| `C06_PREFERENCE_E2E.json` | `ef563377a76f3df98c73e5f4842243132d09a712329a3bf3c31152e7a0e568bb` |
| `qa-preference-categories.mjs` (§5, forma del parche del RPC) | `2b4930f5c43948c1ccbf625d428553ea8f8672df73711039289e871bc129fe97` |
| `C06_PREFERENCE_CATEGORIES.json` | `9e486d095231c5c648ea57ce1a0e9be3e082a9b98ff40ffafc2811421845cc77` |
| `qa-preference-probe.mjs` (§5, sonda inicial, conservada sin editar) | `ddb91c29df661e64cb31389e2f4d9d60f3791be9251fe46120cb2058586d9802` |
| `C06_PREFERENCE_PROBE.json` (pasada con premisa errónea — ver §5.2) | `958b8bba53408de3ff0c707f8592044780d0fbc1bce8dc4f03e851bdd8f8e928` |

`C06_RECERT_RUN.json` contiene las **75 llamadas** de la pasada con petición y
respuesta completas, los 43 checks con su detalle medido, las identidades y las
7 filas de `notifications` resultantes.

---

## §1 · Qué se ejecutó

### 1.1 Ventana y volumen

| pasada | ventana UTC | llamadas | checks | fallos |
|---|---|---|---|---|
| `20261028233159` (certificada) | 23:31:59 → 23:32:13 | 75 | 43 | **0** |

Sólo se habló con `lbabocnkvdxjuddbaarn`. El arnés aborta en el arranque si la
URL no contiene ese ref o si contiene `uvggszuvdxrdbaaedqyr`; además se
comprobó a posteriori que ninguna de las 75 llamadas nombra el ref de
Producción (`false`).

### 1.2 Identidades y objetos creados (fixtures QA)

| Rol | id |
|---|---|
| `a` (solicitante) | `0bc5f6be-4db7-4565-9316-bc6d21807398` |
| `b` (destinatario) | `7e517188-1487-424c-baab-b5c1aecf7dbc` |
| `c` (tercero, bloqueo) | `a3f55732-e254-41e9-b383-46d4f5e34a05` |

| Objeto | id | desenlace |
|---|---|---|
| `r1` | `0386f537-e579-4bc4-b589-0c41bbec4479` | aceptada → conversación `10a31622-7213-49eb-b604-78e30f995a94` |
| `r2` | `fa6699e1-265c-4014-a45c-4ae06e68bd3f` | rechazada |
| `r3` | `439e574a-eb44-4363-8454-07b69772587e` | cancelada |
| `r4` | `e1225501-17f0-4490-b119-2d0d55617b3d` | invalidada por bloqueo (`reason_code='blocked'`, `status` intacto) |
| `r5` | `dfd88968-7485-4db5-b7a7-fd9632a31f41` | enviada con la preferencia apagada, luego cancelada |

Las tres identidades se crearon con `display_name` de ≥ 2 caracteres y pasaron
`is_eligible` **antes** de tocar nada (`S-01`), y la línea base fue 0 avisos
(`S-02`), así que ningún conteo se apoya en residuos de ejecuciones anteriores.

### 1.3 Qué NO se tocó

- Producción: cero llamadas.
- `notification_emit`: sin DDL ni reemplazo; sólo se ejercitó a través de los
  productores y se comprobó que el cliente no puede invocarlo (`EMIT_CLIENT_CALLABLE = NO`, 403).
- Productor de `private_message`: sin cambios; se ejercitó (CASE 10).
- OPIN: sin cambios; se comprobó que no recibió mutaciones (CASE 12).
- Requests: se ejercitaron sus flujos (envío, aceptación, rechazo, cancelación,
  bloqueo) — es exactamente lo que el gate autoriza.

---

## §2 · Los 12 ítems del gate, uno por uno

| # | Ítem | Esperado | Medido | Check |
|---|---|---|---|---|
| 1 | `send` | 1 aviso | **1** | `C1` |
| 2 | `send` repetido / idempotente | 0 duplicados | **0** (misma solicitud, sin fila nueva) | `C2`, `C2-a` |
| 3 | `accept` | 1 aviso | **1** | `C3` |
| 4 | `accept` repetido | 0 avisos nuevos | **0** | `C4`, `C4-a` |
| 5 | `reject` | 0 | **0** | `C5`, `C5-b` |
| 6 | `cancel` | 0 | **0** | `C6`, `C6-a` |
| 7 | invalidación por bloqueo | 0 | **0** | `C7`, `C7-a`, `C7-b` |
| 8 | preferencia `inApp=false` | 0 | **0** (por la ruta del producto) | `C8`, `C8-b`, `C8-c` |
| 9 | par bloqueado | 0 | **0** (403 `BLOCKED` en ambas direcciones) | `C9`, `C9-a`, `C9-b` |
| 10 | `private_message` | sin regresión, 1:1 | **1 al destinatario, 0 al emisor** | `C10`, `C10-a..c` |
| 11 | `dedupe_key` | `private_request:<id>` / `private_request_accepted:<id>` | **exactas** | `C1-g`, `C3-f`, `C11-a` |
| 12 | OPIN | 0 mutaciones | **0** | `C12` |

### 2.1 Detalle de lo que el aviso lleva dentro

El aviso de envío (`C1-a..h`) va **al destinatario**, con `actor_id` = remitente,
`type` = `event` = `private_request_received`, `category='private_requests'`,
`resource_type='private_request'`, `resource_id` = id de la solicitud,
`intent` = `{kind:'request', requestId}` y cuerpo fijo
«Alguien quiere conversar contigo en privado.» — **no propaga el mensaje del
cliente**, que es justo lo que distingue al productor canónico de la
implementación legacy de Producción.

El aviso de aceptación (`C3-b..f`) va **al solicitante**, con `intent` apuntando
a la conversación creada (`{kind:'conversation', conversationId}`).

### 2.2 Las 7 filas resultantes

| # | destinatario | tipo | `dedupe_key` |
|---|---|---|---|
| 1 | `b` | `private_request_received` | `private_request:0386f537-…` |
| 2 | `a` | `private_request_accepted` | `private_request_accepted:0386f537-…` |
| 3 | `b` | `private_request_received` | `private_request:fa6699e1-…` |
| 4 | `b` | `private_request_received` | `private_request:439e574a-…` |
| 5 | `c` | `private_request_received` | `private_request:e1225501-…` |
| 6 | `b` | `private_message` | `private_message:14211b68-…:7e517188-…` |
| 7 | `a` | `private_message` | `private_message:5cd832b3-…:0bc5f6be-…` |

Cinco de solicitud (una por cada `send` que llegó a avisar) y dos de mensaje.
`r5` no produjo fila: la preferencia la suprimió. `reject` no produjo fila
(`OD-4`, ver §6). Ninguna fila duplicada: `DUPLICATE_NOTIFICATION_COUNT = 0`,
la consulta devolvió lista vacía.

---

## §3 · Idempotencia, medida en los dos sentidos

No basta con que el segundo envío no cree aviso: hay que demostrar que el
segundo envío fue realmente idempotente y no un no-op silencioso.

- `C2-a`: el segundo `requests_send` devolvió **la misma** solicitud
  (`0386f537-…`, status 200). Es decir, el flujo corrió, el trigger volvió a
  dispararse y el `ON CONFLICT (user_id,type,dedupe_key) DO NOTHING` absorbió la
  segunda inserción. El total siguió en 1.
- `C4-a`: el segundo `requests_accept` devolvió `accepted` (idempotente a nivel
  de dominio) y el total siguió en 1.

---

## §4 · Bloqueo: tres cosas distintas que había que separar

El ítem 7 y el ítem 9 parecen el mismo caso y no lo son. El arnés los separa:

1. **Solicitud preexistente invalidada por bloqueo** (`C7`): `a` envía a `c`,
   luego `a` bloquea a `c`. El aviso del envío **ya existía**; el bloqueo no
   crea ninguno nuevo (5 → 5). Y la solicitud queda `status='pending'` con
   `reason_code='blocked'` — **sin reescribir el estado**, que es el
   comportamiento que se certificó en el gate de requests (`C7-b`).
2. **Par ya bloqueado intentando enviar** (`C9`): 403 `BLOCKED` en ambas
   direcciones y 0 filas nuevas. El flujo ni siquiera llega al productor.
3. **Supresión por bloqueo dentro de `notification_emit`**: probada de forma
   indirecta en `C9` — el emisor devuelve `NULL` sin insertar cuando el par está
   bloqueado. No se instrumentó por separado porque el flujo de dominio ya
   corta antes.

---

## §5 · La preferencia `inApp`: dos intentos, y por qué el primero fue un error mío

Este es el único punto del gate que exigió trabajo adicional, y conviene dejar
el rastro completo porque afecta a cómo se lee la evidencia.

### 5.1 Primer intento (pasada previa del arnés): `PREFERENCE_MODE = service_role_upsert`

En la primera pasada del arnés, el ítem 8 pasaba, pero **no por la ruta del
producto**: el arnés llamaba a `notification_preferences_update` con
`p_patch = {notifications:{categories:{private_requests:{inApp:false}}}}`,
leía la preferencia, veía que no se había guardado, y caía a un upsert directo
con `service_role`. El check pasaba; el modo delataba que la ruta del producto
no había funcionado. **Eso no es una certificación aceptable del ítem 8.**

### 5.2 La sonda que aisló el problema — y la premisa errónea que la invalidó

Escribí `qa-preference-probe.mjs` para medir las dos rutas con identidades
frescas. **Su primera ejecución fue nula**: usaba `display_name: 'D'` (un solo
carácter), `is_eligible` lo rechazaba y `requests_send` devolvía
`400 ONBOARDING_REQUIRED`. Era un defecto de `fixture`, no del producto; se
detectó leyendo el `SQL` de `is_eligible` y comparando la fila del usuario
elegible `a` con la del usuario `d`, y se corrigió a `Persona D`.

### 5.3 La sonda corregida: el hallazgo real era de **forma**, no de fondo

Con fixtures válidos, `qa-preference-categories.mjs` probó las dos formas de
parche posibles contra el mismo RPC:

| forma del parche | ¿lo persiste? | guardado |
|---|---|---|
| `{notifications:{categories:{<cat>:{inApp:false}}}}` | **NO** | `{"notifications":{"categories":{}}}` |
| `{categories:{<cat>:{inApp:false}}}` | **SÍ** | `{"notifications":{"categories":{"<cat>":{"inApp":false}}}}` |

Y el mismo patrón para `messages` y para `private_requests`. O sea:

- El RPC **sí** sabe guardar, y guarda exactamente donde el emisor lee
  (`preferences #>> '{notifications,categories,<cat>,inApp}'`).
- El RPC espera el parche **sin** el envoltorio `notifications` (la forma que él
  mismo devuelve, con `categories` en la raíz), y lo escribe en el sitio
  correcto.
- Un parche con el envoltorio de más **no da error**: devuelve 200 y no guarda nada.

Con la forma correcta, el cierre end-to-end (`qa-preference-e2e.mjs`) da:

| paso | avisos |
|---|---|
| control, sin preferencia (envío `h` → `g`) | **1** |
| `g` apaga `private_requests.inApp` con `notification_preferences_update` | preferencia guardada, `false` |
| nuevo envío `h` → `g` | **0** |

`LEDGER_RECORDS_PREFERENCE = YES`, `RPC_PATH_SUPPRESSES = YES`, `CONTROL_SENDS_1 = YES`.

### 5.4 Consecuencia sobre el arnés certificado

El arnés se corrigió para parchear con la forma que el RPC acepta y para
verificar el valor **leyendo la fila guardada** (no la respuesta del RPC). En
la pasada certificada: `PREFERENCE_MODE = rpc`, `PREFERENCE_STORED_PATH = false`,
`PREFERENCE_SEND_NOTIFICATION_COUNT = 0`. **El ítem 8 queda certificado por la
ruta del producto, sin atajo de `service_role`.**

### 5.5 Observación adyacente (fuera del alcance de C06, no bloquea)

`notification_preferences_update` **acepta en silencio** un `p_patch` con una
forma que no reconoce: 200, sin error, sin escritura. Si alguna vez un cliente
manda el objeto de preferencias completo (que es justo lo que se lee de
`user_preferences`), el usuario creerá que apagó la categoría y no habrá
apagado nada. Es robustez de entrada, no el C06; se registra aquí porque se
descubrió midiendo este gate y porque afecta a `messages` y `opin` por igual,
no sólo a `private_requests`.

---

## §6 · `reject` en 0: no es un fallo, es `OD-4`

El gate pide `REQUEST_REJECT_NOTIFICATION_COUNT = 0` y el resultado es 0. Se
midió además que **no existe ninguna fila** con `type='private_request_rejected'`
(`C5-b`), lo cual es coherente: el evento está en el allowlist de
`notification_emit`, pero el productor de rechazo no lo emite. Es la decisión
`OD-4`, ya registrada en el gate anterior, y el contrato canónico (§4d) tampoco
lo emite. Si algún día se quiere avisar el rechazo, es un cambio de producto y
no una regresión de este gate.

---

## §7 · Límites de esta certificación

1. **Es QA, no Producción.** Todo lo medido describe `lbabocnkvdxjuddbaarn` con
   los dos productores recién aplicados. No dice nada sobre el estado de
   Producción, que además tiene **dos implementaciones** del mismo aviso (§7.1).
2. **No se leyó `pg_proc`.** Sin canal SQL, la existencia y el cuerpo de los
   productores se infieren funcionalmente (se comportan como el contrato) y de
   la precondición del owner. El arnés no puede distinguir «trigger correcto» de
   «trigger equivalente que hace lo mismo».
3. **Una sola pasada.** A diferencia del gate de requests (dos pasadas), aquí se
   ejecutó una. La pasada es autoconsistente — línea base 0, identidades
   frescas, 43/43 — pero no hay réplica independiente.
4. **`reject` sin aviso** es por contrato (`OD-4`), no una inferencia.
5. **La supresión por bloqueo dentro del emisor** no se instrumentó de forma
   aislada (§4.3).

### 7.1 Lo que este gate no autoriza

`C06_STATUS = C06_VERIFIED_IN_QA` describe una capacidad **en QA**. No autoriza
promover nada a Producción. El bloqueante sigue en pie: Producción tiene
`send_private_request`/`respond_private_request` insertando en `notifications`
por su cuenta, además del canónico, y los `type` difieren, así que el índice
único `(user_id,type,dedupe_key)` **no puede** deduplicar entre ambos. Aplicar
el §4d tal cual produciría doble aviso. Eso es el diferencial de Production, y
el gate dice explícitamente que **no se prepara todavía**.

---

## §8 · Veredicto

Los 12 ítems del gate se comportan como se esperaba, medidos contra QA con
identidades frescas y una línea base en cero, sin duplicados, sin regresión en
mensajes, sin mutaciones en OPIN y sin una sola llamada a Producción.

**`V2_P0_C06_QA_RECERTIFIED`** — `C06_STATUS = C06_VERIFIED_IN_QA`.

Se detiene aquí. **No se prepara el diferencial de Production.**

---

## Anexo · Reproducir

```bash
node v2-integration/preserved/p0-c06-private-request-notifications-r1/qa-recert.mjs "<raíz del repo>"
```

Credenciales desde `.env.qa-temp.local` en la raíz del repo. El arnés aborta si
la URL no contiene `lbabocnkvdxjuddbaarn` o si contiene `uvggszuvdxrdbaaedqyr`.
Requiere que el owner haya aplicado
`V2_P0_C06_PRIVATE_REQUEST_NOTIFICATIONS_QA_R1.sql` en QA.
