# CHACTIVO V2 — Matriz de fallos del proveedor IA

Alcance: endpoint `ai-moderate`. Sin llamadas reales a proveedores: todos los escenarios se validaron con dobles de `fetch` en `tests/ai-server-adapter.local.test.js` (15/15 PASS).

## 1. Capas

1. **Proveedor** (DeepSeek primario → OpenAI respaldo): timeout, 401/403, 429, 5xx, cuerpo malformado, no disponible, credencial ausente.
2. **Endpoint**: autenticación, validación, límites, normalización, degradación.
3. **Cliente**: `decision` → permitir / escalar / retirar con reintento.

## 2. Matriz

| # | Fallo | Capa | Comportamiento del adaptador | Respuesta HTTP / cuerpo | Comportamiento del cliente | Test |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | Timeout del proveedor (> 8 s) | proveedor | `AbortController` aborta; clasifica `timeout`; pasa al respaldo | 200 `review_required`/`degraded:true` si ambos fallan | Retira el mensaje ambiguo + aviso neutro; **sin strike** | sí |
| F2 | 401/403 del proveedor | proveedor | `unauthorized`; no reintenta ese proveedor | idem | idem | sí |
| F3 | 429 del proveedor | proveedor | `rate_limited`; no reintenta en bucle | idem | idem | sí |
| F4 | 5xx del proveedor | proveedor | `server_error`; pasa al respaldo | idem | idem | sí |
| F5 | Cuerpo malformado / sin JSON válido | proveedor | `malformed_response`; no se confía en el texto | idem | idem | sí |
| F6 | Proveedor no disponible / red caída | proveedor | `unavailable`; respaldo | idem | idem | sí |
| F7 | Todos los proveedores caen | endpoint | `review_required`, `degraded:true`, `provider_used:null` | 200 | idem (nunca `allow`) | sí |
| F8 | Credenciales de servidor ausentes | endpoint | `misconfigured`; **no hay llamada de red** | 200 `review_required` | idem | sí |
| F9 | Sin `Authorization` o token inválido | endpoint | — | **401** `unauthorized` | idem (fail-closed) | sí |
| F10 | JSON inválido | endpoint | — | **400** `invalid_json` | idem | sí |
| F11 | Campo extra / tipo incorrecto / context inválido / id inválido | endpoint | — | **400** `invalid_payload` + `reason_code` | idem | sí |
| F12 | Texto > 2000 caracteres | endpoint | — | **400** `text_too_long` | truncamiento previo en cliente a 2000 | sí |
| F13 | Cuerpo > 8192 bytes | endpoint | — | **413** `payload_too_large` | idem | sí |
| F14 | Límite de tasa excedido | endpoint | — | **429** `rate_limited` + `Retry-After` | idem | sí |
| F15 | Origen no permitido | endpoint | — | **403** `origin_not_allowed` | idem | config |
| F16 | Método distinto de POST | endpoint | — | **405** | — | sí |
| F17 | Excepción inesperada | endpoint | — | **500** `internal_error` (sin traza) | idem | revisión |
| F18 | Error técnico en el cliente | cliente | — | — | `retry_later` (fail-closed) | revisión |
| F19 | Sin sesión Supabase | cliente | no llama al endpoint | — | `retry_later` (fail-closed) | revisión |

## 3. Garantías

- **Nunca `allow` por fallo.** La única vía a `allow` es una respuesta válida del proveedor con `decision:"allow"`.
- **Sin fugas.** Los cuerpos de error del proveedor no se reenvían; el test F5/F17 verifica ausencia de `internal-provider-detail` y de `stack`.
- **Sin secretos en logs.** Los tests serializan respuesta + logs y verifican que no aparecen ni la credencial de prueba ni el texto del usuario.
- **Sin reintentos indefinidos.** Un intento por proveedor, dos proveedores como máximo, timeout 8 s cada uno (peor caso ~16 s; el cliente corta a 6 s).
- **Banda dura intacta.** Un bloqueo local (`score >= 6` con ruta `block`) se resuelve antes de tocar la red.

## 4. Comportamiento del cliente en degradación

| Resultado | Mensaje del usuario | Efecto |
| --- | --- | --- |
| `allow` | ninguno | mensaje permanece |
| `block` | `reason` mapeado de `reason_code` | mensaje retirado + escalación existente |
| `review_required` / error de transporte / sin sesión / error interno | «No pudimos revisar tu mensaje en este momento. Inténtalo de nuevo en unos segundos.» | mensaje retirado, **sin strike ni mute**, `noStrike:true` |

Trade-off aceptado: en la banda ambigua, un corte de proveedor cuesta un reenvío al usuario; nunca se convierte en permiso silencioso.
