# V2_MAGIC_PHASE2_REQUESTS_ACCEPTED_STATE_EVIDENCE_RECON_R1

| Campo | Valor |
|---|---|
| GATE | `V2_MAGIC_PHASE2_REQUESTS_ACCEPTED_STATE_EVIDENCE_RECON_R1` |
| AGENTE | AGENTE 1 CIAN |
| ROL | INDEPENDENT VISUAL QA |
| MODO | READ_ONLY STATE-SPECIFIC RECON |
| REPO | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |
| CANONICAL | `v2-integration/approved` |
| FECHA | 2026-10-30 |
| INPUTS | `V2_MAGIC_PHASE2_REQUESTS_TARGETED_REMEDIATION_SPEC_R1.md` · `…_EVIDENCE/requests-spec.json` · `V2_MAGIC_PHASE2_REQUESTS_ROOMS_PRIVADOS_OWNER_VISUAL_PROOF_R1.md` · `…_EVIDENCE/parity-register.json` |
| AUTORIDAD VISUAL | `magic-approved.zip` (código del prototipo, tal como quedó extraído en `%TEMP%\chactivo-magic-evidence-r1\magic`) |

**Alcance, tal como lo fija el gate:** no se modificó `approved/`, no se creó fixture persistente, no se tocaron contratos, backend, SQL, ni producción. **No se ejecutó ningún servidor** (§H).

---

## §A · FASE A — contrato y modelo

### A.1 El estado «accepted» existe en el modelo

| Afirmación | Evidencia | Resultado |
|---|---|---|
| El enum del estado incluye `accepted` | `src/contracts/models.ts:85` — `status: 'pending' \| 'accepted' \| 'rejected' \| 'cancelled' \| 'invalidated'` | YES |
| El modelo expone el destino del chat | `src/contracts/models.ts:87` — `conversationId: ID \| null` | YES |
| El modelo no expone el texto de la solicitud ni su origen | mismo tipo: sólo `reasonCode`, `revision`, `createdAt`, `expiresAt` | — (ya clasificado en RQ-01/RQ-05) |

`ACCEPTED_STATE_EXISTS_IN_MODEL = YES`.

### A.2 El estado «accepted» **no** existe en el runtime

Tres capas independientes lo impiden hoy, y ninguna es del frontend de Solicitudes:

1. **La fixture visual nunca lo produce.** `src/review/fixtures.ts:138-142` — `request(i, direction)` fija `status: 'pending'`, `expiresAt: null`, `conversationId: null`. `requests.list` devuelve `[0,1].map((n) => request(n, direction))`: dos solicitudes, ambas pendientes. No hay ninguna rama que emita `accepted`.
2. **El manifiesto de capacidades cierra toda la tubería en producción:**

   | operación | clasificación | available | reasonCode |
   |---|---|---|---|
   | `requests.list` | AVAILABLE_AFTER_BOUNDED_FIX | false | BACKEND_NOT_READY |
   | `requests.send` | AVAILABLE_AFTER_BOUNDED_FIX | false | BACKEND_NOT_READY |
   | `requests.respond` | AVAILABLE_AFTER_BOUNDED_FIX | false | BACKEND_NOT_READY |
   | `requests.cancel` | AVAILABLE_AFTER_BOUNDED_FIX | false | BACKEND_NOT_READY |
   | `privateChat.open` | AVAILABLE_AFTER_BOUNDED_FIX | false | BACKEND_NOT_READY |
   | `privateChat.list / getMessages / send / markDelivered / markRead` | AVAILABLE_AFTER_BOUNDED_FIX | false | BACKEND_NOT_READY |

   Sin `requests.respond` no hay forma de que una solicitud pase a `accepted`; sin `requests.list` el panel ni siquiera se pinta. El panel entero está fail-closed en producción y sólo es visible en MODO REVISIÓN.
3. **El único sitio del repo que construye el estado es un test.** `src/test/request-actions.test.tsx:32` crea `{ ...request, status: 'accepted', conversationId: 'server-conversation', canAccept: false, canReject: false }` y afirma que el enlace aparece (línea 33). Es una aserción de DOM, no un píxel, y no es un punto de entrada del harness.

`ACCEPTED_STATE_EXISTS_IN_RUNTIME = NO`.

### A.3 Premisa del gate: corrección

El gate describe el estado observado como «Magic muestra el botón `Ir al chat`; V2 muestra un enlace de texto». Medido contra el código de las dos partes:

- **Magic:** el botón existe — `src/components/chat/RequestsList.tsx:146-150` — pero **ninguna fixture de Magic produce una solicitud aceptada**. `src/data/inbox.ts:65-69` siembra `r1`/`r2` recibidas pendientes, `r3` enviada pendiente, `r4` rechazada y `r5` expirada. El botón `Ir al chat` **no se renderizó en ninguna de las capturas del Gate 3**; su presencia en el registro de paridad era una lectura de código, no una medición. (Lo que sí existía es una *notificación* con `type: 'accepted'` — `src/data/inbox.ts:77` — que enlaza a `/chat/privados/c3`; no es la tarjeta de solicitud.)
- **V2:** el enlace existe en `src/components/v2/RequestActions.tsx:17`, y además está guardado por `useCapability('privateChat.open')` (línea 9). En producción esa capacidad es `available: false`, así que **el enlace no se pinta**; en MODO REVISIÓN sí está permitido (`src/review/shims/capabilities.ts` promueve todo a `CERTIFIED_AVAILABLE` salvo `?deny=`), pero **la fixture no produce el estado**.

Conclusión de la premisa: el delta es real y está en el código de las dos partes, pero **no es observable hoy en ninguna de las dos superficies**. Toda la evidencia de §C es `SOURCE_DERIVED`, no medida (`MEASURED_LIVE = NO`).

### A.4 El destino del chat existe

| Afirmación | Evidencia | Resultado |
|---|---|---|
| La ruta de destino existe | `src/routes/_app/chat/privados/$threadId.tsx` (componente `PrivateThread`) | YES |
| La ruta vuelve a pedir el recurso real | mismo archivo, línea 57: `useOp('privateChat.open', { conversationId: threadId })` | YES |
| En MODO REVISIÓN el destino resuelve para cualquier id | `src/review/fixtures.ts:181` — `'privateChat.open': (i) => ({ ...conversation(0), id: String(i.conversationId) })` | YES |
| En producción el destino está cerrado | `privateChat.open` `available: false` → la ruta pinta el estado `pending` de `StatePanel` | — (cierre heredado, no nuevo) |

`CHAT_DESTINATION_EXISTS = YES`.

### A.5 El handler del CTA existe

`RequestActions.tsx:17` — `<Link to="/chat/privados/$threadId" params={{ threadId: r.conversationId }}>`. Navegación SPA real con el id que entrega el servidor en el VM. No hay handler inventado: el id que se navega es exactamente `PrivateRequestVM.conversationId`.

Asimetría que importa y **no debe regresarse**: Magic fabrica la conversación en el cliente (`social.ensureConversation(r.personId)`, `RequestsList.tsx:147`), porque su modelo de solicitud no tiene `conversationId`. V2 exige `r.conversationId` y, si falta, no muestra nada (cubierto por el test de la línea 27: «does not expose conversation for pending status even with a supplied ID»).

`CTA_HANDLER_EXISTS = YES`.

---

## §B · FASE B — ¿existe un estado de fixture que produzca una solicitud aceptada?

### B.1 Superficie completa de parámetros de MODO REVISIÓN

`readReviewState()` (`src/review/fixtures.ts:24-41`) es el único lector de estado del harness. Parámetros: `plan`, `res`, `photo`, `notif`, `stage`, `photoOp`, `chat`, `audit`, `deny` (+ `embed`, `path` en `main.tsx`). Barrido cruzado:

| Parámetro | Qué alimenta | ¿Toca solicitudes? |
|---|---|---|
| `res` | recursos vacíos/error/cargando vía `page()` | sólo el conteo de ítems |
| `plan` | `src/review/shims/album.ts` | no |
| `photo` | `photo()` / reveal | no |
| `notif` | leídas/no leídas | no |
| `stage` | onboarding/sesión | no |
| `photoOp` | `photo.getOperation` | no |
| `chat` | `normal` · `long` · `notices` → hilos de salas y privados | no |
| `audit` | densidad de `ahora` y `rooms` | no |
| `deny` | degradar capacidades a `available: false` | sólo cierra, nunca abre el estado |
| `assistant` | `src/review/shims/assistant.ts` | no |

`requests.list` (`fixtures.ts:185`) escribe el estado a mano: `page([0, 1].map((n) => request(n, i.direction)))`. Ningún parámetro altera `status` ni `conversationId`.

### B.2 Alternativas consideradas y por qué no se usaron

| Vía | Veredicto | Motivo |
|---|---|---|
| Parámetro existente del harness | NO EXISTE | §B.1 |
| Instrumentación temporal en `src/review/fixtures.ts` | DESCARTADA | Es tocar `approved/` y está en la lista de prohibidos del Gate 4; además sería exactamente el «fixture persistente» que este gate prohíbe |
| Instrumentación fuera de `approved/` con un punto de entrada propio | DESCARTADA | Requeriría arrancar un servidor de desarrollo (§H) y montar `RequestActions` con un árbol React ad-hoc: un artefacto nuevo persistente que además no reproduciría la tarjeta dentro de `RequestsPane` |
| Harness de QA (`src/qa/fixtures.ts:113`) | NO SIRVE | Mismo `status: 'pending'` y `conversationId: null` que la fixture visual |
| Test de componente (`src/test/request-actions.test.tsx:32`) | YA EXISTE, no es visual | Construye el estado y lo afirma en jsdom; no hay caja, ni color, ni posición |

`FIXTURE_STATE_AVAILABLE = NO`.

**No se creó fixture persistente ni instrumentación temporal.** La consecuencia honesta: §C compara **construcción de clases y tokens**, que es determinista (el proyecto no tiene CSS condicional fuera de utilidades), pero **ningún atributo de §C es un píxel medido**.

---

## §C · FASE C — comparación elemento por elemento

Valores de token vigentes en tema claro (`src/styles.css:125-166`): `brand` = `rgb(23,98,240)` (l.127) · `surface-muted` = `rgb(239,241,246)` (l.142) · `fg` = `rgb(17,22,35)` (l.145) · `line` = `rgb(226,229,237)` (l.148) · `surface` = `rgb(255,255,255)` (l.140) · `line-strong` = `rgb(200,205,216)` (l.149). Geometría del primitivo: `src/components/v2/ui/Button.tsx` `sizes.sm = 'h-9 px-3.5 text-sm gap-1.5'`, base `rounded-xl font-semibold`, y el mismo mapa existe, idéntico, en el Button de Magic.

| # | Atributo | Magic «Ir al chat» | V2 «Abrir conversación» | Delta | Clasificación |
|---|---|---|---|---|---|
| 1 | Elemento | `<button type="button">` con `navigate()` | `<a href>` de TanStack `Link` (navegación SPA) | clase de affordance | `VISUAL_CORRECTABLE_NOW` (la corrección conserva el `<a>`) |
| 2 | Texto | «Ir al chat» | «Abrir conversación» | sí | `OWNER_DECISION` (copy) |
| 3 | Alto | 36 px (`h-9`) | 20 px (`text-sm` → line-height 20) | 16 px | `VISUAL_CORRECTABLE_NOW` |
| 4 | Ancho | texto + 28 padding + 2 borde (estimado 96–104 px) | ancho del texto (estimado 128–138 px) | construcción distinta | `VISUAL_CORRECTABLE_NOW` · `WIDTH = NO MEDIDO` |
| 5 | Padding | `0 14px` | `0` | sí | `VISUAL_CORRECTABLE_NOW` |
| 6 | Tipografía | 14 px / 600 (`text-sm font-semibold`) | 14 px / 600 | no | `NOT_A_DELTA` |
| 7 | Color de texto | `rgb(17,22,35)` | `rgb(23,98,240)` | sí | `VISUAL_CORRECTABLE_NOW` |
| 8 | Subrayado | no | sí | sí | `VISUAL_CORRECTABLE_NOW` |
| 9 | Superficie | `rgb(255,255,255)` | transparente sobre tarjeta `rgb(255,255,255)` | compone igual | `NOT_A_DELTA` |
| 10 | Borde | 1 px `rgb(226,229,237)` | ninguno | sí | `VISUAL_CORRECTABLE_NOW` |
| 11 | Radio | 12 px (`rounded-xl`) | 0 | sí | `VISUAL_CORRECTABLE_NOW` |
| 12 | Icono | ninguno | ninguno | no | `NOT_A_DELTA` |
| 13 | Posición | pie `mt-3 … justify-between`, extremo **derecho**, con el badge de estado a la izquierda, dentro del padding 14 de la tarjeta | fila propia `flex flex-wrap gap-2 px-4 pb-3`, extremo **izquierdo**, bajo la fila de identidad | sí | `VISUAL_CORRECTABLE_NOW` **con dependencia de RQ-03/RQ-11** |
| 14 | Comportamiento móvil | botón 36 px, nunca a ancho completo, el pie envuelve | enlace en línea, la fila envuelve | no (tras la corrección) | `NOT_A_DELTA` |
| 15 | Semántica de teclado | botón: Enter **y** Espacio; anillo 2 px con offset 2 | enlace: Enter; contorno global 2 px con offset 3 (`src/styles.css:214`) | Espacio no activa el ancla | `NOT_A_DELTA` — el gate prohíbe cambiar ancla por botón |
| 16 | Hover / active | hover `bg-surface-muted` + `border-line-strong`; activo `scale-98` | sin hover ni active | sí | `VISUAL_CORRECTABLE_NOW` |
| 17 | Guarda del dato | pinta el botón ante cualquier `status === 'accepted'` (fabrica el id) | exige `conversationId != null` | V2 es más estricto | `NOT_A_DELTA` · **MUST_NOT_REGRESS** |

Recuento de la tabla: 17 filas · 10 `VISUAL_CORRECTABLE_NOW` (1, 3, 4, 5, 7, 8, 10, 11, 13, 16) · 1 `OWNER_DECISION` (2) · 6 `NOT_A_DELTA` (6, 9, 12, 14, 15, 17) · 0 `BLOCKED_BY_CONTRACT` · 0 `BLOCKED_BY_DATA` · 0 sin clasificar.

### C.1 La regla del gate, aplicada

> «Si el destino/chat real existe y sólo difiere la presentación: `VISUAL_CORRECTABLE_NOW = YES`. Si hacer botón promete una navegación que no existe: `BLOCKED_BY_CONTRACT = YES`.»

- El destino existe y es real (§A.4): ruta `/_app/chat/privados/$threadId` montada en el árbol, que vuelve a pedir `privateChat.open` con el mismo id.
- El handler existe y navega con un id del servidor (§A.5).
- Lo que difiere es **la presentación**: forma, color, borde, radio, altura, alineación, hover.
- La navegación que promete el botón **no es nueva**: es la misma que ya promete el enlace, y la misma que MODO REVISIÓN resuelve para cualquier id. En producción está cerrada igual que el resto del panel —por `privateChat.open`, no por este cambio—, así que el botón no añade una promesa que el resto de la tarjeta no haga ya.

`ACCEPTED_STATE_DELTA_CLASSIFICATION = VISUAL_CORRECTABLE_NOW` (presentación) · con una sub-parte `OWNER_DECISION` (texto del botón).

### C.2 Riesgo de accesibilidad: nulo o favorable

- Se mantiene `<a href>`: la semántica de enlace, la navegación por Enter, el foco y el `outline` global intactos. **No se cambia el ancla por un botón.**
- Se retira el subrayado, pero el affordance no queda sostenido sólo por color: gana borde, radio y fondo → mejor a 1.4.1 que el enlace subrayado sobre tarjeta blanca.
- Contraste resultante: texto `rgb(17,22,35)` sobre `rgb(255,255,255)` ≈ 16,1:1 (antes `brand` sobre blanco ≈ 4,9:1). No degrada.
- El área táctil crece de 20 px a 36 px de alto (≥ 24 px de WCAG 2.5.8, por debajo de los 44 px de confort móvil en las dos versiones: igual que hoy).

---

## §D · Tarjeta RQ-22

| Campo | Valor |
|---|---|
| ID | `RQ-22_ACCEPTED_CHAT_CTA` |
| ELEMENTO | CTA de la solicitud aceptada |
| SEVERIDAD | MEDIUM |
| CLASIFICACIÓN | `VISUAL_CORRECTABLE_NOW` (presentación) · `OWNER_DECISION` (texto) |
| EXACT_TARGET | hijo único de la fila de acciones de la tarjeta cuando `status === 'accepted'` |
| EXACT_FILE | `src/components/v2/RequestActions.tsx:17` |
| EXACT_CLASS_CHANGE | conservar `<Link to="/chat/privados/$threadId" params={{ threadId: r.conversationId }}>` y sustituir `className="text-sm font-semibold text-brand underline"` por la composición visual del botón secundario `sm`: `inline-flex h-9 items-center justify-center whitespace-nowrap rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg transition-[background-color,border-color] duration-150 ease-out hover:border-line-strong hover:bg-surface-muted` |
| DATA_REQUIRED | **NO** — `conversationId` ya viaja en `PrivateRequestVM`; el estado ya está en el modelo |
| CONTRACT_REQUIRED | **NO** — la ruta y la operación existen |
| OWNER_DECISION_REQUIRED | **YES** — sólo por el texto: «Ir al chat» (Magic) vs «Abrir conversación» (V2) |
| DEPENDENCIAS | **RQ-03** (posición del badge) y **RQ-11** (fila de acciones): la alineación a la derecha sólo tiene sentido si el pie compone `justify-between` con el badge a la izquierda, como Magic |
| IMPACTO EN TESTS | `src/test/request-actions.test.tsx` afirma el literal en las líneas 19, 29 y 33. Si el texto cambia a «Ir al chat», esas tres aserciones cambian con él; si se conserva «Abrir conversación», el test no se toca |
| CRITERIO DE ACEPTACIÓN | 1) el CTA sigue siendo `<a href>` navegable por Enter; 2) caja 36 px de alto, radio 12, borde 1 px `line`, padding 14, texto 14/600 `fg`, sin subrayado; 3) hover `surface-muted` + `line-strong`; 4) situado a la derecha del pie, con el badge de estado a la izquierda; 5) si `conversationId` falta, no se pinta nada (guarda que no se relaja) |
| EVIDENCIA DE VERIFICACIÓN | requiere un estado de harness que produzca una solicitud aceptada → **fuera de este gate** (§E) |

---

## §E · Integración en el gate futuro

`RQ22_REQUIRED = YES`. Motivos, en orden de peso:

1. Es un delta **de código real** entre las dos partes: mismo estado, dos affordances distintas (enlace de texto vs botón secundario), con 11 atributos divergentes medibles.
2. Es **corregible hoy**: no necesita contrato, dato ni primitiva nueva. Vive en un archivo que ya está en `FILES_TO_MODIFY`, con clases que ya existen en el design system.
3. El gate anterior fijó 11 deltas con el método «un delta por elemento». El CTA de la solicitud aceptada **es un elemento** del inventario de la tarjeta que el registro de R1 no cubrió porque su registro de paridad sólo comparó estados presentes (`pending`, `rejected`, `expired`); es un hueco de cobertura, no un delta nuevo de diseño.
4. Si no entra, el gate de implementación cerraría con la tarjeta canónica en todos los estados salvo uno, y ese uno es justamente el estado de éxito.

`REQUESTS_CORRECTABLE_BEFORE = 11` → `REQUESTS_CORRECTABLE_AFTER = 12`.

### E.1 Efecto sobre `requests-spec.json`

- `summary.total`: 21 → 22.
- `summary.correctableNow`: se añade `RQ-22` (12 entradas).
- `files.modify`: **sin cambios** — `RequestsPane.tsx` y `RequestActions.tsx` siguen siendo los dos únicos, porque el CTA ya vive en `RequestActions.tsx`.
- `files.create`: sigue `[]`.
- `guards.tests`: se anota la dependencia del literal en `request-actions.test.tsx` (3 aserciones) **si** el owner elige «Ir al chat».
- `RQ-22` no introduce ningún `BLOCKED` que reste a la lista: la parte bloqueada de otros deltas no se mezcla con ésta.

### E.2 Lo que el gate de implementación **no** puede hacer sin autorización

`VERIFICATION_EVIDENCE_REQUIRES = AUTORIZACIÓN PARA EXTENDER src/review/fixtures.ts` — producir un estado aceptado exige o bien un parámetro nuevo (`accepted`) en la fixture visual, o bien una fixture permanente. `src/review/fixtures.ts` está en la lista de prohibidos del Gate 4. Sin esa autorización, RQ-22 se podrá implementar y razonar, pero **no capturar**: la evidencia seguiría siendo la de este gate (`SOURCE_DERIVED`).

Salidas posibles, para que el owner elija en el gate de implementación:

| Opción | Qué cuesta | Qué compra |
|---|---|---|
| **A** — `?requestState=accepted` en `fixtures.ts` (dev-only, sin producto) | 1 archivo de harness, 1 parámetro | evidencia visual del estado, con MAGIC también capturable si se extiende su fixture |
| **B** — capturar sólo con el test de componente | 0 archivos nuevos | prueba de que el estado se pinta; ninguna prueba de píxeles |
| **C** — dejar RQ-22 implementado y sin capturar | 0 | honestidad documentada; el estado nunca se ve antes del backend |

---

## §F · Responsive

| Viewport | Magic (predicho por clases) | V2 actual (predicho) | V2 con RQ-22 |
|---|---|---|---|
| 390×844 · 430×932 | botón 36 px en el pie, envuelve si no cabe | enlace en línea, fila propia | botón 36 px en el pie; si el badge y el botón no caben, el `flex-wrap` baja el botón a la línea siguiente y sigue alineado a la derecha |
| 768×1024 · 1280×800 · 1440×900 | igual, panel de 340/380 px de ancho | igual | igual |

Sin ancho completo en ningún breakpoint (Magic tampoco lo usa: `fullWidth` no está puesto). Sin overflow horizontal posible: el botón es `whitespace-nowrap` con ancho de contenido (≈ 100 px), muy por debajo de los 315 px de tarjeta más angosta medidas en el Gate 3.

---

## §G · Estado de servidores y por qué no hay píxeles

`PREVIEW_SERVER_STATUS = STOPPED`.

Los dos servidores de desarrollo (4390 y 5210) fueron terminados por el arnés por presión de memoria al cerrar el Gate 3 y **no se reiniciaron**: la política vigente prohíbe levantarlos por iniciativa propia. Sin servidor no hay captura, y con la fixture actual tampoco habría estado que capturar (§B). Se puede relanzar cuando se pida:

```bash
cd "C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\approved"
node node_modules/vite/bin/vite.js --port 4390 --strictPort --host 127.0.0.1
```

Comando de medición reproducible para el gate de implementación (con `?requestState=accepted` o su homónimo):

```js
// dentro del iframe de /__review, con CDP y Emulation.setDeviceMetricsOverride
const a = document.querySelector('a[href^="/chat/privados/"]');
const r = a.getBoundingClientRect(), s = getComputedStyle(a);
({ x: r.x, y: r.y, w: r.width, h: r.height, radius: s.borderRadius, border: s.borderTopWidth + ' ' + s.borderTopColor,
   bg: s.backgroundColor, color: s.color, font: s.fontSize + '/' + s.fontWeight, pad: s.padding,
   decoration: s.textDecorationLine, tag: a.tagName, href: a.getAttribute('href') })
```

---

## §H · Integridad

| Métrica | Antes | Después |
|---|---|---|
| `REQUEST_SLICE_SHA256` | `4396cd4a1eba3cbde8ba230e86e51b8f1fec606d42a29e32011ce5ed9b2b19f7` | `4396cd4a1eba3cbde8ba230e86e51b8f1fec606d42a29e32011ce5ed9b2b19f7` |
| Método | `sha256sum <11 archivos del slice> \| sha256sum` (reproducido en este gate; coincide con la línea base) | igual |

`REQUEST_SLICE_CHANGED_DURING_RECON = NO` — los 11 archivos del slice están byte-idénticos, incluidos `RequestActions.tsx` (`f3ea9a31…31d6`) y `RequestsPane.tsx` (`3baa9907…b200`).

`SOURCE_HASH` del árbol como contexto: `bfc4d9ec3730037ebd89b8ce59041f2fa3799500828ce26e5f734392fadba982` (798 archivos). Difiere del sellado en R1 (`7da98224…`) por **un solo archivo ajeno al slice**:

| Archivo | sha256 | mtime | ¿En el slice? |
|---|---|---|---|
| `src/routes/_app/ajustes/$section.tsx` | `168387a1…183e4` | 2026-10-30T15:41 | **NO** — Settings |

Por lo demás, los otros dos archivos que ya había movido otra sesión (`src/components/v2/ProfileHeader.tsx` `920db51e…6b753`, `src/routes/_app/perfil.tsx` `4a796864…cde44a6`) siguen exactamente igual que cuando se selló el spec. Los tres son ajenos al slice; según el gate, no invalidan esta recompilación. Ninguno se tocó aquí.

`CODE_CHANGED = NO` · `APPROVED_CHANGED_BY_THIS_GATE = NO` · `BACKEND_CHANGED = NO` · `PRODUCTION_CHANGED = NO` · `DEPLOY = NO`.

Escrituras de este gate, todas **fuera** de `approved/`: este informe y su JSON de evidencia en la raíz del repo.

---

## §I · OUTPUT

```
GATE: V2_MAGIC_PHASE2_REQUESTS_ACCEPTED_STATE_EVIDENCE_RECON_R1
AGENTE: AGENTE 1 CIAN · INDEPENDENT VISUAL QA · READ_ONLY STATE-SPECIFIC RECON
FECHA: 2026-10-30

ACCEPTED_STATE_EXISTS_IN_MODEL = YES
ACCEPTED_STATE_EXISTS_IN_RUNTIME = NO
FIXTURE_STATE_AVAILABLE = NO
CHAT_DESTINATION_EXISTS = YES
CTA_HANDLER_EXISTS = YES

MAGIC_ACCEPTED_CTA = botón secundario «Ir al chat» · <button> · h36 · px14 · r12 · 14/600 fg · borde 1px line · extremo derecho del pie, badge a la izquierda
V2_ACCEPTED_CTA = enlace de texto «Abrir conversación» · <a href> SPA · h20 · px0 · r0 · 14/600 brand · sin borde · subrayado · extremo izquierdo de una fila propia
ACCEPTED_STATE_DELTA_CLASSIFICATION = VISUAL_CORRECTABLE_NOW
ACCEPTED_STATE_SUB_DELTAS = 17 filas: 10 VISUAL_CORRECTABLE_NOW · 1 OWNER_DECISION (texto) · 6 NOT_A_DELTA · 0 BLOCKED_BY_CONTRACT · 0 BLOCKED_BY_DATA
MEASURED_LIVE = NO
EVIDENCE_KIND = SOURCE_DERIVED

RQ22_REQUIRED = YES
RQ22_ID = RQ-22_ACCEPTED_CHAT_CTA
RQ22_EXACT_FILE = src/components/v2/RequestActions.tsx:17
RQ22_DATA_REQUIRED = NO
RQ22_CONTRACT_REQUIRED = NO
RQ22_OWNER_DECISION_REQUIRED = YES (texto del botón)
RQ22_DEPENDS_ON = RQ-03, RQ-11

REQUESTS_CORRECTABLE_BEFORE = 11
REQUESTS_CORRECTABLE_AFTER = 12

REQUEST_SLICE_SHA256_BEFORE = 4396cd4a1eba3cbde8ba230e86e51b8f1fec606d42a29e32011ce5ed9b2b19f7
REQUEST_SLICE_SHA256_AFTER  = 4396cd4a1eba3cbde8ba230e86e51b8f1fec606d42a29e32011ce5ed9b2b19f7
REQUEST_SLICE_CHANGED_DURING_RECON = NO
OUTSIDE_SLICE_CHANGED_BY_OTHER_SESSION = src/routes/_app/ajustes/$section.tsx (Settings)
SOURCE_HASH_CONTEXT = bfc4d9ec3730037ebd89b8ce59041f2fa3799500828ce26e5f734392fadba982 · 798 archivos

CODE_CHANGED = NO
APPROVED_CHANGED_BY_THIS_GATE = NO
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
FIXTURE_CREATED = NO
PREVIEW_SERVER_STATUS = STOPPED

VERIFICATION_EVIDENCE_REQUIRES = autorización para extender src/review/fixtures.ts (prohibida en este gate)

VEREDICTO: V2_MAGIC_PHASE2_REQUESTS_ACCEPTED_STATE_EVIDENCE_RECON_READY
STOP.
```

---

## §J · Resumen para quien decide

El estado «solicitud aceptada» existe en el modelo, en la ruta de destino y en el handler de las dos partes, pero **no existe hoy en ninguna pantalla**: ni Magic ni V2 tienen una fixture que lo produzca, y en producción toda la tubería de solicitudes está cerrada por `BACKEND_NOT_READY`. Lo único que lo construye es un test de componente.

Aun así es un delta real que el registro de R1 no vio, porque el registro comparó sólo los estados que llegaron a pintarse. Cuando el estado se pueda ver, Magic muestra un botón secundario y V2 un enlace subrayado: nueve atributos distintos, ninguno bloqueado por contrato ni por dato, y el arreglo cabe en la línea 17 de `RequestActions.tsx` conservando el `<a>`.

Entra al gate futuro como **RQ-22**, y la cuenta de deltas corregibles en Solicitudes pasa de **11 a 12**. La única decisión que queda en manos del owner es el texto del botón; la única autorización que falta para poder *verlo* es extender la fixture de revisión.
