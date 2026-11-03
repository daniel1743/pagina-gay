# V2_CHAT_STICKERS_AND_INTERACTIONS_FINAL_RUNTIME_CERT_R3

| | |
|---|---|
| **Gate** | `V2_CHAT_STICKERS_AND_INTERACTIONS_FINAL_RUNTIME_CERT_R3` |
| **Agente** | AGENTE 1 CIAN |
| **Modo** | READ_ONLY FINAL RUNTIME CERTIFICATION (sin implementar, sin corregir, sin tocar código) |
| **Repositorio** | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |
| **Canónico** | `v2-integration/approved` |
| **Entrada** | `V2_CHAT_STICKERS_AND_INTERACTIONS_FINAL_TARGETED_FIX_R2` |
| **Fecha** | 2026-10-31 |
| **Servidor** | `http://127.0.0.1:4390` (Vite dev, PID 21784, ya en marcha — no se levantó ni reinició nada) |
| **Instrumento** | Chrome for Testing 156.0.8078.48, `--headless=new`, CDP por WebSocket |

---

## §1 · Servidor y fuente servida

`GET http://127.0.0.1:4390/__review?embed=1&path=/chat/salas/r0&audit=full` → **200** (`text/html`).
La ruta monta `ReviewRoomThread` sólo si `location.pathname` ∈ {`/__review`, `/revision-visual`} **y**
`audit=full` (`src/routes/_app/chat/salas/$threadId.tsx:26-28`), así que las cuatro condiciones se cumplen.

**Prueba de que 4390 sirve el código R2 y no una caché ni otro árbol.** Se pidió cada módulo al
servidor y se comparó el `sourcesContent` de su sourcemap inline contra el archivo en disco de
`approved/` (SHA-256, saltos de línea normalizados):

| archivo | servido | disco | |
|---|---|---|---|
| `src/review/ReviewRoomThread.tsx` | `5dd014a6a8b64ce6…` | `5dd014a6a8b64ce6…` | MATCH |
| `src/review/stickers.tsx` | `021fe22519cb6b90…` | `021fe22519cb6b90…` | MATCH |
| `src/components/v2/ChatParts.tsx` | `f83b80fc2e6df7bd…` | `f83b80fc2e6df7bd…` | MATCH |
| `src/components/v2/chat-swipe.ts` | `0231908a3363c2a4…` | `0231908a3363c2a4…` | MATCH |
| `src/components/v2/ui/Modal.tsx` | `ed00c3f2a1edd1d3…` | `ed00c3f2a1edd1d3…` | MATCH |

`SERVER_CURRENT_SOURCE = approved@R2 · 5/5 MATCH`. Cero errores de consola y cero excepciones en
las 7 sesiones CDP (`logs: []` en todos los JSON de evidencia).

---

## §2 · Resultados por check

### CHECK 1 — Sticker nativo (VAMOS), `room-demo-1`, 390×844

La rama nativa de `ReviewRoomThread.tsx:109-115` se confirma en runtime sobre el mensaje propio
`room-demo-1` (`stickerId: 'vamos'`, `content: null`):

| medida | valor |
|---|---|
| clase del contenedor | `min-w-0 max-w-full text-[15px] leading-[1.38] overflow-visible` |
| `background-color` | `rgba(0, 0, 0, 0)` → **transparente** |
| `border-radius` | `0px` |
| `box-shadow` | `none` |
| `<time>` en el mensaje | **1** (`11:19 a. m.`) |
| overlay del `<time>` | `position: absolute`, `bg-navy/60` en oklab α 0.6, esquina inferior derecha |
| tamaño del sticker | 124 × 124 |
| texto del `<li>` | `VAMOS · 11:19 a. m.` — sin nombre de autor ni cita de burbuja |

`VAMOS_NATIVE_STICKER = PASS`, `STICKER_MESSAGE_BUBBLE = NONE`, `STICKER_TIMESTAMP_COUNT = 1`.
Evidencia: `r3-sticker-390.png`.

### CHECK 2 — Sticker picker móvil

El disparador correcto es `button[aria-label="Stickers Chactivo"][aria-haspopup="dialog"]`
(el `aside` de participantes también declara `aria-haspopup="dialog"`; ver §4 trampas).

| viewport | panel (l,t,r,b) | fuera del viewport | scroll interno | desborde horizontal del documento |
|---|---|---|---|---|
| **360×800** | 52, 340.5, **372**, 740 | **derecha 12 px** | 352/1136, sí | 0 (body 360 = vw) |
| **390×844** | 52, 384.5, 372, 784 | 0 | 352/1136, sí | 0 (body 390 = vw) |
| **430×932** | 52, 472.5, 372, 872 | 0 | 352/1136, sí | 0 (body 430 = vw) |

- `w = 320` en los tres (`min(20rem, 100vw − 1rem)`), anclado `left: 0` al disparador, que arranca
  en **x = 52**. A 360 px el borde derecho queda en **372 > 360**: la cuarta columna de stickers
  (`A LA MARCHA`, `HOLA`, `ME GUSTA`, `VERSÁTIL`) se ve cortada. Ver `r3-picker-360.png`.
- **Solape con el textarea medido en los tres**: el panel termina 8 px sobre el botón del compositor,
  pero el `textarea` (66 px de alto) sobresale 22 px por encima de ese botón →
  **`PICKER_TEXTAREA_OVERLAP` de 14 px de alto** en 360 (162 × 14 = 2 268 px²), 390 (192 × 14 =
  2 688 px²) y 430 (232 × 14 = 3 248 px²).
- Sin recorte por ancestros (`clipped: []`), panel completamente dentro en 390 y 430, rejilla con
  scroll propio (47 stickers) y `z-index: 30` por encima del compositor.
- Escritorio 1440: panel 320 × 399.5 en (432, 440.5), dentro del viewport.

`STICKER_PICKER_360 = FAIL` · `STICKER_PICKER_390 = PASS` · `STICKER_PICKER_430 = PASS` ·
`PICKER_CLIPPING = 1` · `PICKER_TEXTAREA_OVERLAP = 3`.

### CHECK 3 — Action sheet

| medida | 390×844 | 360×800 |
|---|---|---|
| título | `Acciones del mensaje` | `Acciones del mensaje` |
| panel | 0, 464, 390, 844 | 0, 420, 360, 800 |
| dentro del viewport | sí | sí |
| **botón Cerrar** | **44 × 44** (14 px del borde derecho) | **44 × 44** |
| `.pb-safe` | presente, `padding-bottom: env(safe-area-inset-bottom)` → `0px` con inset 0 | — |
| última fila accionable (`Más`) | `bottom: 824`, **20 px** por encima del borde del panel (844) | — |
| contenido | no necesita scroll (302/302) | — |
| `body { overflow }` con el sheet abierto | `hidden` (scroll-lock activo) | — |
| `Escape` | cierra | — |

`CLOSE_TOUCH_TARGET = 44x44`. `ACTION_SHEET_SAFE_AREA = PASS`: la reserva es
`pb-safe` (`src/styles.css:111`) sobre el contenido, más los 20 px de `pb-5` del contenedor del
Modal; la fila inferior queda a 20 px + `env(safe-area-inset-bottom)` del borde. **Límite medido:**
este Chrome no expone `Emulation.setSafeAreaInsets` (`'wasn't found'`), así que el inset real no se
pudo forzar; se certifica la reserva estructural, no un inset de 34 px renderizado.

### CHECK 4 — Copiar

| caso | `Copiar mensaje` | acciones del sheet |
|---|---|---|
| texto (`room-demo-0`, «Confirmado 🙌») | **sí** | ❤️😂😮🔥👏😈 · Copiar mensaje · Ver perfil · Más |
| sticker (`room-demo-1`, VAMOS, `content: null`) | **no** | ❤️😂😮🔥👏😈 · Eliminar para todos |
| foto **con** texto (`room-demo-4`) | sí (correcto: hay `content`) | ❤️😂😮🔥👏😈 · Copiar mensaje · Eliminar para todos |

`COPY_TEXT = PASS` · `COPY_STICKER_HIDDEN = YES` · `COPY_MEDIA_NON_TEXT_HIDDEN = YES`.
El predicado es de contenido, no de tipo (`ReviewRoomThread.tsx:143`: `{item.content && …}`) y el
sticker lo demuestra en runtime. **Matiz honesto:** el fixture no tiene ninguna foto **sin** texto;
ese caso concreto no se pudo abrir, y se certifica por el predicado + el caso sticker, no por una
muestra propia.

Falso positivo de «Mensaje copiado»: **0**. `document.body.innerText.includes('Mensaje copiado')`
falso tras abrir y cerrar los tres sheets, y `p[role="status"]` ausente en todos.

### CHECK 5 — Escritorio 1440×900

| medida | valor |
|---|---|
| `button[aria-label="Responder"]` en el DOM | sí, `display: flex`, 44 × 44 |
| opacidad del wrapper en reposo | `0` |
| tras hover real sobre el mensaje | **`1`** (`li:hover` verdadero) |
| **arrastre con puntero (+80 px)** | dispara: `Respondiendo a Matías`, `transform: translateX(80px)` durante el gesto |
| **arrastre +40 px** | no dispara, sin transformación |
| selección de texto vertical (95 caracteres) | selección efectiva |

`RESPONDER_AFFORDANCE_VISIBLE = YES` · `RESPONDER_TARGET = 44x44` · `POINTER_DRAG_REPLY = PASS`.

**Pero el botón no responde a un clic real** — ver delta D-03.

### CHECK 6 — Swipe (touch, 390×844)

| gesto | transformación en vuelo | resultado |
|---|---|---|
| recibido +80 px | `translateX(67px)` (armado, tope 112) | **`Respondiendo a Matías`** |
| propio +80 px | `translateX(67px)` | **`Respondiendo a Daniel`** |
| recibido +40 px | `translateX(40px)` | no dispara |
| recibido **+57 px** | `translateX(57px)` | dispara |
| recibido −80 px (izquierda) | `none` | no dispara (no se mueve) |
| recibido vertical −120 px | `none` | no dispara |

`RECEIVED_SWIPE_DIRECTION = RIGHT` · `OWN_SWIPE_DIRECTION = RIGHT` · `SWIPE_THRESHOLD = 56px`
(constante `MAGIC_SWIPE_THRESHOLD`/`SWIPE_TRIGGER_PX = 56`; frontera medida 40 no / 57 sí).
El envío sigue en `BLOCKED_BY_CONTRACT`: la selección sólo pinta el compositor.

### CHECK 7 — Seguridad del scroll

| prueba | resultado |
|---|---|
| arrastre vertical sobre un mensaje | **sin respuesta**: no dispara, no abre sheet, `transform: none` |
| scroll nativo durante el gesto vertical | **sí avanza**: `scrollTop 0 → 105` (el compositor sí se movió en esta corrida) |
| `preventDefault` en el gesto | ninguno (ni `chat-swipe.ts` ni los handlers de `ReviewReviewMessage` lo llaman) |
| selección de texto en escritorio | funciona: 95 caracteres seleccionados con arrastre vertical |

`VERTICAL_SCROLL_PRESERVED = YES`.
**Interacción medida:** un arrastre de selección con ≥56 px de componente horizontal (el habitual al
seleccionar una línea) también arma la respuesta; con ≤40 px no. No rompe la selección, pero mezcla
los dos gestos.

### CHECK 8 — Regresión del Modal compartido

Muestra de consumidores de `src/components/v2/ui/Modal.tsx` (regresión mínima, sin auditoría visual):

| consumidor | título | panel dentro | Cerrar | foco dentro | Tab ×N dentro | Escape |
|---|---|---|---|---|---|---|
| action sheet (base, `size="sm"`, `closeSize="md"`) | Acciones del mensaje | sí | **44 × 44** | sí | 8/8 | cierra |
| participantes (`variant="drawer"`, review) | Personas en la sala | sí (0, 208, 390, 844) | 36 × 36 (`sm` por defecto) | sí | 8/8 | cierra |
| personas / vista rápida (`variant="drawer"`) | Vista rápida | sí | 36 × 36 | sí | 8/8 | cierra |
| notificaciones (`size="sm"`, footer) | Nueva solicitud de chat | sí | 36 × 36 | sí | 5/5 | cierra |

En los cuatro: `inert` aplicado a los hijos del `body` ajenos al diálogo (1 de 3), `body { overflow:
hidden }`, foco inicial dentro del panel. **0 regresiones** de cierre, layout o fuga de foco.
Evidencia: `r3-sheet-clean-390.png`, `r3-sheet-360.png`, `r3-notif-modal-390.png`, `run-modal.json`.

---

## §3 · Deltas concretos

**D-01 · El picker se sale 12 px por la derecha a 360 px.** Panel `left: 0` sobre un disparador en
`x = 52` con `width: min(20rem, 100vw − 1rem)` = 320 → borde en 372 sobre un viewport de 360. La
cuarta columna de stickers queda cortada. El `max-width` sólo actúa por debajo de 336 px de ancho,
que es justo el caso que no aparece.

**D-02 · El picker se monta 14 px encima del textarea** en 360, 390 y 430. El anclaje
`bottom: calc(100% + 0.5rem)` se mide contra el **botón** (44 px), no contra la fila del compositor,
y el `textarea` sobresale 22 px por encima del botón.

**D-03 · En escritorio (≥768 px) el clic izquierdo ya no abre las acciones y el botón «Responder» es
inerte.** Causa medida: `setPointerCapture` sobre el `<li>` (`ReviewRoomThread.tsx:29`) retargetea el
`pointerup` de la burbuja al `<li>`, y el `click` resultante se dispara en el `<li>` —no en la
burbuja—. Traza real de eventos:

```
pointerdown > P.break-words …      (la burbuja)
pointerup   > LI.group …           (retargeteado por el capturador)
click       > LI.group …           (el onClick de la burbuja nunca corre)
```

`document.querySelector('[role="dialog"]')` sigue en `false` tras un clic real; con `.click()`
sintético desde JS el manejador sí funciona (`Respondiendo a` activo), lo que aísla la causa en la
captura y no en el handler. En táctil **no** ocurre (el `pointerdown` sale antes de capturar): el tap
abre el sheet y el clic derecho también. Es una regresión de la interacción de ratón introducida por
el drag de R2.

**D-04 · Un arrastre de selección con ≥56 px horizontales arma la respuesta.** Se midió con 60 px:
95 caracteres seleccionados **y** `Respondiendo a` activo. La selección no se rompe, pero el gesto de
responder pisa el de seleccionar en la misma superficie.

---

## §4 · Trampas del instrumento (para que no se repitan)

1. **El arnés tarda ~10 s en arrancar en frío**: `#review-root` está vacío hasta que Vite transforma
   varios cientos de módulos. Un `sleep` fijo de 3 s da un falso «no renderiza».
2. **`button[aria-haspopup="dialog"]` no es el picker**: el botón de participantes del header
   comparte ese atributo. Hay que acotar con `aria-label="Stickers Chactivo"`. Una corrida con el
   selector ancho abrió el drawer de participantes y contaminó la medición del sheet.
3. **Con emulación táctil activa no hay hover**: con `Emulation.setTouchEmulationEnabled` el
   `:hover` no se actualiza y `group-hover:opacity-100` se queda en 0. Para escritorio hay que
   apagarla (`{enabled:false}`) antes de mover el ratón.
4. **`Emulation.setSafeAreaInsets` no existe en Chrome 156**: el inset no se puede forzar por CDP.
5. **`document.documentElement.scrollWidth` hereda raíles**: el ancho se mide sobre `body`.

---

## §5 · Congelado

```
CODE_CHANGED            = NO
APPROVED_CHANGED        = NO
PRODUCTION_CHANGED      = NO
DEPLOY                  = NO
SERVER_RESTARTED        = NO   (4390 ya estaba en marcha; no se levantó ni reinició nada)
FROZEN_REGRESSIONS      = 0
UNRELATED_FILES_CHANGED = 0
```

Sólo se escribieron este informe y `V2_CHAT_STICKERS_AND_INTERACTIONS_FINAL_RUNTIME_CERT_R3_EVIDENCE/`
(13 capturas + 8 JSON). Nada de `git add`/`commit`/`push`.

---

## §6 · OUTPUT

```text
PREVIEW_HTTP_STATUS = 200

VAMOS_NATIVE_STICKER = PASS
STICKER_MESSAGE_BUBBLE = NONE
STICKER_TIMESTAMP_COUNT = 1

STICKER_PICKER_360 = FAIL
STICKER_PICKER_390 = PASS
STICKER_PICKER_430 = PASS

PICKER_CLIPPING = 1
PICKER_TEXTAREA_OVERLAP = 3

CLOSE_TOUCH_TARGET = 44x44
ACTION_SHEET_SAFE_AREA = PASS

COPY_TEXT = PASS
COPY_STICKER_HIDDEN = YES
COPY_MEDIA_NON_TEXT_HIDDEN = YES

DESKTOP_REPLY = PASS
DESKTOP_REPLY_BUTTON = FAIL
POINTER_DRAG_REPLY = PASS

RECEIVED_SWIPE_DIRECTION = RIGHT
OWN_SWIPE_DIRECTION = RIGHT
SWIPE_THRESHOLD = 56px

VERTICAL_SCROLL_PRESERVED = YES

MOBILE_HORIZONTAL_OVERFLOW_360 = 0
MOBILE_HORIZONTAL_OVERFLOW_390 = 0
MOBILE_HORIZONTAL_OVERFLOW_430 = 0

SHARED_MODAL_REGRESSION = 0
FROZEN_REGRESSIONS = 0

CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO: V2_CHAT_STICKERS_AND_INTERACTIONS_FINAL_RUNTIME_CERT_R3_PARTIAL
DELTAS: D-01 picker 12 px fuera a 360 · D-02 solape 14 px con el textarea ·
        D-03 clic izquierdo y botón Responder inertes en escritorio · D-04 selección ≥56 px arma respuesta
NO RECOMENDADO: CHAT_SALAS_FRONTEND / STICKERS_FRONTEND / MESSAGE_INTERACTIONS_FRONTEND = FROZEN_100
STOP.
```
