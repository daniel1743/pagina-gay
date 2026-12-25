# CHACTIVO V2 — AGENTE 3
## ASSISTANT SERVER CONFORMANCE SPEC (R1)

**Estado:** `DESIGN_ONLY`. No hay endpoint, no hay código de servidor.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`.
**Aplica a:** cualquier implementación futura del endpoint — server route Nitro, Edge Function o equivalente. La conformidad es de comportamiento, no de plataforma.

Acompañante ejecutable: `src/test/fixtures/assistant-conformance-matrix.ts` + `src/test/assistant-conformance.test.ts` (**9/9 PASS**).

---

# 1 · Invariantes

1. **El servidor no confía en el cliente.** Todo lo que el cliente recorta, valida o decide se vuelve a comprobar. El gate del navegador no es autoridad.
2. **El contrato manda.** El cuerpo se valida contra `assistant-api-v1`; no se añaden campos fuera de él.
3. **Fail-closed por defecto.** Ante duda de configuración, versión, capacidad o límite, la respuesta es un estado cerrado — nunca una respuesta inventada ni un permiso implícito.
4. **Un solo origen de verdad para el contenido:** `assistant-kb-v1`. El servidor no compone texto de producto por su cuenta.
5. **Nada interno en la respuesta.** Ni stack traces, ni clases de excepción, ni nombres de módulo, ni secretos.

---

# 2 · Request

## 2.1 Método y transporte

| Aspecto | Requisito |
|---|---|
| Método | `POST` únicamente. Cualquier otro método ⇒ `405` sin cuerpo útil. |
| Ruta | Una sola (`/api/assistant/ask` o equivalente). Sin parámetros de configuración por query. |
| `Content-Type` | `application/json; charset=utf-8` obligatorio. Otro ⇒ `400 validation_error / invalid_input`. |
| Codificación | UTF-8. Cuerpo no decodificable ⇒ `400`. |
| Origen | Mismo origen. Sin cabeceras CORS. Origen ajeno ⇒ rechazo antes de leer el cuerpo. |
| Caché | `Cache-Control: no-store` en la respuesta. Las peticiones nunca se cachean. |
| Método idempotente | No: `POST` con `clientMutationId` para deduplicar. |

## 2.2 Cuerpo

Esquema cerrado — los campos son exactamente los de `AssistantAskRequest`:

| Campo | Tipo | Regla de validación | Si falla |
|---|---|---|---|
| `conversationId` | string | No vacío, ≤ 128 caracteres. **No es identidad** y no se usa para autorizar ni para cupos. | `validation_error / invalid_input`, `field: null` |
| `question` | string | No vacío tras `trim`. Longitud máxima: **`OWNER_DECISION`** (ver §6). | `validation_error / invalid_input` o `/ too_large` |
| `history` | array | Sólo `role: 'user' \| 'assistant'`; `text` string. Se **re-truncá** en servidor con sus propios límites (nunca los del cliente). Roles desconocidos ⇒ se descarta la entrada. | Historial inválido ⇒ se descarta, no se rechaza la pregunta (degradación segura) |
| `locale` | `'es'` | Único valor válido. | `validation_error / invalid_input`, `field: null` |
| `channel` | `'landing'` | Único valor válido. | `validation_error / invalid_input` |
| `expectedKbVersion` | `assistant-kb-*` | Debe coincidir con la KB cargada. | **gap C-2** (§5) |
| `expectedRulesetVersion` | `assistant-rulebook-*` | Debe coincidir con el rulebook cargado. | **gap C-2** |
| `clientContractVersion` | `assistant-api-v1` | Debe coincidir. | **gap C-2** |
| `clientMutationId` | string | No vacío, ≤ 200 caracteres. Idempotencia por `(id, hash del contenido)`. | `validation_error / invalid_input` |

**Campos desconocidos:** se rechazan (`400`), no se ignoran. Un campo extra puede ser un intento de sobrescribir configuración (T-02).

## 2.3 Tamaño

| Límite | Estado |
|---|---|
| Cuerpo HTTP máximo | `OWNER_DECISION` — el valor no está aprobado; el límite **debe existir** antes de abrir el endpoint |
| Longitud de `question` | `OWNER_DECISION` |
| Turnos de historial | `PROVISIONAL_HISTORY_LIMITS` (dato, no decisión de producto); el servidor puede endurecerlo |
| Caracteres por turno / totales | idem |

Comportamiento si se excede: `400 validation_error / too_large`, sin invocar KB ni proveedor.

## 2.4 Idempotencia y `conversationId`

- **`clientMutationId`**: dos peticiones con el mismo id **y el mismo contenido** devuelven el mismo resultado lógico y consumen **un solo turno**. Mismo id con contenido distinto ⇒ `400` (T-09).
- **`conversationId`**: hilo visual. Cambiarlo no devuelve cupo (T-07). Ausente o inválido ⇒ `400`; nunca se genera uno implícito.
- **Reset**: no existe en el protocolo. «Nueva conversación» es un acto local (C-05). El servidor no recibe ninguna señal de reset.

---

# 3 · Response

Cuerpo **siempre** `AssistantAskResponse`. Siempre JSON. Siempre `requestId` presente como campo (valor `string` o `null` según variante).

| Estado | HTTP | ¿Reintentable? | Evento de log | ¿Entrega respuesta? | Fail-closed |
|---|---|---|---|---|---|
| `success` | 200 | No | `response_completed` | **Sí** | No |
| `unavailable` | 503 | No | `request_rejected` | No | Sí |
| `turn_limit` | 429 | No | `turn_limit` | No | Sí |
| `validation_error` | 400 | No | `request_rejected` | No | Sí |
| `safety_refusal` | 200 | No | `safety_refusal` | No | Sí |
| `failure` | 503 | Según `code` | `provider_failure` | No | Sí |

## 3.1 `success` — 200

Cuerpo: `status`, `answer`, `topic`, `kbVersion`, `rulesetVersion`, `safety`, `suggestedAction`, `limit`, `requestId`.

- `answer` proviene de la KB (o de una salida validada contra ella). Nunca texto que no se pueda anclar.
- `topic` es un id canónico o `null`; jamás un id inventado.
- `safety` es una allowlist cerrada (`status`/`risk`/`reasonCode`).
- `suggestedAction` sólo si el tema la autoriza (hoy: sólo `registro`).
- `limit` refleja **el servidor**, no la UI.

## 3.2 `unavailable` — 503

Cuerpo: `status`, `reason` (`backend_not_ready` \| `assistant_disabled`), `message`, `retryable: false`, `requestId`.

- Es la respuesta de un despliegue sin certificar, sin proveedor o sin store válido.
- La UI ya sabe mostrarlo: es el estado actual del asistente apagado.
- No incluye pistas de qué configuración falta.

## 3.3 `turn_limit` — 429

Cuerpo: `status`, `limit` (`remaining`, `limit`, `resetAt`), `suggestedAction`, `message`, `requestId`.

- `resetAt` es `null` cuando no hay reset decidido; no se inventa una fecha.
- El CTA es el aprobado para el límite (hoy `create_account`), nunca uno nuevo.
- El hilo visual se conserva: la UI no borra la conversación.

## 3.4 `validation_error` — 400

Cuerpo: `status`, `code` (`invalid_input` \| `too_large`), `field` (`question` \| `history` \| `null`), `message`, `retryable: false`, `requestId`.

- `field` apunta al campo cuando el error es de un campo; `null` para contrato/origen/versión.
- El mensaje es apto para usuario, en español, sin detalles del parser.

## 3.5 `safety_refusal` — 200

Cuerpo: `status`, `answer`, `safety`, `requestId`.

- `answer` es un texto de cierre **aprobado**, no una explicación del filtro.
- `safety.reasonCode` sólo de la allowlist del contrato.
- No lleva `suggestedAction`.
- HTTP 200 porque no es un error técnico: es una respuesta controlada que se muestra.

## 3.6 `failure` — 503

Cuerpo: `status`, `code` (`provider_unavailable` \| `timeout` \| `internal_error`), `message`, `retryable`, `requestId`.

- `retryable`: `true` para `timeout` y `provider_unavailable`; `false` para `internal_error`.
- **Nunca** contiene el error del proveedor, su código, ni su mensaje (T-28).
- Si la degradación a KB está aprobada (DEC-PROVIDER-05), el fallo del proveedor puede convertirse en `success` con la respuesta canónica marcada; mientras no lo esté, es `failure`.

---

# 4 · Reglas transversales

| Regla | Detalle |
|---|---|
| `requestId` | Generado en servidor (UUID v4) en la primera línea. Devuelto siempre. Nunca aceptado del cliente ni derivado de datos suyos. |
| Envelope | Un solo objeto JSON. Sin arrays en la raíz, sin `data`, sin `error` anidado. |
| Cabeceras de respuesta | `content-type: application/json; charset=utf-8`, `cache-control: no-store`, `x-request-id` con el mismo id. |
| Errores no controlados | Se convierten a `failure / internal_error` antes de salir. El servidor nunca devuelve HTML en esta ruta. |
| Orden de etapas | tamaño → validación → origen/versiones → capacidad → límites → KB → proveedor → validación de salida → respuesta. |
| Idioma | Respuestas y mensajes en español; ids y códigos en inglés (contrato). |

---

# 5 · Gaps documentados (sin modificar el contrato)

## C-1 · `rate_limited`

- **Hoy:** no existe en `AssistantAskResponse`. Un límite de ventana no tiene representación honesta.
- **Conformidad provisional:** un rate limit **no** puede devolverse como `turn_limit` (miente sobre el motivo) ni como `failure` (pierde semántica). Hasta que exista el estado, la única opción conforme es **no activar rate limiting por ventana**.
- **Propuesta (requiere firma):** `{ status: 'rate_limited', limit, retryAfterSeconds, message, requestId }`, HTTP 429.

## C-2 · `version_mismatch`

- **Hoy:** no existe. Tampoco hay un `reason` para ello en `unavailable`.
- **Conformidad provisional:** un desajuste de versión se devuelve como `unavailable` es **semánticamente incorrecto** (diría «apagado» cuando está encendido con otra versión). Hasta que exista el estado, la única opción conforme es **rechazar en la etapa de validación** con `validation_error`, aceptando que el `field` sea `null`.
- **Propuesta (requiere firma):** `{ status: 'version_mismatch', expected, received, which, message, requestId }`, HTTP 409 o 400.

Ninguno de los dos se implementa en este gate.

---

# 6 · Lo que esta especificación NO decide

- Ninguna **cifra** de límite (cuerpo, pregunta, turnos, ventana). Marcadas `OWNER_DECISION`.
- Ninguna **plataforma** (ver `ASSISTANT_DEPLOYMENT_TOPOLOGY_EVIDENCE_R1.md`).
- Ningún **proveedor** ni modelo.
- Ningún **estado nuevo** del contrato.

---

# 7 · Verificación ejecutable

`src/test/fixtures/assistant-conformance-matrix.ts` contiene la matriz como dato tipado sobre `AssistantAskResponse['status']`: si el contrato gana o pierde un estado, **deja de compilar**. `src/test/assistant-conformance.test.ts` comprueba, entre otras cosas, que el `bodyFields` declarado coincide **exactamente** con las claves reales de un cuerpo de ejemplo de cada variante — es decir, que esta tabla no puede mentir sobre la forma de la respuesta.

Resultado: **9/9 PASS**.

---

# 8 · Veredicto

`ASSISTANT_SERVER_CONFORMANCE_SPEC_READY`
