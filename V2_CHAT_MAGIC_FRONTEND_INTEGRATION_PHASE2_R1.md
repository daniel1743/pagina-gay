# V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE2_R1

**Modo:** `FRONTEND_IMPLEMENTATION / SAFE_SUBSET_ONLY`
**Workspace:** `v2-integration/approved` (frontend V2 canónico)
**Precedente:** `V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE1_READY`
**Fecha:** 2026-10-27
**Alcance:** comportamiento del hilo — scroll inteligente, swipe-to-reply, respuesta, emoji y menú de mensaje.

> Sin backend. Sin SQL. Sin Supabase. Sin Production. Sin cambios semánticos a contratos. Sin tocar `capabilities.json`.

---

## 1. Veredicto

**`V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE2_READY`**

Las cinco piezas del brief están implementadas con comportamiento real, no simulado: el hilo se abre al final, sigue los mensajes nuevos sólo si el lector está abajo, ofrece «Bajar al final / N mensajes nuevos» sin mover la lectura, el gesto de responder dispara la misma acción que el botón accesible, el preview de respuesta sale del mensaje real y se invalida al cambiar de hilo o de sesión, el emoji inserta Unicode en el textarea normal, y el menú sólo ofrece acciones que el contrato soporta. Typecheck, 428 tests, lint real y build pasan. La evidencia se capturó sobre el router real con gestos táctiles reales por CDP.

---

## 2. Requisitos del brief

| Requisito | Estado | Implementación |
| --- | --- | --- |
| Abrir el hilo al final | ✅ | `useChatScroll` mide con `scrollHeight/clientHeight`; primera carga → instante al final, con re-anclaje tras layout/fuentes |
| Seguir mensajes nuevos si el lector está abajo | ✅ | `distanceFromBottom ≤ 96 px` ⇒ follow (`scrollTo` suave, salvo reduced motion) |
| No mover al lector que está leyendo historial | ✅ | `following=false` ⇒ no se toca `scrollTop`; el contador se acumula en estado local |
| Botón «mensajes nuevos / bajar» | ✅ | `JumpToLatest` con `${n} mensaje(s) nuevo(s)` o «Bajar al final» |
| Salto al final con foco accesible | ✅ | `jumpToLatest()` instante + foco al `[data-message-id]` más reciente (vía `requestAnimationFrame`) |
| No interferir con recibos / `IntersectionObserver` | ✅ | El `ul` real sigue expuesto por `listRef`; se añadieron `data-message-id` y `tabIndex=-1` por mensaje |
| «No fingir unread backend adicional» | ✅ | El contador es local; no se escribe ni se lee ningún estado de no leídos |
| Swipe-to-reply con umbral deliberado | ✅ | `createSwipeTracker` (64 px de disparo, 112 px de tope) |
| Cancelación si se aborta | ✅ | `touchcancel` y ejes verticales cancelan; soltar por debajo del umbral no dispara |
| No bloquear el scroll vertical | ✅ | Nunca se llama `preventDefault`; axis-lock a 8 px con ratio 1.4; `touch-action: pan-y` |
| Compatible con reduced motion | ✅ | Sin transición de vuelta si `prefers-reduced-motion`; el salto siempre es instantáneo |
| Misma acción por botón accesible | ✅ | El `IconButton` «Responder al mensaje» se mantiene; el gesto es un acelerador |
| Preview en burbuja | ✅ | `MessageVM.reply` (autor + preview, «Mensaje no disponible» si `unavailable`) |
| Preview en composer + cancelar | ✅ | `replyPreview()` toma el contenido real; botón «Cancelar respuesta» |
| Cambio de hilo/sesión invalida la respuesta | ✅ | `replyFor(selection, scopeRevision, threadId)`; `key` del composer por `scope:thread` |
| Mensaje no disponible honesto / sin inventar cita | ✅ | Sólo se muestra `m.reply` del servidor o el contenido local; nada se fabrica |
| Emoji: selector que inserta Unicode | ✅ | `EmojiPicker` (43 emojis) → `Composer.insertEmoji` en la posición del caret |
| Sin sticker payload / mediaObject / contrato / operación | ✅ | El payload sigue siendo `{content, clientId, clientMutationId, replyToMessageId}` (aserción de test) |
| Teclado en el selector | ✅ | Flechas, Home/End con roving `tabIndex`; Esc cierra y devuelve el foco al disparador |
| Cierre correcto (Esc / foco) | ✅ | Esc devuelve foco; `pointerdown` fuera y salida de foco cierran |
| Menú: responder / reportar / copiar | ✅ | `Menu` con «Responder» (`onReply`), «Copiar texto» (`content` + clipboard), «Denunciar» (`canReport`) |
| Sin reacciones, borrar ni editar | ✅ | No existen tales acciones en el contrato y no se renderizan |

### Decisiones del owner aplicadas

- Smart auto-scroll: **sí** (abrir al final + follow condicional).
- Botón/salto a mensajes nuevos: **sí** (contador local, foco al saltar).
- Swipe-to-reply: **sí** (umbral deliberado, cancelable, nunca único camino).
- Long-press: **NO P0** — no implementado.
- Emoji picker: **sí** (Unicode puro).
- Stickers: **bloqueados** hasta contrato — no hay selector ni contenido de sticker.
- Prettier repo-wide: **no es gate** — no se reformateó nada.

---

## 3. Cómo se comporta cada pieza

### 3.1 Scroll (`src/components/v2/chat-scroll.ts`)

- `NEAR_BOTTOM_PX = 96`, `distanceFromBottom`, `isNearBottom`, `prefersReducedMotion`.
- `useChatScroll({ count, jumpSignal })` devuelve `{ scroller, following, unseen, onScroll, jumpToLatest }`.
- Primera carga del hilo (`count 0 → N`): salto instantáneo al final. Un `requestAnimationFrame` posterior y `document.fonts.ready` re-anclan porque el composer y el cambio de fuente reflotan la lista después del primer paint (medido: sin ese re-anclaje quedaban 22 px sin ver).
- Crecimiento posterior: si el lector está cerca del final (`≤ 96 px`) se hace follow suave; si no, **no se mueve nada** y se acumula `unseen`.
- `jumpToLatest()` va al final sin animación (una animación emitiría posiciones intermedias y haría parpadear el botón) y enfoca el último mensaje.
- `ResizeObserver` sobre el contenedor re-ancla cuando cambia el alto disponible (composer, safe-area).

### 3.2 Swipe (`src/components/v2/chat-swipe.ts`)

- `createSwipeTracker({ direction, threshold })` es una máquina pura: `idle → horizontal | vertical` con axis-lock de 8 px y ratio 1.4; desplazamiento visual topado a 112 px.
- Dirección «hacia dentro»: derecha en mensajes recibidos, izquierda en los propios, para que el gesto revele el icono de responder.
- `useSwipeReply` conecta `onTouchStart/Move/End/Cancel` de React. No llama `preventDefault`: el scroll vertical nativo no se toca.
- Vuelta sin transición con reduced motion. El botón «Responder al mensaje» sigue siendo el camino etiquetado.

### 3.3 Respuesta (`chat-reply-selection.ts` + `Composer`)

- `selectReply`, `isSelectionLive` (type predicate), `replyFor`, `replyPreview`.
- El preview del composer usa `content` real; «Imagen» sólo si `media`; «Mensaje no disponible» si no hay nada.
- Cambio de `scopeRevision` o de `threadId` invalida la selección (no se re-apunta a otro hilo).
- El envío sigue mandando sólo `replyToMessageId` (test existente `chat-reply` intacto).

### 3.4 Emoji (`EmojiPicker.tsx`)

- 43 emojis Unicode con etiqueta accesible en español, `role="dialog"` + `aria-label="Emojis"`, disparador con `aria-haspopup="dialog"`/`aria-expanded`.
- Navegación por flechas/Home/End con roving `tabIndex`; Esc cierra y devuelve el foco al disparador; clic fuera y salida de foco cierran.
- La inserción ocurre en el caret recordado (el botón roba el foco), y el foco vuelve al textarea.
- No hay objeto de sticker, ni `mediaObjectId`, ni operación nueva.

### 3.5 Menú de mensaje (`Menu` + `ReportDialog`)

- Ítems reales: **Responder** (si el hilo permite enviar), **Copiar texto** (si hay contenido y el portapapeles existe; tras copiar, la etiqueta pasa a «Texto copiado»), **Denunciar** (si `canReport`), con separador y tono de peligro.
- `ReportDialog` se extrajo de `SafetyActions.tsx`; `ReportAction` conserva su API (usada en OPIN, comentarios y perfil). Abrir la denuncia desde el menú deja el foco en el diálogo.
- No hay reacciones, borrar ni editar: si el contrato no lo contempla, no se pinta el ítem.

---

## 4. Lo que NO se implementó y por qué queda honesto

| Capacidad | Estado | Por qué |
| --- | --- | --- |
| Long-press | No implementado | Decisión del owner: **NO P0** |
| Stickers | Bloqueados | Sin contrato de sticker; no se envía contenido de sticker |
| Reacciones | Ausentes | El contrato de mensaje no las tiene |
| Borrar / editar | Ausentes | Sólo `canRemove` existe en el modelo, sin operación certificada; no se ofrece la acción |
| Contador de no leídos del hilo | No existe | El brief lo prohíbe; el contador de «mensajes nuevos» es local y sólo UI |
| Typing / presencia | Sin cambios | Siguen los hooks honestos de FASE 1 |

En producción (`rooms.send`, `privateChat.send` en `AVAILABLE_AFTER_BOUNDED_FIX`) el composer sigue deshabilitado y el menú no ofrece «Responder»: es el estado correcto, no un defecto del comportamiento.

---

## 5. Archivos

### Creados

| Archivo | Rol |
| --- | --- |
| `src/components/v2/chat-scroll.ts` | Métricas, `prefersReducedMotion`, `useChatScroll` con follow condicional, re-anclaje y salto con foco |
| `src/components/v2/chat-swipe.ts` | `createSwipeTracker` puro + `useSwipeReply` |
| `src/components/v2/chat-reply-selection.ts` | Selección de respuesta atada a scope/hilo y preview honesto |
| `src/components/v2/EmojiPicker.tsx` | Selector de emoji Unicode accesible |
| `src/test/chat-scroll.test.tsx` | 6 casos de scroll |
| `src/test/chat-swipe.test.ts` | 6 casos del gesto |
| `src/test/chat-reply-selection.test.ts` | 6 casos de selección/preview |
| `src/test/chat-composer-emoji.test.tsx` | 3 casos de emoji (inserción, Esc/foco, teclado) |
| `src/test/chat-message-actions.test.tsx` | 8 casos de menú y swipe en la burbuja real |
| `evidence/chat-phase2/capture.mjs` | Captura + comprobaciones DOM + gestos táctiles por CDP |
| `evidence/chat-phase2/*.png` | 7 capturas (ver §7) |

### Modificados

| Archivo | Cambio |
| --- | --- |
| `src/components/v2/ChatParts.tsx` | Burbuja con `data-message-id`/`tabIndex`, swipe, menú de acciones y `ReportDialog`; `JumpToLatest`; composer con emoji, caret recordado y preview real |
| `src/components/v2/SafetyActions.tsx` | `ReportDialog` extraído; `ReportAction` intacta por fuera |
| `src/components/v2/ui/Menu.tsx` | Alineación `end` limitada al viewport (el menú de burbujas a la izquierda abría fuera de pantalla) |
| `src/routes/_app/chat/salas/$threadId.tsx` | `RoomBody` dueño del scroller + `useChatScroll` + `sendSignal` + `ReplySelection` |
| `src/routes/_app/chat/privados/$threadId.tsx` | `PrivateBody` equivalente, conservando `MessageReceipts` |
| `src/review/fixtures.ts` | Estado de harness `?chat=long` (20 mensajes = `pageLimitMax`) para poder ver scroll; sólo dev |

**Sin cambios:** `src/contracts/**`, `src/contracts/capabilities.json`, `src/v2/**`, `src/routeTree.gen.ts`, `src/styles.css`. El árbol sigue teniendo **28 rutas** (lo verifica `route-coverage` en la suite).

---

## 6. Validación ejecutada

> Entorno: `bun` no está en el PATH de esta máquina; se ejecutaron los binarios del `node_modules` con Node 24. No se modificó `package.json`.

| Gate | Comando | Resultado |
| --- | --- | --- |
| Typecheck | `node node_modules/@typescript/native-preview/bin/tsgo --noEmit` | **exit 0** |
| Tests | `node node_modules/vitest/vitest.mjs run` | **41 archivos, 428 tests, 0 fallos** (antes 36/399: +5 archivos, +29 tests) |
| Lint real | `eslint --rule '{"prettier/prettier":"off"}'` sobre los 15 archivos tocados | **0 errores, 0 warnings** |
| Build | `node scripts/prepare-public-sitemap.mjs && node node_modules/vite/bin/vite.js build` | **exit 0** (`✓ built`) |
| Prettier | no ejecutado como gate | Decisión del owner: el repo no está prettier-limpio |

Suites relevantes dentro de los 428: `route-coverage` (28 rutas), `chat-reply`, `chat-grouping`, `chat-scroll`, `chat-swipe`, `chat-reply-selection`, `chat-composer-emoji`, `chat-message-actions`, `a11y-primitives`, `resource-state-integrity`, `seo-baseline`.

### Comprobaciones en DOM real (router real, métricas por CDP)

```
sala-390 · abre al final
  {"messages":20,"scrollTop":1796,"scrollHeight":2471,"clientHeight":675,
   "distanceFromBottom":0,"jumpVisible":false,"docWidth":390,"viewport":390}

sala-390 · lector arriba (scrollTop=0)
  {"messages":20,"scrollTop":0,"scrollHeight":2471,"clientHeight":675,
   "distanceFromBottom":1796,"jumpVisible":true,"jumpLabel":"Bajar al final",
   "docWidth":390,"viewport":390}

sala-390 · tras saltar
  {"distanceFromBottom":0,"jumpVisible":false,"focusedMessage":"long-19"}

sala-390 · swipe (touch real sobre un mensaje recibido)
  {"replyPreview":true,"previewText":"Camila¿Te tinca el café que dijiste en OPIN?"}

sala-390 · swipe vertical
  {"scrollTopBefore":400,"scrollTopAfter":400,"replyPreview":false}

sala-390 · emoji abierto / insertado
  {"dialog":true,"emojis":43,"docWidth":390,"viewport":390}
  {"textarea":"❤️","dialogClosed":true,"focused":"composer"}

sala-390 · menú / denuncia desde el menú
  {"items":["Responder","Copiar texto","Denunciar"],"docWidth":390,"viewport":390}
  {"dialog":"Denunciar contenido"}

sala-1280 · abre al final
  {"messages":20,"scrollTop":1699,"scrollHeight":2358,"clientHeight":659,
   "distanceFromBottom":0,"jumpVisible":false,"docWidth":1280,"viewport":1280}
```

Interpretación: abre exactamente al final (0 px), no desplaza al lector arriba (1796 px intactos y botón visible), el salto vuelve al final y deja el foco en `long-19`, el gesto responde al mensaje correcto, el gesto vertical no responde, el emoji inserta `❤️` y devuelve el foco al composer, el menú tiene exactamente tres acciones reales, y **no hay desborde horizontal** ni a 390 ni a 1280.

---

## 7. Evidencia visual

Harness: `/__review` (plugin dev-only), router real, fixtures visuales. Servidor `vite --port 4174`, detenido al terminar.

| Captura | Viewport | Qué prueba |
| --- | --- | --- |
| `evidence/chat-phase2/sala-390-end.png` | 390×844 | Hilo abierto al final, último mensaje completo sobre el composer |
| `evidence/chat-phase2/sala-390-jump.png` | 390×844 | Lector arriba: la vista no se movió y aparece «Bajar al final» |
| `evidence/chat-phase2/sala-390-swipe.png` | 390×844 | Swipe real → preview de respuesta en el composer con cancelar |
| `evidence/chat-phase2/sala-390-emoji.png` | 390×844 | Selector de emoji dentro del viewport, sin overflow |
| `evidence/chat-phase2/sala-390-menu.png` | 390×844 | Menú con Responder / Copiar texto / Denunciar |
| `evidence/chat-phase2/sala-1280-end.png` | 1280×900 | Maestro/detalle al final del hilo |
| `evidence/chat-phase2/sala-1280-jump.png` | 1280×900 | Botón de salto en desktop, sin tapar el composer |

Reproducible con `node evidence/chat-phase2/capture.mjs http://localhost:4174` (requiere dev server y Chrome).

---

## 8. Hallazgos de esta fase

1. **`Menu` abría fuera de pantalla** cuando se alineaba a la derecha con el disparador pegado al borde izquierdo (el `…` de una burbuja recibida). Se limitó la posición `end` al viewport y la burbuja ahora elige `start`/`end` según su lado. Detectado en la captura, no en tests.
2. **Primer paint 22 px corto:** el composer y el intercambio de fuentes reflotan la lista después del scroll inicial. Se corrigió con un re-anclaje por `requestAnimationFrame`, `document.fonts.ready` y `ResizeObserver`. Evidencia: `distanceFromBottom` pasó de 22 a 0 en carga fría.
3. **El gesto táctil por CDP no ejecuta el scroll del compositor.** Por eso el harness prueba «un gesto vertical no dispara respuesta», mientras que «no bloquea el scroll» se garantiza por diseño (nunca `preventDefault`, `touch-action: pan-y`) y está cubierto por tests.
4. **El harness no puede producir «N mensajes nuevos»** sin backend ni stream: la etiqueta con contador está cubierta por `chat-scroll.test.tsx` («2 mensajes nuevos», «1 mensaje nuevo»). El botón en sí sí está capturado.
5. **`ResizeObserver` no existe en jsdom**: esa rama sólo se ejerce en el harness; los tests cubren el resto del comportamiento del hook.

---

## 9. Bloqueadores abiertos (sin cambios)

1. Todos los puertos de chat siguen `available: false`: en producción no hay lectura ni envío reales.
2. El contador de «mensajes nuevos» es local; sin stream no hay llegada de mensajes que lo alimente en real.
3. Stickers, reacciones, borrar/editar y long-press siguen fuera de alcance por contrato o por decisión del owner.
4. La evidencia es de harness con métricas emuladas, no de dispositivo físico; el teclado virtual y `dvh` real siguen sin certificar.
5. Paginación hacia atrás del hilo no se añadió: el hilo pide una página (`pageLimitMax`) y el scroll sólo cubre esa página.

---

## 10. Siguiente paso sugerido (no ejecutado)

Revisión visual del owner sobre `evidence/chat-phase2/`. Después, FASE 3 sólo si el contrato de mensajes incorpora reacciones/stickers/borrado, o si se decide la paginación del historial con su propio estado de carga.

**`V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE2_READY`**
