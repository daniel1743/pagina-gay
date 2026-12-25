# V2_CHAT_MAGIC_COMPONENT_PORT_MAP_R2

**Modo:** `FRONTEND_PREP_ONLY / NO_BACKEND / NO_SQL / NO_PRODUCTION`
**Par de:** `V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PREP_R2.md`
**Referencia Magic:** `%TEMP%\magic-chat-r2-audit` (eliminado al cerrar).
**Destino:** `v2-integration/approved/src/…`

Notación de clase: `PORT_DIRECT` · `ADAPT` · `WAIT_BACKEND` · `DROP` · `OWNER_DECISION`.

---

## 1. Mapa de archivos

| Magic | V2 actual | V2 destino propuesto | Clase |
|---|---|---|---|
| `pages/Chat.tsx` | `routes/_app/chat/*` (4 rutas) | `routes/_app/chat/route.tsx` + outlet con panel | `ADAPT` |
| `components/chat/RoomList.tsx` | `routes/_app/chat/salas/index.tsx` | `components/v2/chat/RoomRow.tsx` | `ADAPT` |
| `components/chat/RoomIcon.tsx` | — (V2 usa `HashIcon`) | `components/v2/chat/RoomIcon.tsx` | `ADAPT` |
| `components/chat/ConversationList.tsx` | `routes/_app/chat/privados/index.tsx` | `components/v2/chat/ConversationRow.tsx` | `ADAPT` |
| `components/chat/RequestsList.tsx` | `routes/_app/chat/solicitudes.tsx` | `components/v2/chat/RequestCard.tsx` | `ADAPT` |
| `components/chat/RoomThread.tsx` | `routes/_app/chat/salas/$threadId.tsx` | misma ruta + `ChatThread` | `ADAPT` |
| `components/chat/PrivateThread.tsx` | `routes/_app/chat/privados/$threadId.tsx` | misma ruta + `ChatThread` | `ADAPT` |
| headers inline en ambos threads | `ChatParts.ThreadHeader` | `ChatParts.ThreadHeader` ampliado | `ADAPT` |
| `components/chat/MessageBubble.tsx` | `ChatParts.MessageBubble` (15 líneas) | `components/v2/chat/MessageBubble.tsx` | `ADAPT` |
| `components/chat/MessageList.tsx` (`breaksBefore`) | — | `components/v2/chat/grouping.ts` | `PORT_DIRECT` |
| quote en burbuja + reply strip | `ChatParts.Composer` (strip) | `MessageBubble` + `Composer` | `PORT_DIRECT` |
| drag en `MessageBubble.tsx:252-270` | — | `components/v2/chat/useSwipeReply.ts` | `PORT_DIRECT` |
| `components/chat/ChatComposer.tsx` | `ChatParts.Composer` | `ChatParts.Composer` ampliado | `ADAPT` |
| `components/chat/EmojiPanel.tsx` | — | `components/v2/chat/EmojiPanel.tsx` | `PORT_DIRECT` |
| `components/chat/Sticker.tsx` + `data/stickers.ts` | — | `components/v2/chat/Sticker.tsx` | `OWNER_DECISION` |
| `components/chat/MessageActions.tsx` | `SafetyActions.ReportAction` | `components/v2/chat/MessageActions.tsx` | `ADAPT` |
| `components/safety/ReportWizard.tsx` | `SafetyActions` | reusar `SafetyActions` | `ADAPT` |
| `components/safety/BlockDialogs.tsx` | `SafetyActions` | reusar `SafetyActions` | `ADAPT` |
| `components/chat/ParticipantsList.tsx` + `ThreadInfoPanel.tsx` | — | `components/v2/chat/ParticipantsDrawer.tsx` | `WAIT_BACKEND` |
| `components/chat/ChatNotice.tsx` | `layout/FormAlert` (parcial) | `components/v2/chat/ChatNotice.tsx` | `PORT_DIRECT` |
| `components/chat/ImageLightbox.tsx` | — | `components/v2/ui/Lightbox.tsx` | `WAIT_BACKEND` |
| `components/ui/StatePanel` + `Skeleton` | `ResourceView` + `StatePanel` | sin cambios | `ADAPT` |
| `components/layout/AppShell.tsx` | `components/v2/layout/AppShell.tsx` | ampliar `inThread` | `ADAPT` |

---

## 2. Fichas por pieza

### 2.1 Salas — `ADAPT`

**Magic:** `RoomList.tsx` — fila con icono, nombre, hora, preview del último mensaje y autor.
**V2 hoy:** `salas/index.tsx` pinta `HashIcon` + título + descripción.
**Conservar:** altura de fila, separador, truncado, `focus-visible:ring-inset`, estado activo.
**Descartar:** punto "activa ahora" (`RoomList.tsx:30`), preview del último mensaje, hora.
**Contrato:** `RoomVM { id, title, description, canRead, canSend }` — sin último mensaje ni icono.
**Destino:** `RoomRow` con props `{ room: RoomVM }`; icono resuelto por un mapa local id→icono revisado contra la paleta canónica.

### 2.2 Privados — `ADAPT`

**Magic:** `ConversationList.tsx` — avatar, nombre, preview con prefijo "Tú:", hora, badge, "Visto", filtros.
**V2 hoy:** `privados/index.tsx` con `PhotoAvatar`, nombre, `lastMessage?.content`, badge `bg-accent`.
**Conservar:** fila, badge, prefijo "Tú:", estados vacíos por filtro/lista.
**Descartar:** filtros Todos/No leídos/Favoritos, estrella, punto de presencia condicionado a `blocked`, "Visto" derivado de `status` (V2 usa `receipt`).
**Contrato:** `ConversationVM` cubre nombre, `lastMessage`, `unreadCount`. Falta `favorite`.
**Destino:** `ConversationRow` con `{ conversation: ConversationVM }`.

### 2.3 Solicitudes — `ADAPT`

**Magic:** `RequestsList.tsx` — segmented recibidas/enviadas, badge "Vence en N días", acciones por estado, menú de reporte/bloqueo.
**V2 hoy:** `solicitudes.tsx` con `SegmentedTabs`, `PersonRow`, `Badge`, `RequestActions`.
**Conservar:** segmented, badge de expiración (derivado de `expiresAt`), acciones aceptar/rechazar/cancelar, estado vacío.
**Descartar:** `origin`, reenvío, menú de reporte por solicitud (no hay target propio), `Nombre, edad`.
**Contrato:** `PrivateRequestVM` cubre `status`, `direction`, `expiresAt`, `canAccept/canReject/canCancel`, `conversationId`.
**Destino:** `RequestCard` con `{ request: PrivateRequestVM }`.

### 2.4 Room thread — `ADAPT`

**Magic:** `RoomThread.tsx` — cabecera con icono y "Activa ahora", aviso de normas plegable, modal de normas, drawer de personas, estado vacío, composer.
**V2 hoy:** `salas/$threadId.tsx` con `ThreadHeader title="Sala"`, `PresenceControls`, lista con `space-y-2`, `Composer`.
**Conservar:** disposición `header / notice / scroller / composer`, estado vacío, aviso plegable (si hay dato).
**Descartar:** `replier` y "Activa ahora" (`RoomThread.tsx:25-26,40`), `PresenceControls` en el hilo (decisión de producto aparte), aviso de normas sin `rules`.
**Contrato:** `RoomVM` sin `rules` ni participantes.
**Destino:** misma ruta; `ChatThread` compartido con privados.

### 2.5 Private thread — `ADAPT`

**Magic:** `PrivateThread.tsx` — intro con avatar 88, `nombre, edad`, badges, ciudad, "Ver perfil", hint de foto; cabecera con presencia; menú de conversación; estados bloqueado/eliminado.
**V2 hoy:** `privados/$threadId.tsx` con `ThreadHeader` (nombre de contraparte), `MessageReceipts`, `Composer`.
**Conservar:** intro como `header` del scroller, cabecera con avatar+nombre, estados de composer, "Ver perfil".
**Descartar:** edad (`:41`), badges (`:43`), hint de `photoShared` (`:48`), favorito (`:72`), toggle de presencia.
**Contrato:** `ConversationVM.canSend` cubre bloqueo; `counterpartyDeleted` no existe.
**Destino:** misma ruta; intro reutilizable.

### 2.6 Headers — `ADAPT`

**Magic:** header de 56 px, `pt-safe`, back de 44 px solo en móvil, título + subtítulo, menú a la derecha, y en escritorio el back desaparece.
**V2 hoy:** `ThreadHeader { title, back }` — sin subtítulo, sin acciones, back siempre visible.
**Conservar:** 56 px, `pt-safe`, `md:top-16`, truncado.
**Añadir:** `subtitle?`, `actions?`, back solo `md:hidden` si hay panel de lista.
**Destino:** ampliar `ChatParts.ThreadHeader`.

### 2.7 Message bubble — `ADAPT`

**Magic:** `MessageBubble.tsx` (339 líneas) — radios por grupo, superficie propia/ajena, nombre + badges al inicio del grupo, hora dentro (sala), meta debajo (privado), quote, imagen, contacto, sticker, reacciones, estados moderado/eliminado/fallido, acciones en hover, long-press, swipe.
**V2 hoy:** `ChatParts.MessageBubble` — 15 líneas: nombre, quote, `Imagen no disponible`, contenido, recibo, reportar, responder.
**Conservar:** lógica de radios (`:109-111`), `groupStart/groupEnd`, quote (`:135-149`), hover actions solo `md` (`:291-300`), long-press 420 ms (`:15`), `aria-pressed` en reacciones cuando existan.
**Descartar:** `framer-motion` (`:2`), `nameColor` hasta decisión de paleta, reacciones, imagen, contacto, sticker, moderado/eliminado, `absolute` time overlays que dependen de media.
**Contrato:** `MessageVM` no tiene `moderated`, `deleted`, `reactions`, `stickerId`, `contact`, `imageRatio`.
**Destino:** `components/v2/chat/MessageBubble.tsx` con props `{ m, receivedId, grouped, onReply, onActions }`.

### 2.8 Grouping — `PORT_DIRECT`

**Magic:** `MessageList.tsx:60-64` — `breaksBefore(i)` corta por día, autor y moderación.
**V2:** no existe.
**Portar:** función pura `groupMessages(items: MessageVM[]): Array<{ message, groupStart, groupEnd, dayLabel }>`.
**Nota:** `MessageVM` no tiene `day`; el corte por día se deriva de `createdAt`. La moderación no existe todavía, así que hoy solo corta por autor y día.
**Test:** casos con 1 mensaje, autor alternado, mismo autor en días distintos, lista vacía.

### 2.9 Reply preview — `PORT_DIRECT`

**Magic:** quote en burbuja (`MessageBubble.tsx:135-149`) + tira en compositor (`ChatComposer.tsx:79-93`).
**V2:** `MessageVM.reply { messageId, authorName, preview, unavailable }` y `Composer` ya tiene tira.
**Portar:** estilo del quote, `unavailable` con copy "Mensaje no disponible", miniatura **no** (no hay media).
**A11y:** el quote es contenido, no un botón; no debe robar foco.

### 2.10 Swipe-to-reply — `PORT_DIRECT`

**Magic:** `motion.div drag="x"`, `dragConstraints {left:0,right:0}`, `dragElastic {left:0,right:0.55}`, `SWIPE = 56`, hint con opacity/scale por motion value.
**Portar sin framer-motion:** pointer events + `transform: translateX()` + transición CSS.
**Reglas:**
- `touch-action: pan-y` para no bloquear el scroll vertical.
- Cancelar si `|dy| > 40` antes de `|dx| > 12`.
- Umbral 52 px (fase 3) o 56 px (Magic) — D9.
- `prefers-reduced-motion`: sin desplazamiento animado, solo el gesto.
- No activar en mensajes no interactivos (moderado/eliminado/fallido).
- No interferir con selección de texto en `md` (`user-select`).
**A11y:** el gesto es un atajo; **responder siempre debe existir como botón visible o en el menú**.

### 2.11 Composer — `ADAPT`

**Magic:** `ChatComposer.tsx` — reply strip, bloque de media, campo `rounded-[22px]` con emoji, imagen y send; Enter en puntero fino; `enterKeyHint`; `maxLength 1000`; panel de emoji debajo.
**V2 hoy:** `ChatParts.Composer` — `form`, reply strip, error honesto, textarea, botón send, `pb-safe`, ids estables y draft en fallo.
**Conservar de Magic:** geometría del campo, botón emoji a la izquierda, send a la derecha, autoajuste a 120 px, `enterKeyHint="send"`.
**Conservar de V2 (no negociable):** `clientId`, `clientMutationId`, `key = JSON.stringify([content, replyToMessageId])`, `onCancelReply` al éxito, error `BACKEND_NOT_READY` con copy existente.
**Descartar:** `+` de contacto, botón de imagen, `maxLength={1000}` hardcodeado (va a reglas), `onSticker`.
**Contrato:** `MessageInput` ya acepta `content`, `mediaObjectId`, `replyToMessageId`.

### 2.12 Emoji — `PORT_DIRECT`

**Magic:** `EmojiPanel.tsx` — 48 emojis en grid, inserción en la posición del caret.
**Portar:** lista, grid, `aria-label="Insertar {emoji}"`, inserción con `selectionStart/End`.
**Requiere:** `ref` al textarea de V2 (hoy no lo expone). Es un cambio local del componente, no de contrato.
**A11y:** el panel no debe robar foco; el toggle lleva `aria-pressed` y cambia a icono de teclado.

### 2.13 Stickers — `OWNER_DECISION`

**Magic:** `Sticker.tsx` (arte die-cut con `TONES`, `tilt`) + `data/stickers.ts` (47).
**Bloqueo:** `MessageVM` no tiene `stickerId`; enviarlo como `content` falsearía el dato y rompería moderación/búsqueda.
**Si D4 = sí:** contrato propio antes de cualquier envío.
**Si D4 = no:** no se construye nada.
**Si D4 = sí pero sin contrato aún:** picker visible, selección no envía, copy "Los stickers aún no se pueden enviar".
**Nota de paleta:** los `TONES` son colores de ilustración, no tokens de UI. No violan "solo blanco y azul" por sí mismos, pero es decisión del owner.

### 2.14 Menus — `ADAPT`

**Magic:** `MessageActions.tsx` — sheet inferior en portal, reacciones rápidas, copiar, eliminar, perfil, más → reportar/bloquear.
**V2:** `Menu` y `Modal` ya existen con `inert` y retorno de foco.
**Conservar:** jerarquía en dos capas, filas con icono, `Esc`, `pb-safe`, separador.
**Descartar:** fila de reacciones (B2), "Eliminar para todos" (sin op), `openProfilePreview` (V2 navega), portal propio.
**Mapeo de acciones:** responder → `onReply`; copiar → `navigator.clipboard`; ver perfil → `canOpenProfile`; reportar → `safety.report`; bloquear → `safety.block` con `canBlock`.

### 2.15 Profile / report / block — `ADAPT`

**Magic:** `ReportWizard` de dos pasos con evidencia y "bloquear también"; `BlockDialog` con cuatro efectos explicados.
**V2:** `SafetyActions` ya expone reportar y bloquear; `safety.report` colapsa tipos en `profile|opin|comment|message`.
**Conservar:** copy de los cuatro efectos del bloqueo, confirmación, caso con id.
**Descartar:** `simulateRequest`, adjuntar captura (sin contrato), "evidencia guardada aunque se borre" (promesa no verificada).
**Nota:** "bloquear también" son dos mutaciones; si la segunda falla, el copy debe decirlo.

### 2.16 Participants panel — `WAIT_BACKEND`

**Magic:** `ParticipantsList.tsx` (avatares, badges, invitar) + `ThreadInfoPanel.tsx` (panel de escritorio de 300 px).
**Bloqueo:** no hay operación de participantes; `presence` no puede poblarla (presencia ≠ participación).
**Preparar ahora:** cajón (`Modal variant="drawer"`), foco, `Esc`, título, estado vacío honesto.
**No preparar:** filas, avatares, botón de invitar habilitado.
**Copy del estado vacío:** "La lista de personas no está disponible todavía."

### 2.17 System notices — `PORT_DIRECT`

**Magic:** `ChatNotice.tsx` — una línea, `role="status"`, detalle expandible, descartar, tono info/warning.
**Portar:** completo.
**Usos:** presencia no disponible, normas (si hay dato), offline (si D7), aviso de fail-closed.
**A11y:** `aria-expanded` en el botón de detalle; el descartar no debe ser el único modo de leer el aviso crítico.

### 2.18 Image shell / lightbox — `WAIT_BACKEND`

**Magic:** `ImageLightbox.tsx` (portal, `Escape`, overlay, safe-area) + burbuja de imagen con tres proporciones, progreso y fallo.
**Bloqueo:** no hay puertos de media de chat; `MediaPresentation` es handle opaco sin resolución ni `aspectRatio`.
**Preparar ahora:** nada visible. El primitivo puede escribirse, pero **no se monta** desde ninguna ruta.
**Regla:** el botón de imagen no existe en el compositor hasta B3.

### 2.19 Empty / loading / error / offline — `ADAPT`

**Magic:** `StatePanel` con `kind`, `SkeletonRow`, `usePageData` (interruptor).
**V2:** `ResourceView` + `StatePanel` ya cubren los tres estados reales.
**Conservar:** copy de los estados vacíos por sección, esqueleto de filas.
**Sustituir:** `usePageData` por `ResourceView`.
**Offline:** pendiente de D7; si se aprueba, `ChatNotice` con `navigator.onLine` y sin prometer reintento automático.

### 2.20 Mobile/desktop shell — `ADAPT`

**Magic:** `pages/Chat.tsx` — `aside` de lista, hilo fijo en móvil, panel de contexto `xl`.
**V2:** cuatro rutas independientes; `AppShell` ya oculta cabecera y nav en hilo.
**Conservar:** anchos `340/380/300`, `hidden md:flex` de la lista cuando hay hilo, scroller propio.
**Descartar:** `role="tablist"` de las pestañas de sección (`pages/Chat.tsx:110-128`).
**Riesgo:** reestructurar rutas afecta `route-coverage.test.tsx:55-60,101-121`.

---

## 3. Propiedad del estado

| Estado | Dónde vive | Nunca |
|---|---|---|
| Mensajes, conversaciones, salas, solicitudes | Puertos / `useOp` | `useState` local o fixture |
| Draft del composer | `useState` en `Composer` | Persistido en store global |
| `clientId` / `clientMutationId` | `Composer` (por payload) | Regenerado en reintento |
| Reply seleccionado | Ruta (`selection` con `scopeRevision`) | Store global |
| Panel abierto / menú / sheet | `useState` local | Contexto global |
| Filtro de bandeja | `useState` local | URL (hasta que exista favoritos) |
| Scroll y "ir al final" | ref + estado local | Contexto |
| Presencia | Stream (fail-closed) | Derivada de participantes |

---

## 4. Contratos de props propuestos

Solo nombres y formas; no son cambios de contrato de dominio.

```ts
// grouping.ts
groupMessages(items: MessageVM[]): Array<{
  message: MessageVM;
  groupStart: boolean;
  groupEnd: boolean;
  dayLabel: string | null;
}>;

// MessageBubble
{ m: MessageVM; receivedId?: string; groupStart: boolean; groupEnd: boolean;
  onReply?: (m: MessageVM) => void; onActions?: (m: MessageVM) => void }

// MessageActions
{ target: MessageVM | null; onClose(): void; onReply(m): void; onCopy(text): void;
  onProfile(id): void; onReport(m): void; onBlock(authorProfileId): void }

// ParticipantsDrawer
{ open: boolean; onClose(): void; roomId: string }
// contenido: solo estado vacío hasta que exista la op

// EmojiPanel
{ onEmoji(e: string): void }
```

---

## 5. Descartes (no portables)

| Archivo | Qué se descarta | Motivo |
|---|---|---|
| `hooks/social/useChatStore.ts` | Timers de entrega/lectura, respondedor, `setInterval` de sala | Dominio falso |
| `data/chatIdentity.ts` | Mapa rol/disponibilidad/`photoShared` | Autoridad mock |
| `components/chat/ChatAvatar.tsx` | `filter: blur()` sobre URL | Fuga de original |
| `hooks/useMediaUpload.ts` | Subida por contador | No hay subida |
| `components/chat/MessageBubble.tsx` | `TypingIndicator`, fila de reacciones, tarjeta de contacto, `ProgressRing` | Sin contrato / sin op |
| `components/chat/PrivateThread.tsx` | `nombre, edad`, badges, hint de foto | `NEEDS_ADJUSTMENT` |
| `components/chat/ChatComposer.tsx` | `contactOpen`, `+`, botón de imagen, `maxLength` fijo | `OWNER_DECISION` / B3 / reglas |

---

## 6. Resumen

- 23 archivos Magic mapeados a 20 destinos V2.
- 5 `PORT_DIRECT`, 12 `ADAPT`, 2 `WAIT_BACKEND`, 1 `OWNER_DECISION`, 7 descartes.
- Todo destino vive en `src/components/v2/chat/` o en rutas existentes; **ningún archivo de contrato**.
- La FASE 1 puede empezar con este mapa sin decisiones adicionales salvo D7 y D9.
