# CHACTIVO V2 — AGENTE 3
## ASSISTANT OBSERVABILITY & PRIVACY SPEC (R1)

**Estado:** `DESIGN_ONLY` · define el esquema, no lo implementa.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · workspace `v2-integration/approved`.
**Depende de:** `assistant-api-v1` (G2), `assistant-kb-v1` (G3), `ASSISTANT_G4_ENDPOINT_ARCHITECTURE_DECISION_R1.md`, `ASSISTANT_SECURITY_THREAT_MODEL_R1.md` (controles C-42…C-44, T-29, T-30).

---

# 1 · Principios

1. **Mínimo dato suficiente.** Se registra lo necesario para responder «¿está apagado, está fallando o está respondiendo mal?». Nada más.
2. **Contenido nunca por defecto.** Ni la pregunta, ni el historial, ni la respuesta. La observabilidad describe la **operación**, no la conversación.
3. **Correlación sin identidad.** `requestId` une los eventos de una petición; no identifica a una persona ni se usa como clave de perfil.
4. **Catálogo cerrado.** Sólo los eventos de §3. Añadir uno exige actualizar este documento.
5. **Fail-closed también aquí.** Si no se puede registrar un campo sin contenido sensible, se omite el campo — nunca se registra y se redacta después.
6. **El logging no puede tumbar la respuesta.** Un fallo del logger se traga y se cuenta; jamás cambia el estado devuelto al usuario.

---

# 2 · Alcance

Aplica a la ruta futura `POST /api/assistant/ask` y a su adaptador de proveedor (G5). **No** cubre analytics de producto, ni errores de otras rutas, ni el harness `/__review`.

Hoy no existe endpoint: este documento define qué se puede emitir **cuando exista**. Nada de esto está implementado.

---

# 3 · Catálogo de eventos

Estados: `DESIGNED` para todos (no hay emisor todavía). La columna «estado wire» indica si el cliente puede ver ese estado en `AssistantAskResponse`.

| # | Evento | Cuándo | Campos propios | Estado wire |
|---|---|---|---|---|
| 1 | `request_received` | al entrar la petición, antes de leer el cuerpo | `method`, `contentLength`, `originAllowed` | — (interno) |
| 2 | `request_validated` | tras validar el cuerpo | `apiVersion`, `locale`, `historyLength`, `questionLength` (entero, **no** el texto) | — (interno) |
| 3 | `request_rejected` | validación fallida | `errorClass`, `field`, `code` | `validation_error` |
| 4 | `kb_validation_failed` | al arrancar o al recomponer | `issueCodes[]` (códigos, nunca respuestas) | `unavailable` |
| 5 | `version_mismatch` | versiones declaradas ≠ servidor | `expected`, `received`, `which` (`api`/`kb`/`rulebook`) | **gap C-2** |
| 6 | `rate_limited` | ventana agotada | `rateLimitDecision`, `windowMs`, `limitClass` | **gap C-1** |
| 7 | `turn_limit` | cupo de turnos agotado | `turnCount`, `limit` | `turn_limit` |
| 8 | `provider_request_started` | justo antes de llamar al proveedor | `providerClass`, `timeoutMs` | — (interno) |
| 9 | `provider_request_completed` | respuesta del proveedor recibida | `providerClass`, `providerStatusCode` (clase), `outputAccepted` | `success` / `safety_refusal` |
| 10 | `provider_timeout` | timeout del proveedor | `providerClass`, `timeoutMs` | `failure / timeout` |
| 11 | `provider_failure` | error del proveedor | `errorClass`, `retryable` | `failure / provider_unavailable` |
| 12 | `safety_refusal` | se cierra por política | `reasonCode`, `risk` (allowlist del contrato) | `safety_refusal` |
| 13 | `response_completed` | se construye la respuesta final | `status` (wire), `httpStatus`, `degraded` (bool) | todos |

**Notas de honestidad:**

- Los eventos 5 y 6 existen aunque el estado wire no: el servidor sí puede saber que hubo desajuste de versión o rate limit. Eso **no** autoriza a inventar `status: 'version_mismatch'` ni `'rate_limited'` en la respuesta: son los gaps **C-2** y **C-1**, y requieren firma del owner.
- `provider_request_started/completed/timeout/failure` no se emitirán hasta G5; en G4 el proveedor es `unavailable` y sólo aparecerá `provider_failure` con `errorClass: 'not_configured'`.

---

# 4 · Campos

## 4.1 Permitidos

| Campo | Tipo | Valores | Clase | Estado |
|---|---|---|---|---|
| `requestId` | string | UUID v4 generado en servidor | opaco, sin PII | `REQUIRES_G4` |
| `event` | string | catálogo §3 | — | `DESIGNED` |
| `timestamp` | ISO-8601 UTC | resolución de ms | — | `DESIGNED` |
| `durationMs` | entero | ms desde `request_received` | — | `DESIGNED` |
| `status` | enum | `success` · `unavailable` · `turn_limit` · `validation_error` · `safety_refusal` · `failure` | — | `DESIGNED` |
| `errorClass` | enum cerrado | catálogo §5 | — | `DESIGNED` |
| `kbVersion` | string | `assistant-kb-v1` | — | `DESIGNED` |
| `rulebookVersion` | string | `assistant-rulebook-r3` | — | `DESIGNED` |
| `apiVersion` | string | `assistant-api-v1` | — | `DESIGNED` |
| `capabilityVersion` | string | identificador de la capacidad certificada | — | **`REQUIRES_G4`** — hoy `AssistantCapability` sólo tiene `evidence: string \| null`, sin versión. Ver §7 O-1 |
| `providerClass` | enum | `primary` · `secondary` · `unavailable` | — | `REQUIRES_G4` |
| `turnCount` | entero | turnos consumidos en la ventana | — | `REQUIRES_G4` |
| `rateLimitDecision` | enum | `allowed` · `limited` · `unavailable_store` | — | `REQUIRES_G4` |
| `sanitizedOrigin` | enum | `same_origin` · `cross_origin` · `missing` | — | `DESIGNED` |

`questionLength` / `historyLength` son **enteros**. No sustituyen al texto: lo resumen sin filtrarlo.

## 4.2 Prohibidos por defecto

Lista cerrada, sin excepciones implícitas:

- API keys, tokens de proveedor, cualquier secreto;
- auth tokens, cookies, `Set-Cookie`, `Authorization`;
- contraseñas y hashes de contraseña;
- contenido completo de la conversación: `question`, entradas de `history`, `answer`;
- email y cualquier identificador de cuenta;
- IP cruda, salvo decisión expresa (§7 R-2);
- `conversationId` (no aporta y sí correlaciona sesiones);
- identificadores innecesarios (userId, deviceId, fingerprint de navegador);
- datos sensibles de categorías especiales;
- stack traces y cuerpos crudos de error del proveedor;
- `x-forwarded-for`, `referer`, `user-agent` completo.

---

# 5 · `errorClass` — catálogo cerrado

`not_configured` · `invalid_input` · `too_large` · `unsupported_version` · `rate_limited` · `turn_exhausted` · `policy_refused` · `provider_auth` · `provider_rate_limited` · `provider_timeout` · `provider_unavailable` · `provider_malformed` · `output_rejected` · `internal_error`

Nunca se registra el mensaje de la excepción ni el mensaje del proveedor: sólo la clase. Dos errores distintos con la misma clase son indistinguibles en logs — es el precio aceptado por no filtrar contenido.

---

# 6 · Redacción y saneamiento

| Objeto | Regla |
|---|---|
| **Stack traces** | No se registran. Se registra `errorFingerprint`: hash estable de `(nombre de la excepción + módulo del primer frame)`, sin mensaje ni rutas absolutas. El trace completo, si alguna vez se necesita, va a un sink de depuración local, nunca a logs de producción ni a la respuesta. |
| **Errores del proveedor** | Se normalizan a `errorClass`. Nunca: cuerpo crudo, cabeceras, id de petición del proveedor, ni el prompt que el proveedor pueda repetir en el mensaje. |
| **Entrada del usuario** | No se registra. `questionLength` sí. Si alguna vez se decide muestrear contenido (§7 R-3), va a un sink separado, truncado, con retención propia y sin mezclarse con los eventos de operación. |
| **Contenido de la respuesta** | Igual que la entrada. Se registra `outputAccepted: true/false`, no el texto. |
| **Cabeceras** | Allowlist: `content-type`, `content-length` (numérico), `sec-fetch-site`, `origin` (reducido a `sanitizedOrigin`). Todo lo demás se descarta antes de tocar el logger. |
| **Respuesta al cliente** | Sólo campos de `AssistantAskResponse`. `requestId` es el único dato interno que se expone. |

---

# 7 · Decisiones del owner (`OWNER_DECISION_REQUIRED`)

Ninguna se convierte aquí en decisión. Se proponen opciones con sus consecuencias.

### O-1 · Versión de capacidad
- **A.** Añadir `evidenceId`/`version` a `AssistantCapability` (cambio en `src/proposals/assistantAvailability.ts`, no en `src/contracts/**`).
- **B.** Derivar `capabilityVersion` del identificador de despliegue.
- **C.** No registrar `capabilityVersion` hasta certificar.
- *Consecuencia si no se decide:* el campo no se emite y la trazabilidad «¿con qué certificación respondió?» queda incompleta.

### R-1 · Retención por clase de evento
- **A.** Corta (semanas) para operación, larga para agregados.
- **B.** Uniforme para todo.
- **C.** Sin retención configurable: la del host.
- *Consecuencia:* sin decisión, se aplica la retención por defecto del host y **no** se documenta en ningún sitio.

### R-2 · IP
- **A.** No registrar nunca (recomendado por privacidad).
- **B.** Hash con sal secreta rotativa (pseudónimo, **sigue siendo dato personal**).
- **C.** IP cruda con decisión expresa y plazo definido.
- *Consecuencia:* la elección condiciona T-16 (NAT) y D-9 del pre-flight.

### R-3 · Contenido de prompts y respuestas
- **A.** Nunca (diseño actual).
- **B.** Muestreo mínimo con consentimiento y sink separado.
- **C.** Completo en un entorno de evaluación, nunca en producción.
- *Consecuencia:* sin decisión, el asistente no se puede auditar cualitativamente en producción; sólo por métricas.

### R-4 · Nombre del proveedor
- **A.** Sólo `providerClass` (recomendado: menos acoplamiento).
- **B.** Nombre del proveedor y modelo en logs.

### R-5 · Identificador de sesión en logs
- **A.** No.
- **B.** Hash con sal (misma discusión que R-2).

### R-6 · Muestreo
- **A.** 100 % de eventos de error y de seguridad; muestreo en `request_validated`.
- **B.** 100 % de todo (volumen bajo, coste bajo).
- **C.** Muestreo agresivo (pierde la traza de incidencias raras).

---

# 8 · Correlación con `requestId` sin convertirlo en identidad

1. Se genera en el servidor, en la primera línea del handler, antes de leer el cuerpo (`crypto.randomUUID()`).
2. Se devuelve en la respuesta siempre que el contrato lo permita (`requestId: string` en `success`/`safety_refusal`; `string | null` en el resto).
3. **Nunca** se deriva de `conversationId`, IP, timestamp, contador ni de nada enviado por el cliente.
4. **Nunca** se persiste asociado a una persona. Es una clave de petición, no un atributo de usuario.
5. El usuario puede citarlo a soporte; soporte recupera **sólo** metadatos de esa petición.
6. No se agrupan peticiones por `requestId`: eso sería construir un perfil a partir de una clave de correlación.

---

# 9 · Ejemplo de evento

```json
{
  "event": "response_completed",
  "requestId": "3f1c9a4e-6d2b-4f7a-9c31-2b0e5d8a7c10",
  "timestamp": "2026-10-27T18:12:04.512Z",
  "durationMs": 812,
  "status": "success",
  "httpStatus": 200,
  "degraded": false,
  "kbVersion": "assistant-kb-v1",
  "rulebookVersion": "assistant-rulebook-r3",
  "apiVersion": "assistant-api-v1",
  "providerClass": "primary",
  "turnCount": 2,
  "rateLimitDecision": "allowed"
}
```

Nada de este ejemplo permite reconstruir qué preguntó la persona.

---

# 10 · Relación con el contrato actual

| Elemento de la spec | Hoy | Consecuencia |
|---|---|---|
| `status` wire | Definido en `assistant-api-v1` | ✔ sin cambios |
| `reasonCode` / `risk` en `safety_refusal` | Allowlist cerrada en el contrato | ✔ sin cambios |
| `requestId` | Ya en todas las variantes de respuesta | ✔ sin cambios |
| `kbVersion` / `rulebookVersion` | Ya en `success` | ✔ sin cambios |
| `turnCount` / `rateLimitDecision` | No existen en el contrato | Evento interno; el wire usa `turn_limit` |
| `capabilityVersion` | No existe en `AssistantCapability` | O-1 |
| Estados `rate_limited` / `version_mismatch` | No existen | Gaps C-1/C-2 del pre-flight |

---

# 11 · Pruebas futuras (cuando exista endpoint)

1. Un logger espía no recibe nunca `question`, `history` ni `answer` (falla si aparecen).
2. Una excepción con mensaje que contiene la pregunta no aparece en ningún evento.
3. `requestId` es único en 10 000 peticiones y no es ordenable por tiempo.
4. Cada respuesta de error tiene un `requestId` correlacionable con al menos un evento.
5. Un `safety_refusal` emite `reasonCode` de la allowlist y ningún otro texto.
6. El logger caído no cambia el `status` de la respuesta.
7. Las cabeceras `Authorization`/`Cookie` no llegan a los eventos.

---

# 12 · Veredicto

`ASSISTANT_OBSERVABILITY_PRIVACY_SPEC_READY`

13 eventos, 15 campos permitidos, 13 prohibidos, redacción definida, correlación sin identidad y 6 decisiones del owner explícitamente abiertas. Sin endpoint, sin proveedor, sin red, sin cambios de código.
