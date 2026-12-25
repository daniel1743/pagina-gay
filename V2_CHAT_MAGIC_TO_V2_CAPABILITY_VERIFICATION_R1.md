# V2_CHAT_MAGIC_TO_V2_CAPABILITY_VERIFICATION_R1

**Modo:** `READ_ONLY / AUDIT_ONLY / NO_IMPLEMENTATION`
**Fecha:** 2026-10-27
**Fuente auditada:** `C:\Users\Lenovo\Downloads\153402f9-85c7-42cb-8795-d1f302b1e31c.zip`, extraído **solo** en `C:\Users\Lenovo\AppData\Local\Temp\magic-chat-audit-07b2` (fuera del repo).
**V2 canónico:** `v2-integration/approved` — contrato `2.0.0-design.2`.
**Documentos base:** `V2_CHAT_MAGIC_PATTERNS_INTEGRATION_PREP_R1.md`, `V2_CHAT_COMPONENT_BOUNDARY_MAP_R1.md`, `V2_CHAT_MAGIC_PATTERNS_ACCEPTANCE_CHECKLIST_R1.md`.

**Nada se copió al repo. Nada se descomprimió dentro del repo. `v2-integration/approved` no se modificó. No se implementó nada.**

---

## 0. Resumen ejecutivo

El prototipo Magic Chat es **visualmente completo y funcionalmente falso**. Toda su autoridad de datos vive en stores de React en memoria (`useChatStore`, `useInboxStore`, `useSafetyStore`, `data/chatIdentity.ts`) con temporizadores, respuestas enlatadas y un booleano local `photoShared` que decide el desenfoque en el cliente.

Conteo de la matriz (`V2_CHAT_MAGIC_TO_V2_CAPABILITY_MATRIX_R1.md`, 67 capacidades):

| Clase | N |
|---|---|
| `READY_TO_INTEGRATE` | 10 |
| `FRONTEND_ADAPTATION_ONLY` | 25 |
| `CONTRACT_GAP` | 15 |
| `BACKEND_GAP` | 2 |
| `PRIVACY_AUTHORITY_GAP` | 3 |
| `OWNER_DECISION` | 6 |
| `MOCK_ONLY_IN_MAGIC` | 6 |

**Resultado de fondo: 35 de 67 capacidades (52 %) son portables ya — 10 tal cual y 25 con adaptación visual/local. Las otras 32 no se pueden integrar sin cambiar contrato, backend o autoridad de privacidad, o sin una decisión del owner.**

Tres brechas mandan sobre el resto:

1. **Reacciones.** Magic las tiene completas (picker, toggle, contadores, `aria-pressed`). V2 **no tiene campo, ni puerto, ni operación**. Existe sustrato físico (`message_reactions` aparece en el `physicalSubstrate` de `rooms.*`) pero no hay contrato que lo exponga. Es `CONTRACT_GAP` + `BACKEND_GAP`, no un detalle de UI.
2. **Media en chat.** Magic sube con compresión, preview, progreso, reintento y lightbox. V2 tiene `mediaObjectId` en `MessageInput` y `MediaPresentation` de lectura, pero **no hay puertos de subida ni de lectura de media de chat**; `MessageBubble` renderiza literalmente `Imagen no disponible` (`ChatParts.tsx:49`). Es `BACKEND_GAP`.
3. **Privacidad de foto.** Magic decide el desenfoque en el cliente con `photoShared` (`ChatAvatar.tsx:20,41`) y luego sirve la **URL original** en el mismo `<img>`. En V2 la autoridad es `PhotoPresentation` con derivado desenfocado por handle opaco y original solo tras concesión explícita. Copiar el componente tal cual **rompería la autoridad de privacidad**. Es `PRIVACY_AUTHORITY_GAP` y no admite atajo.

Y un ajuste obligatorio que no es taxonomía sino cumplimiento: **Magic muestra `Nombre, edad` en cada superficie de persona** (`PrivateThread.tsx:41`, `ThreadInfoPanel.tsx:49`, `RequestsList.tsx:99`, `RequestPrivateModal.tsx:150`). Eso es `NEEDS_ADJUSTMENT`: el Chat V2 no puede depender de la edad numérica. Ver §4.6.

---

## 1. La autoridad real de Magic (por qué el mock importa)

| Fuente | Qué declara | Evidencia |
|---|---|---|
| `src/data/chatIdentity.ts` | Mapa estático `id → { role, availability, photoShared }`. `me` es `versatil / ahora / true`; el resto reparte booleanos a mano. | `src/utils/chatIdentity.ts:identityOf` |
| `src/types/chat.ts:7-12` | `ChatIdentity { role?, availability?, photoShared: boolean }` — el modelo entero de identidad de chat. | — |
| `src/hooks/social/useChatStore.ts:45-48` | Entrega simulada: `450 ms → sent`, `1200 → delivered`, `2200 → read`. | — |
| `useChatStore.ts:51` | "Respondedor" automático: a los `1400 ms` (sala) / `2800 ms` (privado) escribe y contesta con texto enlatado. | — |
| `useChatStore.ts:77` | Cambio de mensajes de sala por `setInterval` — la sala "vive" sola. | — |
| `useChatStore.ts:106` | `reactToMessage` alterna contadores en memoria. | — |
| `useMediaUpload.ts:58-79` | "Subida" = incremento de un contador cada `140 ms`; el resultado es `URL.createObjectURL(file)`. | — |
| `ChatAvatar.tsx:20,41` | Desenfoque por CSS `filter: blur()` condicionado a `photoShared`. | — |
| `utils/simulate.ts` (`simulateRequest`) | Latencia artificial para aceptar, rechazar, bloquear, reportar. | — |
| `PrototypeContext` / `usePageData` | `loading` / `error` / `empty` son un interruptor de panel de control, no estados de red. | `usePageData.ts:5-18` |

**Consecuencia operativa:** cualquier cosa que en Magic "funciona" porque el store la inventa, en V2 es una capacidad inexistente hasta que exista puerto + adapter + certificación. La regla aplicada en toda la matriz: *una capacidad funcionando en el store/mock de Magic NO significa que exista en V2.*

---

## 2. Inventario completo del prototipo

Los identificadores `C-xx` corresponden uno a uno con `V2_CHAT_MAGIC_TO_V2_CAPABILITY_MATRIX_R1.md`.

### 2.1 Estructura, navegación y estados (C-01…C-19)

- **Salas** (C-01): lista con nombre, descripción, último mensaje y hora. V2 ya tiene `rooms.list` y una lista plana (`src/routes/_app/chat/salas/index.tsx`), pero `RoomVM` solo expone `id/title/description/canRead/canSend` — **sin último mensaje, sin icono, sin participantes**. La lista base es portable; el preview no.
- **"Activa ahora" en sala** (C-02): Magic deriva un punto verde de *cualquier* participante con `presence === 'online'` (`RoomThread.tsx:25-26`, `RoomList.tsx:16`). Esto es exactamente lo que la memoria del proyecto prohíbe: **presencia ≠ participación**. Además agrega presencia ajena en la lista de salas, lo que filtra actividad de terceros a quien solo está mirando. `PRIVACY_AUTHORITY_GAP`.
- **Icono de sala** (C-03): `RoomIcon` resuelve un set fijo de iconos (`main`, `santiago`, `amistad`, `treinta`, `musica`, …) contra ids de fixture. V2 tiene ids de sala reales; el mapa debe rehacerse. `FRONTEND_ADAPTATION_ONLY`.
- **Privados** (C-04): bandeja con avatar, nombre, preview, hora, badge de no leídos. V2 tiene `ConversationVM` con `counterparty`, `lastMessage`, `unreadCount` — **portable tal cual**. El avatar es el único problema (C-30).
- **Filtros Todos / No leídos / Favoritos** (C-05) y **marca de favorito** (C-06): Magic filtra sobre `Conversation.favorite`, un booleano local. V2 no tiene favoritos en `ConversationVM` ni operación. `CONTRACT_GAP`.
- **Solicitudes recibidas/enviadas** (C-07): Magic usa `SegmentedTabs`. V2 ya tiene el mismo patrón (`solicitudes.tsx` con `SegmentedTabs`). `READY_TO_INTEGRATE`.
- **"Vence en N días"** (C-08): `expiresInDays` en Magic; V2 tiene `expiresAt` en `PrivateRequestVM`. La UI se calcula, no se copia el campo. `READY_TO_INTEGRATE` con derivación local.
- **Origen de la solicitud** (C-09): texto tipo "Desde tu OPIN «…»". No existe en `PrivateRequestVM`. `CONTRACT_GAP`.
- **Reenviar solicitud** (C-10): Magic reactiva una solicitud rechazada/expirada. V2 no tiene operación de reenvío. `CONTRACT_GAP`.
- **Aceptar / Rechazar / Cancelar** (C-11): `canAccept/canReject/canCancel` existen en V2 y ya hay `RequestActions`. `READY_TO_INTEGRATE`.
- **Badges de pestañas y nav** (C-12): Magic suma no leídos + pendientes en `AppShell.tsx:27-29`. V2 puede derivarlo de `privateChat.list` + `requests.list` (ya hay `DashboardVM.unreadNotifications`, pero no un contador de chat). `FRONTEND_ADAPTATION_ONLY`, con la advertencia de que hoy esas lecturas están fail-closed.
- **Estados vacíos por sección** (C-13): cuatro copias distintas y bien escritas. Portables.
- **Loading / error / skeleton** (C-14): Magic los dispara con un interruptor de prototipo. En V2 el equivalente real es `ResourceView` + `StatePanel`; el diseño de los paneles se puede copiar, **el mecanismo no**.
- **Offline** (C-15): hay aviso en hilo y fallos simulados de envío/subida. V2 no tiene estado de red en el contrato de chat. Requiere decisión de producto (¿`navigator.onLine` local basta? ¿el envío fallido ya lo cubre?). `OWNER_DECISION`.
- **Escritorio de varios paneles** (C-16): lista `340–380 px` + hilo + panel de contexto `300 px` a partir de `xl` (`pages/Chat.tsx:77-103`). V2 tiene rutas separadas para índice e hilo, así que el multi-panel exige reestructurar rutas/outlet. `FRONTEND_ADAPTATION_ONLY`.
- **Hilo a pantalla completa en móvil** (C-17): `fixed inset-0` sobre el layout. V2 ya oculta cabecera y nav inferior dentro del hilo (`AppShell.tsx`, `inThread`), pero no fija el contenedor. Adaptación.
- **Safe-area** (C-18): `pb-safe` / `pt-safe` sobre `env(safe-area-inset-*)` (`index.css:122-127`). V2 ya usa `pb-safe` en el composer y `pt-safe` en `ThreadHeader`. Equivalente.
- **Placeholder de selección** (C-19): panel explicativo de solicitudes y "elige una sala". Portable, con copy propio.

### 2.2 Hilo de sala (C-20…C-29)

- **Cabecera** (C-20): nombre + icono + "Activa ahora" o "Esperando conexión…". V2 usa `ThreadHeader title="Sala"` **literal** — hay que pasar el título real. Adaptación.
- **Normas de sala** (C-21): aviso plegable + modal con lista. `RoomVM` no tiene `rules` y `ProductRules` no las incluye. `CONTRACT_GAP`.
- **Participantes** (C-22): lista visible con avatares, badges e invitación a privado; excluye bloqueados y `hidden`. No existe operación de participantes en V2, y el stream de presencia está fail-closed. Además, reutilizar presencia para poblar la lista repite el error de C-02. `CONTRACT_GAP`.
- **Mensaje moderado** (C-23): burbuja atenuada con "Mensaje retirado por moderación". `MessageVM` no tiene `moderated` ni `deleted`. `CONTRACT_GAP`.
- **Agrupación** (C-24): cortes por autor, día y moderación (`MessageList.tsx`, `breaksBefore`). Derivación local pura. Portable.
- **Separadores de día** (C-25): píldora pegajosa en salas. Portable.
- **Saltar al final** (C-26): botón cuando el scroll se aleja >360 px. Portable.
- **Indicador de escritura** (C-27): Magic lo dispara su respondedor falso. El `Stream` de V2 es `auth | invalidate | conversation | room | presence | notifications | opin | requests | reveal` — **no hay evento de typing**. `CONTRACT_GAP`.
- **Color de nombre por autor** (C-28): `nameColor(authorId)` hashea el id a una paleta. Debe revisarse contra la paleta canónica (memoria: solo blanco y azul, sin superficies oscuras). Adaptación con decisión de paleta.
- **Burbuja propia/ajena** (C-29): `bg-brand` para propio, `bg-surface` con borde para ajeno. V2 ya hace casi lo mismo.

### 2.3 Identidad y avatares (C-30…C-38)

- **Avatar** (C-30): `<img src={person.avatar}>` con URL directa. V2 usa handles opacos. `PRIVACY_AUTHORITY_GAP`.
- **Desenfoque** (C-31): CSS `blur(2.5–size/9px)` + `scale(1.2)` cuando `!photoShared` (`ChatAvatar.tsx:20,41`). **El original está en el DOM en ambos casos.** `PRIVACY_AUTHORITY_GAP`.
- **Badge de rol** (C-32): máximo dos badges, rol en `bg-brand-soft` (`IdentityBadges.tsx`). V2 no tiene rol en `ProfileVM`/`AuthorVM`. `OWNER_DECISION` (¿es un atributo de producto V2?).
- **Badge de disponibilidad** (C-33): "Ahora" en verde, resto con punto. Igual: no existe en V2. `OWNER_DECISION`.
- **Punto de presencia** (C-34): verde si `online`, gris si `recent`. V2 tiene el enum `online|offline|hidden|unknown` y `Avatar` ya pinta punto solo para online/recent. Pero el stream real está cerrado. Adaptación, sujeto a C-35.
- **Etiqueta de presencia** (C-35): "En línea", "Activo hace 1 h", "Visto ayer". Depende de `lastActive`, que **no existe** en `ProfileVM`. `CONTRACT_GAP`.
- **Edad junto al nombre** (C-36): en cuatro lugares. Ver §4.6. `OWNER_DECISION` + `NEEDS_ADJUSTMENT`.
- **Ver perfil** (C-37): `canOpenProfile` ya existe y `PersonRow` ya navega. `READY_TO_INTEGRATE`.
- **Invitar a privado desde sala** (C-38): Magic abre el modal de solicitud con `origin`. V2 tiene `canRequestPrivateChat` en `AuthorVM`, pero esa capacidad está en el árbol de `AuthorVM` **del mensaje**, no de un directorio de participantes. Depende de C-22. Adaptación condicionada.

### 2.4 Mensaje y acciones (C-39…C-50)

- **Responder** (C-39): línea citada + `replyToMessageId`. V2 lo tiene completo, incluidos los ids estables del composer. `READY_TO_INTEGRATE`.
- **Swipe para responder** (C-40): `SWIPE = 56` px, `dragDirectionLock`, `dragElastic {left:0,right:0.55}`, `dragSnapToOrigin` (`MessageBubble.tsx:14,264`). El contrato **visual** es portable; el umbral debe armonizarse con el 52 px ya propuesto en fase 3 (decisión de una línea, no de contrato).
- **Reacciones** (C-41): seis rápidas + contadores + `aria-pressed`. Ver §4.1. `CONTRACT_GAP`.
- **Menú de acciones** (C-42): bottom sheet con reacciones, copiar, eliminar, perfil, reportar, bloquear. Portable como primitivo, **reutilizando el `Modal` de V2 con `inert` y retorno de foco** (gate a11y J1–J5), no el portal de Magic.
- **Copiar mensaje** (C-43): `navigator.clipboard` + toast. Portable.
- **Eliminar para todos** (C-44): `MessageVM.canRemove` existe, pero **no hay operación de borrado en `ports.ts`**. `CONTRACT_GAP`.
- **Reportar mensaje** (C-45): `safety.report` con `targetType: 'message'` ya existe y `MessageBubble` ya monta `ReportAction`. `READY_TO_INTEGRATE`.
- **Bloquear autor** (C-46): `safety.block` existe; `AuthorVM` trae `canRequestPrivateChat`. `READY_TO_INTEGRATE`.
- **Estado de envío y reintento** (C-47): "Reintentar" sobre mensaje fallido. En V2 el fallo ya se muestra en el composer con ids estables; el reintento por mensaje requeriría estado de cola. Adaptación acotada.
- **Recibos** (C-48): "Enviado/Entregado/Leído" solo en el último propio. V2 tiene `receipt` y `MessageReceipts` ya cableado con `IntersectionObserver`. Adaptación visual.
- **Mensaje eliminado** (C-49): "Este mensaje se eliminó". Sin campo en `MessageVM`. `CONTRACT_GAP`.
- **Timestamps** (C-50): por mensaje y relativos ("hace 2 sem."). V2 tiene `createdAt: UTC`; el formato y la política de zona son decisión de producto. Adaptación.

### 2.5 Media y contenido enriquecido (C-51…C-57)

- **Imagen en mensaje** (C-51): `Message.image`, tres proporciones, progreso, fallo y reintento. V2 **no tiene puertos de media de chat**. `BACKEND_GAP`.
- **Proporción de imagen** (C-52): `imageRatio: 'landscape'|'square'|'portrait'`. `MediaPresentation` solo tiene `kind/presentationHandle/alt`. `CONTRACT_GAP`.
- **Subida con preview/progreso/error** (C-53): flujo completo en `useMediaUpload.ts` (`validating → compressing → preview → uploading → failed`) sobre `MEDIA_MAX_MB = 10`, `MEDIA_TARGET_KB = 140`. El flujo de UI es ejemplar; **la implementación es falsa** (contador + object URL). `BACKEND_GAP`.
- **Lightbox** (C-54): portal, `Escape`, cierre por overlay, safe-area. Portable como primitivo; **inoperante hasta C-51**.
- **Emojis** (C-55): 48 emojis que insertan texto en el contenido. No requiere contrato. Adaptación.
- **Stickers Chactivo** (C-56): 47 stickers con `tone`, `tilt`, texto e icono (`data/stickers.ts`), enviados como `stickerId` en el mensaje. V2 **no tiene representación contractual de sticker**: mandarlo como `content` sería mentir sobre el dato y romper moderación/búsqueda. `OWNER_DECISION` (¿los stickers son parte del producto V2? Si sí: contrato propio).
- **Compartir contacto** (C-57): modal con tipo (`Instagram`/`Teléfono`/`Otro`), validación mínima, advertencia, y el mensaje viaja como objeto `contact`. Esto es **cesión de datos personales dentro del chat**, con implicaciones de privacidad, moderación y reporte. El brief lo marca `OWNER_DECISION`: **no se implementa automáticamente.** Ver §4.5.

### 2.6 Compositor y comportamiento de entrada (C-58…C-61)

- **Composer base** (C-58): draft, límite, reply strip, envío. V2 ya tiene paridad funcional, con algo que Magic no tiene: identidad de payload estable en reintento. `READY_TO_INTEGRATE`.
- **Enter envía solo en puntero fino** (C-59): `matchMedia('(pointer: fine)')` + `enterKeyHint="send"` (`ChatComposer.tsx:74,193`). Portable y correcto.
- **Composer bloqueado/contraparte eliminada** (C-60): estados de "no puedes escribir". `ConversationVM.canSend` cubre el bloqueo; la contraparte eliminada no está modelada. `CONTRACT_GAP` parcial.
- **Límite de 1000 caracteres** (C-61): hardcodeado en Magic. `ProductRules` tiene `requestMessageMax` pero **no un máximo de mensaje de chat**. `CONTRACT_GAP` (debe venir de reglas, nunca hardcodeado).

### 2.7 Comportamientos que solo existen como mock (C-62…C-67)

- **C-62** Entrega/lectura por temporizador.
- **C-63** Respuestas automáticas del "replier".
- **C-64** Progreso de subida simulado.
- **C-65** Autoridad de identidad en `data/chatIdentity.ts`.
- **C-66** Favoritos y no leídos en store local.
- **C-67** Acciones de seguridad con latencia simulada.

Estos seis **no son capacidades**: son la fuente del espejismo. Se listan para que ninguna fase posterior los confunda con funcionalidad.

---

## 3. Comparación de contratos

Formato exigido: `MAGIC EXPECTS / V2 HAS / GAP / OWNER / REQUIRED CHANGE`.

### 3.1 `MessageVM`

| Campo | MAGIC EXPECTS |
|---|---|
| **MAGIC EXPECTS** | `{ id, authorId, body?, image?, createdAt, status?, replyToId?, reactions?, contact?, moderated?, uploadProgress?, stickerId?, deleted?, day?, imageRatio? }` (`src/types/social.ts:57-74`) |
| **V2 HAS** | `{ id, clientId, conversationId, roomId, author, content, media, createdAt, editedAt, isOwn, canRemove, canReport, reply, receipt }` (`models.ts:90-96`) |
| **GAP** | Sin `reactions`, `contact`, `stickerId`, `moderated`, `deleted`, `imageRatio`, `day`. `status` mapea a `receipt` con semántica distinta (Magic agrega `sending`/`failed`, V2 agrega `unknown`). `body` → `content`. `image` → `media` (solo lectura). |
| **OWNER** | Reacciones, stickers y contacto requieren decisión y contrato. `moderated`/`deleted` requieren definición de moderación. `day` es derivable. |
| **REQUIRED CHANGE** | Contrato nuevo para `reactions` (mapa `reaction → {count, mine}`), `stickerId`, `contact`, `displayState: 'live'|'removed_by_moderation'|'deleted'`, y `aspectRatio` en `MediaPresentation`. **Ninguno se toca en esta ronda.** |

### 3.2 `ProfileVM` / `PersonVM`

| Campo | MAGIC EXPECTS |
|---|---|
| **MAGIC EXPECTS** | `Person { id, name, age: number, city, comuna?, avatar: string, photos[], bio, interests[], availability: string, presence, lastActive, verified, likesYou?, deleted? }` (`types/social.ts:3-19`) |
| **V2 HAS** | `ProfileVM { id, displayName, bio, city, photo, presence, canOpenProfile, canRequestPrivateChat, canStartPrivateChat, canBlock, canReport }` (`models.ts:52-58`) |
| **GAP** | Faltan `age`, `role`, `availability`, `lastActive`, `verified`, `photos[]`, `interests[]`, `likesYou`, `deleted`. Sobran capacidades que Magic no modela (`canBlock`, `canReport`, `canStartPrivateChat`). |
| **OWNER** | `age`: **NEEDS_ADJUSTMENT** — no puede ser dependencia del chat. `role`/`availability`: decisión de producto. `photos[]`: pertenece al perfil, no al chat. `verified`: no existe en el contrato. |
| **REQUIRED CHANGE** | Ninguno automático. Solo si el owner confirma rol/disponibilidad como atributos V2, y **nunca** `age` como dependencia de Chat. |

### 3.3 `AuthorVM` y avatar

| Campo | MAGIC EXPECTS |
|---|---|
| **MAGIC EXPECTS** | El autor se resuelve por `authorId` contra `people[]`; el avatar es una URL y el desenfoque es un booleano local `photoShared`. |
| **V2 HAS** | `AuthorVM { authorDisplayName, authorAvatarPresentation: PhotoPresentation, authorProfileId, attribution, canOpenAuthorProfile, canRequestPrivateChat, canStartPrivateChat }` (`models.ts:45-51`). `PhotoPresentation = none | blurred { presentationHandle, photoVersion, canRequestReveal, revealState, canOpenOriginal }`. |
| **GAP** | Magic no tiene handle opaco, ni versión de foto, ni estado de revelación, ni capacidad de abrir original. Y **sí** tiene el original accesible siempre. |
| **OWNER** | La autoridad de foto es del backend. No hay decisión de diseño posible aquí. |
| **REQUIRED CHANGE** | `ChatAvatar` debe consumir `PhotoPresentation` y `photo.readBlurred`; el original **solo** vía `photo.readOriginal` tras `canOpenOriginal`. Prohibido portar `filter: blur()` sobre la URL original. |

### 3.4 `PhotoAvatar` / `BlurredAvatar`

| Campo | MAGIC EXPECTS |
|---|---|
| **MAGIC EXPECTS** | `<img src={avatar} style={{ filter: 'blur(Npx)', transform: 'scale(1.2)' }}>` + `title="Foto privada"` + texto `sr-only`. |
| **V2 HAS** | `BlurredAvatar` (`PhotoPresentation.tsx`) que pide `photo.readBlurred`, recibe un `Blob` y revoca el object URL al desmontar. `kind: 'none'` → `<Avatar name="">`. |
| **GAP** | Magic desenfoca en el cliente **sobre la imagen original** — no hay privacidad real, solo ofuscación visual. V2 no recibe el original jamás sin permiso. |
| **OWNER** | Ninguna. Es invariante de seguridad. |
| **REQUIRED CHANGE** | Portar solo el **tratamiento visual** (radio, borde, indicador de "Foto privada", `sr-only`). El pipeline es el de V2, sin excepciones. |

### 3.5 `replyToMessageId`

| Campo | MAGIC EXPECTS |
|---|---|
| **MAGIC EXPECTS** | `Message.replyToId` + `ReplyTarget { id, authorId, name, text, image? }`; la cita se resuelve contra los mensajes en memoria y **incluye miniatura de imagen**. |
| **V2 HAS** | `MessageInput.replyToMessageId: ID \| null` (`ports.ts:12`); `MessageVM.reply: { messageId, authorName, preview, unavailable } \| null`. |
| **GAP** | La cita de V2 no tiene imagen ni `authorId`. La de Magic no tiene `unavailable`. |
| **OWNER** | Ninguna para el id; la miniatura queda bloqueada por C-51. |
| **REQUIRED CHANGE** | Ninguno en contrato. La cita se porta con texto y `unavailable`; la miniatura se pospone a la fase de media. |

### 3.6 `MediaPresentation`

| Campo | MAGIC EXPECTS |
|---|---|
| **MAGIC EXPECTS** | `image: string` (URL), `imageRatio`, `uploadProgress`, `status: 'sending'...'failed'`. |
| **V2 HAS** | `MediaPresentation { kind: 'image', presentationHandle: string, alt: string }` (`models.ts:89`). |
| **GAP** | Sin `aspectRatio`, sin progreso, sin estado. Un handle opaco **no es una URL**: Magic no puede renderizar nada de eso y no hay puerto que lo resuelva. |
| **OWNER** | El owner debe decidir si el chat V2 lleva media en el lanzamiento o en fase posterior. |
| **REQUIRED CHANGE** | Puertos `chatMedia.upload/read` (o equivalente), `aspectRatio` en el contrato, y un componente que resuelva handle → blob → object URL con revocación. No se inventa en la UI. |

### 3.7 Puertos de sala

| Campo | MAGIC EXPECTS |
|---|---|
| **MAGIC EXPECTS** | `room.messages`, `room.participantIds`, `room.rules`, `room.description`, `sendMessage('room', id, payload, offline, replier)`. |
| **V2 HAS** | `rooms.list`, `rooms.listMessages`, `rooms.send`. `RoomVM` = `{ id, title, description, canRead, canSend }`. Stream `{ kind: 'room', roomId }`. Todo `available: false`, `BACKEND_NOT_READY`. |
| **GAP** | Sin participantes, sin reglas, sin último mensaje, sin agregado de actividad. El stream existe pero fail-closed. |
| **OWNER** | Participantes y reglas son decisión de producto + contrato. "Activa ahora" no es admisible como derivación de presencia. |
| **REQUIRED CHANGE** | Op de participantes (con su propia autorización, no presencia), `rules` en `RoomVM` o en reglas de producto, y preview en la lista. |

### 3.8 Puertos de chat privado

| Campo | MAGIC EXPECTS |
|---|---|
| **MAGIC EXPECTS** | `conversations[]` con `personId`, `unread`, `favorite`, `messages`; `ensureConversation(personId)` al aceptar; `markConversationRead`. |
| **V2 HAS** | `privateChat.list`, `.open`, `.getMessages`, `.send`, `.markDelivered`, `.markRead`; `ConversationVM` con `unreadCount`, `canSend`, `canReadArchive`. |
| **GAP** | Sin `favorite`; sin apertura implícita al aceptar (V2 exige `conversationId`, que `PrivateRequestVM` sí entrega cuando existe). Sin operación de lectura agregada por bandeja. |
| **OWNER** | Favoritos: sí/no. |
| **REQUIRED CHANGE** | `favorite` + operación, o eliminar el filtro. La apertura al aceptar ya está cubierta por `conversationId`. |

### 3.9 Presencia

| Campo | MAGIC EXPECTS |
|---|---|
| **MAGIC EXPECTS** | `presence: 'online'\|'recent'\|'offline'\|'hidden'` + `lastActive` textual, usado para puntos, etiquetas, "Activa ahora" y para elegir al respondedor. |
| **V2 HAS** | `presence: 'online'\|'offline'\|'hidden'\|'unknown'` en `ProfileVM`; `presence.join/heartbeat/leave`; stream `presence`. **Los 12 puertos de chat/presencia están `available: false`.** |
| **GAP** | Magic usa presencia para **inferir participación y actividad de sala**, y para decidir quién "contesta". V2 no lo permite y el `gatePorts` falla con `BACKEND_NOT_READY` (`src/v2/availability.ts:87-92`). `recent` y `lastActive` no existen. |
| **OWNER** | Ninguna sobre la regla: presencia no autoriza clasificar participantes. |
| **REQUIRED CHANGE** | Ninguno ahora. Cuando se abra presencia, sigue sin poder alimentar C-02 ni C-22. |

### 3.10 Reportar / bloquear / perfil

| Campo | MAGIC EXPECTS |
|---|---|
| **MAGIC EXPECTS** | `ReportTargetType` con `public-message`, `private-message`, `private-participant`, `media`, `user`, `opin`, …; wizard de 2 pasos con evidencia y "bloquear también"; bloqueo con efectos explicados. |
| **V2 HAS** | `safety.report({ targetType: 'profile'\|'opin'\|'comment'\|'message', targetId, category, details })`, `safety.block/unblock/listBlocked`. `MessageVM.canReport`, `ProfileVM.canBlock/canReport`. |
| **GAP** | V2 colapsa `public-message` y `private-message` en `'message'`; no distingue `media`; no acepta evidencia adjunta; no hay "bloquear también" en una sola mutación (se puede orquestar en UI). Magic no distingue categorías por tipo como V2 pretende. |
| **OWNER** | Si se necesita distinguir público/privado y media en el reporte, es cambio de contrato. |
| **REQUIRED CHANGE** | Reusar `safety.report`/`safety.block`; el wizard se porta como UI. La distinción de target y la evidencia quedan como propuesta, no como hecho. |

### 3.11 Reglas de producto

| Campo | MAGIC EXPECTS |
|---|---|
| **MAGIC EXPECTS** | Constantes en `data/config.ts`: `REQUEST_EXPIRY_DAYS = 7`, `REQUEST_MESSAGE_MAX = 200`, `MEDIA_MAX_MB = 10`, `MEDIA_TARGET_KB = 140`, más `maxLength={1000}` en el composer. |
| **V2 HAS** | `ProductRules { revision, opinBody, commentBody, requestMessageMax, pageLimitMax, reactions: string[], reportCategories, rates }` (`models.ts:179-181`), servido por `app.getRules`. |
| **GAP** | V2 no tiene máximo de mensaje de chat, ni límites de media, ni `requestExpiryDays`. **`reactions: string[]` existe como catálogo permitido**, pero no hay reacciones por mensaje. |
| **OWNER** | Catálogo de reacciones, límite de mensaje, expiración de solicitud. |
| **REQUIRED CHANGE** | Extender `ProductRules` con `messageMax`, `mediaMaxBytes`, `mediaMaxPx`, `requestExpiryDays`. Nunca hardcodear en componentes (regla AGENTS.md). |

---

## 4. Brechas críticas

### 4.1 Reacciones — capacidad real, no adorno

- **Magic:** `QUICK_REACTIONS` de seis emojis (`MessageActions.tsx:9`), toggle por mensaje, contadores con `mine`, `aria-pressed` en la fila.
- **V2:** `MessageVM` **no tiene campo de reacciones**; `ports.ts` **no tiene operación**; `capabilities.json` no tiene entrada. El sustrato `message_reactions` aparece mencionado en `physicalSubstrate` de `rooms.list/listMessages/send`, así que la tabla probablemente existe, pero **no hay proyección ni contrato**.
- **Existe un catálogo:** `ProductRules.reactions: string[]` (`models.ts:181`). Es la lista de emojis permitidos; no es la capacidad.
- **Clase:** `CONTRACT_GAP` + `BACKEND_GAP`.
- **Cambio requerido:** campo `reactions: Array<{ reaction, count, mine }>` en `MessageVM`; op `messages.react`/`unreact` o equivalente; certificación del sustrato; y solo entonces el componente visual.
- **Owner:** aprobar el catálogo y si hay reacciones en sala y privado por igual.

### 4.2 Rol y disponibilidad — datos reales vs mock

- **Magic:** `ChatIdentity` estático, dos badges máximo, colores por rol y disponibilidad.
- **V2:** ni `ProfileVM` ni `AuthorVM` tienen `role` ni `availability`. `PreferencesVM` sí tiene intenciones de privacidad (`hiddenFromDiscovery`, `showOnlineStatus`, `allowPrivateRequests`), pero nada de rol.
- **Clase:** `CONTRACT_GAP`, con `OWNER_DECISION` previa.
- **Riesgo:** el prototipo usa "activo/pasivo/versátil" como **texto en stickers** también (`stickers.ts` ids `activo`, `pasivo`, `versatil`). Eso mezcla orientación de rol con identidad y con contenido. Si el producto no define el dato, el chat no debe renderizarlo.
- **Cambio requerido:** ninguno hasta que el owner decida si rol/disponibilidad son atributos V2 persistentes, con dueño de dato y política de visibilidad. No pueden salir de un mapa estático.

### 4.3 Media y fotos en el chat

- **Magic:** subida completa simulada, tres proporciones, progreso circular, fallo y reintento, lightbox, y "Fotos compartidas" en el panel de escritorio.
- **V2:** `MessageInput.mediaObjectId` existe (`ports.ts:12`); `MediaPresentation` es de solo lectura y sin resolución; `MessageBubble` dice `Imagen no disponible` (`ChatParts.tsx:49`). Los puertos `photo.*` son **de foto de perfil**, no de media de chat (`photo.beginUpload/upload/getOperation/activate/readBlurred/readOriginal`).
- **Clase:** `BACKEND_GAP`.
- **Cambio requerido:** definir si el media de chat es el mismo `media_objects` que el perfil o un dominio distinto; autorización por conversación; puerto de lectura que respete el handle; y política de retención. Sin eso, el lightbox y el preview son decorado inerte.
- **Owner:** sí — el brief pide decidir el alcance de media en el primer lanzamiento del chat.

### 4.4 Privacidad del avatar — mapear a la autoridad real

Magic **no tiene** autoridad de foto: tiene un booleano local y CSS. V2 **sí tiene** autoridad:

```
PhotoPresentation
  kind: 'none'      → Avatar con iniciales, nada que pedir
  kind: 'blurred'   → presentationHandle + photoVersion
                      canRequestReveal / revealState
                      canOpenOriginal
```

Mapeo obligatorio, sin excepciones:

| Magic | V2 |
|---|---|
| `person.avatar` (URL) | **No existe.** Se usa `authorAvatarPresentation` / `profile.photo`. |
| `blurred = !photoShared` | `kind === 'blurred'` |
| `<img style={{filter:'blur(...)'}}>` | `<BlurredAvatar>` → `photo.readBlurred(handle, version)` → `Blob` → object URL revocado al desmontar |
| "Foto privada" + `sr-only` | Se conserva el copy y el `alt` de `PhotoPresentation.alt` |
| (no existe) | `canRequestReveal` → `photo.requestReveal` |
| (no existe) | `canOpenOriginal` → `photo.readOriginal` |
| (no existe) | `revealState: none/pending/granted/rejected` con copy honesto |

**Regla escrita:** *No usar `photoShared` local como autoridad real.* Un booleano que viaja en el cliente es una sugerencia, no un permiso. El original en el DOM es una fuga, aunque esté borroso.

### 4.5 Compartir contacto — `OWNER_DECISION`

Magic permite enviar `contact: { label: 'Instagram'|'Teléfono'|'Otro', value }` dentro de un mensaje, con una validación de 3 caracteres y una advertencia. Esto:

- cede datos personales de forma permanente dentro de un historial,
- no tiene representación en `MessageVM`,
- no tiene categoría de reporte ni de moderación en V2 (`reportCategories` no la contempla),
- y no tiene política de retención ni de borrado.

**Clase:** `OWNER_DECISION`. **No se implementa automáticamente.** Si el owner lo quiere, necesita contrato propio, categoría de reporte, copy de consentimiento y decisión sobre borrado. Mientras no exista, el botón no aparece.

### 4.6 Edad — `NEEDS_ADJUSTMENT`

Magic muestra `Nombre, edad` en `PrivateThread.tsx:41`, `ThreadInfoPanel.tsx:49`, `RequestsList.tsx:99` y `RequestPrivateModal.tsx:150`. `Person.age` es **obligatorio y numérico**.

El contrato V2 no tiene `age` en `ProfileVM` ni en `AuthorVM`, y la atestación de mayoría de edad vive en onboarding (`OnboardingState.stage: 'age_policy'`), no como atributo público.

**Ajuste obligatorio:** el Chat V2 **no puede depender de la edad numérica**. La línea de identidad se compone de nombre + (rol/disponibilidad si se aprueban) + ciudad/comuna si existen. Si el owner quiere exhibir edad, es una decisión de perfil, con su propio contrato y su propia visibilidad — no un campo que el chat asume.

---

## 5. Lo que puede entrar primero (sin tocar contrato ni backend)

Estas 35 capacidades no requieren puertos nuevos y pueden adaptarse en la fase visual:

- **Estructura:** C-01 (lista base), C-03, C-12, C-13, C-14, C-16, C-17, C-18, C-19.
- **Hilo:** C-20, C-24, C-25, C-26, C-28 (sujeto a paleta), C-29.
- **Identidad:** C-34 (con stream cerrado → estado `unknown` honesto), C-37, C-38 (condicionado a C-22).
- **Mensaje:** C-39, C-40, C-42, C-43, C-47, C-48, C-50.
- **Media/entrada:** C-54 (primitivo), C-55, C-59.
- **Base:** C-04, C-07, C-08, C-11, C-45, C-46, C-58.

Advertencia: "sin tocar contrato" no significa "sin tocar rutas". C-16 (multi-panel de escritorio) exige reestructurar el árbol de rutas de chat, y eso **sí** toca archivos de `approved/`. Por eso vive en FASE C, no en FASE A.

---

## 6. Invariantes que la integración no puede romper

1. **No backend falso.** Ningún componente de V2 puede leer del store de Magic ni de fixtures.
2. **No mocks en Producción.** Los fixtures solo pueden vivir en `src/review/` (harness `/__review`), nunca en la composición de producción.
3. **Ninguna foto original sin autorización.** `photo.readOriginal` es la única vía, y solo si `canOpenOriginal`.
4. **Ningún Firebase nuevo.** Nada del prototipo introduce backend; V1 no es canónico.
5. **No romper rutas actuales.** `/chat/salas`, `/chat/privados`, `/chat/solicitudes` y sus hilos siguen respondiendo.
6. **Sin regresiones responsive ni a11y.** Los gates J1–J5 y la matriz 320/390/430/1280/1440 siguen en PASS.
7. **Fail-closed.** Si la capacidad no está certificada, el control se renderiza inoperable, no simulado.
8. **`approved/` no se ensucia.** Sin ZIP, sin extracción, sin archivos temporales, sin dependencias nuevas del prototipo.

---

## 7. Decisiones que esperan al owner

| # | Decisión | Bloquea |
|---|---|---|
| D1 | ¿Rol y disponibilidad son atributos V2 persistentes? ¿Quién es el dueño del dato? | C-32, C-33, C-36 |
| D2 | ¿Reacciones en chat: sí/no, catálogo, salas y privados por igual? | C-41, y `ProductRules.reactions` |
| D3 | ¿Media en chat en el primer lanzamiento o fase posterior? | C-51, C-52, C-53, C-54 |
| D4 | ¿Stickers Chactivo son producto V2? ¿Contrato propio o descarte? | C-56 |
| D5 | ¿Compartir contacto entra? Con qué contrato, moderación y borrado. | C-57 |
| D6 | ¿Favoritos de conversación existen en V2? | C-05, C-06 |
| D7 | ¿Estado "offline" es un estado de producto o basta el error de envío? | C-15 |
| D8 | ¿Se muestra edad en superficies de chat? (Recomendación: **no**.) | C-36 |
| D9 | Umbral de swipe: 56 px (Magic) o 52 px (fase 3). | C-40 |
| D10 | Título del hilo de sala: hoy V2 renderiza `"Sala"` literal. | C-20 |

---

## 8. Veredicto

```
V2_CHAT_MAGIC_TO_V2_CAPABILITY_VERIFICATION_READY
```

- Inventario completo: **67 capacidades**, con evidencia de archivo y línea.
- Matriz de clases: 10 `READY_TO_INTEGRATE`, 25 `FRONTEND_ADAPTATION_ONLY`, 15 `CONTRACT_GAP`, 2 `BACKEND_GAP`, 3 `PRIVACY_AUTHORITY_GAP`, 6 `OWNER_DECISION`, 6 `MOCK_ONLY_IN_MAGIC`.
- Comparación de contrato: 11 bloques `MAGIC EXPECTS / V2 HAS / GAP / OWNER / REQUIRED CHANGE`.
- Brechas críticas documentadas: reacciones, rol+disponibilidad, media/fotos, privacidad de avatar, contacto y edad.
- Secuencia de integración en `V2_CHAT_MAGIC_INTEGRATION_SEQUENCE_R1.md` (FASE A–D), con criterios de entrada y salida.

**No se integró nada. No se modificó `v2-integration/approved`. La extracción temporal se elimina al cerrar esta ronda.**
