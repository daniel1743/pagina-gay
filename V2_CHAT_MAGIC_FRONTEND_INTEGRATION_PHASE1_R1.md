# V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE1_R1

**Modo:** `FRONTEND_IMPLEMENTATION / SAFE_SUBSET_ONLY`
**Workspace:** `v2-integration/approved` (frontend V2 canónico)
**Fecha:** 2026-10-27
**Alcance:** FASE 1 del shell de Chat — sólo piezas certificadas como independientes de backend.

> Sin backend. Sin SQL. Sin Supabase. Sin Production. Sin cambios semánticos a contratos.

---

## 1. Veredicto

**`V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE1_READY`**

Las siete piezas del alcance están implementadas, sin tocar `src/contracts/*`, `capabilities.json` ni la composición de puertos. El árbol de rutas sigue teniendo **28 rutas** (lo verifica la suite). Typecheck, 399 tests y build pasan. La evidencia visual se capturó sobre el router real en el Visual Review Harness (dev-only), a 390×844 y 1280×900, con estados *loading / empty / error* y tema claro/oscuro.

---

## 2. Qué se implementó

| Requisito FASE 1 | Estado | Dónde |
| --- | --- | --- |
| Shell mobile-first | ✅ | `ChatShell` — una columna a ancho completo |
| Responsive desktop (maestro/detalle) | ✅ | `md:flex` + frame `max-w-6xl` y `calc(100dvh-4rem)`; sidebar 360 px; panel derecho |
| Salas / Privados / Solicitudes | ✅ | `ChatTabs` + `RoomsList` / `InboxList` / `RequestsList` dentro de `ChatShell` |
| Estructura de thread | ✅ | `ThreadHeader` + zona de scroll `min-h-0 flex-1` + `Composer` |
| Headers | ✅ | `ThreadHeader` con `title` real, `subtitle` opcional y slot `actions`; sin subtítulo inventado |
| Loading / empty / error | ✅ | `ResourceView` + `StatePanel` en sidebar y thread (probado con `res=loading|empty|error`) |
| Safe-area | ✅ | `pt-safe` en el header del hilo, `pb-safe` en el composer |
| Navegación | ✅ | `nav` con enlaces reales y `aria-current="page"`; nunca `tablist` |
| Foco / teclado | ✅ | El `h1` del hilo recibe foco al abrirlo; orden nativo; `:focus-visible` de tokens |
| Reduced motion | ✅ | Sin animaciones nuevas; la regla global `prefers-reduced-motion` neutraliza las transiciones CSS añadidas |
| Accesibilidad | ✅ | Un solo `h1` por vista, `aside`/`section` etiquetados, listas etiquetadas, badge de no leídos con texto para AT |
| Layout del composer | ✅ | Auto-crecimiento hasta 120 px, `label` accesible, error enlazado con `aria-invalid`/`aria-describedby` |
| Agrupación visual básica | ✅ | `groupMessages` (autor + ventana de 5 min + día) y separadores de día, sin contrato nuevo |

### Decisiones de arquitectura

1. **No se añadió una ruta de layout.** Un `_app/chat.tsx` habría cambiado el árbol de 28 rutas y la cadena `[rootRouteId, '/_app', id]` que `src/test/route-coverage.test.tsx` exige. El shell es un componente (`ChatShell`) que las cinco rutas existentes montan. Cero rutas nuevas, cero cambios en `routeTree.gen.ts`.
2. **El sidebar es dueño de su lista.** Cada sección resuelve su lectura con `WithRules` + `ResourceView` y toma el límite de `app.getRules`; no hay tamaños de página inventados.
3. **El título de sala es real o neutro.** `RoomTitle` muestra `room.title` cuando `rooms.list` responde; mientras carga muestra la etiqueta neutra «Sala». Nunca un nombre inventado.
4. **Desktop y móvil comparten DOM.** En móvil el panel del hilo es `fixed inset-0` (la app ya oculta chrome y nav en `/chat/{salas,privados}/:id`); en `md` pasa a `static` dentro del frame. No hay dos árboles de componentes.

---

## 3. Lo que NO se implementó (lista del brief) y cómo queda el hueco

| Capacidad | Estado | Representación honesta |
| --- | --- | --- |
| Reactions reales | No renderizadas | No existe control alguno; no hay hueco que parezca funcional |
| Media real | No renderizada | `m.media` → «Imagen no disponible» (ruta ya existente); el composer envía `mediaObjectId: null` |
| Participants reales | No renderizado | Sin panel ni contador; no se deriva de `presence_state` |
| Role / availability | No renderizados | `ProfileVM` no los tiene; no se muestran puntos ni etiquetas de estado |
| `photoShared` | No usado | Los avatares siguen saliendo sólo de `PhotoPresentation` |
| Blur CSS | No añadido | Sin blur de cliente; la autoridad de foto no se duplica |
| Contact sharing | No renderizado | Sin acción ni modal |
| Edad | No renderizada | No se compone `nombre, edad` |
| Typing falso | No renderizado | Sin indicador ni temporizador |
| Offline falso | No renderizado | Sin banner simulado; `streamError` sigue mostrando el aviso real del stream |
| Stickers como contenido | No enviados | Sin selector ni contenido de sticker |

**Hooks explícitos que quedan tal cual (y que no se maquillaron):**

- Presencia: `PresenceControls` intacto; cuando `presence.join` no está certificada muestra «La presencia en salas se activará cuando el servicio esté certificado», no un estado inventado.
- Stream de presencia: `useStream({kind:'presence'})` conserva `FormAlert` «Presencia no disponible».
- Envío: gating por `useCapability` + `entity.canSend`; el botón queda deshabilitado, con el copy `BACKEND_NOT_READY` al intentar.
- Recibos: sólo `MessageVM.receipt`; no se inventan estados de entrega.

---

## 4. Archivos

### Creados (3 de código + evidencia)

| Archivo | Rol |
| --- | --- |
| `src/components/v2/ChatShell.tsx` | Shell maestro/detalle, tabs, listas de las tres secciones, placeholder honesto de desktop |
| `src/components/v2/chat-grouping.ts` | Derivación pura de grupos y separadores de día desde `createdAt` / `isOwn` / `author` |
| `src/test/chat-grouping.test.ts` | 5 casos: ventana, cambio de autor, cambio de día, etiquetas relativas |
| `evidence/chat-phase1/*.png` | 11 capturas (ver §6) |
| `evidence/chat-phase1/capture.mjs` | Script reproducible de captura + comprobaciones DOM vía CDP |

### Modificados (7)

| Archivo | Cambio |
| --- | --- |
| `src/components/v2/ChatParts.tsx` | Tabs con subrayado y `aria-current`; `ThreadHeader` con foco inicial, subtítulo y acciones; `MessageBubble` con agrupación, hora y acciones legibles sobre burbuja propia; `MessageList` con separadores de día y alineación inferior; composer con auto-crecimiento y error enlazado |
| `src/components/v2/MessageReceipts.tsx` | Usa `MessageList` conservando el `ul` real para el `IntersectionObserver` |
| `src/routes/_app/chat/salas/index.tsx` | Monta `ChatShell section="salas"` |
| `src/routes/_app/chat/salas/$threadId.tsx` | Monta `ChatShell` + hilo; título real de sala; `MessageList` |
| `src/routes/_app/chat/privados/index.tsx` | Monta `ChatShell section="privados"` |
| `src/routes/_app/chat/privados/$threadId.tsx` | Monta `ChatShell` + hilo |
| `src/routes/_app/chat/solicitudes.tsx` | Monta `ChatShell section="solicitudes"` |

**Sin cambios:** `src/contracts/**`, `src/contracts/capabilities.json`, `src/v2/**`, `src/routeTree.gen.ts`, `src/styles.css`.

---

## 5. Validación ejecutada

> Nota de entorno: `bun` no está en el `PATH` de esta máquina. Se ejecutaron los mismos binarios del `node_modules` instalado por Bun, con Node 24: `tsgo`, `vitest` y `vite`. Los scripts de `package.json` no se modificaron.

| Gate | Comando | Resultado |
| --- | --- | --- |
| Typecheck | `node node_modules/@typescript/native-preview/bin/tsgo --noEmit` | **exit 0** |
| Tests | `node node_modules/vitest/vitest.mjs run` | **36 archivos, 399 tests, 0 fallos** |
| Build | `node scripts/prepare-public-sitemap.mjs && node node_modules/vite/bin/vite.js build` | **exit 0** (`✓ built`, chunk SSR `ChatShell` 22.35 kB) |
| Lint (reglas reales) | `eslint --rule '{"prettier/prettier":"off"}'` sobre los 10 archivos | **0 errores**, 2 warnings preexistentes en `MessageReceipts` |
| Lint (prettier) | misma corrida | Rojo también en archivos intactos (`views.tsx`: 28 errores). El repo no está prettier-limpio, así que **no se usó como gate** |
| Rutas | incluido en la suite | **28 rutas** y cadena `/_app` intactas |
| Regresión a11y de primitivos | incluido en la suite | `a11y-primitives`, `resource-state-integrity`, `chat-reply`: verdes |

Suites relevantes incluidas en los 399: `route-coverage`, `chat-reply`, `chat-grouping`, `a11y-primitives`, `resource-state-integrity`, `revision6`, `presentation-flows`, `seo-baseline`.

### Comprobaciones en DOM real (no en el HTML fuente)

Medidas con `Runtime.evaluate` sobre el router real en el harness:

```
salas-390 · sin roles de tab, sección marcada, sin overflow horizontal
  {"tabRoles":0,"currentSection":1,"docWidth":390,"viewport":390,"h1":["Salas"]}

sala-390 · foco inicial en el título del hilo, lista accesible
  {"active":"H1","activeText":"Santiago centro","h1":["Santiago centro"],
   "messageList":true,"separators":1,"docWidth":390,"viewport":390}
```

Interpretación: cero `role="tab"`/`tablist` (son enlaces), una sola sección con `aria-current`, un único `h1` por vista, foco inicial en el título del hilo, y **sin desborde horizontal** a 390 px.

---

## 6. Evidencia visual

Harness: `/__review` (plugin dev-only, `apply: serve`), router real con fixtures visuales. Servidor: `vite --port 4174`, detenido al terminar.

| Captura | Viewport | Qué prueba |
| --- | --- | --- |
| `evidence/chat-phase1/salas-390.png` | 390×844 | Lista de salas, 3 tabs visibles, sin recortes |
| `evidence/chat-phase1/sala-390.png` | 390×844 | Hilo a pantalla completa, header con volver, agrupación, día, composer con safe-area |
| `evidence/chat-phase1/solicitudes-390.png` | 390×844 | Filtro segmentado (no tabs), filas y acciones |
| `evidence/chat-phase1/salas-390-loading.png` | 390×844 | Skeletons con `aria-busy` |
| `evidence/chat-phase1/salas-390-empty.png` | 390×844 | Vacío honesto |
| `evidence/chat-phase1/salas-390-error.png` | 390×844 | Error + Reintentar |
| `evidence/chat-phase1/salas-1280.png` | 1280×900 | Maestro/detalle con placeholder de desktop |
| `evidence/chat-phase1/sala-1280.png` | 1280×900 | Dos paneles, fila activa destacada, hilo alineado al composer |
| `evidence/chat-phase1/privados-1280.png` | 1280×900 | Bandeja privada con badge de no leídos |
| `evidence/chat-phase1/privado-1280.png` | 1280×900 | Hilo privado con recibos |
| `evidence/chat-phase1/sala-390-dark.png` | 390×844 | Tema oscuro sobre los mismos tokens |

Reproducible con: `node evidence/chat-phase1/capture.mjs http://localhost:4174` (requiere el dev server y Chrome).

**Hallazgo del entorno, documentado para futuras capturas:** `chrome --headless --window-size=390,844 --screenshot` en Windows produce un viewport CSS de **500 px** recortado a 390. Las capturas de este paquete usan `Emulation.setDeviceMetricsOverride` por CDP, que sí fija 390×844 reales. Las primeras pruebas con `--window-size` parecían «tabs recortados»; era el método de captura, no el layout.

---

## 7. Comportamiento responsive y de teclado

- **Móvil (<768 px):** la lista ocupa el ancho completo y la página hace scroll normal bajo el chrome de la app. Al abrir un hilo, el panel pasa a `fixed inset-0`; la app ya oculta el header móvil y la nav inferior en esa ruta (`inThread`), y el composer respeta `env(safe-area-inset-bottom)`.
- **Desktop (≥768 px):** frame centrado `max-w-6xl`, alto `calc(100dvh - 4rem)` (el header global mide 4rem), sidebar fija de 360 px con borde y panel derecho flexible. El documento no hace scroll; sólo el panel del hilo.
- **Teclado:** al abrir un hilo el foco va al `h1` (verificado). El botón «Volver» es móvil-only (en desktop la lista sigue visible) y conserva `aria-label`. Tabs y filas son enlaces en orden de DOM; el foco visible viene de `:focus-visible` global. El composer mantiene `label` «Mensaje» y botón «Enviar» con nombre accesible.
- **Movimiento:** no se introdujo `framer-motion` ni transiciones JS; sólo `transition-colors`/`transition-opacity`, neutralizadas por la regla global de `prefers-reduced-motion`.

---

## 8. Bloqueadores que siguen abiertos (sin cambios en esta fase)

1. **Todos los puertos de chat están `available: false`.** En producción las listas muestran «Muy pronto disponible» y el envío está deshabilitado; es el comportamiento correcto, no un fallo del shell.
2. **Presencia, typing, participantes, rol/disponibilidad, edad, reactions y media** no existen en el contrato; por eso no hay UI, ni siquiera deshabilitada.
3. **Reacciones / swipe-to-reply / long-press / menú de mensaje / emoji / stickers / lightbox** quedan para fases posteriores (FASE 2–3) y no se simularon.
4. **Auto-scroll y “saltar al final”** no se añadieron: implican comportamiento (no sólo layout) y conviene decidirlos con mensajes largos reales.
5. **La evidencia es de harness**, no de dispositivo físico; `dvh` y teclado virtual móvil siguen sin certificar en hardware real.
6. **El lint con prettier está rojo en todo el repo** (incluidos archivos intactos). Si se quiere un gate de formato, hay que decidirlo y aplicarlo en una pasada aparte; no se reformateó código ajeno.

---

## 9. Siguiente paso sugerido (no ejecutado)

Revisión visual del owner sobre `evidence/chat-phase1/` y decisión sobre los puntos de §8.4–8.6. Después, FASE 2 (comportamiento: reply por gesto, acciones por mensaje) sólo si el contrato de mensajes ya cubre lo que la UI necesita.

**`V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE1_READY`**
