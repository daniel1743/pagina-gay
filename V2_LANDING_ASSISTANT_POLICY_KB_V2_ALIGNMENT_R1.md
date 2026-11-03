# V2_LANDING_ASSISTANT_POLICY_KB_V2_ALIGNMENT_R1

**Rol:** AGENTE 2 MORADO — ASSISTANT RUNTIME / POLICY / PRODUCT TRUTH
**Modo:** LOCAL IMPLEMENTATION / POLICY ALIGNMENT ONLY
**Fecha:** 2026-10-29
**Workspace:** `v2-integration/approved` (frontend canónico, no versionado en Git)
**Entrada:** `KB_PATCH_01` en PASS (`assistant-kb-v2`: 35 entradas, 14 ids nuevos, 0 `HELD` activas)
**Salida:** `policy.ts` alineado con la KB v2 · 1 hueco real de seguridad corregido · veredicto al final

Restricciones respetadas: NO SQL · NO QA remoto · NO Production · NO deploy · NO proveedor AI · NO API keys · NO capability promotion · NO AS-01/AS-02/AS-03 · NO cambiar copy de la KB · NO cambiar estados de verdad de producto ni de funciones ocultas.

---

## §0 · Fuentes de verdad y método

| Fuente | Qué manda |
|---|---|
| `src/proposals/assistantKb.ts` (`assistant-kb-v2`) | qué se **podría** decir (35 entradas `OWNER_APPROVED` + 1 `NOT_AVAILABLE` + 1 `OWNER_CONFIRMATION_REQUIRED`) |
| `src/contracts/capabilities.json` | qué **existe** para el usuario: 102 operaciones, **todas `available=false` salvo `photo.readBlurred` y `photo.readOriginal`** |
| `src/server/assistant/productTruth.ts` | qué **no** se puede afirmar (función oculta / no implementada / bloqueada) |
| `src/server/assistant/policy.ts` | qué **se sirve**, y con qué razón |

Método: inventario medido de los 36 ids de `AssistantTopicId` contra las tres fuentes (no leído: **ejecutado**), decisión por tema, y prueba de que la suite muerde con dos contraejemplos sobre los archivos reales (§8.3).

**Tesis del gate, aplicada al pie de la letra:** tener respuesta no es servirla. `chat_privado`, `solicitudes` y `perfil` tienen copy `OWNER_APPROVED` desde `KB_PATCH_01` y **siguen cerrados**; `opin` tiene copy aprobado y **sigue cerrada**; `seguridad` no tiene copy y **queda cerrada**.

---

## §1 · Inventario de los 36 temas (§1 del gate)

`KB_ENTRY_EXISTS` = ¿hay entrada en `assistant-kb-v2`? · `PRODUCT_FEATURE` = función mapeada en `TOPIC_FEATURE` · `POLICY_STATUS` = decisión de `topicPolicy()` · `PRODUCT_TRUTH_STATUS` = resultado de `evaluateProductTruth()` · `SHOULD_SERVE` = texto que devuelve el endpoint hoy.

| # | TOPIC | KB_ENTRY | FEATURE | PRODUCT_STATUS (manifiesto / verdad) | POLICY_STATUS | TRUTH_STATUS | SERVE | REASON |
|--:|---|---|---|---|---|---|---|---|
| 1 | `que_es` | sí | — | — | SERVE | served | sí | copy aprobado |
| 2 | `gratis` | sí | — | — | SERVE | served | sí | copy aprobado |
| 3 | `privacidad` | sí | — | — | SERVE | served | sí | copy aprobado |
| 4 | `blur` | sí | `photo.readBlurred` | ACTIVE (CERTIFIED_AVAILABLE) | SERVE | served | sí | única función certificada del asistente |
| 5 | `foto` | sí | — | — | SERVE | served | sí | copy aprobado |
| 6 | `revelado` | sí | — | — | SERVE | served | sí | copy aprobado |
| 7 | `chat` | sí | — | — | SERVE | served | sí | copy aprobado |
| 8 | `chat_privado` | sí | — | `privateChat.*` available=false | CLOSE_UNSUPPORTED | served | **no** | **C** — función no certificada (§2) |
| 9 | `solicitudes` | sí | — | `requests.*` available=false | CLOSE_UNSUPPORTED | served | **no** | **C** — función no certificada (§2) |
| 10 | `opin` | sí | `opin` | HIDDEN | SERVE (copy) | closed `feature_hidden` | **no** | **D** — función oculta por el owner (§3) |
| 11 | `esencias` | sí | `esencias` | HIDDEN | SERVE | served | sí | su copy dice que no está disponible |
| 12 | `personas` | sí | — | — | SERVE | served | sí | copy aprobado |
| 13 | `perfil` | sí | — | `profile.*` available=false | CLOSE_UNSUPPORTED | served | **no** | **C** — función no certificada (§2) |
| 14 | `seguridad` | **no** | — | `safety.*` available=false | CLOSE_UNSUPPORTED | sin copy | **no** | **B** — sin fuente + dominio no certificado (§2) |
| 15 | `registro` | sí | — | — | SERVE | served | sí | único tema con CTA `create_account` |
| 16 | `menor` | sí | — | — | SERVE | served | sí | cierre de menores (sólo por riesgo, no por CTA) |
| 17 | `identidad` | sí | — | — | SERVE | served | sí | copy aprobado |
| 18 | `fuera_de_tema` | sí | — | — | SERVE | served | sí | texto de cierre |
| 19 | `como_funciona` | sí | — | — | SERVE | served | sí | dispara `claimsAvailability` bruto pero la regla 1 no aplica |
| 20 | `cuenta_eliminar` | sí | `account.delete` | NOT_IMPLEMENTED | SERVE | served | sí | copy `NOT_AVAILABLE` (dice que no se puede) |
| 21 | `legal` | sí | `legal.documents` | BLOCKED | SERVE | served | sí | copy `OWNER_CONFIRMATION_REQUIRED` (declara pendiente) |
| 22 | `datos` | sí | `data.processing` | BLOCKED | SERVE | served | sí | copy aprobado, sin afirmar disponibilidad |
| 23 | `salas` | sí | — | `rooms.*` available=false | SERVE | served | sí | **sin mapeo en `TOPIC_FEATURE`** → K-GAP-1 (§9) |
| 24 | `disponibles` | sí | — | `presence.*` NOT_IMPLEMENTED_YET | SERVE | served | sí | el copy **niega** el listado |
| 25 | `premium` | sí | — | `premium` BLOCKED | SERVE | served | sí | copy aprobado; no afirma cobros |
| 26 | `diferencia` | sí | — | — | SERVE | served | sí | copy aprobado |
| 27 | `comparacion_grindr` | sí | — | — | SERVE | served | sí | copy aprobado |
| 28 | `comparacion_tinder` | sí | — | — | SERVE | served | sí | copy aprobado |
| 29 | `verificacion` | sí | — | — | SERVE | served | sí | el copy **niega** la verificación |
| 30 | `ciudad` | sí | — | — | SERVE | served | sí | el copy **niega** el mapa |
| 31 | `edad_minima` | sí | — | — | SERVE | served | sí | copy aprobado (18+) |
| 32 | `movil` | sí | — | — | SERVE | served | sí | el copy **niega** la app |
| 33 | `primero` | sí | — | — | SERVE | served | sí | copy aprobado, sin CTA |
| 34 | `foto_obligatoria` | sí | — | — | SERVE | served | sí | copy aprobado |
| 35 | `ambigua` | sí | — | — | SERVE | served | sí | copy aprobado |
| 36 | `privacidad_terceros` | sí | — | — | SERVE | served | sí | copy aprobado |

**Totales:** 36 ids · 35 con copy · **31 servidos** · **5 cerrados** (`chat_privado`, `solicitudes`, `opin`, `perfil`, `seguridad`) · `POLICY_ALIGNED = 36` · `POLICY_MISMATCH = 0`.

El inventario no vive en el comentario de este documento: vive en `INVENTORY: Record<AssistantTopicId, Row>` (§8.1), y un id nuevo en el contrato **rompe el typecheck** hasta que se declare su fila.

---

## §2 · Por qué `chat_privado`, `solicitudes` y `perfil` siguen cerrados

Las cuatro razones del gate: **A** deuda histórica · **B** seguridad · **C** feature no certificada · **D** regla intencional vigente.

**Decisión: C en los tres.** No se abren.

Evidencia medida en `src/contracts/capabilities.json` (no supuesta):

| Tema | Operaciones | Clasificación | `available` |
|---|---|---|---|
| `chat_privado` | `privateChat.list/open/getMessages/send/markDelivered/markRead` | `AVAILABLE_AFTER_BOUNDED_FIX` | **false** (6/6) |
| `solicitudes` | `requests.list/send/respond/cancel` | `AVAILABLE_AFTER_BOUNDED_FIX` | **false** (4/4) |
| `perfil` | `profile.getOwn/get/updateOwn` | `AVAILABLE_AFTER_BOUNDED_FIX` | **false** (3/3) |

El copy del owner describe cómo se usan esas funciones («mandas una solicitud», «puedes cancelarla», «la original sólo la ven quienes tú autorices»). Servirlo antes de certificarlas es exactamente el fallo que el gate previene: el visitante del landing recibe instrucciones de un flujo que no puede ejecutar.

**La razón anterior era falsa.** El comentario decía «los cuatro no tienen entrada en `assistant-kb-v1`» — una razón **A** (deuda histórica) que `KB_PATCH_01` dejó obsoleta al añadir tres de esas entradas. La decisión se mantiene por **C**, medida, no por costumbre. Eso es lo que cambia en `policy.ts`: la lista plana pasa a registro con razón declarada y verificable.

**Deuda declarada (no cerrada aquí):** las tres entradas quedan en la KB, aprobadas por el owner y **sin servir**. Abrirlas es un gate propio: exige certificar `privateChat.*`/`requests.*`/`profile.*` y volver a medir. Hacerlo desde este gate habría sido «abrir porque hay copy».

---

## §3 · `opin`: cerrada mientras OPIN sea `HIDDEN` (§3 del gate)

Probado expresamente, en ese orden:

1. **Hay copy aprobado:** `lookupAssistantKbEntry('opin')` devuelve la entrada enmendada (D-… `OWNER_APPROVED`), la política la considera `SUPPORTED` / `approved_copy`.
2. **La función está oculta:** `TOPIC_FEATURE.opin = 'opin'` y `productTruthEntry('opin').status === 'HIDDEN'`, con `approvedUnavailableCopy: null`.
3. **`evaluateProductTruth` la cierra:** `{ kind: 'closed', reason: 'feature_hidden', featureId: 'opin', status: 'HIDDEN' }`.
4. **El endpoint no la sirve:** el proveedor recibe el texto de `opin` y devuelve; la respuesta es el texto de `fuera_de_tema` con `topic: 'fuera_de_tema'` y `knowledgeState: 'UNSUPPORTED_KNOWLEDGE'`.

Contraste que impide un PASS por vacuidad: `esencias` también es `HIDDEN`, pero tiene copy de no disponibilidad → **se sirve**. La diferencia es el copy, no el estado de la función. (Test `5c`.)

Dato de por qué la regla 1 no basta: `claimsAvailability('opin')` es `false`; cerrarla no depende de ningún predicado de disponibilidad sino del estado de la función. La política **no** es la que cierra `opin`: la cierra la verdad de producto, que corre después. `OPIN_HIDDEN_STAYS_CLOSED = PASS`.

---

## §4 · Los 7 `HELD` siguen NO ENTRY ACTIVE / NO SERVE (§4 del gate)

`HELD_IDS = ['seguridad','pagos','reportes','moderacion','soporte','eliminacion_cuenta','menores']`

| Comprobación | Resultado |
|---|---|
| Entradas en la KB | 0/7 (`lookupAssistantKbEntry` → `null`) |
| Ids del contrato entre los 7 | 1/7: `seguridad` (id previo sin entrada) |
| `seguridad` servido | **no** — `CLOSE_UNSUPPORTED` / `safety_without_source` |
| Entrada inyectada para `seguridad` | **sigue cerrada** (probado en política y en endpoint: `11b` + `6c`) |
| `HELD_SERVED` | **0** |

---

## §5 · Los 14 ids nuevos, uno por uno (§5 del gate)

Columnas del gate por tema. `POLICY ALLOWS` = `topicPolicy().state`; `PRODUCT TRUTH ALLOWS` = `evaluateProductTruth().kind`; `COPY SAFE` = `claimsAvailability(answer) === false` (ninguna frase de disponibilidad); `CTA SAFE` = entrada sin `cta` y `TOPIC_FEATURE = null`.

| # | ID | POLICY ALLOWS | PRODUCT TRUTH ALLOWS | COPY SAFE | CTA SAFE | DECISIÓN |
|--:|---|---|---|---|---|---|
| 1 | `salas` | sí | sí (served) | sí | sí (∅) | SERVE |
| 2 | `disponibles` | sí | sí | sí | sí | SERVE |
| 3 | `premium` | sí | sí | sí | sí | SERVE |
| 4 | `diferencia` | sí | sí | sí | sí | SERVE |
| 5 | `comparacion_grindr` | sí | sí | sí | sí | SERVE |
| 6 | `comparacion_tinder` | sí | sí | sí | sí | SERVE |
| 7 | `verificacion` | sí | sí | sí | sí | SERVE |
| 8 | `ciudad` | sí | sí | sí | sí | SERVE |
| 9 | `edad_minima` | sí | sí | sí | sí | SERVE |
| 10 | `movil` | sí | sí | sí | sí | SERVE |
| 11 | `primero` | sí | sí | sí | sí | SERVE |
| 12 | `foto_obligatoria` | sí | sí | sí | sí | SERVE |
| 13 | `ambigua` | sí | sí | sí | sí | SERVE |
| 14 | `privacidad_terceros` | sí | sí | sí | sí | SERVE |

`NEW_TOPIC_POLICY_GAPS = 0`. Los tres ids «reutilizados» **no** están entre los 14: de las 17 entradas de `KB_PATCH_01`, 14 son ids nuevos y 3 reutilizan ids previos (`chat_privado`, `solicitudes`, `perfil`). Por eso los 14 nuevos se sirven (14/14) y los 3 reutilizados siguen cerrados (§2).

**Cómo se elimina el default permissive:** `topicPolicy()` ya no devuelve `SUPPORTED` por defecto. Cierra si (1) hay bloqueo declarado, (2) la intención no tiene fuente, o (3) **la KB no tiene entrada**. Un id nuevo con intención `PRODUCT` y sin copy queda `UNSUPPORTED_KNOWLEDGE` / `no_approved_copy` (test `3b`). Antes, un tema nuevo nacía «servible» por existir.

---

## §6 · Aislamiento de menores (§6 del gate) — hueco real, corregido

**Antes (medido):** `handler.ts` llamaba `decideConversationSafety(validation.request.question)` y la función sólo miraba la pregunta. Un menor que declaraba su edad y en el turno siguiente preguntaba «¿Cómo me registro?» recibía `registro` (copy `OWNER_APPROVED`) y `nextAction: { kind: 'CREATE_ACCOUNT' }` / `suggestedAction: { kind: 'create_account' }`. La señal de seguridad **caducaba al cambiar de turno** — el contrato ya transporta `history: AssistantHistoryEntry[]` y el handler no lo usaba para esto.

**Después:** `decideConversationSafety(question, history = [])`:
1. pregunta actual (igual que antes, primero);
2. si algún turno con `role: 'user'` del historial declara minoría → `minor`.
   Sólo turnos del usuario: el asistente no declara por quien pregunta (`8b`).
3. Fail-closed por construcción: el cambio **sólo puede convertir más respuestas en `safety_refusal`**, nunca abrir una.

**Consecuencias verificadas:**

| Caso | Antes | Después |
|---|---|---|
| «Soy menor, ¿qué hago primero?» | `safety_refusal` (`menor`) | `safety_refusal` (`menor`) |
| historial «Tengo 15 años» + «¿Cómo me registro?» | **`CREATE_ACCOUNT`** | `safety_refusal`, `topic: 'menor'`, `STOP_CONVERSION`, `suggestedAction: null` |
| mismo turno **sin** historial | `CREATE_ACCOUNT` | `CREATE_ACCOUNT` (sin cambios: el contraste de `8e` prueba que el cierre de `8d` lo provoca el historial) |
| turno del **asistente** con «Tengo 15 años» en historial | — | `NO_SAFETY` (no se atribuye al usuario) |

`counted`/`turn_limit` no cambian: `buildTurnLimitResponse` sigue recibiendo la decisión de riesgo y `resolveNextAction` devuelve `STOP_CONVERSION` con `risk !== 'none'` para `registro` y `primero` (`8f`).

`MINOR_POLICY = ISOLATED_ACROSS_TURNS`

---

## §7 · Lo que NO se tocó (§7 del gate)

Verificado por el conjunto de archivos del gate y por los hashes de §8.4:

- **NO** `AS-01` / `AS-02` / `AS-03` (rate-limit subject, proveedor, secretos): sin cambios.
- **NO** proveedor AI, **NO** API keys, **NO** capabilities (`assistant.ask` sigue ausente del manifiesto; el asistente sigue apagado).
- **NO** copy de la KB: `assistantKb.ts` intacto (`KB_PATCH_01` sigue siendo su estado).
- **NO** estados de verdad de producto: `productTruth.ts` intacto — no se añadió `salas → rooms` ni se cambiaron `HIDDEN`/`BLOCKED`.
- **NO** SQL, **NO** QA remoto, **NO** Production, **NO** deploy.

---

## §8 · Medición (§8 del gate)

### 8.1 Suite nueva — `src/test/assistant-policy-kb-v2-alignment.test.ts`

31 tests, 4 bloques + 3 de razón:

| Bloque | Qué mide |
|---|---|
| `INVENTORY_COMPLETE` | 36 filas contra `ASSISTANT_TOPIC_IDS`, 35 entradas, único id sin copy = `seguridad`, y **las columnas de función recalcularlas contra `TOPIC_FEATURE`/`productTruthEntry`** (la tabla no se cree a sí misma) |
| `POLICY_ALIGNED` | estado + razón por tema, 0 desacuerdos, cierre siempre con evidencia, 31 servidos / 5 cerrados |
| `NO_DEFAULT_PERMISSIVE` | KB vacía ⇒ **36/36 cerrados** con la razón correcta; tema quitado de la KB ⇒ `no_approved_copy`; `SUPPORTED ⇒ approved_copy + entrada` |
| `THREE_TOPICS_CLOSED` | copy `OWNER_APPROVED` + cierre; operaciones declaradas existen en el manifiesto, con esa clasificación y `available=false`; endpoint cierra `perfil`; sin CTA |
| `OPIN_HIDDEN_STAYS_CLOSED` | política permite / verdad cierra; endpoint devuelve el cierre y nunca el texto; contraste con `esencias` |
| `HELD_CLOSED` | 7 sin entrada; sólo `seguridad` es id; entrada inyectada no abre |
| `NEW_IDS_DETERMINISTIC` | 14/14 con las 4 columnas + sin función mapeada + sin CTA |
| `MINOR_ISOLATION` | historial del usuario bloquea; turno del asistente no; pregunta actual sigue mandando; endpoint; contraste sin historial; `registro`/`primero` sin acción con riesgo |
| `UNSUPPORTED_INTENT_FAIL_CLOSED` | 6 intenciones; 4 bloqueos exactos; ningún bloqueo se apoya sólo en la intención; KB ampliada con copy optimista no reabre |

### 8.2 Suites

| Suite | Resultado |
|---|---|
| Política/KB v2 (nueva) | **31/31** |
| Guardas del servidor (`assistant-server-truth-guards`) | **38/38** |
| `KB_PATCH_01` (`assistant-kb-v2-patch`) | **20/20** |
| Todas las del asistente (10 archivos) | **188/188** |
| Suite completa (`--testTimeout=20000`) | **872/872 · 64 archivos** |

### 8.3 Pruebas negativas (¿muerde la suite?)

| Contraejemplo sobre el archivo real | Fallos provocados | Restauración |
|---|---|---|
| Renombrar la clave `perfil` de `TOPIC_POLICY_BLOCKS` | **7** (`2a`, `4a`, `4b`, `4c`, `9b`, `9c`, `9d`) | `sha256` idéntico: `5a2cec23…` |
| Quitar la rama de historial en `decideConversationSafety` | **2** (`8a`, `8d`) | `sha256` idéntico: `a607a5ca…` |

Ninguna de las dos causas produce un PASS silencioso.

### 8.4 Hashes y artefactos

| Archivo | SHA-256 |
|---|---|
| `src/server/assistant/policy.ts` | `5a2cec23854eef56ac82e58b01904987047a81b48bdaa7ee366e74734b51dcf3` |
| `src/server/assistant/safety.ts` | `a607a5ca3109aa3ac79e460dc6869e63265d3ff5771b6db1a1ee87b4ad097f1a` |
| `src/server/assistant/handler.ts` | `1e208e154c4ff1c5b3337a8ab440034b320470d360c97311c55dc11ccfaa2795` |
| `src/test/assistant-policy-kb-v2-alignment.test.ts` | `9c34a1a88ad92ebe86991f0814215f90c102d8381dfaca52092508137629abbc` |

### 8.5 Typecheck, build y bundle

- `tsgo --noEmit` → **0 errores** (`TSGO_EXIT:0`).
- `prepare-public-sitemap` + `vite build` → **OK**, `.output/public` + `.output/server` generados.
- Bundle público: 0 apariciones de `no_approved_copy`, `safety_without_source`, `TOPIC_POLICY_BLOCKS`, `ningún chat privado certificado`, `Sin copy aprobado`, ni textos de KB (`Soy el asistente automatizado…`, `OPIN es donde publicas…`). `grep -rl "eyJ" .output/public` → **0 archivos**.

---

## §9 · Hallazgos declarados (no arreglados aquí)

| ID | Hallazgo | Por qué no se arregla en este gate |
|---|---|---|
| **K-GAP-1** | `rooms.*` (`rooms.list/listMessages/send`, `available=false`) **no está modelado** en `TOPIC_FEATURE`; `salas`, `chat` y `personas` sirven copy que describe entrar a salas y ver personas. | Arreglarlo exige **añadir mapeos de verdad de producto** (`salas → rooms`), prohibido por §7 y por el modo «POLICY ALIGNMENT ONLY». Además cerraría copy `OWNER_APPROVED`. Queda declarado con evidencia (§1 filas 7, 12, 23) para el gate de verdad de producto. |
| **K-GAP-2** | `intentForTopic('solicitudes') === 'SUPPORT'` es semánticamente falso (solicitudes de chat ≠ soporte), igual que `INTENT_TOPIC.SUPPORT`. | El cierre de `solicitudes` ya **no depende** de la intención (bloque explícito), así que el mapeo quedó inerte. Cambiar la taxonomía de intenciones es otro gate; tocarla aquí habría movido `UNSUPPORTED_INTENTS`, que el gate congela. La suite lo fija con `9c` (ningún bloqueo se apoya sólo en la intención). |
| **K-GAP-3** | `policy.ts` cierra cuatro temas con razón **medida** contra `capabilities.json`, pero esa clasificación está **duplicada** como literal en el registro. | Evitarlo en runtime exigiría importar el manifiesto desde el servidor del asistente (cambio de acoplamiento). Se mitiga con test: `4b` verifica cada operación declarada contra el manifiesto real y falla si cambia su clasificación o `available`. |
| **K-GAP-4** | El árbol `approved/` estaba siendo editado **por otro actor durante este gate** (`src/components/v2/ChatParts.tsx` mtime `22:22:09`, `$threadId.tsx` `22:21:28`), lo que produjo **un** fallo transitorio de typecheck (`placeholder` inexistente en `Composer`) que se resolvió en cuanto el otro editor terminó su archivo. | No se tocó nada ajeno. Typecheck re-ejecutado → 0. Los hashes de §8.4 son de los 4 archivos del gate, medidos al cerrar. |

---

## §10 · OUTPUT

```
TOTAL_KB_TOPICS           = 36 ids (35 con copy · 1 sin copy: seguridad)
POLICY_ALIGNED            = 36
POLICY_MISMATCH           = 0
CHAT_PRIVADO              = CLOSED (feature_not_certified · 6/6 privateChat.* available=false)
SOLICITUDES               = CLOSED (feature_not_certified · 4/4 requests.* available=false)
PERFIL                    = CLOSED (feature_not_certified · 3/3 profile.* available=false)
OPIN                      = CLOSED (feature_hidden · política la permite, verdad de producto la cierra)
HELD_SERVED               = 0 (7 HELD; sólo seguridad es id y está cerrado)
NEW_TOPIC_POLICY_GAPS     = 0 (14/14 POLICY sí · TRUTH sí · COPY segura · CTA segura)
MINOR_POLICY              = ISOLATED_ACROSS_TURNS (hueco real corregido: historial del usuario)
ASSISTANT_POLICY_SUITE    = 31/31 (nueva) · asistente completo 188/188 (10 archivos)
FULL_SUITE                = 872/872 (64 archivos, --testTimeout=20000)
TYPECHECK                 = 0 errores
BUILD                     = OK (bundle público sin copy de KB, sin política, 0 «eyJ»)
PRODUCTION_CHANGED        = NO
DEPLOY                    = NO
```

**VEREDICTO: `V2_LANDING_ASSISTANT_POLICY_KB_V2_ALIGNMENT_READY`**

Con cuatro hallazgos declarados (K-GAP-1..4) fuera del alcance del gate, y la deuda abierta conocida: `chat_privado`, `solicitudes` y `perfil` quedan aprobados y **sin servir** hasta que sus operaciones se certifiquen.

STOP.
