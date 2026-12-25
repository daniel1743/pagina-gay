# CHACTIVO V2 — AGENTE 3
## ASSISTANT G4 PRE-FLIGHT · ENDPOINT ARCHITECTURE DECISION PACKAGE (R1)

**Estado:** `DESIGN_ONLY` · ninguna decisión final, ningún código, ningún endpoint.
**Base aceptada:** `ASSISTANT_G1_FRONTEND_NO_NETWORK_PASS` · `ASSISTANT_G2_CONTRACT_TYPES_PASS` · `ASSISTANT_G3_KB_VALIDATORS_PASS`.
**Fecha:** 2026-10-27 · workspace `v2-integration/approved` · Rama `integrar-cambios` · HEAD `f2d9d7d1`.

Este documento **no implementa** nada. Cierra el marco de decisión para que G4 pueda ejecutarse después sin rehacer contrato, KB ni UI.

---

# 1 · Hechos del repositorio que condicionan la decisión

| Hecho | Evidencia | Consecuencia |
|---|---|---|
| V2 es una app **TanStack Start 1.168** con **Nitro** | `package.json`, `vite.config.ts` (`@lovable.dev/vite-tanstack-config`) | Ya existe un runtime servidor propio; una server route es nativa. |
| El build produce un servidor | `vite build` → `.output/server/wrangler.json` + `.output/nitro.json` | El host por defecto del preset es **Cloudflare Workers**; el preset real depende del host de despliegue. |
| Hay entry SSR propio | `src/server.ts` (`fetch(request, env, ctx)`) | Punto natural para montar la ruta, o vía server functions de Start. |
| Ya existe un precedente de IA server-side en el producto | `AI_SERVER_ADAPTER_ARCHITECTURE.md`: Edge Function `ai-moderate` con `DEEPSEEK_API_KEY`/`OPENAI_API_KEY`, autenticación, rate limit y cadena de proveedores | La opción Edge Function **no es teórica**: ya se operó en V1. |
| Los secretos server-only ya tienen un lugar declarado | `src/contracts/environment-manifest.json` → `serverOnlySecrets: [VAPID_PRIVATE_KEY, SUPABASE_SERVICE_ROLE_KEY]`, `privilegedKeysAllowedInClient: false` | El modelo de secretos existe; el asistente debe usarlo, no inventar otro. |
| Supabase no está conectado en V2 | manifest: `runtimeAdapter: "unavailable"`, `autoConnect: false`, `VITE_SUPABASE_ANON_KEY.provided: false` | Option 1 no puede activarse sin provisioning explícito del owner. |
| QA local sólo intercepta lecturas | overlay `src/qa/*` (whitelist de lecturas) | Un endpoint de escritura **no** puede simularse en QA sin decisión del owner. |
| El gate de capacidad es transitorio y cliente | `src/proposals/assistantAvailability.ts` | El gate de cliente **no es autoridad**: el servidor necesita su propio gate (fail-closed). |

---

# 2 · Opciones comparadas

## Opción 1 — Supabase Edge Function
Deno isolate en el proyecto Supabase, secretos en Supabase, invocada por HTTPS desde el adaptador futuro.

## Opción 2 — Server route dentro del stack V2/Nitro
Ruta `/api/assistant/ask` en el mismo artefacto que el frontend (TanStack Start server route sobre Nitro).

## Opción 3 — Proxy/servidor externo dedicado
Servicio independiente (Fly/Render/Cloud Run propio) con su propia CI, secretos y observabilidad.

### 2.1 Comparación por criterio

| Criterio | 1 · Edge Function | 2 · Server route V2/Nitro | 3 · Proxy externo |
|---|---|---|---|
| **Aislamiento de secretos** | Alto: vault de Supabase, nunca en el bundle | Medio-alto: env del host; riesgo de que un import lo arrastre al cliente (mitigable con módulos server-only y test de bundle) | Alto, pero con un almacén nuevo que hay que gobernar |
| **Compatibilidad con Vercel** | Total: es HTTP puro, independiente del host del frontend | **Condicional:** funciona si V2 se despliega con su servidor Nitro; no existe si V2 se publica como sitio estático | Total |
| **Latencia** | +1 salto a Supabase + arranque en frío del isolate; RTT a proveedor igual | Un salto menos (mismo host que el SSR); cold start del worker | +1 salto + cold start propio; peor caso de los tres |
| **Observabilidad** | Logs de Supabase, retención corta, sin métricas propias | Logs del host (Workers/Vercel), integrables con el mismo panel que el resto del producto | La mejor en teoría, la más cara de montar |
| **Rate limiting** | Necesita tabla/KV; Supabase ya está ahí | Necesita KV externo (Workers KV, Upstash) o Durable Object | Necesita su propio store |
| **Control de turnos** | Tabla Postgres/Redis; transaccional | Store externo; sin transacciones locales | Store propio |
| **Facilidad de rollback** | Redeploy de la función, independiente del frontend | **Mismo deploy que el frontend**: un solo rollback revierte UI, KB y endpoint juntos | Tercer pipeline que coordinar |
| **Integración `assistant-api-v1`** | Alta: JSON puro, sin acoplamiento | Alta: puede importar los tipos del mismo árbol | Alta pero con copia de tipos o paquete publicado |
| **Integración `assistant-kb-v1`** | **Duplicación o publicación de paquete**: la KB vive en el repo V2 | **Nativa:** importa `src/proposals/assistantKb.ts` tal cual | Duplicación o paquete |
| **Fail-closed** | Dos despliegues ⇒ el endpoint puede quedar “encendido” con una KB vieja | **Un solo artefacto**: KB, versión y capacidad viajan juntos | Riesgo alto de drift |
| **Dependencia de Supabase** | Total | Nula | Nula |
| **Superficie de ataque** | Media: superficie pública con anon key; exige CORS y verificación propia | Baja: mismo origen, sin CORS, misma capa de borde | Media-alta: nuevo dominio público con su propio hardening |
| **Costes/operación** | Incluido en Supabase; límites de invocación del plan | Incluido en el host del frontend; sólo el store de contadores | Vendor, billing, CI, on-call nuevos |
| **Complejidad de desarrollo** | Media (Deno, sin tipos compartidos, CORS) | Baja-media (mismo TS, mismos tipos, mismos tests) | Alta |
| **Impacto en QA/Production** | QA requiere un endpoint separado o el de producción | QA y Production pueden correr el mismo binario con distinta configuración; QA sigue fail-closed por flag | QA requiere desplegar un tercer entorno |

---

# 3 · Matriz de decisión

Pesos propuestos (no aprobados aún, ver §9): fiabilidad fail-closed 25 · aislamiento de secretos 20 · complejidad/operación 15 · integración con el contrato y la KB 15 · rollback 10 · latencia 5 · observabilidad 5 · coste 5.

| Criterio (peso) | 1 Edge Function | 2 Server route V2 | 3 Proxy externo |
|---|---|---|---|
| Fail-closed / versión única (25) | 6 | **10** | 4 |
| Aislamiento de secretos (20) | **9** | 8 | 9 |
| Complejidad y operación (15) | 6 | **9** | 3 |
| Integración contrato + KB (15) | 5 | **10** | 4 |
| Rollback (10) | 7 | **9** | 4 |
| Latencia (5) | 7 | **9** | 5 |
| Observabilidad (5) | 5 | 6 | **8** |
| Coste (5) | 7 | **8** | 3 |
| **Total ponderado** | **6,15** | **9,20** | **5,05** |

La matriz no esconde el criterio decisivo: el asistente es un componente **acoplado a la KB y a la versión del rulebook**, y las dos opciones que separan ese acoplamiento en dos despliegues introducen precisamente el fallo que G2 y G3 existen para impedir.

---

# 4 · Recomendación

## 4.1 Recomendación principal

**Opción 2 — server route dentro del stack V2/Nitro** (`POST /api/assistant/ask`), con secretos exclusivamente en el entorno del servidor y los contadores de turno/rate en un store externo que se decidirá aparte (§7).

## 4.2 Por qué

1. **Un solo artefacto, un solo rollback.** KB, versión de rulebook, gate de capacidad y endpoint se despliegan juntos. Revertir es revertir el frontend; no hay ventana en la que el endpoint responda con una KB que el cliente no conoce.
2. **La KB no se duplica.** El endpoint importa `src/proposals/assistantKb.ts` y su validación; la KB validada por G3 es la misma que responde. En las otras opciones hay que copiar, empaquetar o publicar la KB.
3. **Sin proveedor nuevo ni CORS.** Mismo origen, misma capa de borde, mismas cabeceras de seguridad y mismo modelo de secretos que ya declara `environment-manifest.json`.
4. **Encaja con lo ya construido.** El contrato de G2 es JSON puro y el adaptador futuro es una función; el runtime de Start ofrece server routes sin añadir dependencias.
5. **QA honesto.** El mismo binario puede correr con `assistantEnabled = false` en QA: el endpoint existe pero responde `unavailable / assistant_disabled`. No hace falta fingir éxito ni mantener dos implementaciones.

## 4.3 Qué descartamos

- **Opción 3 (proxy externo):** descartada como principal. Añade un tercer pipeline, un dominio público nuevo y un store propio para resolver un problema que el producto no tiene hoy (el asistente es un endpoint de baja concurrencia). Sólo tendría sentido si el asistente se convirtiera en un servicio multi-producto.
- **Opción 1 (Edge Function) como principal:** descartada **por arquitectura, no por desprecio**. Es la alternativa fuerte y ya tiene precedente operativo (`ai-moderate`). Se descarta porque obliga a dos despliegues y a duplicar o publicar la KB, y porque el proyecto Supabase de V2 está explícitamente sin conectar (`autoConnect: false`). **Se mantiene como plan B** si la condición de §4.4 no se cumple.
- **Opción 2 queda condicionada** a un hecho que este documento no puede verificar desde el repositorio.

## 4.4 Condición bloqueante (owner)

> **O-1 — ¿V2 se despliega con su servidor Nitro?**

Evidencia disponible: `src/server.ts` es el entry SSR y cada build genera `.output/server/`. Si el host real de V2 ejecuta ese servidor, **la recomendación es la Opción 2 y no hace falta nada más**. Si V2 se publica **sólo como sitio estático**, la Opción 2 no existe y la recomendación pasa a ser **Opción 1** sin cambiar contrato, KB ni UI: sólo cambia el adaptador y el almacén de secretos.

Esta es la única pregunta que bloquea G4. Todo lo demás (§7) son parámetros, no arquitectura.

## 4.5 Riesgos que introduce la recomendación

| Riesgo | Mitigación propuesta |
|---|---|
| Un import accidental mete el handler (o un secreto) en el bundle cliente | Módulos bajo `src/server/**`, prohibición de importarlos desde `src/components|routes|proposals`, y test de grafo que falle si el bundle cliente alcanza `src/server` |
| El host del frontend tiene límites de ejecución (tiempo, memoria) | Timeout propio por debajo del límite del host; el estado `failure/timeout` ya existe en el contrato |
| Rate limiting sin store = rate limiting falso en serverless | El store es requisito, no opción (§7, D-4): sin store, el servidor arranca en `unavailable` antes que fingir protección |
| Acoplar el asistente al ciclo de release del frontend | Es el objetivo, pero implica que un hotfix del asistente exige deploy; aceptable con la puerta de capacidad como interruptor de apagado |
| Coste del proveedor crece con el tráfico del frontend | El límite de turnos es la palanca; sus cifras son decisión del owner (§7) |

---

# 5 · Arquitectura propuesta (si se aprueba la Opción 2)

```
┌──────────────── Navegador (no confiable) ────────────────┐
│ Assistant.tsx → adaptador futuro (src/proposals/assistantHttp.ts)
│   · gate de capacidad del CLIENTE (G1) sigue fail-closed
│   · sólo llama si la capacidad está certificada
│   · POST /api/assistant/ask  { assistant-api-v1 }
└───────────────────────────┬──────────────────────────────┘
                            │ mismo origen · HTTPS · cabeceras de sesión
┌───────────────────────────▼──────────────────────────────┐
│ Server route (Nitro) — src/server/assistant/ask.ts       │
│  0. configuración (fail-closed si falta algo)            │
│  1. método/tamaño/límites de cuerpo                      │
│  2. validación estricta del request (contrato G2)        │
│  3. gate de capacidad del SERVIDOR                       │
│  4. rate limit + contador de turnos (store)              │
│  5. recuperación de KB validada (G3) + reglas de respuesta│
│  6. proveedor (G5) — detrás de una interfaz, no aquí     │
│  7. normalización + validadores de salida                │
│  8. respuesta AssistantAskResponse + requestId           │
└───────────────────────────┬──────────────────────────────┘
                            │ servidor → servidor
                     Proveedor IA (clave sólo en el servidor)
```

**Principio rector:** la ruta **no habla con ningún proveedor en G4**. G4 entrega el endpoint que responde con la KB validada y estados representables; el proveedor entra en G5 detrás de la interfaz `AssistantProvider`, y mientras no exista, el endpoint responde `failure / provider_unavailable` o `unavailable`, nunca una respuesta inventada.

## 5.1 Flujo request → validation → KB/rules → provider futuro → response

| Paso | Qué ocurre | Estado si falla |
|---|---|---|
| 1 · Entrada | Sólo `POST`; `content-type: application/json`; cuerpo ≤ límite | `validation_error / too_large` |
| 2 · Validación | Campos obligatorios de G2, tipos, longitudes (`question`, `history[]`), `locale`, versiones declaradas | `validation_error / invalid_input` |
| 3 · Versiones | `expectedKbVersion` y `expectedRulesetVersion` deben coincidir con las del servidor | **gap C-2** (§6.2) |
| 4 · Capacidad servidor | Config explícita; sin ella ⇒ cerrado | `unavailable / assistant_disabled` |
| 5 · Límites | Rate window + turnos disponibles (store) | `turn_limit` o **gap C-1** |
| 6 · KB/Rules | Entrada de KB por `topic`; si no hay coincidencia ⇒ respuesta de fuera de tema aprobada (D-13) | nunca texto libre del modelo sin KB |
| 7 · Proveedor (G5) | Interfaz abstracta; timeout; sin reintentos infinitos | `failure / provider_unavailable | timeout` |
| 8 · Validadores de salida | Longitud, idioma, frases prohibidas (G3), CTA permitido por contrato | `safety_refusal` o degradación a KB |
| 9 · Respuesta | `AssistantAskResponse` + `requestId`; `limit` si el servidor decide exponerlo | `failure / internal_error` |

**Modo degradado aprobado:** si el proveedor falla, el endpoint puede devolver la respuesta **canónica de la KB** para el tema detectado, marcada como tal. Es la única degradación que no rompe G3. Requiere confirmación del owner (D-6).

---

# 6 · Verificación del contrato (G2/G3 → G4)

## 6.1 Lo que ya soporta G4 sin reescritura

| Pieza | Estado | Nota |
|---|---|---|
| `assistant-api-v1` (request) | ✅ | `conversationId`, `question`, `history`, `locale`, `channel`, versiones, `clientMutationId` |
| `assistant-api-v1` (response) | ✅ | éxito con `kbVersion`, `rulesetVersion`, `safety`, `suggestedAction`, `limit`, `requestId` |
| Estados discriminados | ✅ | `success`, `unavailable`, `turn_limit`, `validation_error`, `safety_refusal`, `failure` |
| `assistant-kb-v1` | ✅ | 18 entradas, validadores, versión fijada |
| `assistant-rulebook-r3` | ✅ | Constante compartida por cliente y servidor |
| Capability gate | ✅ (cliente) | El servidor necesita su **propio** gate; el del cliente no es autoridad |
| Reset local ≠ reset servidor | ✅ | `ASSISTANT_RESET_SCOPE = 'visual_only'`; el servidor clavea límites por su cuenta |
| Idempotencia | ✅ | `clientMutationId` |
| Historial acotado | ✅ | Límites como dato; el servidor vuelve a truncar |

## 6.2 Gaps detectados (reportados, NO corregidos)

| ID | Gap | Impacto | Resolución propuesta |
|---|---|---|---|
| **C-1** | No existe un estado de **rate limit**. `turn_limit` representa presupuesto de turnos, no una ventana de solicitudes. | Un 429 por IP no tiene representación honesta: habría que disfrazarlo de `turn_limit` (miente) o de `failure` (pierde la semántica). | Añadir `status: 'rate_limited'` con `retryAfterSeconds` y `limit`. Requiere firma del owner porque **modifica G2** (unión de respuesta). |
| **C-2** | No existe estado de **desajuste de versión** (cliente con KB/rulebook viejo). | El servidor debe poder rechazar honestamente. `validation_error` describe la entrada del usuario, no el contrato. | Añadir `status: 'version_mismatch'` con `expected`/`received`, o reutilizar `unavailable` con un `reason` nuevo. Requiere firma. |
| **C-3** | `AssistantAskSuccess.limit` es opcional; no hay campo que diga **quién** aplicó el límite (cliente/servidor). | Diagnóstico ambiguo cuando cliente y servidor discrepan. | Recomendación: el servidor es siempre la autoridad; documentarlo y no ampliar tipos hasta que haga falta. |

Ninguno de los tres bloquea G4. **Sí condicionan** la implementación de rate limiting (C-1) y de versionado estricto (C-2): sin ellos, G4 implementaría la parte del contrato que ya existe y **no** activaría límites por IP ni rechazo por versión.

**Nota de traducción (no es un gap):** el puerto de cliente (`AssistantPorts.ask`) devuelve `ProposalResult<AssistantAnswer>`, con `answer`, `topic` y `limit` opcional, mientras que el servidor responde `AssistantAskResponse`, más rico (`safety`, `suggestedAction`, `requestId`, versiones). El adaptador de §12 es el único punto donde se traduce, y debe hacerlo **sin perder** los estados de error: `turn_limit`, `rate_limited`, `unavailable`, `validation_error`, `safety_refusal` y `failure` cierran el turno, nunca se convierten en un `ok` con texto vacío.

---

# 7 · Decisiones que requieren owner

Ninguna se convierte aquí en decisión final. Formato A/B/C con ventajas y riesgos.

### D-1 · Host de V2 (bloqueante)
- **A.** V2 conserva su servidor Nitro (recomendado) → habilita Opción 2.
- **B.** V2 es estático → Opción 1 (Edge Function).
- **C.** V2 se mueve a un host con servidor distinto → re-evaluar coste/latencia, arquitectura válida.

### D-2 · ¿Quién puede preguntar?
- **A.** Sólo visitantes con cuenta → mejor control, peor conversión y contradice el landing público.
- **B.** Visitantes anónimos con límite más estricto y sin historial (recomendado por diseño actual) → riesgo de abuso por IP.
- **C.** Anónimos sin límite → descartado, expone coste del proveedor.

### D-3 · Unidad del presupuesto de turnos
- **A.** Por conversación visual (`conversationId`) → se reinicia con el reset ⇒ justo con el usuario, explotable con reset.
- **B.** Por sesión/ventana temporal (recomendado) → sobrevive al reset, coherente con `client reset != server reset`.
- **C.** Por identidad (cuenta o IP) al día → el más robusto, el más invasivo en privacidad.

### D-4 · Store de contadores y rate limit
- **A.** KV del host (Workers KV / Upstash) → barato, sin transacciones fuertes.
- **B.** Postgres (Supabase) → transaccional, pero reintroduce dependencia de Supabase.
- **C.** En memoria → **no válido en serverless**: da falsa protección. Sólo aceptable como fallback que **cierra** el endpoint, nunca como límite real.

### D-5 · Cifras (ninguna decidida)
- Turnos gratuitos por ventana: `A: 4 · B: 10 · C: 20` (la UI ya tiene un límite blando de 4, modificable).
- Ventana de rate limit: `A: 1 min · B: 1 h · C: 24 h`.
- Solicitudes por ventana: `A: 5 · B: 30 · C: 200`.
- **Sin cifras aprobadas, G4 debe arrancar con el endpoint desactivado** (`assistant_disabled`) en vez de con un número inventado.

### D-6 · Comportamiento al alcanzar el límite
- **A.** `turn_limit` + CTA a cuenta (coherente con la UI actual).
- **B.** Degradar a respuesta de KB sin CTA (más amable, menos conversión).
- **C.** Silencio (descartado: rompe la expectativa y la accesibilidad).

### D-7 · Degradación cuando el proveedor falla
- **A.** Responder la respuesta canónica de la KB marcada como tal (recomendado).
- **B.** `failure / provider_unavailable` con reintento (más honesto, peor experiencia).
- **C.** Mezclar A y B según intento (más complejo, requiere estado por conversación).

### D-8 · Reset
- **A.** Sólo visual (estado actual, recomendado).
- **B.** El servidor concede un reset por ventana (requiere endpoint y estado).
- **C.** Sin reset → contradice la UI ya aceptada en G1.

### D-9 · Clave de identidad para límites
- **A.** IP → simple, pero es dato personal: obliga a decidir retención (§8).
- **B.** Sesión anónima firmada por el servidor → mejor privacidad, requiere cookie y su propio consentimiento.
- **C.** Cuenta → sin fricción de privacidad, pero excluye al visitante del landing.

### D-10 · Logging y retención
- **A.** Sólo metadatos (requestId, latencia, resultado, versión, hash de tema) → recomendado.
- **B.** Metadatos + pregunta truncada → útil para calidad, implica contenido de usuario en logs.
- **C.** Conversación completa → descartado por defecto.

### D-11 · QA
- **A.** QA con endpoint desactivado (recomendado: sólo se prueba el estado `unavailable`).
- **B.** QA con endpoint propio y proveedor real → coste y contenido real en un entorno de pruebas.
- **C.** QA con proveedor simulado → exige un tercer modo y arriesga fingir éxito.

### D-12 · Proveedor (G5, fuera de este paquete)
El producto ya operó DeepSeek + OpenAI en `ai-moderate`. Elegir proveedor no es parte de G4 y **no** debe decidirse por conveniencia del agente.

---

# 8 · Seguridad (diseño, no implementación)

| Requisito | Diseño propuesto |
|---|---|
| **Secretos sólo server-side** | Claves del proveedor únicamente en el entorno del servidor. Prohibido cualquier `VITE_*` con secreto; test que falle si aparece una clave en el bundle cliente o en un módulo importable por el cliente. |
| **Validación estricta del request** | Esquema cerrado (los campos de G2), rechazo de campos desconocidos, tipos y longitudes verificados antes de tocar KB o proveedor. |
| **Límite de tamaño** | Cuerpo máximo + `question` máximo + `history` máximo + suma de caracteres. Cifras: decisión D-5; el límite existe aunque el número se fije después. |
| **Historial acotado** | El cliente recorta (`buildAssistantHistory`), el servidor **vuelve a recortar** con sus propios límites: el cliente nunca es autoridad. |
| **Request IDs** | Generado en el servidor, devuelto en cada respuesta (incluidos errores) y usado en logs. Nunca derivado del cliente. |
| **Rate limiting** | Antes de la KB y del proveedor; clave según D-9; sin store válido ⇒ **cierre**, no permiso. |
| **Timeouts** | Timeout por proveedor + timeout total del handler, ambos por debajo del límite del host; se traducen a `failure / timeout`. |
| **Provider isolation** | Interfaz `AssistantProvider` con una sola implementación `unavailable` en G4. Ningún `fetch` al proveedor fuera de ese módulo. |
| **Logging sin contenido sensible** | Por defecto: requestId, resultado, latencia, versión de KB, tema, longitud de la pregunta. **Nunca** el texto de la pregunta, ni el historial, ni el identificador de sesión en claro. |
| **`conversationId` no es identidad** | Se documenta y se aplica: no se usa para autorizar, ni para contar cuotas, ni para asociar a una persona. El límite se clavea por la decisión D-9. |
| **Fail-closed por configuración incompleta** | Si falta el gate, el store, la versión de KB o el flag de capacidad, el handler responde `unavailable` **antes** de procesar nada. Nunca “arranca y ya veremos”. |

**Regla de oro heredada:** el servidor repite las comprobaciones del cliente. Ningún control del navegador se considera autoridad.

---

# 9 · Puntos de decisión de rate-limit (resumen operativo)

Sin cifras finales. Lo que G4 necesitará en firme antes de escribir límites:

1. **Sujeto** del límite (D-9): IP / sesión anónima / cuenta.
2. **Ventana** (D-5): duración y reinicio.
3. **Cupo** por ventana y por sujeto (D-5).
4. **Presupuesto de turnos** separado del rate limit (D-3): son dos contadores distintos con propósitos distintos.
5. **Comportamiento al agotar** (D-6) y **estado wire** para el rate limit (gap C-1).
6. **Store** (D-4) y su garantía de atomicidad.
7. **Reset** (D-8): si el reset visual no devuelve presupuesto — que es la recomendación.
8. **Visitantes no autenticados** (D-2): si existen, con cupo propio y sin historial.
9. **Retención** de los datos usados como clave (D-10): si es IP, hay dato personal y plazo.

Hasta que 1–7 estén firmes, G4 puede implementar el endpoint con **límites desactivados y el asistente apagado**: es la única configuración que no inventa protección.

---

# 10 · Observabilidad

| Señal | Contenido | Retención propuesta |
|---|---|---|
| `requestId` | por petición, también en errores | la del host |
| Resultado | `success` / `unavailable` / `turn_limit` / `rate_limited` / `validation_error` / `safety_refusal` / `failure` | agregada |
| Latencia | ms por etapa (validación, KB, proveedor) | agregada |
| Versiones | `kbVersion`, `rulesetVersion`, `assistant-api-v1` | agregada |
| Tema y seguridad | `topic`, `safety.status`, `reasonCode` | agregada |
| Contenido | **no se registra** por defecto (D-10) | — |
| Alertas | proporción de `unavailable`, proporción de `failure`, picos de `safety_refusal` | — |

Objetivo: poder responder “¿está apagado, está fallando o está respondiendo mal?” sin abrir una conversación.

---

# 11 · Rollback

| Nivel | Acción | Efecto | Tiempo |
|---|---|---|---|
| 1 | Flag de capacidad del servidor a `false` | `unavailable / assistant_disabled`; la UI muestra su estado de error ya probado | Segundos (config) |
| 2 | Volver a la versión anterior del artefacto | Revierte endpoint + KB + gate juntos | Un deploy |
| 3 | Retirar la ruta del artefacto | 404; el adaptador cae a `BACKEND_NOT_READY` | Un deploy |
| 4 | Rotar clave del proveedor | Invalidación inmediata si se sospecha filtración | Depende del proveedor |

En la Opción 2, los niveles 1–3 son **el mismo procedimiento** que un rollback de frontend: no hay dos sistemas que puedan quedar desincronizados.

---

# 12 · Archivos que G4 tocaría (cuando sea autorizado)

**Crearía (servidor, nuevos):**
- `src/server/assistant/ask.ts` — handler de la ruta: orden de etapas, fail-closed por configuración.
- `src/server/assistant/config.ts` — lectura de configuración y capacidades del servidor.
- `src/server/assistant/validate.ts` — validación estricta y límites de tamaño.
- `src/server/assistant/limits.ts` — interfaz del store + implementación “cerrada” (sin store real).
- `src/server/assistant/respond.ts` — construcción de `AssistantAskResponse` y `requestId`.
- `src/server/assistant/provider.ts` — interfaz `AssistantProvider` + implementación `unavailable`.
- `src/server/assistant/log.ts` — logging estructurado sin contenido.

**Modificaría (enrutado):**
- `src/server.ts` o el árbol de rutas de Start — registrar `POST /api/assistant/ask`.

**Crearía (cliente, todavía sin activar):**
- `src/proposals/assistantHttp.ts` — adaptador que implementa `AssistantPorts` llamando a la ruta; **sólo** se compone si la capacidad está certificada (el gate de G1 sigue siendo la puerta).
- `src/proposals/assistantRuntimeConfig.ts` — estado de capacidad del cliente; por defecto `NOT_IMPLEMENTED_YET`.

**Modificaría sólo con firma previa (gaps §6.2):**
- `src/proposals/assistantContract.ts` — `rate_limited` (C-1) y `version_mismatch` (C-2).

**Pruebas nuevas:**
- `src/test/assistant-g4-endpoint.test.ts` — validación, límites, estados, fail-closed, sin fuga de secretos.
- `src/test/assistant-g4-bundle.test.ts` — el bundle cliente no alcanza `src/server/**` ni contiene claves.

**No se toca:** `src/contracts/**`, `src/components/v2/Assistant.tsx`, `src/routes/index.tsx`, KB (`assistantKb.ts`) salvo cambio de versión aprobado, Agent 1, Agent 2.

---

# 13 · Impacto en QA y Production

| Entorno | Propuesta |
|---|---|
| **Producción** | Endpoint desplegado y **apagado** hasta que existan proveedor (G5), cifras (D-5) y firma de C-1/C-2. La UI sigue mostrando el estado de error actual. |
| **QA local** | Sin endpoint: el modo QA actual sólo intercepta lecturas. El asistente sigue fail-closed; se prueba la UI y los estados, no el éxito. |
| **QA de endpoint (si se pide)** | Proyecto separado, flag propio, sin proveedor real o con cuota mínima; nunca el proyecto de Producción. |

---

# 14 · Veredicto

`ASSISTANT_G4_PRE_FLIGHT_READY_FOR_OWNER_DECISION`

**Pendiente de owner antes de implementar G4:** D-1 (host, bloqueante), D-2, D-3, D-4, D-5 (cifras), D-6, D-7, D-8, D-9, D-10, D-11, y la firma de los gaps C-1/C-2 si se quieren límites por IP y rechazo por versión.

Sin código, sin endpoint, sin fetch, sin proveedor, sin secretos, sin Supabase, sin QA, sin Production, sin deploy, sin commit, sin push.
