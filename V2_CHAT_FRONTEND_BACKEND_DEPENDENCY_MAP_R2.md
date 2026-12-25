# V2_CHAT_FRONTEND_BACKEND_DEPENDENCY_MAP_R2

**Modo:** `FRONTEND_PREP_ONLY / NO_BACKEND / NO_SQL / NO_PRODUCTION`
**Par de:** `V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PREP_R2.md`
**Contrato de referencia:** `2.0.0-design.2` (`src/contracts/models.ts`, `src/contracts/ports.ts`, `src/contracts/capabilities.json`)

**Valores de `READY?`:** `YES` = el dato y la operación existen hoy · `PARTIAL` = el contrato existe pero falta adopción o un campo · `NO` = bloqueado.

---

## 1. Tabla de superficies (36)

| UI_SURFACE | CURRENT_V2_SOURCE | REQUIRED_FIELD/OP | READY? | BLOCKED_BY |
|---|---|---|---|---|
| Lista de salas | `routes/_app/chat/salas/index.tsx` → `rooms.list` | `RoomVM { id, title, description }` | `YES` | — |
| Preview de último mensaje (sala) | — | `RoomVM.lastMessage` | `NO` | B4 |
| Icono de sala | — (hoy `HashIcon`) | `RoomVM.icon` o mapa local id→icono | `PARTIAL` | — |
| "Activa ahora" en sala | `RoomList.tsx` de Magic; V2 sin equivalente | `RoomVM.activity` (no `presence`) | `NO` | B4 · prohibido usar presencia |
| Bandeja de privados | `routes/_app/chat/privados/index.tsx` → `privateChat.list` | `ConversationVM { counterparty, lastMessage, unreadCount }` | `YES` | — |
| Avatar de persona (bandeja, hilo, solicitud, participantes) | `views.PhotoAvatar` + `PhotoPresentation` | `photo.readBlurred(handle, version)` | `PARTIAL` | B1 (adopción sin atajos) |
| Filtros de bandeja (no leídos / favoritos) | `ConversationVM.unreadCount` | `ConversationVM.favorite` + ops | `NO` (favoritos) | B6 |
| Badge de chat en nav | `AppShell` sin badge de chat | conteo derivado de `privateChat.list` + `requests.list` | `PARTIAL` | fail-closed de las listas |
| Lista de solicitudes | `routes/_app/chat/solicitudes.tsx` → `requests.list` | `PrivateRequestVM { direction, status, expiresAt }` | `YES` | — |
| Expiración de solicitud | `PrivateRequestVM.expiresAt` | derivación local a días | `YES` | — |
| Origen de solicitud | — | `PrivateRequestVM.origin` | `NO` | B6 |
| Reenviar solicitud | — | op `requests.resend` | `NO` | B6 |
| Aceptar / rechazar / cancelar | `RequestActions` + `canAccept/canReject/canCancel` | — | `YES` | certificación de las ops |
| Cabecera de sala | `ChatParts.ThreadHeader title="Sala"` | `RoomVM.title` en el hilo | `PARTIAL` | hoy literal |
| Cabecera de privado | `privateChat.open` → `counterparty.displayName` | — | `YES` | — |
| Subtítulo de presencia | `ProfileVM.presence` | `lastActive` | `NO` | B7 |
| Burbuja de mensaje | `ChatParts.MessageBubble` ← `MessageVM` | `author`, `content`, `isOwn`, `receipt`, `canReport` | `PARTIAL` | B2/B3/B5 para campos nuevos |
| Agrupación y separadores de día | — | `MessageVM.createdAt` | `YES` (derivable) | — |
| Cita de respuesta | `MessageVM.reply { messageId, authorName, preview, unavailable }` | — | `YES` | — |
| Enviar respuesta | `MessageInput.replyToMessageId` | — | `YES` | certificación de `*.send` |
| Swipe para responder | — | — (gesto local) | `YES` | D9 (umbral) |
| Reacciones (ver y enviar) | — | `MessageVM.reactions` + op react/unreact | `NO` | B2 |
| Recibos entregado/leído | `MessageVM.receipt` + `MessageReceipts` | `markDelivered`, `markRead` | `PARTIAL` | certificación de streams |
| Timestamps | `MessageVM.createdAt` (UTC) | formato y zona | `YES` | — |
| Mensaje moderado / eliminado | — | `MessageVM.displayState` | `NO` | B5 |
| Menú de acciones + copiar | `MessageVM` + `SafetyActions` | — | `PARTIAL` | B2/B5 recortan acciones |
| Eliminar mensaje | `MessageVM.canRemove` | op `messages.remove` | `NO` | B5 |
| Reportar / bloquear | `safety.report`, `safety.block`, `canReport`, `canBlock` | — | `YES` | certificación |
| Composer | `ChatParts.Composer` + `MessageInput` | `content`, `clientId`, `clientMutationId` | `YES` | certificación de `*.send` |
| Emoji | — | inserta en `content` | `YES` | — |
| Stickers | — | `MessageVM.stickerId` + op | `NO` | D4 + contrato |
| Imagen en mensaje (ver / enviar / lightbox) | `MediaPresentation` (solo lectura) + `mediaObjectId` (solo entrada) | ops de media de chat + `aspectRatio` | `NO` | B3 |
| Compartir contacto | — | `MessageVM.contact` + categoría de reporte + retención | `NO` | D5 |
| Normas de sala | — | `RoomVM.rules` | `NO` | B4 |
| Participantes / invitar a privado | — | op de participantes | `NO` | B4 |
| Ver perfil | `canOpenProfile`, `canOpenAuthorProfile` | — | `YES` | — |
| Empty / loading / error / offline | `ResourceView`, `StatePanel` | estados reales | `PARTIAL` (offline) | D7 |

---

## 2. Dependencia por entidad de contrato

### 2.1 `MessageVM` (`models.ts:90-96`)

```ts
{ id, clientId, conversationId, roomId, author, content, media,
  createdAt, editedAt, isOwn, canRemove, canReport, reply, receipt }
```

| Superficie | Usa | Falta |
|---|---|---|
| Burbuja | `author`, `content`, `isOwn`, `createdAt` | — |
| Cita | `reply` | miniatura de imagen (B3) |
| Recibos | `receipt` | — |
| Menú | `canRemove`, `canReport` | `reactions`, `displayState` |
| Agrupación | `author`, `createdAt` | — |
| Media | `media` | resolución + `aspectRatio` (B3) |
| Reacciones | — | campo completo (B2) |
| Moderación | — | `displayState` (B5) |
| Sticker | — | `stickerId` (D4) |
| Contacto | — | `contact` (D5) |

**Conclusión:** la burbuja puede construirse hoy con 6 de sus 11 campos. Los otros 5 son exactamente las brechas B2/B3/B5 y las decisiones D4/D5.

### 2.2 `ProfileVM` / `PersonVM` (`models.ts:52-58`)

| Superficie | Usa | Falta |
|---|---|---|
| Fila de solicitud | `displayName`, `photo`, `canBlock`, `canReport` | — |
| Intro de privado | `displayName`, `photo`, `city`, `bio` | edad (prohibida), rol, disponibilidad |
| Panel de contexto | `displayName`, `bio`, `city`, `photo` | fotos compartidas (B3) |
| Presencia | `presence` | `lastActive` (B7) |

### 2.3 `AuthorVM` (`models.ts:45-51`)

| Superficie | Usa | Falta |
|---|---|---|
| Nombre en burbuja | `authorDisplayName` | — |
| Avatar en burbuja | `authorAvatarPresentation` | adopción B1 |
| Abrir perfil | `canOpenAuthorProfile`, `authorProfileId` | — |
| Invitar a privado | `canRequestPrivateChat`, `canStartPrivateChat` | directorio de participantes (B4) |
| Atribución histórica | `attribution` | — |

### 2.4 `replyToMessageId`

| Superficie | Fuente | Estado |
|---|---|---|
| Composer | `MessageInput.replyToMessageId` (`ports.ts:12`) | listo |
| Burbuja | `MessageVM.reply` | listo |
| Selección en ruta | `useState` + `scopeRevision` | listo |
| Higiene cross-hilo | `key={scopeRevision}:{threadId}` | ya implementado |

### 2.5 `mediaObjectId`

| Superficie | Fuente | Estado |
|---|---|---|
| `MessageInput` | `mediaObjectId: ID \| null` (`ports.ts:11`) | el campo existe |
| Botón de imagen | — | **no hay operación de subida** |
| Burbuja | `MediaPresentation` | sin resolución ni proporción |
| Lightbox | — | sin fuente |

**Nota crítica:** que `MessageInput` acepte `mediaObjectId` no significa que exista media. Hoy las dos rutas de chat envían `mediaObjectId: null` de forma explícita.

### 2.6 `PhotoPresentation` (`models.ts:40-44`)

| Superficie | Usa | Estado |
|---|---|---|
| Bandeja | `counterparty.photo` → `PhotoAvatar` | adoptado |
| Burbuja | `author.authorAvatarPresentation` | por adoptar en el nuevo `MessageBubble` |
| Solicitud | `counterparty.photo` | adoptado |
| Intro de privado | `counterparty.photo` | adoptado |
| Participantes | — | bloqueado por B4 |

`kind: 'blurred'` exige `presentationHandle` + `photoVersion`; el original solo con `canOpenOriginal`. **Ninguna superficie puede construir un avatar desde otro campo.**

### 2.7 Puertos de sala

| Op | Estado | Habilita |
|---|---|---|
| `rooms.list` | `available: false` | lista, título del hilo, `canSend` |
| `rooms.listMessages` | `available: false` | burbujas |
| `rooms.send` | `available: false` | composer |
| participantes | **no existe** | panel, invitar |
| reglas | **no existe** | aviso y modal de normas |
| actividad | **no existe** | "activa ahora" |

Sustrato declarado en el manifiesto: `rooms/messages/message_reactions/message_receipts`. `message_reactions` está en el sustrato pero **no** en el contrato.

### 2.8 Puertos de privado

| Op | Estado | Habilita |
|---|---|---|
| `privateChat.list` | `available: false` | bandeja |
| `privateChat.open` | `available: false` | cabecera e intro |
| `privateChat.getMessages` | `available: false` | burbujas |
| `privateChat.send` | `available: false` | composer |
| `privateChat.markDelivered` / `markRead` | `available: false` | recibos |
| favoritos | **no existe** | filtro |
| lectura agregada | **no existe** | badge de bandeja sin recorrer todas |

### 2.9 Reglas de producto (`models.ts:179-181`)

```ts
{ revision, opinBody, commentBody, requestMessageMax, pageLimitMax,
  reactions: string[], reportCategories, rates }
```

| Necesidad del chat | Campo | Estado |
|---|---|---|
| Límite de mensaje | — | falta (`messageMax`) |
| Límite de media | — | falta (`mediaMaxBytes`, `mediaMaxPx`) |
| Expiración de solicitud | `expiresAt` viene por ítem | no requiere regla |
| Catálogo de reacciones | `reactions` | existe, pero no hay reacciones por mensaje |
| Paginación | `pageLimitMax` | listo |

**Regla:** ningún límite se hardcodea. Si falta el campo, se usa el existente más cercano y se documenta; no se inventa un número.

### 2.10 Presencia y stream

| Superficie | Fuente | Estado |
|---|---|---|
| Punto de presencia | `ProfileVM.presence` | enum existe; stream fail-closed |
| Subtítulo "En línea" | `lastActive` | falta |
| "Activa ahora" | derivación de presencia | **prohibido** |
| Participantes | derivación de presencia | **prohibido** |
| Typing | evento de stream | no existe |

`gatePorts` falla con `BACKEND_NOT_READY` en `subscribe` (`src/v2/availability.ts:87-92`). Toda UI que dependa del stream debe mostrar su estado no disponible, no un estado supuesto.

### 2.11 Seguridad

| Op | Estado | Nota |
|---|---|---|
| `safety.report` | contrato listo | `targetType` colapsa público/privado en `'message'`; sin `media` |
| `safety.block` / `unblock` | contrato listo | — |
| `safety.listBlocked` | contrato listo | — |
| categoría de contacto | **no existe** | bloquea D5 |

---

## 3. Bloques de bloqueo

| Bloque | Qué incluye | Desbloquea | Quién |
|---|---|---|---|
| **B1** | Adopción estricta de `PhotoPresentation` en chat | avatares en bandeja, hilo y solicitudes | frontend + confirmación de backend |
| **B2** | Reacciones: campo + ops + certificación | fila de reacciones y acción de reaccionar | contrato + backend |
| **B3** | Media de chat: subida, lectura, `aspectRatio`, retención | imagen en burbuja, composer, lightbox | contrato + backend |
| **B4** | Sala: participantes, reglas, preview, actividad | panel, aviso de normas, "activa ahora" | contrato + backend |
| **B5** | Estados de mensaje: moderado, eliminado, borrar | burbuja de sistema, acción de eliminar | contrato + backend |
| **B6** | Conversación: favoritos, origen, reenvío, `messageMax` | filtros, metadata de solicitud, límites | contrato (+ owner en favoritos) |
| **B7** | Realtime: typing, `lastActive` | indicador de escritura, subtítulo de presencia | contrato + backend |

---

## 4. Qué se puede construir sin desbloquear nada

Estas 20 superficies tienen `READY? = YES` y no dependen de B1–B7:

lista de salas · bandeja · lista de solicitudes · expiración · aceptar/rechazar/cancelar · cabecera de privado · agrupación y separadores · cita · enviar respuesta · swipe · timestamps · copiar · reportar/bloquear · composer · emoji · ver perfil · empty/loading/error · menú de acciones (recortado) · burbuja (campos base) · recibos (adopción).

Con `PARTIAL` y trabajo de frontend, sin backend nuevo: icono de sala, badge de nav, cabecera de sala, avatar (adoptando B1), recibos (certificación).

---

## 5. Regla de oro

> Si `READY? = NO`, la superficie **no se maqueta con datos inventados**. Se esconde, se deshabilita o muestra su estado honesto. El valor `BLOCKED_BY` viaja en el nombre del componente o en el copy, nunca en un comentario que se pueda perder.

Ejemplo correcto: el picker de stickers muestra "Los stickers aún no se pueden enviar" y el botón está inoperable.
Ejemplo incorrecto: el picker envía un mensaje con `content: '🔥'` y lo llama sticker.
