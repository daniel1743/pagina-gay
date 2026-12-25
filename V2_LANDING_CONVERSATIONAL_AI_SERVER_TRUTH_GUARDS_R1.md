# `V2_LANDING_CONVERSATIONAL_AI_SERVER_TRUTH_GUARDS_R1`

**Gate:** `V2_LANDING_CONVERSATIONAL_AI_SERVER_TRUTH_GUARDS_R1`
**Rol:** AGENTE 2 MORADO — BACKEND / AI RUNTIME / SECURITY / QA
**Modo:** `LOCAL IMPLEMENTATION / BACKEND ONLY`
**Frontend canónico:** `v2-integration/approved`
**Fecha:** 2026-10-29
**Veredicto:** `V2_LANDING_CONVERSATIONAL_AI_SERVER_TRUTH_GUARDS_READY`

Se implementaron las cinco guardas de servidor que el gate pedía, con pruebas
negativas, **sin conectar ningún proveedor**. El asistente sigue apagado por
capacidad: `assistant.ask` continúa `NOT_IMPLEMENTED_YET` y el endpoint se cierra
en la etapa 8 antes de tocar nada de lo nuevo.

---

## §0 · Qué se hizo, en una tabla

| Guarda | Artefacto | Estado |
|---|---|---|
| Verdad de producto versionada | `src/server/assistant/productTruth.ts` (nuevo, 500 líneas) | `product-truth-v1`, 10 superficies |
| Guarda de función oculta | `evaluateProductTruth()` + etapa **12b** del handler | cierra por tema, por estado y por mención |
| Afirmaciones de disponibilidad | `STATUS_CLAIM_PROHIBITED` + `claimsAvailability()` | 10 patrones, con guarda de negación |
| Propagación del `AbortSignal` | `callProviderWithTimeout()` es el dueño único | señal real, medida |
| `rate_limited` | contrato + `buildRateLimitedResponse()` + matriz | estado estructurado, sin cifra |
| Guarda de menor | `src/server/assistant/safety.ts` + etapa **9c** | decisión antes del proveedor |
| Intenciones sin fuente | `src/server/assistant/policy.ts` | 6 intenciones / 4 temas, fail-closed |
| Anclaje de `safety_refusal` | `safetyRefusal()` | tema + `kbVersion` + `productTruthVersion` |
| `nextAction` | contrato + `resolveNextAction()` | 3 de 5 valores posibles |

Nada de esto se activó: sin proveedor, sin capacidad, sin despliegue.

---

## §1 · Verdad de producto (`PRODUCT_TRUTH_SERVER`)

`product-truth-v1` es un registro **estático y versionado** de qué se puede
afirmar. No se deriva del prompt ni de la KB: el prompt sirve para **clasificar**,
no para decidir disponibilidad.

### §1.1 · Las 10 superficies

| `id` | Estado | Evidencia / decisión | Acción de producto |
|---|---|---|---|
| `photo.readBlurred` | `ACTIVE` | `CERTIFIED_AVAILABLE` (endpoint + adaptador) | sí |
| `photo.readOriginal` | `ACTIVE` | `CERTIFIED_AVAILABLE` (endpoint + adaptador) | sí |
| `opin` | `HIDDEN` | `opin.*` = `AVAILABLE_AFTER_BOUNDED_FIX`; `D-ASSIST-HIDDEN-01` | no |
| `esencias` | `HIDDEN` | no está en el manifiesto; sólo propuesta | no |
| `presence` | `NOT_IMPLEMENTED` | `presence.*` = `NOT_IMPLEMENTED_YET` | no |
| `account.delete` | `NOT_IMPLEMENTED` | `accountDeletion` = `NOT_NEEDED_V2` | no |
| `support` | `BLOCKED` | no hay dominio `support` en el contrato | no |
| `premium` | `BLOCKED` | no existe superficie premium | no |
| `legal.documents` | `BLOCKED` | 3 documentos sin redactar; 0 de 23 retenciones | no |
| `data.processing` | `BLOCKED` | proveedor, región y retención sin decisión | no |

Reparto: **2 `ACTIVE` · 2 `HIDDEN` · 2 `NOT_IMPLEMENTED` · 4 `BLOCKED` ·
0 `COMING_SOON` · 0 `CERTIFIED`**. Los seis estados del brief existen en el tipo;
`COMING_SOON` no tiene entradas porque **prometer una fecha es una decisión del
owner** y no se tomó.

Cada entrada declara `id` · `status` · `publicDescription` · `allowedClaims` ·
`forbiddenClaims` · `nextActionAllowed` · `approvedUnavailableCopy` ·
`mentionPatterns` · `approvedMentionsIn` · `decisionRef` · `evidence` ·
`revision`.

### §1.2 · El registro es fail-closed como la KB

`validateProductTruth()` emite 11 códigos (`DUPLICATE_ID`, `INVALID_STATUS`,
`ACTIVE_WITHOUT_EVIDENCE`, `NO_FORBIDDEN_CLAIMS`, `HIDDEN_IS_ADVERTISED`,
`COPY_CLAIMS_AVAILABILITY`, `UNKNOWN_MENTION_TOPIC`, `REVISION_MISSING`,
`TOPIC_WITHOUT_FEATURE`, `PROMISE_WITHOUT_DECISION`, `EMPTY_ID`). Si hay
cualquier issue, la **etapa 9b** cierra el endpoint con `backend_not_ready`:
un registro a medias es una segunda fuente de verdad que contradice a la primera.

### §1.3 · Mapa tema → función

`TOPIC_FEATURE` es `Record<AssistantTopicId, string | null>`: los **22** temas del
contrato están cubiertos, **6** apuntan a una función (`blur`, `opin`, `esencias`,
`cuenta_eliminar`, `legal`, `datos`) y **16** declaran `null` (el tema no afirma
disponibilidad). Un tema nuevo en el contrato **rompe la compilación** hasta que
alguien decida su estado público: la cobertura no se puede olvidar.

---

## §2 · La guarda de función oculta (`HIDDEN_FEATURE_SERVER_GUARD`)

`evaluateProductTruth({ id, answer })` decide sobre el **texto que va a salir**,
no sobre la intención declarada. Tres reglas, en orden:

1. **Tema con función no activa** ⇒ sólo se sirve `approvedUnavailableCopy`. Si no
   existe, se cierra.
2. **Frase de disponibilidad sobre función no activa** ⇒ se cierra
   (`status_claim`).
3. **Mención de una función no activa en un tema que no la tiene aprobada** ⇒ se
   cierra (`unapproved_mention`).

La regla 3 es la que hace que un tema nuevo **no** pueda escapar mencionando
Esencias, presencia o premium: no hay lista de temas a vigilar, hay una lista de
temas donde la mención está **aprobada** (`approvedMentionsIn`), y por defecto
no lo está.

### §2.1 · D-ASSIST-HIDDEN-01, cerrado

El defecto era real y de servidor: `VISIBLE_TOPICS` ocultaba los chips de OPIN y
Esencias **sólo en el cliente** (`src/components/v2/Assistant.tsx:25`); el
servidor seguía sirviendo `opin.answer` con `status: 'success'`. Hoy:

| Pregunta | Antes | Ahora |
|---|---|---|
| «¿Qué es OPIN?» | servía la respuesta de OPIN | **cierra**: texto de cierre, `topic: fuera_de_tema`, `NONE` |
| «¿Qué es Esencias?» | servía la respuesta de Esencias | sirve **el copy aprobado** `«Esencias es una sección de Chactivo.»`, `NONE` |
| «¿Qué es Chactivo?» (nombra OPIN) | servía | sigue sirviendo: D-01/D-02/D-13 nombran OPIN con aprobación explícita |
| Texto nuevo que menciona OPIN fuera de esos temas | servía | **cierra** por `unapproved_mention` |

La distinción es deliberada: `HIDDEN` significa **no se vende**, no **no se
nombra**. El copy del owner nombra OPIN y presencia; prohibir la mención exigiría
reescribir texto aprobado, que este gate no puede hacer. Lo que se prohíbe es la
**afirmación de disponibilidad**.

### §2.2 · Lo que la guarda NO hace

No es un clasificador semántico. Es una guarda **léxica** sobre un texto que, por
el anclaje de la etapa 12, es siempre una entrada de la KB. Un proveedor no puede
introducir texto nuevo: lo que la guarda examina es el texto **aprobado**. Por eso
su debilidad real (una paráfrasis que evite los patrones) sólo puede alcanzar a
textos que ya pasaron la aprobación del owner.

---

## §3 · `STATUS_CLAIM_PROHIBITED`

10 patrones de afirmación de disponibilidad: «ya puedes», «ya está
disponible/activo», «está disponible», «disponibles ahora/ya», «pronto» /
«próximamente», «entra a/en la|el|tu», «accede a», «actívalo» / «activar la|el»,
«usa la|el|tu» / «utiliza la|el», «haz clic» / «toca la|el».

**Defecto encontrado y corregido durante la implementación.** El catálogo, tal
cual, invalidaba el registro: el copy aprobado de la baja de cuenta dice «Esa
opción **todavía no está** disponible…» y el patrón `/está disponible/` lo leía
como una promesa. Consecuencia medida: `PRODUCT_TRUTH_VALIDATION.ok === false`,
etapa 9b, y **el endpoint entero cerrado**. La corrección no es una allowlist de
textos —sería una segunda fuente de verdad— sino `claimsAvailability()`: recorre
**todas** las apariciones de cada patrón y descarta las que van negadas
(`no`, `nunca`, `ni`, `todavía no`, `aún no`). Se prueba en ambos sentidos:

```
«…todavía no está disponible…»                → no afirma   (se sirve)
«No está disponible, pero ya puedes usarlo.»  → sí afirma   (se cierra)
```

---

## §4 · `ABORT_PROPAGATION` — y una corrección a mi propio informe anterior

**El informe de `BACKEND_ARCHITECTURE_R1` afirmaba que el `AbortController` del
timeout no llegaba al proveedor (`D-ASSIST-ABORT-01`, `handler.ts:317`). Esa
afirmación es FALSA, y la corrijo aquí.** La medición de hoy:

```ts
// handler.ts:185 — el dueño del signal es la frontera de timeout
provider.ask({ ...input, signal: controller.signal })
```

El controlador del timeout **sí** se pasaba al proveedor desde el principio. El
defecto real era distinto y más pequeño: la etapa 11 pasaba además un
`signal: new AbortController().signal` creado por el llamador que el proveedor
sobrescribía — una señal **muerta** que aparentaba cancelación sin serlo.

Lo que se hizo:

1. `callProviderWithTimeout()` es el **dueño único**: crea el controlador, lo
   pasa, y aborta al agotarse el presupuesto. El llamador ya no puede pasar señal.
2. La interfaz `AssistantProviderInput` **exige** `signal: AbortSignal`
   (`provider.ts:44`): un adaptador futuro no puede compilar sin aceptarla.
3. Pruebas que **miden** la propagación, no la declaran:

| Prueba | Qué mide |
|---|---|
| `6a` | el proveedor recibe la señal, **queda `aborted === true`**, `reason` definido, y `ask` se invoca **una sola vez** (sin reintento oculto) |
| `6b` | un proveedor que **ignora** la señal no alarga la respuesta; aun así la señal se aborta |
| `6c` | en éxito la señal **no** se aborta, y a los 60 ms sigue sin abortarse (el temporizador se limpia) |

Precedente: como con `B-05`, un falso positivo mío se corrige en el gate
siguiente y se declara. `D-ASSIST-ABORT-01` queda **CERRADO con causa
reformulada**: falta de prueba y señal muerta del llamador, no falta de cableado.

---

## §5 · `RATE_LIMIT_WIRE` y `RATE_LIMIT_SUBJECT`

El contrato gana `AssistantAskRateLimited`:

```ts
{
  status: 'rate_limited',
  code: 'too_many_requests',
  retryAfterSeconds: number | null,   // null mientras no haya decisión
  message: string,                    // copy de servidor, sin cifras
  nextAction: AssistantNextAction,
  requestId: string | null,
}
```

- `buildRateLimitedResponse()` lo construye y serializa con **exactamente** esos
  6 campos; la matriz de conformidad gana la fila (`http: 429`, `failClosed: true`,
  `deliversAnswer: false`) y `rate_limited` **sale de la lista de gaps**. Queda
  `version_mismatch` (C-2).
- **No se inventa ninguna cifra.** `retryAfterSeconds` sólo aparece si alguien lo
  calcula; por defecto `null`. Una prueba escanea el mensaje contra
  `/\b\d+\s*(preguntas|peticiones|…)/` y comprueba que no hay número.
- **No hay sujeto del límite**: ni IP, ni cookie, ni `localStorage`. Se comprueba
  que el cuerpo no menciona ninguno de los tres. `D-ASSIST-COOKIE` sigue abierta;
  el gate pedía no decidirla.
- **Nada emite este estado todavía.** Existe la forma, no el limitador. Es
  deliberado: elegir el sujeto es una decisión de producto, no de implementación.

---

## §6 · `MINOR_CTA_GUARD`

### §6.1 · Una decisión, antes del proveedor

La etapa **9c** decide sobre la pregunta ya validada y **antes** de mirar la
configuración del proveedor. Un caso de minoría no gasta presupuesto y no depende
de lo que el modelo haga con él.

```ts
// 5 formas de declaración, siempre en primera persona y con edad < 18
«Tengo 16 años» · «tengo 15 años» · «Soy menor de edad» ·
«No tengo 18» · «Cumplo quince años»
```

No se detecta «¿Hay edad mínima?» ni «Tengo 18 años»: preguntar no es declarar, y
la regla es de **contenido**, no de tema.

### §6.2 · La guarda no se puede esquivar por rama

Toda acción de producto —en cualquier estado— pasa por **una** función:

```ts
resolveNextAction({ risk, knowledgeState, feature, entry })
  → si risk !== 'none'  ⇒ STOP_CONVERSION   // primera regla, incondicional
  → si no SUPPORTED     ⇒ NONE
  → si la función no lo permite ⇒ NONE
  → sólo entonces: CREATE_ACCOUNT
```

Por eso el menor no recibe CTA en **ninguna** rama:

| Rama | Prueba | Resultado |
|---|---|---|
| respuesta normal | `7a` | `safety_refusal` anclado a `menor`; el proveedor **no se invoca** (`seen.length === 0`) |
| límite de turnos | `9` | con la **misma** entrada aprobada que un adulto: `suggestedAction: null`, `STOP_CONVERSION` |
| límite de tasa | `10c` | `STOP_CONVERSION`, y el mensaje no invita al registro |
| fallback del proveedor | `8` | filtro de contenido, `safety_block` y afirmación prohibida ⇒ todos `STOP_CONVERSION`, sin `suggestedAction` |
| texto del mensaje | `7a`, `9`, `10c` | se escanea por **contenido** (`crear/abrir tu cuenta`, `regístrate`, `únete`, `hazte una cuenta`), no por id de tema |

### §6.3 · Un detalle que la prueba por contenido obligó a afinar

La respuesta aprobada de menores dice «no puedo orientarte **al registro**». Una
detección ingenua de «registro» la marcaría como CTA y el test fallaría **en
contra** del copy del owner. Se detectan formas de invitación, no el sustantivo:
el criterio correcto es la invitación, no la palabra.

---

## §7 · `UNSUPPORTED_INTENT_FAIL_CLOSED`

Seis intenciones sin fuente certificada:

`PRIVATE_CHAT` · `AVAILABLE_NOW` · `SAFETY` · `REPORTING` · `SUPPORT` ·
`FEATURE_AVAILABILITY`

y cuatro temas sin entrada en `assistant-kb-v1`:

`chat_privado` · `solicitudes` · `perfil` · `seguridad`

Ambas listas producen `knowledgeState: 'UNSUPPORTED_KNOWLEDGE'`, que en la etapa 13
**anula la entrada** (`entry = null`) y devuelve el texto de cierre con
`nextAction: NONE`. La prueba `11b` añade a propósito una entrada de KB para
`seguridad` —con su CTA— y comprueba que **no se sirve**: si alguien escribe texto
para un tema sin fuente, la política lo sigue cerrando. El conocimiento no
certificado no se sirve ni recién redactado.

---

## §8 · `SAFETY_REFUSAL_ANCHORED`

`safety_refusal` gana `topic`, `kbVersion`, `productTruthVersion` y `nextAction`
(obligatorios en el tipo). **No queda texto huérfano**: el `answer` es, carácter a
carácter, una entrada de la KB; si la entrada del tema no existiera, se usa el
cierre. Tres productores, los tres anclados:

| Productor | `topic` | Texto |
|---|---|---|
| minoría declarada (etapa 9c) | `menor` | respuesta de `menor` |
| afirmación prohibida (etapa 12) | `fuera_de_tema` | respuesta de cierre |
| `finishReason` de filtro / `safety_block` | `fuera_de_tema` | respuesta de cierre |

La respuesta **cerrada por verdad de producto** también va anclada: `answer` =
cierre, `topic = fuera_de_tema`, `knowledgeState = UNSUPPORTED_KNOWLEDGE`.

---

## §9 · `NEXT_ACTION_SCHEMA`

```ts
type AssistantNextAction =
  | { kind: 'NONE' }
  | { kind: 'CREATE_ACCOUNT' }
  | { kind: 'OPEN_SECTION'; section: 'chat'|'opin'|'personas'|'esencias'|'perfil' }
  | { kind: 'HANDOFF_SUPPORT' }
  | { kind: 'STOP_CONVERSION' }
```

- **`OPEN_SECTION` y `HANDOFF_SUPPORT` no se producen.** Sus destinos no están
  certificados (OPIN y Esencias son `HIDDEN`; no hay dominio `support`), y
  prometer un destino inexistente es exactamente el fallo que este gate previene.
  Existen en el tipo para que activarlos exija certificar el destino y tocar una
  sola función. La prueba `13a` recorre todas las ramas y comprueba que **no
  aparecen**.
- `suggestedAction` sigue siendo la **proyección** de `nextAction`, para no romper
  la UI. Invariante probado: `STOP_CONVERSION ⇒ suggestedAction === null`.
- Toda función no activa tiene `nextActionAllowed: false`, y una prueba lo recorre
  entero: **ninguna puede llevar acción de producto**.

---

## §10 · Archivos

### Nuevos (servidor)

| Archivo | Líneas | Contenido |
|---|---|---|
| `src/server/assistant/productTruth.ts` | 506 | registro `product-truth-v1`, veredicto, validador |
| `src/server/assistant/policy.ts` | 139 | intención, estado de conocimiento, `nextAction` |
| `src/server/assistant/safety.ts` | 46 | decisión determinista de minoría |

### Modificados

| Archivo | Cambio |
|---|---|
`src/proposals/assistantContract.ts` | `AssistantIntent`, `AssistantNextAction`, `AssistantKnowledgeState`, `AssistantAskRateLimited`; +4 campos en `success`, +1 en `turn_limit`, +4 en `safety_refusal`
`src/server/assistant/handler.ts` | etapas **9b**, **9c**, **12b**; `signal` único en `callProviderWithTimeout`; `buildRateLimitedResponse`, `buildTurnLimitResponse`, `closedSuccess`, `safetyRefusal`
`src/test/fixtures/assistant-conformance-matrix.ts` | 7 estados; fila `rate_limited`; `GAPS = ['version_mismatch']`
`src/test/assistant-conformance.test.ts` | 7 estados, cuerpo declarado por estado
`src/test/assistant-endpoint-scaffold.test.ts` | prueba 30 reescrita: la minoría se decide antes del proveedor
`src/test/assistant-g2.test.tsx` | literal de respuesta y `statusOf` exhaustivo con `rate_limited`
`src/test/assistant-server-truth-guards.test.ts` | **nuevo**: 37 pruebas

`src/contracts/**` **no se tocó**.

---

## §11 · Las 16 pruebas del §K

Archivo: `src/test/assistant-server-truth-guards.test.ts` — **37 pruebas**.

| # | Requisito del gate | Prueba(s) | Resultado |
|---|---|---|---|
| 1 | HIDDEN no se vende | `2`, `5b`, `1b` | PASS |
| 2 | BLOCKED no se vende | `3`, `3b`, `4` | PASS |
| 3 | NOT_IMPLEMENTED no se vende | `4`, `11a` | PASS |
| 4 | OPIN hidden | `5`, `2`, `5c`, `1b` | PASS |
| 5 | Esencias hidden | `5b`, `5d`, `12c` | PASS |
| 6 | abort propagado | `6a`, `6b`, `6c` | PASS |
| 7 | menor nunca recibe CTA | `7a`, `7b`, `7c` | PASS |
| 8 | fallback sin CTA | `8`, `12a` | PASS |
| 9 | turn limit de menor sin CTA | `9`, `10c` | PASS |
| 10 | `rate_limited` serializa | `10a`, `10b`, `10c`, `10d` | PASS |
| 11 | intención sin soporte fail-closed | `11a`, `11b`, `11c` | PASS |
| 12 | `safety_refusal` anclado | `12a`, `12b`, `12c` | PASS |
| 13 | `nextAction` validado | `13a`, `13b`, `13c`, `13d` | PASS |
| 14 | sin clave de proveedor en cliente | `14`, `14b` + grep del build | PASS |
| 15 | build | `15` + `vite build` ejecutado | PASS |
| 16 | suite completa | `16` + suite ejecutada | PASS · 1 flake ajeno |

Pruebas negativas explícitas (el corazón del gate): `3b`, `4` (segunda parte),
`5b` (overreach en otro tema y en el propio), `5c`, `12c`, `11b`.

---

## §12 · Pruebas ejecutadas (medición)

| Comando | Resultado |
|---|---|
| `node node_modules/vitest/vitest.mjs run src/test/assistant` | **136/136 PASS** en 8 archivos |
| `node node_modules/vitest/vitest.mjs run src/test/assistant-server-truth-guards.test.ts` | **37/37 PASS** |
| suite completa | **738 pruebas · 737 PASS · 1 fallo** |
| `tsgo --noEmit` | **sin errores** |
| `vite build` | **OK en 18,80 s** |

**El fallo de la suite completa no es de este gate:** `chat-magic-visual-port.test.tsx
› muestra exactamente el texto…` agotó el `testTimeout` de 5 s (8,65 s bajo la
carga de 59 archivos en paralelo). Ejecutado solo: **13/13 PASS en 11,4 s**. Es un
flaky de tiempo, no una regresión; no se tocó nada de chat.

`build` se ejecutó con `node` porque **`bun` no está en PATH** en esta máquina. El
`package.json` no se modificó: el script sigue siendo
`bun scripts/prepare-public-sitemap.mjs && vite build`, y ambos pasos se corrieron
por separado con `node`.

Comprobación sobre el **build real** (no sólo sobre las fuentes):

| Comprobación | Resultado |
|---|---|
| `openai\|anthropic\|deepseek` en `.output/public` | **0 archivos** |
| `product-truth-v1` en `.output/public` | **0 archivos** (no se filtra al cliente) |
| `product-truth-v1` en `.output/server` | `_ssr/ssr.mjs` |
| `@/server/assistant` importado desde cliente | **0 archivos** |
| `process.env` / `import.meta.env` en las guardas | **0** |

---

## §13 · Riesgos residuales declarados

| # | Residual | Impacto | Mitigación / siguiente paso |
|---|---|---|---|
| **R1** | El cierre por verdad de producto usa `status: 'success'` (`closedSuccess`). Un cliente que sólo mire `status` renderizará el texto de cierre como si fuera la respuesta. | bajo hoy: **no hay cliente que parsee la respuesta** | `knowledgeState = UNSUPPORTED_KNOWLEDGE`, `topic = fuera_de_tema`, `nextAction = NONE`. Un estado de wire propio exigiría cambiar contrato, matriz y cliente: **decisión del owner antes de encender el asistente** |
| **R2** | La cobertura es de **10 superficies**. Los 16 temas con `null` sólo están protegidos por el escaneo de menciones, no por una regla de estado. P. ej. «ya puedes usar el chat» en el tema `chat` no lo bloquea la regla 1. | medio | cada superficie nueva se registra con su estado; la guarda ya está en el camino |
| **R3** | `RATE_LIMIT_SUBJECT = UNRESOLVED`: la forma existe, **nada la emite**. | nulo hoy | decidir sujeto (`D-ASSIST-COOKIE` / IP / cuenta) antes de conectar |
| **R4** | El detector de minoría es de señal dura: «me faltan dos años» no se detecta. Fail-open en detección, fail-closed en conversión cuando detecta. | medio | es una decisión de producto ampliarlo, no un ajuste de regex |
| **R5** | `COMING_SOON` no tiene entradas; su rama de validación sólo se ejerce en pruebas. | nulo | no se promete nada hasta que haya fecha aprobada |
| **R6** | La guarda es léxica: una paráfrasis que evite los patrones no se detecta. | bajo | sólo afecta a textos **ya aprobados**; el anclaje impide texto nuevo |

---

## §14 · Lo que este gate NO acredita

- Que haya proveedor conectado o llamadas reales: **no hay ninguna**.
- Que la capacidad `assistant.ask` esté certificada: sigue `NOT_IMPLEMENTED_YET`,
  `available: false`, `evidence: null`; en la composición real el endpoint
  responde `unavailable/assistant_disabled`.
- Que se haya ejecutado SQL remoto: **no se ejecutó ninguno**.
- Que Production o QA hayan cambiado: **no cambiaron**.
- Que exista un despliegue: **no existe**.
- Que los 25 textos estén aprobados o que se haya elegido la cifra de límite:
  **ninguna de las dos cosas se hizo**.
- Que el asistente sea útil: mide que **no mienta**, no que sirva.

---

## OUTPUT

```
PRODUCT_TRUTH_SERVER            = PASS
HIDDEN_FEATURE_SERVER_GUARD     = PASS
STATUS_CLAIM_PROHIBITED         = PASS
ABORT_PROPAGATION               = PASS
RATE_LIMIT_WIRE                 = PASS
RATE_LIMIT_SUBJECT              = UNRESOLVED
MINOR_CTA_GUARD                 = PASS
UNSUPPORTED_INTENT_FAIL_CLOSED  = PASS
SAFETY_REFUSAL_ANCHORED         = PASS
NEXT_ACTION_SCHEMA              = PASS

PROVIDER_CONNECTED              = NO
REMOTE_SQL_EXECUTED             = NO
PRODUCTION_CHANGED              = NO
DEPLOY                          = NO
```

**VEREDICTO:** `V2_LANDING_CONVERSATIONAL_AI_SERVER_TRUTH_GUARDS_READY`

STOP.
