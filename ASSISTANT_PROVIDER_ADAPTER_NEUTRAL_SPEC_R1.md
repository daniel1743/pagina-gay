# CHACTIVO V2 — AGENTE 3
## ASSISTANT PROVIDER ADAPTER — NEUTRAL SPEC (R1)

**Estado:** `DESIGN_ONLY`. Sin proveedor elegido, sin SDK, sin clave, sin red.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`.
**Objetivo:** definir una frontera estable que permita enchufar **cualquier** proveedor después sin tocar contrato, endpoint, KB ni UI.

---

# 1 · Principios

1. **Neutralidad real.** Este documento nombra proveedores sólo para decir que **no** se elige ninguno. La frontera no puede filtrar tipos, campos ni vocabulario de un proveedor concreto hacia el resto del sistema.
2. **El adaptador es el único que conoce al proveedor.** Fuera de él no se importa ningún SDK, no se construye ninguna URL y no se lee ninguna clave.
3. **La salida del modelo es entrada no confiable.** Se valida con las mismas reglas que la KB antes de convertirse en `answer`.
4. **El fallo del proveedor no se convierte en una respuesta.** Se convierte en un estado de error normalizado.
5. **Sustituible.** Cambiar de proveedor no debe cambiar ni un campo del contrato con el cliente.

---

# 2 · Frontera

```
endpoint (/api/assistant/ask)
   │  AssistantProviderInput   (normalizado, §3)
   ▼
AssistantProvider  ────────────────┐
   │                               │  ← única zona que conoce al proveedor:
   │                               │    SDK, URL, clave, formato, cabeceras
   ▼                               │
AssistantProviderResult          ──┘
   │  (salida normalizada, §4 | error normalizado, §5)
   ▼
validación de salida (reglas de G3)  →  AssistantAskResponse
```

Regla de dependencia: **el endpoint importa la interfaz, nunca la implementación.** La implementación se inyecta en composición, igual que los puertos de `src/proposals/*`.

---

# 3 · Entrada normalizada

Concepto, no código definitivo:

| Campo | Contenido | Por qué está aquí |
|---|---|---|
| `systemMaterial` | Identificador del rulebook (`assistant-rulebook-r3`) y la política de respuesta como **dato**, no como prompt literal | El prompt se construye dentro del adaptador; el endpoint no redacta instrucciones |
| `kbExcerpts` | Lista de `{ id, answer }` de la KB relevante al tema detectado | Grounding: el modelo sólo ve material aprobado |
| `question` | Texto del usuario | La única entrada libre |
| `history` | Turnos ya recortados por el servidor, con roles validados | Contexto mínimo; el historial no otorga instrucciones |
| `locale` | `'es'` | Fijo en v1 |
| `requestId` | Id de la petición | Trazabilidad y correlación de logs, sin identidad |
| `timeoutMs` | Presupuesto del adaptador | El endpoint manda el tiempo, no el proveedor |
| `signal` | `AbortSignal` | Cancelación cooperativa (§7) |

**Nunca en la entrada:** secretos, identificadores de usuario, IP, token de sesión, `conversationId`, ni la clave del sujeto del rate limit.

---

# 4 · Salida normalizada

| Campo | Tipo | Obligatorio | Notas |
|---|---|---|---|
| `text` | string | Sí | Texto candidato. **No** es todavía la respuesta: pasa por validadores |
| `finishReason` | enum | Sí | `stop` · `length` · `content_filter` · `refused` · `unknown` |
| `latencyMs` | number | Sí | Medido por el adaptador |
| `providerRequestId` | string \| null | No | Sólo para soporte; **no** se propaga al cliente |
| `modelClass` | string | Sí | Clase lógica (`primary`/`secondary`), no el nombre comercial |
| `usage` | `{ inputTokens, outputTokens, totalTokens }` \| null | No | Si el proveedor no lo da, `null`; no se estima |
| `safetyFlag` | `{ flagged: boolean, category: string \| null }` \| null | No | Sólo el booleano y una categoría de allowlist; nunca el detalle del proveedor |

`finishReason: 'length'` es una señal fuerte: el texto está truncado y **no debe** responder como `success`.

---

# 5 · Errores normalizados

| Clase | Significado | Se mapea a (contrato) | Reintentable |
|---|---|---|---|
| `timeout` | Se agotó `timeoutMs` o el proveedor no respondió | `failure / timeout` | Sí |
| `auth_config` | Clave ausente, inválida o configuración incompleta | `failure / internal_error` (config) o `unavailable` si es de arranque | No |
| `quota` | Cuota del proveedor agotada | `failure / provider_unavailable` | Sí (más tarde) |
| `provider_unavailable` | 5xx, caída, red | `failure / provider_unavailable` | Sí |
| `malformed_response` | JSON inválido, campos ausentes, tipo inesperado | `failure / internal_error` | Depende |
| `safety_block` | El proveedor bloquea el contenido | `safety_refusal` con `reasonCode` de allowlist | No |
| `unknown_failure` | Cualquier otra cosa | `failure / internal_error` | No |

**Ningún error normalizado transporta:** cuerpo crudo, cabeceras, mensaje del proveedor, id del proveedor, ni el prompt. Sólo clase, `retryable`, y `latencyMs`.

---

# 6 · Frontera de timeout

- **Dos niveles:** timeout del proveedor (`timeoutMs`) y timeout total del handler, ambos configurados en servidor.
- **Invariante:** `timeoutMs < timeout total del handler < límite de la plataforma`.
- El adaptador **no** amplía el presupuesto; si el endpoint le da 4 s, no puede esperar 6 s.
- Al agotarse: `AbortSignal` disparado, conexión cerrada, error `timeout` normalizado. Sin reintento automático dentro del mismo presupuesto (ver §9).

---

# 7 · Cancelación

- Toda llamada acepta un `AbortSignal` del llamante.
- Si el cliente se desconecta, el handler aborta y el adaptador propaga: no se sigue pagando una generación que nadie va a leer.
- Una cancelación del llamante **no** es un `timeout` del proveedor: se registra como cancelación y no se cuenta como fallo del proveedor.

---

# 8 · Reintentos

- Reintentable: `timeout` y `provider_unavailable`.
- No reintentable: `auth_config`, `malformed_response`, `safety_block`, `unknown_failure` (reintentar un error de configuración sólo gasta tiempo y cuota).
- **Número de intentos: `OWNER_DECISION`** (DEC-PROVIDER-04). Mientras no exista, la política neutra es **un intento**.
- El reintento, si se autoriza, ocurre **dentro** del presupuesto total; nunca lo extiende.
- Idempotencia: la llamada al proveedor no tiene efectos persistentes, así que reintentar es seguro por construcción — pero el turno consumido se cuenta **una vez**.

---

# 9 · Fallback entre proveedores

- **Prohibido por defecto.** No hay fallback automático a un segundo proveedor sin decisión explícita (DEC-PROVIDER-03).
- Motivo: un fallback silencioso multiplica el coste, duplica la superficie de secretos y hace irreproducible una respuesta. El precedente `ai-moderate` de V1 usaba cadena de proveedores; eso **no** se hereda por inercia.
- Si el owner lo aprueba, el fallback debe: (a) estar detrás de la interfaz, (b) registrar `providerClass` distinto, (c) respetar el mismo presupuesto total, (d) no cambiar el contrato con el cliente.

---

# 10 · Confidencialidad

| Regla | Implementación |
|---|---|
| Secretos sólo en servidor | El adaptador los lee del entorno del servidor; ninguno llega al bundle, al cliente ni a los logs |
| Sin eco del prompt | Si el proveedor devuelve el prompt en un error, se descarta al normalizar |
| Sin proveedor en el contrato | Ningún campo de `assistant-api-v1` menciona proveedor, modelo, tokens ni id del proveedor |
| Logs | Sólo `providerClass`, `latencyMs`, `errorClass`, `finishReason`; nunca el texto |
| Errores al cliente | Clases normalizadas, con mensaje en español escrito por nosotros |

---

# 11 · Validación de la salida (grounding)

El `text` normalizado **no** se devuelve tal cual. Antes de responder:

1. Si `finishReason` es `length`, `content_filter` o `refused` ⇒ no es `success`.
2. Se aplican los validadores de G3 sobre el texto: D-14 literal en `identidad`, afirmaciones prohibidas (gratis, foto, revelado, proveedor/datos), Esencias mínima, menores sin CTA.
3. `suggestedAction` sólo se adjunta si el tema lo autoriza; el modelo no propone CTAs.
4. Si no se puede anclar a la KB ⇒ degradación a respuesta canónica o rechazo (DEC-PROVIDER-05).

Un adaptador que devuelva texto plausible pero prohibido **no** produce una respuesta: produce un rechazo.

---

# 12 · Lo que G5 no puede hacer

- Elegir proveedor «porque ya estaba en el repo».
- Introducir campos de proveedor en `AssistantAskResponse`.
- Hacer `fetch` fuera del adaptador.
- Reintentar sin presupuesto ni límite.
- Registrar contenido de usuario para «depurar».
- Activar el asistente sin la puerta de capacidad y sin KB validada (el gate de G1/G3 sigue siendo la puerta, también en servidor).

---

# 13 · Pruebas futuras (contrato del adaptador)

1. Adaptador que lanza ⇒ `provider_unavailable`, sin texto del proveedor en el error.
2. Adaptador lento ⇒ `timeout` dentro del presupuesto; el signal se dispara.
3. Respuesta truncada ⇒ nunca `success`.
4. Respuesta con «gratis para siempre» ⇒ rechazo, no `success`.
5. `finishReason: content_filter` ⇒ `safety_refusal`, sin detalle del proveedor.
6. Dos adaptadores distintos producen la **misma** forma de salida (sustituibilidad).
7. Ningún campo del contrato cambia al cambiar de adaptador.

---

# 14 · Veredicto

`ASSISTANT_PROVIDER_ADAPTER_NEUTRAL_SPEC_READY`
