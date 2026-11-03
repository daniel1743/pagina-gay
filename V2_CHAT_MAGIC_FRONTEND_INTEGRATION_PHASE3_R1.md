# V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE3_R1

**Modo:** `FRONTEND_IMPLEMENTATION / SAFE_SUBSET_ONLY`
**Workspace:** `v2-integration/approved` (frontend V2 canónico)
**Precedentes aprobados:** `V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE1_READY`, `V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE2_READY`
**Fecha:** 2026-10-27
**Alcance:** avisos del sistema, drawer de participantes (shell), estados de capacidades bloqueadas, pulido visual y accesibilidad final del hilo.

> Sin backend. Sin SQL. Sin Supabase. Sin Production. Sin cambios semánticos a contratos. Sin tocar `capabilities.json`.

---

## 1. Veredicto

**`V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE3_READY`**

Las cinco piezas del brief están cerradas dentro de lo que el contrato permite: los avisos se derivan sólo de campos reales de `MessageVM` (sin inventar eventos), el drawer de participantes es UI real con un estado vacío honesto y ninguna acción falsa, las capacidades bloqueadas se ocultan o se deshabilitan con explicación, y el hilo queda pulido y navegable por teclado en 390 y 1280, claro y oscuro. Typecheck, 443 tests, lint real y build pasan; la evidencia se capturó sobre el router real con métricas exactas por CDP.

---

## 2. Requisitos del brief

| Requisito | Estado | Dónde |
| --- | --- | --- |
| 1. System notices reales, distintos de mensajes humanos | ✅ | `chat-notices.ts` + `SystemNotice` en `ChatParts.tsx` |
| 1. No parecer authored messages / accesibles / agrupadas | ✅ | Píldora centrada dentro del `<ul>`, prefijo leído «Aviso del sistema:» |
| 1. No inventar eventos que el backend no produzca | ✅ | Sólo `editedAt` y mensaje sin contenido ni media; sin eventos de sistema |
| 2. Drawer de participantes: abrir/cerrar, foco, trap, Esc, móvil/escritorio | ✅ | `ParticipantsDrawer.tsx` sobre el primitivo `Modal variant="drawer"` |
| 2. Copy exacto y estado vacío honesto | ✅ | «La lista de personas no está disponible todavía.» |
| 2. Sin presence, mensajes, mocks ni datos inferidos | ✅ | El drawer no lee ningún recurso |
| 2. Sin botón funcional de invitar | ✅ | No existe el botón (no hay operación) |
| 3. Reactions | ✅ ocultas | No se renderizan; el contrato no las tiene para mensajes |
| 3. Media upload | ✅ disabled con explicación | Botón «Adjuntar imagen» deshabilitado + `aria-describedby` |
| 3. Media read | ✅ pending | Bloque «La imagen no se puede mostrar todavía.» |
| 3. Participant list | ✅ pending | Drawer con estado pendiente |
| 3. Stickers | ✅ ocultos | Sin pestaña ni payload; test lo prohíbe |
| 3. Availability / role | ✅ pending visible | Segunda línea del drawer: «La disponibilidad y el rol de cada persona tampoco se muestran todavía.» |
| 3. Sin payloads nuevos | ✅ | No se añadió ninguna operación ni campo |
| 4. Alturas, safe-area, split pane, claro/oscuro, textos y nombres largos, vacíos, reduced motion | ✅ | Medido en harness (§6) |
| 4. Composer con teclado móvil | ✅ código, sin certificar en headless | `chat-viewport.ts` + `applyVisualViewportSize` |
| 5. Teclado completo, foco, Esc, aria-current, aria-live, touch, color, reduced motion | ✅ | §5 y evidencia |
| 6. No implementar lo que depende de backend | ✅ | §4 |

---

## 3. Detalle por pieza

### 3.1 Avisos del sistema (`src/components/v2/chat-notices.ts` + `SystemNotice`)

`MessageVM` **no tiene un tipo de mensaje de sistema**: no hay uniones para «se unió», «salió» ni cambios de estado de sala. Por eso el módulo no puede producir esos eventos y no los produce. Lo que sí expresa el contrato:

| Hecho | Fuente real | Presentación |
| --- | --- | --- |
| Mensaje editado | `MessageVM.editedAt != null` | Píldora centrada **después** de la burbuja |
| Mensaje no disponible | `content === null && media === null` | Píldora centrada **en lugar** de la burbuja |

- `messageNotice(m)` es puro y devuelve `null` para todo lo demás; `NOTICE_TEXT` tiene exactamente esas dos entradas (un test lo fija, para que nadie añada un evento sin contrato).
- La píldora es un `<li>` dentro del `<ul aria-label="Mensajes">`, así que respeta separadores de día y agrupación. No es una burbuja: sin autor, sin color de autoría, centrada.
- Accesible: el texto visible va precedido por un `<span class="sr-only">Aviso del sistema: </span>`, de modo que un lector de pantalla nunca lo confunde con una persona.
- El aviso de mensaje no disponible conserva `data-message-id` y `data-received-id`, así que el salto al último mensaje y los recibos de lectura siguen midiendo el hilo correctamente.
- Carril de media: un mensaje con `media` y sin texto muestra «La imagen no se puede mostrar todavía.» (media read bloqueado) en lugar de un hueco vacío.

### 3.2 Drawer de participantes (`ParticipantsDrawer.tsx`)

- Botón «Participantes» en la cabecera del hilo (salas y privados) con `aria-haspopup="dialog"` y `aria-expanded`.
- Reutiliza el primitivo `Modal variant="drawer"`: hoja inferior en móvil, panel derecho de 448 px en escritorio; foco inicial dentro, focus trap, `inert` sobre el resto de la página, bloqueo de scroll con referencia contada, Esc y retorno de foco al disparador.
- Contenido: `StatePanel kind="pending"` con el copy exacto pedido y una segunda línea que declara el límite de disponibilidad/rol. Cero recursos leídos, cero personas, cero invitaciones.

### 3.3 Capacidades bloqueadas

| Capacidad | Decisión | Superficie |
| --- | --- | --- |
| Reactions | Ocultas | No hay control ni payload; el menú de mensaje sigue con Responder/Copiar/Denunciar |
| Media upload | Deshabilitada con explicación | Botón «Adjuntar imagen» `disabled`, `aria-describedby="composer-attach-hint"` |
| Media read | Pending | Placeholder dentro de la burbuja |
| Participants | Pending | Drawer |
| Stickers | Ocultos | Ni pestaña en el selector de emoji ni datos |
| Availability / role | Pending | Declarado en el drawer; no hay dato que mostrar |

No se creó ninguna operación, payload, mediaObject ni campo nuevo.

### 3.4 Pulido

- **Alturas:** el hilo móvil es `fixed inset-0` y, con el arreglo de viewport, mide exactamente 844 px en un viewport de 844; cabecera 56 px; el composer termina en el borde inferior (844). En escritorio, el panel mide 836 px (900 − 64 de cabecera global) y la columna maestra 360 px.
- **Teclado móvil:** `applyVisualViewportSize` sincroniza alto y `offsetTop` con `window.visualViewport` sólo por debajo de 768 px y limpia el estilo inline en escritorio. La medición sin teclado confirma que el layout no se rompe (`inlineHeight: "844px"`, `inlineTop: "0px"`).
- **Safe-area:** `pt-safe` en cabecera y `pb-safe` en composer ya existían; se conservan.
- **Textos y nombres largos:** `break-words` en contenido, autor y cita; el nombre de la cabecera y de las listas trunca. La fixture de avisos incluye «Alejandra María de los Ángeles» y un párrafo largo: `bubbleOverflow:false` y `docWidth === viewport` a 390 y 1280.
- **Vacíos / media-only:** ver §3.1.
- **Objetivos táctiles:** 44 px (participantes, adjuntar, emojis, enviar) y 36 px (responder y menú de burbuja, subidos desde 32).
- **Reduced motion:** `MotionConfig reducedMotion="user"` ya envuelve la app; el scroll y el swipe respetan `prefers-reduced-motion`. Con la emulación activa el drawer se abre, se usa y se cierra igual.

### 3.5 Accesibilidad final

- **Orden de foco (Tab, 390):** `Saltar al contenido → Volver → Participantes → Activar presencia → (Responder, Acciones) × 4 → composer → Emojis → body`. Ningún trampa: el foco recorre toda la pantalla y vuelve al inicio.
- **Esc:** drawer, menú de mensaje y selector de emoji cierran y **devuelven el foco** a su disparador (medido).
- **Menú:** al abrirse enfoca «Responder»; ArrowDown pasa a «Copiar texto»; Esc cierra y enfoca «Acciones del mensaje».
- **Emoji:** al abrirse enfoca «sonriente»; Esc cierra y enfoca «Emojis», con `aria-expanded="false"`.
- **aria-current:** se mantiene en las pestañas de sección y en los enlaces de sala/conversación.
- **aria-live:** el hilo añade una región `aria-live="polite"` persistente y `aria-atomic` que anuncia «N mensajes nuevos» sin convertir el botón de salto en un widget ruidoso. Los errores del composer siguen en `role="alert"`.
- **Color:** ningún estado depende sólo del color (avisos con texto, recibos con palabra, no leídos con texto alternativo).
- **Semántica:** el drawer es `role="dialog" aria-modal="true"` con `aria-labelledby`; las píldoras del sistema llevan prefijo para lectores.

---

## 4. Lo que NO se implementó (fuera de alcance por decisión o contrato)

Reactions reales, reactions privadas, upload real, media read real, lightbox, participantes reales, availability, role, `photoShared`, blur CSS, compartir contacto, stickers enviados, typing falso y offline falso. Ninguno tiene operación en el contrato; ninguno se simula.

---

## 5. Archivos

### Creados

| Archivo | Rol |
| --- | --- |
| `src/components/v2/chat-notices.ts` | Derivación pura de avisos desde campos reales de `MessageVM` |
| `src/components/v2/ParticipantsDrawer.tsx` | Botón + drawer shell con estado pendiente |
| `src/components/v2/chat-viewport.ts` | `applyVisualViewportSize` (teclado móvil) |
| `src/test/chat-notices.test.tsx` | 7 casos: derivación, render, identidad del hilo, media |
| `src/test/participants-drawer.test.tsx` | 3 casos: copy, foco/trap/Esc, backdrop |
| `src/test/chat-capability-states.test.tsx` | 3 casos: attach deshabilitado, sin reacciones/stickers, envío bloqueado |
| `src/test/chat-viewport.test.ts` | 2 casos: aplica y limpia el alto de viewport |
| `evidence/chat-phase3/capture.mjs` | Captura + métricas + teclado + clear/dark + reduced motion |
| `evidence/chat-phase3/*.png` | 8 capturas (§7) |

### Modificados

| Archivo | Cambio |
| --- | --- |
| `src/components/v2/ChatParts.tsx` | `SystemNotice`; `MessageList` integra avisos; placeholder de media; `break-words`; objetivos táctiles 36 px; botón de adjuntar deshabilitado con explicación |
| `src/components/v2/ChatShell.tsx` | Sincronización con `visualViewport` en el hilo móvil |
| `src/routes/_app/chat/salas/$threadId.tsx` | Acción «Participantes», drawer y región `aria-live` del contador |
| `src/routes/_app/chat/privados/$threadId.tsx` | Idem para chats privados |
| `src/review/fixtures.ts` | Estado de harness `?chat=notices` (editado, tombstone, media-only, nombre largo) |
| `src/review/screens.ts` | Entradas «Sala · avisos» y «Sala · hilo largo» |

**Sin cambios:** `src/contracts/**`, `src/contracts/capabilities.json`, `src/v2/**`, `src/routeTree.gen.ts`, `src/styles.css`. El árbol sigue con **28 rutas** (`route-coverage` pasa dentro de los 443 tests).

---

## 6. Validación ejecutada

> `bun` no está en el PATH de esta máquina: se ejecutaron los binarios de `node_modules` con Node 24. `package.json` no se tocó.

| Gate | Comando | Resultado |
| --- | --- | --- |
| Typecheck | `node node_modules/@typescript/native-preview/bin/tsgo --noEmit` | **exit 0** |
| Tests | `node node_modules/vitest/vitest.mjs run` | **45 archivos, 443 tests, 0 fallos** (antes 41/428: +4 archivos, +15 tests) |
| Lint real | `eslint --rule '{"prettier/prettier":"off"}'` sobre los 13 archivos tocados | **0 errores, 0 warnings** |
| Build | `node scripts/prepare-public-sitemap.mjs && vite build` | **exit 0** |
| Prettier | no ejecutado como gate | Decisión del owner (repo no prettier-limpio) |

---

## 7. Evidencia (router real, harness `/__review`, CDP)

Servidor `vite --port 4174`, detenido al terminar. Los valores son los medidos, transcritos literalmente.

```
390 · avisos
  {"notices":["edited","unavailable"],
   "texts":["Aviso del sistema: Mensaje editado","Aviso del sistema: Mensaje no disponible"],
   "tombstoneId":"notice-3","mediaPlaceholder":true,"bubbles":4,
   "bubbleOverflow":false,"docWidth":390,"viewport":390}

390 · shell
  {"sectionTop":0,"sectionHeight":844,"headerHeight":56,"composerBottom":844,
   "viewport":390,"innerHeight":844,"vvHeight":844,
   "inlineHeight":"844px","inlineTop":"0px","docWidth":390}

390 · objetivos táctiles (px)
  {"participantes":44,"adjuntar":44,"emojis":44,"enviar":44,"menu":36,"responder":36}

390 · drawer
  {"open":true,"title":"Participantes","ariaModal":"true","copy":true,"availability":true,
   "listItems":0,"inviteButton":false,"focusedInside":true,
   "width":390,"right":390,"docWidth":390,"viewport":390}

390 · drawer tras Esc
  {"dialogClosed":true,"focused":{"tag":"BUTTON","label":"Participantes","text":""},"expanded":"false"}

390 · menú abierto / ArrowDown / tras Esc
  {"items":["Responder","Copiar texto"],"focused":"Responder","docWidth":390}
  {"focused":"Copiar texto"}
  {"menuClosed":true,"focused":"Acciones del mensaje"}

390 · emoji abierto / tras Esc
  {"dialog":true,"focused":"sonriente","docWidth":390}
  {"closed":true,"focused":"Emojis","expanded":"false"}

390 · orden de foco (Tab)
  ["body","Saltar al contenido","Volver","Participantes","Activar presencia",
   "Responder al mensaje","Acciones del mensaje","Responder al mensaje","Acciones del mensaje",
   "Responder al mensaje","Acciones del mensaje","Responder al mensaje","Acciones del mensaje",
   "composer","Emojis","body"]

390 · oscuro
  {"themeClass":"dark","bodyBg":"rgb(8, 11, 20)","bubbleBg":"rgb(16, 20, 33)",
   "bubbleFg":"rgb(236, 239, 246)","notices":2,"docWidth":390}

1280 · avisos
  {"notices":["edited","unavailable"],
   "texts":["Aviso del sistema: Mensaje editado","Aviso del sistema: Mensaje no disponible"],
   "tombstoneId":"notice-3","mediaPlaceholder":true,"bubbles":4,
   "bubbleOverflow":false,"docWidth":1280,"viewport":1280}

1280 · layout
  {"asideWidth":360,"asideLeft":65,"sectionLeft":425,"sectionHeight":836,
   "docWidth":1280,"viewport":1280}

1280 · drawer
  {"open":true,"title":"Participantes","ariaModal":"true","copy":true,"availability":true,
   "listItems":0,"inviteButton":false,"focusedInside":true,
   "width":448,"right":1280,"docWidth":1280,"viewport":1280}

1280 · oscuro
  {"themeClass":"dark","bodyBg":"rgb(8, 11, 20)","docWidth":1280,"viewport":1280}

390 · reduced motion
  {"matches":true}
  drawer: {"open":true,"focusedInside":true,"width":390,...}
  cierre: {"dialogClosed":true,"focused":{"tag":"BUTTON","label":"Participantes"}}
```

| Captura | Viewport | Qué prueba |
| --- | --- | --- |
| `sala-390-notices.png` | 390×844 | Avisos editado/no disponible, nombre y párrafo largos, placeholder de media, adjuntar deshabilitado |
| `sala-390-drawer.png` | 390×844 | Drawer móvil con copy exacto y sin lista ni invitación |
| `sala-390-menu-keyboard.png` | 390×844 | Menú abierto por teclado con «Responder» enfocado |
| `sala-390-dark.png` | 390×844 | Tema oscuro del hilo con avisos legibles |
| `sala-390-dark-drawer.png` | 390×844 | Drawer en oscuro |
| `sala-1280-notices.png` | 1280×900 | Maestro/detalle con avisos y split pane |
| `sala-1280-drawer.png` | 1280×900 | Drawer derecho de 448 px |
| `sala-1280-dark.png` | 1280×900 | Split pane en oscuro |

Reproducible con `node evidence/chat-phase3/capture.mjs http://localhost:4174` (dev server + Chrome).

---

## 8. Hallazgos y límites del harness (sin inventar PASS)

1. **El contrato no tiene mensajes de sistema.** Por eso sólo existen dos avisos (editado y mensaje no disponible). Un «X se unió» no se puede mostrar hasta que el contrato lo defina; el test fija que `NOTICE_TEXT` tenga exactamente esas dos claves.
2. **`editedAt` no tiene operación de edición todavía.** El aviso sólo aparece si un backend futuro devuelve el campo; la fixture lo fuerza únicamente para la captura visual.
3. **La lista de participantes no existe en el contrato**, de ahí el estado vacío. No hay botón de invitar porque no hay operación, no por olvido.
4. **El teclado móvil no se puede certificar en headless** (no hay teclado virtual). Se certifica la función de dimensionado con tests y se mide que el estilo inline coincide con el viewport sin romper el layout; el comportamiento real con teclado abierto queda pendiente de dispositivo físico.
5. **Safe-area `env()`** vale 0 en headless: los insets reales no están medidos.
6. **Reduced motion:** se emula `prefers-reduced-motion: reduce` y se verifica que el drawer abre/cierra y devuelve foco; la duración de la animación no es observable en capturas.
7. **El foco por Tab pasa por los dos botones de cada burbuja.** El recorrido es completo y sin trampa, pero verboso en hilos largos (8 paradas por 4 mensajes). Un patrón «una parada por mensaje con acciones al enfocar» sería otra decisión de producto, no un arreglo.
8. **El cierre del drawer deja el `[role="dialog"]` en el DOM ~180 ms** (animación de salida); las mediciones esperan 400 ms para no leer ese estado intermedio.
9. **El envío no entra en el orden de Tab** en la captura porque el borrador está vacío y el botón está deshabilitado; es el comportamiento esperado.

---

## 9. Capacidades cerradas / todavía bloqueadas

**Cerradas en frontend (sin backend):** scroll inteligente, salto con foco, swipe-to-reply, respuesta con preview e invalidación, emoji Unicode, menú de mensaje, avisos de sistema del contrato, drawer de participantes (shell), estados pending/disabled de media y participantes, orden de foco y retorno, claro/oscuro, textos/nombres largos, reduced motion, teclado móvil (código).

**Bloqueadas por backend/contrato:** lectura y envío reales de chat (`rooms.*`, `privateChat.*` en `available:false`), reacciones, upload y lectura de media, stickers, lista de participantes, disponibilidad/presencia real, rol, `photoShared`, compartir contacto, thumbnails/lightbox, typing y offline.

---

## 10. Siguiente paso sugerido (no ejecutado)

Revisión visual del owner sobre `evidence/chat-phase3/`. Después, la FASE 4 sólo tendría sentido con un contrato que añada participantes, reacciones o media; el frontend seguro ya está agotado.

**`V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE3_READY`**
