# V2_CHAT_MAGIC_TO_V2_CAPABILITY_MATRIX_R1

**Modo:** `READ_ONLY / AUDIT_ONLY / NO_IMPLEMENTATION`
**Par de:** `V2_CHAT_MAGIC_TO_V2_CAPABILITY_VERIFICATION_R1.md`
**Regla de clasificación:** una capacidad funcionando en el store/mock de Magic **no** significa que exista en V2. La clase se asigna por lo que V2 puede sostener **hoy**, no por lo que el prototipo muestra.

## Leyenda

| Clase | Significado |
|---|---|
| `READY_TO_INTEGRATE` | V2 tiene contrato + operación + componente; solo falta el acabado visual. |
| `FRONTEND_ADAPTATION_ONLY` | Se resuelve con UI y estado local. No toca contrato, puertos ni backend. |
| `CONTRACT_GAP` | Falta campo, operación o evento en `2.0.0-design.2`. Requiere cambio de contrato (ingeniería). |
| `BACKEND_GAP` | El contrato puede expresarlo pero no hay puerto/adapter/sustrato certificado. |
| `PRIVACY_AUTHORITY_GAP` | Magic resuelve privacidad en el cliente. V2 exige autoridad de servidor. No se puede portar tal cual. |
| `OWNER_DECISION` | No es un problema técnico: falta una decisión de producto. |
| `MOCK_ONLY_IN_MAGIC` | Solo existe como simulación en el prototipo. No es una capacidad. |

**Total: 67 filas.**

---

## A. Estructura, navegación y estados (19)

| ID | Capacidad | Magic (evidencia) | Clase | V2 hoy | Cambio requerido | Owner |
|---|---|---|---|---|---|---|
| C-01 | Lista de salas | `RoomList.tsx`; nombre, descripción, último mensaje, hora | `READY_TO_INTEGRATE` | `rooms.list` + `salas/index.tsx` (lista plana) | Solo estilo. El preview de último mensaje depende de C-09-style gap en `RoomVM` | — |
| C-02 | "Activa ahora" por sala | `RoomList.tsx:16`, `RoomThread.tsx:25-26` | `PRIVACY_AUTHORITY_GAP` | Sin agregado de actividad; presencia fail-closed | Prohibido derivar actividad de `presence` de terceros. Requiere op de actividad de sala, si existe | D1 |
| C-03 | Icono de sala | `RoomIcon.tsx`, ids de fixture | `FRONTEND_ADAPTATION_ONLY` | `RoomVM` sin `icon` | Mapa id→icono contra salas reales | — |
| C-04 | Bandeja de privados | `ConversationList.tsx` | `READY_TO_INTEGRATE` | `ConversationVM` + `privados/index.tsx` | Estilo; avatar vía C-30 | — |
| C-05 | Filtros Todos/No leídos/Favoritos | `ConversationList.tsx:24-28` | `CONTRACT_GAP` | `unreadCount` sí; `favorite` no | Añadir `favorite` + ops, o quitar el filtro | D6 |
| C-06 | Marca de favorito | `ConversationList.tsx:64` | `CONTRACT_GAP` | No existe | Igual que C-05 | D6 |
| C-07 | Solicitudes recibidas/enviadas | `RequestsList.tsx:25-34` | `READY_TO_INTEGRATE` | `requests.list` + `SegmentedTabs` en `solicitudes.tsx` | Estilo | — |
| C-08 | "Vence en N días" | `RequestsList.tsx:77-79` | `READY_TO_INTEGRATE` | `PrivateRequestVM.expiresAt` | Derivar días en UI | — |
| C-09 | Origen de la solicitud | `RequestsList.tsx:103`; `PrivateRequest.origin` | `CONTRACT_GAP` | No existe en `PrivateRequestVM` | Campo `origin` o `sourceRef` | — |
| C-10 | Reenviar solicitud | `RequestsList.tsx:140-144` | `CONTRACT_GAP` | Sin operación de reenvío | Op nueva + política de reintento | — |
| C-11 | Aceptar/Rechazar/Cancelar | `RequestsList.tsx:118-139` | `READY_TO_INTEGRATE` | `canAccept/canReject/canCancel` + `RequestActions` | Estilo | — |
| C-12 | Badges de chat en nav | `AppShell.tsx:27-29` | `FRONTEND_ADAPTATION_ONLY` | Se deriva de listas; hoy fail-closed | Calcular desde `privateChat.list` + `requests.list`; mostrar 0 si no certificado | — |
| C-13 | Estados vacíos por sección | `ConversationList.tsx:30-36`, `RequestsList.tsx:36-41` | `FRONTEND_ADAPTATION_ONLY` | `StatePanel` con `kind="empty"` | Copy propio | — |
| C-14 | Loading / error / skeleton | `usePageData.ts`, `Chat.tsx:38-42` | `FRONTEND_ADAPTATION_ONLY` | `ResourceView` + `StatePanel` | Portar paneles, **no** el interruptor de prototipo | — |
| C-15 | Estado offline | `ChatNotice` + fallos simulados | `OWNER_DECISION` | Sin estado de red en chat | Definir si hay estado de producto o basta el error de envío | D7 |
| C-16 | Multi-panel de escritorio | `pages/Chat.tsx:77-103` | `FRONTEND_ADAPTATION_ONLY` | Rutas índice/hilo separadas | Reestructurar outlet de chat (toca rutas de `approved/`) | — |
| C-17 | Hilo a pantalla completa (móvil) | `Chat.tsx:96` | `FRONTEND_ADAPTATION_ONLY` | Nav y cabecera ya se ocultan; contenedor no fijo | Fijar el contenedor del hilo | — |
| C-18 | Safe-area | `index.css:122-127`; `pb-safe`/`pt-safe` | `FRONTEND_ADAPTATION_ONLY` | `Composer` ya usa `pb-safe`; `ThreadHeader` `pt-safe` | Reutilizar utilidades existentes | — |
| C-19 | Placeholder de selección | `ChatPlaceholder` | `FRONTEND_ADAPTATION_ONLY` | No existe | Panel de "elige sala/conversación" | — |

## B. Hilo de sala (10)

| ID | Capacidad | Magic (evidencia) | Clase | V2 hoy | Cambio requerido | Owner |
|---|---|---|---|---|---|---|
| C-20 | Cabecera de sala | `RoomThread.tsx:36-40` | `FRONTEND_ADAPTATION_ONLY` | `ThreadHeader title="Sala"` literal | Pasar `RoomVM.title` real | D10 |
| C-21 | Normas de sala | `RoomThread.tsx` (aviso + modal) | `CONTRACT_GAP` | `RoomVM` sin `rules`; `ProductRules` sin normas de sala | `rules: string[]` en `RoomVM` o en reglas | — |
| C-22 | Participantes | `ParticipantsList.tsx`, `ThreadInfoPanel.tsx:30-34` | `CONTRACT_GAP` | Sin op de participantes; stream de presencia fail-closed | Op de participantes con autorización propia. **No** poblarla con presencia | D1 |
| C-23 | Mensaje moderado | `MessageBubble` (`moderated`), `rooms.ts:32` | `CONTRACT_GAP` | `MessageVM` sin `moderated` | `displayState` o `isModerated` | — |
| C-24 | Agrupación de mensajes | `MessageList.tsx` (`breaksBefore`) | `FRONTEND_ADAPTATION_ONLY` | Sin agrupación | Derivar por autor/día | — |
| C-25 | Separadores de día | `MessageList.tsx` | `FRONTEND_ADAPTATION_ONLY` | No existe (sin `day` en VM) | Derivar de `createdAt` | — |
| C-26 | Saltar al final | `MessageList.tsx` (umbral 360 px) | `FRONTEND_ADAPTATION_ONLY` | No existe | Añadir scroller con botón | — |
| C-27 | Indicador de escritura | Magic lo dispara su respondedor falso | `CONTRACT_GAP` | `Stream` sin evento de typing | Evento nuevo + op. Requiere certificación de realtime | — |
| C-28 | Color de nombre por autor | `utils/chatIdentity.ts:nameColor` | `FRONTEND_ADAPTATION_ONLY` | Nombre plano | Derivación estable, revisada contra paleta canónica | — |
| C-29 | Burbuja propia/ajena | `MessageBubble.tsx` | `FRONTEND_ADAPTATION_ONLY` | `ChatParts.tsx:46` ya diferencia | Afinar radios y contraste | — |

## C. Identidad y avatares (9)

| ID | Capacidad | Magic (evidencia) | Clase | V2 hoy | Cambio requerido | Owner |
|---|---|---|---|---|---|---|
| C-30 | Avatar de persona | `ChatAvatar.tsx` (`<img src=avatar>`) | `PRIVACY_AUTHORITY_GAP` | `PhotoPresentation` + handle opaco | Consumir `PhotoPresentation`; nunca una URL de persona | — |
| C-31 | Desenfoque por `photoShared` | `ChatAvatar.tsx:20,41` | `PRIVACY_AUTHORITY_GAP` | `BlurredAvatar` + `photo.readBlurred` | Portar solo el tratamiento visual. Prohibido `filter: blur()` sobre original | — |
| C-32 | Badge de rol | `IdentityBadges.tsx`; `types/chat.ts:3` | `OWNER_DECISION` | No existe en `ProfileVM`/`AuthorVM` | Definir dato, dueño y visibilidad antes de cualquier UI | D1 |
| C-33 | Badge de disponibilidad | `IdentityBadges.tsx`; `types/chat.ts:4` | `OWNER_DECISION` | No existe | Igual que C-32 | D1 |
| C-34 | Punto de presencia | `ChatAvatar.tsx`; `utils/presence.ts` | `FRONTEND_ADAPTATION_ONLY` | Enum existe; `Avatar` pinta punto para online/recent; stream cerrado | Renderizar `unknown` honesto | — |
| C-35 | Etiqueta "En línea / Visto…" | `utils/presence.ts:3-15` | `CONTRACT_GAP` | Sin `lastActive` | Campo nuevo o eliminar la etiqueta | — |
| C-36 | Edad junto al nombre | `PrivateThread.tsx:41`; `ThreadInfoPanel.tsx:49`; `RequestsList.tsx:99`; `RequestPrivateModal.tsx:150` | `OWNER_DECISION` | `ProfileVM` sin `age` | **NEEDS_ADJUSTMENT**: el chat no puede depender de edad numérica | D8 |
| C-37 | Ver perfil | `PrivateThread.tsx`, `ParticipantsList.tsx` | `READY_TO_INTEGRATE` | `canOpenProfile`; `PersonRow` navega | Enlazar desde cabecera | — |
| C-38 | Invitar a privado desde sala | `ParticipantsList.tsx:35-42` | `FRONTEND_ADAPTATION_ONLY` | `AuthorVM.canRequestPrivateChat` (por mensaje, no por directorio) | Depende de C-22 para poblar la lista | — |

## D. Mensaje y acciones (12)

| ID | Capacidad | Magic (evidencia) | Clase | V2 hoy | Cambio requerido | Owner |
|---|---|---|---|---|---|---|
| C-39 | Responder (botón/menú) | `MessageBubble.tsx`, `MessageActions.tsx` | `READY_TO_INTEGRATE` | `replyToMessageId` + `reply` + `Composer` reply strip | Estilo | — |
| C-40 | Swipe para responder | `MessageBubble.tsx:14` (`SWIPE=56`), `:264` | `FRONTEND_ADAPTATION_ONLY` | No existe | Gesto con `dragDirectionLock`; umbral a armonizar (52 vs 56) | D9 |
| C-41 | Reacciones | `MessageActions.tsx:9`; `useChatStore.ts:106`; `types/social.ts` | `CONTRACT_GAP` | Sin campo, sin op, sin entrada en manifiesto. `ProductRules.reactions` es solo catálogo | Campo `reactions` + op react/unreact + certificación | D2 |
| C-42 | Menú de acciones (bottom sheet) | `MessageActions.tsx` | `FRONTEND_ADAPTATION_ONLY` | No existe | Reutilizar `Modal` V2 con `inert` y retorno de foco | — |
| C-43 | Copiar mensaje | `MessageList.tsx` (clipboard + toast) | `FRONTEND_ADAPTATION_ONLY` | No existe | Acción local | — |
| C-44 | Eliminar para todos | `MessageActions.tsx:102` | `CONTRACT_GAP` | `canRemove` existe; **no hay op de borrado** | Op `messages.remove` | — |
| C-45 | Reportar mensaje | `MessageActions.tsx:115` | `READY_TO_INTEGRATE` | `safety.report` + `ReportAction` en la burbuja | Reusar | — |
| C-46 | Bloquear autor | `MessageActions.tsx:116` | `READY_TO_INTEGRATE` | `safety.block` | Reusar | — |
| C-47 | Estado de envío y reintento | `MessageBubble` (`failed`, retry) | `FRONTEND_ADAPTATION_ONLY` | Fallo se muestra en composer con ids estables | Reintento por mensaje requiere cola local acotada | — |
| C-48 | Recibos enviado/entregado/leído | `MessageBubble` (solo último propio) | `FRONTEND_ADAPTATION_ONLY` | `receipt` + `MessageReceipts` cableado | Estilo y regla "solo el último propio" | — |
| C-49 | Mensaje eliminado | `MessageBubble` (`deleted`) | `CONTRACT_GAP` | Sin campo | `displayState` o `isDeleted` | — |
| C-50 | Timestamps por mensaje | `MessageList.tsx`; `messageSummary` | `FRONTEND_ADAPTATION_ONLY` | `createdAt: UTC` | Formato y zona | — |

## E. Media y contenido enriquecido (7)

| ID | Capacidad | Magic (evidencia) | Clase | V2 hoy | Cambio requerido | Owner |
|---|---|---|---|---|---|---|
| C-51 | Imagen en mensaje | `MessageBubble` (ratio, progreso, fallo) | `BACKEND_GAP` | `MediaPresentation` de lectura; `MessageBubble` → "Imagen no disponible" (`ChatParts.tsx:49`) | Puertos de media de chat (subida + lectura autorizada) | D3 |
| C-52 | Proporción de imagen | `Message.imageRatio` (`landscape/square/portrait`) | `CONTRACT_GAP` | Sin `aspectRatio` | Añadir al `MediaPresentation` | D3 |
| C-53 | Subida con preview/progreso/error | `useMediaUpload.ts:58-79` (contador + object URL) | `BACKEND_GAP` | Sin puertos | Flujo real: begin → upload → operation → activate | D3 |
| C-54 | Lightbox | `ImageLightbox.tsx` | `FRONTEND_ADAPTATION_ONLY` | No existe | Primitivo portable; inoperante hasta C-51 | D3 |
| C-55 | Emojis | `EmojiPanel.tsx:7-10` (48) | `FRONTEND_ADAPTATION_ONLY` | No existe | Inserta texto en `content` | — |
| C-56 | Stickers Chactivo | `data/stickers.ts` (47); `Message.stickerId` | `OWNER_DECISION` | Sin representación contractual | Si entra: contrato propio. Enviarlo como `content` sería falsear el dato | D4 |
| C-57 | Compartir contacto | `ChatComposer.tsx:37-38,228-264` | `OWNER_DECISION` | Sin campo, sin categoría de reporte, sin retención | No implementar sin contrato, moderación, consentimiento y borrado | D5 |

## F. Compositor y entrada (4)

| ID | Capacidad | Magic (evidencia) | Clase | V2 hoy | Cambio requerido | Owner |
|---|---|---|---|---|---|---|
| C-58 | Composer base | `ChatComposer.tsx` | `READY_TO_INTEGRATE` | `Composer` con draft, ids estables, reply, `pb-safe` | Estilo; V2 ya supera a Magic en identidad de payload | — |
| C-59 | Enter solo en puntero fino | `ChatComposer.tsx:74,193` | `FRONTEND_ADAPTATION_ONLY` | `Enter` no implementado | `matchMedia('(pointer: fine)')` + `enterKeyHint` | — |
| C-60 | Composer bloqueado / contraparte eliminada | `PrivateThread.tsx` (estados bloqueado/eliminado) | `CONTRACT_GAP` | `ConversationVM.canSend` sí; contraparte eliminada no modelada | `counterpartyDeleted` o `displayState` | — |
| C-61 | Límite de caracteres | `maxLength={1000}` hardcodeado | `CONTRACT_GAP` | `ProductRules` sin máximo de mensaje | Regla nueva; nunca hardcodear | — |

## G. Comportamientos que solo son mock (6)

| ID | Comportamiento | Magic (evidencia) | Clase | V2 hoy | Cambio requerido | Owner |
|---|---|---|---|---|---|---|
| C-62 | Entrega/lectura por temporizador | `useChatStore.ts:45-48` (450/1200/2200 ms) | `MOCK_ONLY_IN_MAGIC` | `receipt` real depende de backend | Nada. Se descarta el temporizador | — |
| C-63 | Respuestas automáticas | `useChatStore.ts:51` | `MOCK_ONLY_IN_MAGIC` | — | Nada. Nunca portar | — |
| C-64 | Progreso de subida simulado | `useMediaUpload.ts:64-78` | `MOCK_ONLY_IN_MAGIC` | — | Nada. Reemplazado por C-53 | — |
| C-65 | Autoridad de identidad mock | `data/chatIdentity.ts` | `MOCK_ONLY_IN_MAGIC` | — | Nada. Ver C-32/C-33 | — |
| C-66 | Favoritos y no leídos locales | `useChatStore`, `data/inbox.ts` | `MOCK_ONLY_IN_MAGIC` | `unreadCount` real en VM | Nada. Ver C-05/C-06 | — |
| C-67 | Acciones de seguridad simuladas | `utils/simulate.ts` + `simulateRequest(600)` | `MOCK_ONLY_IN_MAGIC` | Ops reales existen | Nada. Reusar `safety.*` | — |

---

## Resumen por área

| Área | Filas | Listas para integrar | Adaptación | Contrato | Backend | Privacidad | Owner | Mock |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A. Estructura | 19 | 5 | 8 | 4 | 0 | 1 | 1 | 0 |
| B. Hilo de sala | 10 | 0 | 6 | 4 | 0 | 0 | 0 | 0 |
| C. Identidad | 9 | 1 | 2 | 1 | 0 | 2 | 3 | 0 |
| D. Mensaje | 12 | 3 | 6 | 3 | 0 | 0 | 0 | 0 |
| E. Media | 7 | 0 | 2 | 1 | 2 | 0 | 2 | 0 |
| F. Compositor | 4 | 1 | 1 | 2 | 0 | 0 | 0 | 0 |
| G. Mock | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 6 |
| **Total** | **67** | **10** | **25** | **15** | **2** | **3** | **6** | **6** |

> Nota de conteo: la fila C-54 se clasifica `FRONTEND_ADAPTATION_ONLY` porque el primitivo es portable, aunque su función queda bloqueada por C-51. La columna "Backend" cuenta solo `BACKEND_GAP`.
