# V2 · Preparación de la integración del chat de Magic Patterns (R1)

**Modo:** `READ_ONLY / DESIGN_ONLY / PREPARATION_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · rama `integrar-cambios`
**Base:** `v2-integration/approved` · contrato `2.0.0-design.2`
**Documentos hermanos:**
`V2_CHAT_COMPONENT_BOUNDARY_MAP_R1.md` · `V2_CHAT_MAGIC_PATTERNS_ACCEPTANCE_CHECKLIST_R1.md`

> **Este documento no implementa nada y no rediseña el chat.** No hay prototipo de Magic Patterns
> todavía: no se anticipa ningún visual suyo. Lo que sigue es el terreno técnico —qué existe, dónde
> vive, de qué contrato depende y cómo se prueba— para que el prototipo aprobado se integre después
> de forma quirúrgica.
>
> **Nada de V1 ni de V2 ha sido modificado. Sin backend, sin contratos, sin SQL, sin Supabase,
> sin Production, sin deploy, sin commit.**

---

## 0 · Resumen ejecutivo

1. **El chat de V2 es real pero mínimo.** Seis rutas, cuatro componentes propios (`ChatParts`,
   `MessageReceipts`, `PhotoAvatar`/`BlurredAvatar`, `PresenceControls`) y once operaciones de
   puerto. Todo el resto —avatares, insignias, reacciones, medios, gestos, menú de mensaje— **no
   existe**, ni en UI ni en contrato.
2. **La brecha con el objetivo del owner es de contrato, no de CSS.** De los elementos que el owner
   describió (avatar por autor, desenfoque, agrupación, dos insignias, swipe, menú de dos capas,
   reacciones, fotos), **sólo cuatro son hoy `VISUAL_ONLY` o `INTERACTION_LOCAL`**: nombre de autor,
   agrupación, swipe y menú (parcial). El resto exige contrato o backend.
3. **`MessageVM` no tiene reacciones y `ProfileVM` no tiene rol ni disponibilidad.** No es un olvido
   de UI: los modelos no exponen esos campos. Cualquier prototipo que los muestre es
   `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` hasta que ingeniería cambie el contrato.
4. **No existe forma de leer un medio de chat.** `MediaPresentation` sólo lleva
   `{ kind: 'image', presentationHandle, alt }` —sin `photoVersion`— y las únicas lecturas de bytes
   son `photo.readBlurred` / `photo.readOriginal`, que **exigen `photoVersion`**. No hay operación
   de subida de medios de chat. Por eso `MessageBubble` dice «Imagen no disponible» y el composer
   envía siempre `mediaObjectId: null`.
5. **El avatar con desenfoque sí es resoluble**: `AuthorVM.authorAvatarPresentation` es un
   `PhotoPresentation` completo, y `PhotoAvatar` → `BlurredAvatar` → `photo.readBlurred` ya es el
   camino aprobado. El original nunca es público: sólo se monta tras `canOpenOriginal` +
   `revealState === 'granted'` + capacidad.
6. **Todos los puertos de chat y presencia están `available: false`** con `BACKEND_NOT_READY` en
   `capabilities.json` (privateChat 394-459, rooms 460-492, presence 493-524). Los streams
   `realtime.conversation` y `realtime.room` también. La UI ya es honesta: `ResourceView` mapea
   `BACKEND_NOT_READY` a «Muy pronto disponible».
7. **El composer ya cumple tres invariantes que el prototipo no puede romper:** conserva el
   borrador si falla, reutiliza `clientId`/`clientMutationId` por payload, y responde sólo con
   `replyToMessageId` (nunca un snapshot del mensaje citado).
8. **La respuesta por swipe es implementable sin contrato nuevo.** `MessageInput.replyToMessageId`
   ya existe y está probado (`src/test/chat-reply.test.tsx`). Lo que falta es gesto, umbral,
   cancelación, `prefers-reduced-motion` y alternativa de teclado/escritorio.
9. **Las insignias de rol y disponibilidad no son un problema de UI.** No hay campo de rol, no hay
   modelo de disponibilidad (`app.getAvailability` está declarado sin adaptador), `presence` es sólo
   `online | offline | hidden | unknown` y `presence.*` es `NOT_IMPLEMENTED_YET`. Es dependencia de
   Agent 2 y decisión de producto.
10. **El chat actual no tiene sidebar ni drawer.** El shell es barra superior en escritorio y barra
    inferior en móvil; al entrar en un hilo ambas se ocultan. Un sidebar de chat es un cambio de
    shell, no un componente de chat: requiere aprobación del owner aparte.

---

## 1 · Alcance, método y niveles de evidencia

### 1.1 Alcance

| Entra | No entra |
|---|---|
| Rutas `/chat/**` y su shell | Diseño visual nuevo |
| `ChatParts`, `MessageReceipts`, avatares, presencia | Implementación de cualquier pieza |
| Contrato `models.ts` / `ports.ts` / `capabilities.json` | Modificar contratos |
| Streams y su gating | Backend, SQL, Supabase |
| Pruebas existentes y huecos | Producción, deploy, commit |
| Prototipo de V1 como referencia histórica | Copiar código de V1 |

### 1.2 Niveles de evidencia

- **`EVIDENCE_CONFIRMED`** — leído en el árbol `approved` con ruta y línea; si se afirma una
  ausencia, se verificó con búsqueda sobre `src/`.
- **`INFERENCE_ONLY`** — deducción razonable sin lectura directa del artefacto. Se marca siempre.
- Toda cifra de línea corresponde al HEAD `f2d9d7d1`.

### 1.3 Regla de oro de esta fase

Ninguna afirmación de este documento convierte una intención en capacidad. Si el puerto no está
certificado, el elemento es `BACKEND_DEPENDENCY` aunque el prototipo lo dibuje.

---

## 2 · Estado actual del chat en V2

### 2.1 Rutas

| Ruta | Archivo | Qué hace hoy |
|---|---|---|
| `/chat` | `src/routes/_app/chat/index.tsx:5` | `beforeLoad` redirige a `/chat/salas` |
| `/chat/salas` | `src/routes/_app/chat/salas/index.tsx` | Lista plana de salas (`rooms.list`) |
| `/chat/salas/$threadId` | `src/routes/_app/chat/salas/$threadId.tsx` | Hilo de sala + controles de presencia |
| `/chat/privados` | `src/routes/_app/chat/privados/index.tsx` | Bandeja 1:1 (`privateChat.list`) |
| `/chat/privados/$threadId` | `src/routes/_app/chat/privados/$threadId.tsx` | Hilo privado + recibos |
| `/chat/solicitudes` | `src/routes/_app/chat/solicitudes.tsx` | Solicitudes recibidas/enviadas |

Las seis usan `privateHead` (noindex) y viven bajo el layout pathless `_app`.

### 2.2 Componentes

| Componente | Archivo | Exporta |
|---|---|---|
| `ChatTabs` | `src/components/v2/ChatParts.tsx:17-32` | 3 pestañas: Salas · Privados · Solicitudes |
| `ThreadHeader` | `ChatParts.tsx:34-41` | Cabecera fija `h-14`, botón «Volver» |
| `MessageBubble` | `ChatParts.tsx:43-57` | Burbuja propia/recibida, cita, recibo, denuncia, responder |
| `Composer` | `ChatParts.tsx:60-93` | Textarea 1 línea, envío, borrador, error |
| `MessageReceipts` | `src/components/v2/MessageReceipts.tsx` | `markDelivered` + `markRead` por visibilidad |
| `PhotoAvatar` | `src/components/v2/views.tsx:42-44` | Delega en `BlurredAvatar` |
| `BlurredAvatar` | `src/components/v2/PhotoPresentation.tsx:11-13` | `photo.readBlurred` → Blob URL |
| `PresenceControls` | `src/components/v2/PresenceControls.tsx` | Lease manual join/heartbeat/leave |
| `Avatar` | `src/components/v2/ui/Avatar.tsx` | Iniciales, `src`, punto de presencia |

### 2.3 Contrato expuesto al chat

| Modelo / puerto | Líneas | Campos relevantes |
|---|---|---|
| `PhotoPresentation` | `models.ts:40-44` | `none` \| `blurred` con `photoVersion`, `presentationHandle`, `canRequestReveal`, `revealState`, `canOpenOriginal` |
| `AuthorVM` | `models.ts:45-51` | nombre, avatar presentación, `authorProfileId`, `attribution`, 3 flags |
| `ProfileVM` / `PersonVM` | `models.ts:52-58` | nombre, bio, ciudad, foto, `presence`, 6 flags — **sin rol, sin disponibilidad** |
| `MediaPresentation` | `models.ts:89` | `{ kind: 'image', presentationHandle, alt }` — **sin `photoVersion`** |
| `MessageVM` | `models.ts:90-96` | autor, contenido, medio, fechas, `isOwn`, `canRemove`, `canReport`, `reply`, `receipt` — **sin reacciones** |
| `ConversationVM` | `models.ts:97-100` | 1:1, contraparte, último mensaje, no leídos, `canSend`, `canReadArchive` |
| `RoomVM` | `models.ts:168` | `id`, `title`, `description`, `canRead`, `canSend` |
| `MessageInput` | `ports.ts:10-13` | `clientId`, `content`, `mediaObjectId`, `replyToMessageId`; nunca autor ni ruta de medio |
| Operaciones | `ports.ts:50-61` | `privateChat.*` (6), `rooms.*` (3), `presence.*` (3) |
| Streams | `ports.ts:99-103` + `streams.ts:20-30` | `conversation` ← `privateChat.getMessages`; `room` ← `rooms.listMessages`; `presence` explícito |

### 2.4 Disponibilidad real

| Grupo | Estado | Consecuencia en UI |
|---|---|---|
| `privateChat.*` | `available: false` · `BACKEND_NOT_READY` | Bandeja e hilo muestran «Muy pronto disponible» |
| `rooms.*` | `available: false` · `BACKEND_NOT_READY` | Lista e hilo muestran «Muy pronto disponible» |
| `presence.*` | `NOT_IMPLEMENTED_YET` · `available: false` | «La presencia en salas se activará cuando el servicio esté certificado.» |
| `photo.*` (incl. `readBlurred`) | `NOT_IMPLEMENTED_YET` · `available: false` | Avatares no renderizan bytes reales; sólo harness/QA |
| `realtime.conversation` / `room` / `presence` | `available: false` | `gatePorts` devuelve `BACKEND_NOT_READY` al suscribir |

Evidencia: `capabilities.json:394-524`, `:669-810`, `:823-899`; gate en `availability.ts:84-101`.

---

## 3 · Mapa SUPERFICIE → RUTA → COMPONENTE → CONTRATO/PUERTO → PRUEBA

### 3.1 Tabla maestra

| # | Superficie | Ruta | Componente (archivo:línea) | Contrato / puerto | Prueba hoy |
|---|---|---|---|---|---|
| S-01 | Redirección de chat | `/chat` | `chat/index.tsx:5` | — | `route-coverage.test.tsx:107-121` |
| S-02 | Lista de salas | `/chat/salas` | `salas/index.tsx:12-23` | `rooms.list`; `ProductRules.pageLimitMax` | `route-coverage` (sólo estructural) |
| S-03 | Hilo de sala | `/chat/salas/$threadId` | `salas/$threadId.tsx:26-45` | `rooms.list`, `rooms.listMessages`, `rooms.send`, `presence.join/heartbeat/leave`, stream `presence` | `route-coverage`; sin prueba conductual |
| S-04 | Lista / bandeja privada | `/chat/privados` | `privados/index.tsx:11-23` | `privateChat.list` | `route-coverage` |
| S-05 | Hilo privado | `/chat/privados/$threadId` | `privados/$threadId.tsx:24-45` | `privateChat.open`, `privateChat.getMessages`, `privateChat.send`, `markDelivered`, `markRead` | `chat-reply.test.tsx` (sólo composer) |
| S-06 | Solicitudes | `/chat/solicitudes` | `solicitudes.tsx:17-36` | `requests.list`, `requests.respond/cancel` | `request-actions.test.tsx`; `route-coverage` |
| S-07 | Pestañas de chat | todas | `ChatParts.tsx:11-32` | — (navegación) | ninguna |
| S-08 | Cabecera de hilo | S-03/S-05 | `ChatParts.tsx:34-41` | — | ninguna |
| S-09 | Burbuja de mensaje | S-03/S-05 | `ChatParts.tsx:43-57` | `MessageVM`; `safety.report` | ninguna directa |
| S-10 | Composer | S-03/S-05 | `ChatParts.tsx:60-93` | `MessageInput`; `replyToMessageId` | `chat-reply.test.tsx:12-26` |
| S-11 | Recibos de entrega/lectura | S-05 | `MessageReceipts.tsx:10-40` | `markDelivered`, `markRead`; `receivedIds` | ninguna |
| S-12 | Avatar de autor | S-03/S-05 (ausente) | `views.tsx:42-44`, `PhotoPresentation.tsx:11-18` | `AuthorVM.authorAvatarPresentation`, `photo.readBlurred` | `presentation-flows.test.tsx:77-86` |
| S-13 | Presencia en sala | S-03 | `PresenceControls.tsx:12-37` | `presence.*`, stream `presence` | ninguna |
| S-14 | Navegación de chat | global | `AppShell.tsx:20-38,45,137-180` | — | `app-routing` / `route-coverage` |
| S-15 | Sidebar / drawer | — | **no existe** | — | — |
| S-16 | Contador de no leídos | S-04 | `privados/index.tsx:19` | `ConversationVM.unreadCount` | ninguna |
| S-17 | Insignias de rol/disponibilidad | — | **no existe** | **sin campo en el contrato** | — |
| S-18 | Reacciones | — | **no existe en chat** | **sin campo ni operación** | — |
| S-19 | Medios de chat | S-03/S-05 (placeholder) | `ChatParts.tsx:49` | `MediaPresentation`; **sin operación de lectura ni subida** | ninguna |
| S-20 | Estados de carga/error/vacío | todas | `ResourceView.tsx:8-64`; `StatePanel` | `Failure`, `Resource` | `resource-state-integrity.test.tsx` |

### 3.2 Detalle por superficie

**S-02 · Lista de salas.** `useOp('rooms.list')` con `pageLimitMax`. Cada fila: icono `#` sobre
`bg-brand-soft`, título, descripción truncada (`salas/index.tsx:16-20`). **No** muestra
participantes, presencia, último mensaje ni contador. `canRead` / `canSend` no se usan.

**S-03 · Hilo de sala.** Contenedor `h-[100dvh]` en móvil y `md:h-[calc(100dvh-4rem)]`
(`salas/$threadId.tsx:34`). `ThreadHeader title="Sala"` es **literal**: el nombre de la sala no se
muestra (`:35`). `PresenceControls` va entre cabecera y mensajes (`:37`). El envío pasa
`mediaObjectId: null` (`:40`). El composer se deshabilita si la capacidad no está, si la sala no
tiene `canSend` o si `rooms.list` aún no resolvió (`:47-55`). Un error del stream `presence` se
anuncia con `FormAlert tone="info"` (`:36`).

**S-04 · Bandeja privada.** Fila con `PhotoAvatar`, nombre, `lastMessage.content` truncado y
contador `unreadCount` en `bg-accent` (`privados/index.tsx:16-19`). Si el último mensaje es una
imagen, `content` es `null` y la fila queda con la segunda línea vacía: **hueco conocido**, no error.

**S-05 · Hilo privado.** `privateChat.open` da la contraparte y `canSend`; el título es el nombre de
la contraparte o «Chat privado» (`:33`). `MessageReceipts` hace scroll-observación al 75 % y sólo
marca lectura con `document.visibilityState === 'visible'` (`MessageReceipts.tsx:26-35`). El envío
también fuerza `mediaObjectId: null` (`:40`).

**S-06 · Solicitudes.** `SegmentedTabs` recibidas/enviadas, `PersonRow`, `Badge` de estado y
`RequestActions`. El estado textual cubre los cinco valores del contrato (`solicitudes.tsx:15`).

**S-09 · Burbuja.** `max-w-[78%]`; propia `bg-brand text-white`; recibida `bg-surface` con
`border-line`. Nombre del autor **sólo en recibidas** (`:47`). Cita con `blockquote` y
«Mensaje no disponible» si `reply.unavailable` (`:48`). Medio → texto «Imagen no disponible»
(`:49`). Recibo **sólo en propias** (`:51`). `ReportAction` por mensaje (`:52`). Responder es un
`IconButton` (`:53`). **No hay avatar, ni agrupación, ni insignias, ni reacciones, ni menú.**

**S-10 · Composer.** `form` sticky con `pb-safe` (`:82`). Fila de cita con nombre y contenido o
«Imagen» (`:83`). Error `role="alert"`; `BACKEND_NOT_READY` tiene copy propio («Enviar aún no está
habilitado. Tu mensaje no se envió.») (`:84`). `textarea` `rows=1`, `min-h-11 max-h-32`, label
`sr-only` «Mensaje», placeholder (`:86-88`). Botón con `aria-label="Enviar"`
(`:89`). **No hay emoji, ni adjuntar, ni Enter-para-enviar** (Enter inserta salto de línea; el envío
es el botón o el submit del formulario).

**S-14 · Shell.** `NAV` con seis entradas y Chat apuntando a `/chat/salas`
(`AppShell.tsx:21-28`). `activeNav` marca Chat para cualquier `/chat*` (`:34`). `inThread` detecta
`/chat/(salas|privados)/<id>` (`:45`) y oculta cabecera móvil (`:137`) y barra inferior
(`:156`), y quita el padding inferior del `main` (`:150`). **No hay drawer ni sidebar**: en
escritorio la navegación es la barra superior; en móvil, la inferior.

---

## 4 · Límites de integración

### 4.1 Las cuatro clases

| Clase | Definición | Puede tocarse sin ingeniería | Puede tocarse sin backend |
|---|---|---|---|
| **`VISUAL_ONLY`** | Marcado, clases, tokens, jerarquía, espaciado. Mismos datos y mismo comportamiento. | Sí | Sí |
| **`INTERACTION_LOCAL`** | Estado de cliente, gesto, teclado, portapapeles, agrupación derivada. Sin puerto nuevo. | Sí | Sí |
| **`CONTRACT_DEPENDENT`** | Requiere un campo u operación que hoy no está en `2.0.0-design.2`. | **No** — ingeniería posee el contrato | No |
| **`BACKEND_DEPENDENT`** | El contrato existe pero el adaptador no está certificado (`available: false`) o falta el sustrato. | Sí (UI honesta) | **No** — fail-closed |

Una misma pieza puede tener dos etiquetas (p. ej. avatar: `VISUAL_ONLY` para el hueco,
`BACKEND_DEPENDENT` para los bytes). Se anota la que **bloquea la entrega**.

### 4.2 Clasificación por elemento del objetivo

| Elemento del objetivo del owner | Clase | Bloqueo | Evidencia |
|---|---|---|---|
| Avatar por autor en salas | `VISUAL_ONLY` + `BACKEND_DEPENDENT` | `photo.readBlurred` no certificado | `AuthorVM` tiene presentación; `PhotoAvatar` ya la consume |
| Avatar desenfocado si la foto original no está autorizada | `VISUAL_ONLY` (reutiliza `BlurredAvatar`) | Igual que arriba | `models.ts:40-44`; `PhotoPresentation.tsx:11-18` |
| Nombre por autor, sin repetir en consecutivos | `INTERACTION_LOCAL` | Ninguno (dato ya presente) | `MessageVM.author.authorDisplayName` |
| Agrupación de mensajes consecutivos | `INTERACTION_LOCAL` | Ninguno, con regla de identidad segura | ver §4.3 |
| Máx. 2 insignias: rol + disponibilidad | **`CONTRACT_DEPENDENT`** | No hay campo de rol ni de disponibilidad | `ProfileVM` (`models.ts:52-57`), `AuthorVM` (`:48-51`) |
| Salas estilo Telegram | `VISUAL_ONLY` + las filas anteriores | Depende de piezas | — |
| Privados estilo Instagram/Messenger | `VISUAL_ONLY` | — | — |
| Gradiente Chactivo en privados | `VISUAL_ONLY` con token | No hay token de gradiente de chat | `styles.css:79` sólo define `bg-scrim` |
| Fotos en privados | **`NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT`** | Sin lectura de medios | §9 |
| Respuestas (cita) | Ya existe (`VISUAL_ONLY` para rediseñarla) | — | `ChatParts.tsx:48,83` |
| Swipe para responder en móvil | `INTERACTION_LOCAL` | Ninguno | `MessageInput.replyToMessageId` |
| Menú: 1.ª capa reacciones | **`CONTRACT_DEPENDENT`** | Sin reacciones de mensaje | §8 |
| Menú: 2.ª capa Ver perfil / Copiar / Reportar / Bloquear | `INTERACTION_LOCAL` (perfil, copiar) + `BACKEND_DEPENDENT` (bloquear) | `safety.block` no certificado | `SafetyActions.tsx`; `capabilities.json` |
| Reacciones | **`CONTRACT_DEPENDENT` + `BACKEND_DEPENDENT`** | Sin campo ni operación | §8 |
| Composer: texto | Ya existe | — | — |
| Composer: emoji | `INTERACTION_LOCAL` | Ninguno (inserta texto) | — |
| Composer: medios | **`CONTRACT_DEPENDENT` + `BACKEND_DEPENDENT`** | Sin operación de subida | §9 |
| Composer: sticky + safe-area | Ya existe | — | `ChatParts.tsx:82`; `styles.css:77` |
| Emojis visuales de Magic Patterns | `VISUAL_ONLY` | Licencia de assets y decisión de producto | — |
| Insignias de no leídos en nav | `CONTRACT_DEPENDENT` | No hay operación de conteo agregado | `ConversationVM.unreadCount` es por hilo |
| Sidebar / drawer | `VISUAL_ONLY` de shell | **Requiere aprobación de owner**: cambia navegación | `AppShell.tsx` |
| Punto de presencia en chat | `VISUAL_ONLY` (bandeja) + `CONTRACT_DEPENDENT` (sala) | `ProfileVM.presence` existe; lista de participantes en sala no | `ahora.tsx:33-40` ya lo hace para 1:1 |

### 4.3 Regla de agrupación (obligatoria si el prototipo agrupa)

Sólo se agrupan mensajes consecutivos **del mismo actor identificable**. El criterio es
`author.authorProfileId` cuando no es `null`; si es `null`, **no se agrupa nunca** — dos personas
distintas pueden llamarse igual y un `attribution: 'historical_snapshot'` puede no tener perfil.
La agrupación no puede ocultar la cita de un mensaje ni su marca de recibo.

### 4.4 Lo que el prototipo no puede introducir

- Datos de ejemplo en producción (`fixtures`, «50+ activos», testimonios, fechas inventadas).
- `filter: blur()` o `backdrop-filter` como sustituto del desenfoque de servidor.
- URLs de foto o de medio en el DOM antes de una acción permitida.
- Contadores o «escribiendo…» simulados sin stream real.
- Colores fuera de los tokens de `src/styles.css`.
- Un botón «Responder» como acción primaria en móvil (decisión del owner: swipe).
- Roles «Activo/Pasivo/Versátil» cableados a mano en la UI.

---

## 5 · Decisiones del owner que el prototipo no puede contradecir

Se conservan literalmente como restricciones de aceptación:

1. **Móvil primero, 390 px** como ancho de referencia.
2. **Salas con referencia Telegram**: avatar por autor, avatar desenfocado si la foto original no
   está autorizada, nombre, **máximo 2 insignias** (rol `Activo/Pasivo/Versátil`; disponibilidad
   `Ahora/Más tarde/Fin de semana`), mensajes consecutivos agrupados, identidad no repetida.
3. **Privados con referencia Instagram/Messenger**: más limpio, gradiente Chactivo, fotos,
   respuestas, reacciones, perfil, denunciar, bloquear.
4. **Responder en móvil sólo por swipe**, sin botón primario «Responder».
5. **Menú de mensaje en dos capas**: primera, reacciones; segunda, Ver perfil / Copiar / Reportar /
   Bloquear.
6. **Composer**: texto, emoji, medios, enviar, sticky, safe-area.
7. **Emojis**: colección visual la entrega Magic Patterns; sin definición Pro/Free todavía.

Advertencia de vocabulario: la taxonomía `Activo/Pasivo/Versátil` es **cerrada** y deja fuera
identidades (índice de UX olvidada, §4.4). El prototipo puede dibujarla porque el owner la pidió,
pero su implementación exige una decisión de producto y de contrato, no sólo UI.

---

## 6 · Auditoría de avatar y desenfoque

### 6.1 Camino aprobado

```
AuthorVM.authorAvatarPresentation (PhotoPresentation)
        ↓
PhotoAvatar (views.tsx:42-44)
        ↓
BlurredAvatar (PhotoPresentation.tsx:11-13)
        ├─ kind 'none'  → <Avatar name="" />            ← hueco visible, sin iniciales
        └─ kind 'blurred' → useOp('photo.readBlurred', { presentationHandle, photoVersion })
                            → Blob → URL.createObjectURL → <Avatar src>
                            → revoke en unmount/cambio de identidad
```

- La identidad del blob es `${scopeRevision}:${photoVersion}:${presentationHandle}`
  (`PhotoPresentation.tsx:16`). Cambia el scope, cambia la URL; no hay fuga entre actores.
- `aria-label` de la imagen desenfocada: `photo.alt || name` (`:17`).
- `Avatar` acepta `presence` y dibuja un punto verde para `online`/`recent`
  (`ui/Avatar.tsx:58-69`), **pero `PhotoAvatar` no lo propaga**. En chat no se usa hoy.
- `kind: 'none'` se renderiza con `name=""`: no hay iniciales ni nombre accesible. Es un hueco
  visual conocido; corregirlo es `VISUAL_ONLY`, no un cambio de contrato.

### 6.2 Original nunca público

`photo.readOriginal` sólo se invoca dentro de `PhotoControls` cuando
`useCapability('photo.readOriginal', photo.canOpenOriginal && photo.revealState === 'granted')`
es `true` (`PhotoPresentation.tsx:32-33,45,48`). El modal se monta sólo tras pulsar «Ver foto
original» (`:48`). No hay ninguna otra ruta que lea el original.

### 6.3 Riesgos al añadir avatares al chat

| Riesgo | Regla |
|---|---|
| Usar `Avatar src={...}` con una URL de backend | **Prohibido**: sólo `PhotoPresentation` |
| Desenfocar en cliente | **Prohibido**: el desenfoque es una variante de servidor |
| Reutilizar `photo.readBlurred` para medios de mensaje | **No es posible**: exige `photoVersion` que `MediaPresentation` no tiene |
| Cachear blobs entre hilos | **Prohibido**: la identidad incluye `scopeRevision` |
| Reintroducir iniciales con `name=""` | Corregir pasando `name` en `BlurredAvatar` (`VISUAL_ONLY`) |

**Veredicto de la auditoría:** el camino de avatar es correcto y reutilizable; el de medios de chat
no existe (§9).

---

## 7 · Swipe para responder: contrato técnico propuesto

> Referencia histórica: V1 lo implementó en `src/components/chat/ChatMessages.jsx:371-416` (gesto)
> y `:923-925` (transformación). **No se copia código**; se documenta el comportamiento observado
> para no perder decisiones ya tomadas.

### 7.1 Lo que V1 hacía (`EVIDENCE_CONFIRMED`)

- Sólo en vista móvil, sólo sobre mensajes **recibidos**, sólo si hay handler de respuesta.
- Sigue el eje X con amortiguación `dx * 0.65`, tope 78 px.
- Cancela si el movimiento vertical supera 40 px (intención de scroll).
- Umbral de disparo: **52 px**.
- La transformación se aplica al contenedor del mensaje; al soltar, vuelve a 0.

### 7.2 Contrato propuesto para V2 (no implementado)

| Aspecto | Propuesta | Motivo |
|---|---|---|
| Superficie | Sólo burbujas recibidas en `/chat/salas/$threadId` y `/chat/privados/$threadId` | No se responde a uno mismo |
| Eje | Bloqueo horizontal: si `|dy| > 40 px` antes de `|dx| > 12 px`, se cancela | Evita robar el scroll |
| Amortiguación | `min(dx * 0.65, 78)` | Continuidad perceptual |
| Umbral | **52 px** de desplazamiento amortiguado | Histórico validado |
| Feedback | Icono de respuesta que aparece progresivamente + `aria-live="polite"` al superar el umbral («Suelta para responder») | No depender sólo de color/movimiento |
| Cancelación | Volver por debajo del umbral, gesto vertical, `pointercancel`, cambio de hilo o de scope | Evita respuestas cruzadas |
| Al disparar | Fija la cita y enfoca el composer; **no envía** | El envío sigue siendo explícito |
| Movimiento reducido | Con `prefers-reduced-motion: reduce`, sin animación de retorno ni de aparición; el gesto sigue funcionando | A11y |
| Escritorio | Sin swipe; menú de mensaje con «Responder» o `R` con foco en la burbuja | El ratón no tiene gesto |
| Teclado | La burbuja recibida es enfocable; `R` abre la cita; `Escape` la cancela | Paridad funcional |
| Lector de pantalla | La acción está disponible en el menú, no sólo en el gesto | El gesto nunca es la única vía |
| Persistencia | La cita se limpia al cambiar `threadId` o `scopeRevision` | Ya es el patrón de `salas/$threadId.tsx:30-31` |

### 7.3 Por qué no rompe nada

`Composer` ya envía `replyToMessageId` y está probado que **no** envía un snapshot
(`chat-reply.test.tsx:22-25`). El gesto sólo alimenta el mismo estado `reply` que hoy alimenta el
botón. **No requiere contrato nuevo ni backend nuevo.**

---

## 8 · Reacciones: clasificación

### 8.1 Qué existe

| Pieza | Estado | Evidencia |
|---|---|---|
| `ProductRules.reactions: string[]` | Existe, es vocabulario global | `models.ts:181` |
| `OpinPostVM.myReactions`, `reactionSummary` | Existen, **sólo para OPIN** | `models.ts:74-75` |
| `opin.setReaction` | Existe | `ports.ts:42` |
| UI de reacciones | Sólo en `OpinActions.tsx:48` | botones con `aria-pressed` y contador |
| Reacciones en `MessageVM` | **No existen** | `models.ts:90-96` |
| Operación de reacción de mensaje | **No existe** | `ports.ts:50-61` |
| Evento de stream de reacción | **No existe** | `StreamEvent` sólo tiene `auth` e `invalidate` |

### 8.2 Veredicto

**`CONTRACT_CHANGE_REQUIRED` + `BACKEND_REQUIRED`.**

- El vocabulario de `ProductRules.reactions` **puede** ser la fuente de los emojis (es contrato y ya
  se publica), pero **su semántica es de OPIN**: `myReactions` y `reactionSummary` viven en el post,
  no en el mensaje. Reutilizarlos «artificialmente» obligaría a mentir sobre el modelo.
- Hace falta, como mínimo: un campo de reacciones en `MessageVM` (propia + resumen), una operación
  `messages.setReaction` o equivalente, y la invalidación en vivo del hilo.
- Mientras eso no exista, la primera capa del menú **no puede mostrar reacciones**. Puede mostrar
  el resto de la segunda capa.

### 8.3 Reglas si se aprueba el cambio

- Una reacción es idempotente por `(mensaje, actor, emoji)`; el cliente envía `desired: boolean`,
  nunca un contador.
- El contador mostrado es del servidor; no se incrementa optimistamente como confirmación.
- Emoji desconocido para la versión de reglas vigente → no se ofrece.
- Sin reacciones en mensajes históricos sin autor canónico, salvo que el contrato lo defina.

---

## 9 · Medios en privados

### 9.1 Auditoría

| Pregunta | Respuesta | Evidencia |
|---|---|---|
| ¿El contrato representa un medio? | Sí: `MediaPresentation` con `kind: 'image'`, handle opaco y `alt` | `models.ts:89` |
| ¿Hay forma de leer sus bytes? | **No.** `photo.readBlurred`/`readOriginal` exigen `photoVersion`; `MediaPresentation` no lo tiene | `ports.ts:84,90` |
| ¿Hay operación de subida de medios de chat? | **No.** `photo.beginUpload/upload/activate` son del pipeline de foto de perfil | `ports.ts:79-83` |
| ¿El cliente puede declarar ruta, MIME o autor? | **No.** `MessageInput` sólo acepta `mediaObjectId` | `ports.ts:10-13` |
| ¿La UI envía medios? | **No.** Siempre `mediaObjectId: null` | `salas/$threadId.tsx:40`; `privados/$threadId.tsx:40` |
| ¿La UI los muestra? | Sólo el texto «Imagen no disponible» | `ChatParts.tsx:49` |
| ¿Existe algún límite de tamaño/tipo de medio de chat? | **No** en `ProductRules` | `models.ts:179-183` |
| ¿Hay desenfoque/reveal para medios? | **No.** El reveal es de foto de perfil | `models.ts:40-44` |
| ¿La bandeja muestra algo si el último mensaje es imagen? | Segunda línea vacía (`content` es `null`) | `privados/index.tsx:18` |

### 9.2 Clasificación

- **Ver una foto en un privado:** `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` (falta lectura) **+
  `BACKEND_DEPENDENCY`** (falta almacenamiento/entrega autorizada).
- **Enviar una foto:** `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` (falta subida) **+
  `BACKEND_DEPENDENCY`**.
- **Miniatura/placeholder en la burbuja:** `VISUAL_ONLY`, pero **no puede simular** que la imagen
  existe: el copy honesto es el actual.

### 9.3 Requisitos que cualquier propuesta futura debe cumplir

1. Ruta de Storage privada por conversación; nunca URL pública.
2. Autorización de lectura por membresía **y** por bloqueo; el servidor decide, no el cliente.
3. El cliente envía `mediaObjectId`; jamás ruta, MIME ni autor.
4. Límites publicados en reglas (tamaño, tipos, dimensiones), no hardcodeados.
5. Estados de error reales: `PHOTO_PROCESSING`, `PHOTO_FAILED`, `CONSENT_REQUIRED`, `BLOCKED`.
6. Si el medio puede desenfocarse, el desenfoque es variante de servidor, con el mismo modelo de
   `PhotoPresentation` — pero `MediaPresentation` necesitaría `photoVersion` o un equivalente.
7. No se abre una capa nueva de Storage sin aprobación explícita.

**No se crea Storage, no se modifica `src/contracts/**`.**

---

## 10 · Insignias de rol y disponibilidad

### 10.1 Qué exponen los modelos

| Dato | Dónde | Estado |
|---|---|---|
| Nombre visible | `AuthorVM.authorDisplayName`, `ProfileVM.displayName` | Disponible |
| Foto (presentación) | `AuthorVM.authorAvatarPresentation`, `ProfileVM.photo` | Disponible |
| Presencia | `ProfileVM.presence`: `online \| offline \| hidden \| unknown` | Disponible en 1:1 y personas |
| Rol (`Activo/Pasivo/Versátil`) | — | **No existe** |
| Disponibilidad (`Ahora/Más tarde/Fin de semana`) | — | **No existe** |
| Disponibilidad declarada con caducidad | `app.getAvailability` declarado, sin adaptador | **No implementado** |
| Presencia de sala (quién está) | `presence.*` | `NOT_IMPLEMENTED_YET` |
| Lista de participantes de sala | — | **No existe** |

### 10.2 Veredicto

- **Insignias de rol:** `CONTRACT_CHANGE_REQUIRED` + **Agent 2**. Requiere campo en el modelo de
  perfil, reglas de qué valores existen, visibilidad y moderación de ese dato.
- **Insignias de disponibilidad:** `CONTRACT_CHANGE_REQUIRED` + `BACKEND_DEPENDENT`. Requiere el
  modelo de disponibilidad (probablemente Agent 2) y su caducidad.
- **Punto de presencia 1:1:** `VISUAL_ONLY` ya posible con `ProfileVM.presence`, reutilizando el
  patrón de `ahora.tsx:33-40`. No confundir con disponibilidad declarada.
- **Presencia en sala:** `BACKEND_DEPENDENT`; el flujo actual es un lease manual, no una lista de
  participantes.

### 10.3 Prohibiciones

- No inventar insignias con datos de fixture en producción.
- No derivar rol de la foto, del texto o del historial.
- No mostrar «Ahora» a partir de `presence === 'online'`: son conceptos distintos.
- No presentar el punto de presencia como prueba de participación (regla ya fijada en
  `CHACTIVO_PRESENCIA_NO_ES_PARTICIPACION`).

---

## 11 · Plan de pruebas

### 11.1 Anchos y dispositivos

| Clase | Ancho | Qué se verifica |
|---|---|---|
| Móvil pequeño | 320 px | Sin overflow horizontal; burbuja ≤ 78 %; composer usable |
| **Móvil de referencia** | **390 px** | Layout base del owner; safe-area inferior; swipe |
| Móvil grande | 430 px | Máx. ancho de burbuja; no estiramiento |
| Escritorio | 1280 px | `md:` activo; `h-[calc(100dvh-4rem)]`; sin barra inferior |
| Escritorio ancho | 1440 px | Contenedor de chat no se desborda; cabecera alineada |

### 11.2 Pruebas funcionales mínimas (cuando exista implementación)

1. Enviar mensaje: borrador se limpia sólo con éxito.
2. Fallo de envío: texto permanece y el reintento reutiliza `clientId`/`clientMutationId`.
3. Responder: se envía sólo `replyToMessageId`; cambiar de hilo limpia la cita.
4. Cambio de `scopeRevision`: no se filtran mensajes ni citas entre actores.
5. Swipe: dispara a ≥ 52 px; cancela con `dy > 40`; cancela con `pointercancel`.
6. Swipe + `prefers-reduced-motion`: sin animación, misma función.
7. Teclado: `R` responde, `Escape` cancela; foco visible.
8. Agrupación: mismo `authorProfileId` agrupa; `null` nunca agrupa; no oculta citas ni recibos.
9. Bandeja: `unreadCount` se muestra; último mensaje con medio no rompe la fila.
10. Marcado de lectura: no se envía con la pestaña oculta; no se repite el mismo id.
11. Estados: loading, vacío, error reintentable, `BACKEND_NOT_READY`, sin conexión.
12. `ResourceView` con `streamError`: aviso «Actualización en vivo no disponible», sin bloquear.

### 11.3 Pruebas de seguridad

| # | Verificación |
|---|---|
| SEC-1 | Ningún componente de chat recibe URLs de foto/medio; sólo `PhotoPresentation`/handle |
| SEC-2 | El original sólo se monta tras `canOpenOriginal` + `revealState === 'granted'` + capacidad |
| SEC-3 | El cliente no puede enviar autor, ruta de medio ni MIME |
| SEC-4 | Un `threadId` en la URL no concede acceso; `privateChat.open` autoriza en servidor |
| SEC-5 | Blobs se revocan al desmontar y al cambiar `scopeRevision` |
| SEC-6 | La cita no transporta contenido completo fuera del hilo |
| SEC-7 | Ningún contador de reacciones/no leídos se inventa en cliente |
| SEC-8 | `safety.report` y `safety.block` no se muestran operables si la capacidad no está |
| SEC-9 | El harness/QA nunca se importa desde producción (doble cerradura DEV+flag) |
| SEC-10 | Desenfoque sólo por variante de servidor, nunca por CSS |

### 11.4 Pruebas ya existentes que deben seguir verdes

`chat-reply.test.tsx`, `route-coverage.test.tsx`, `a11y-primitives.test.tsx`,
`resource-state-integrity.test.tsx`, `request-actions.test.tsx`, `presentation-flows.test.tsx`.
La suite completa son 394 pruebas en 35 archivos (auditoría final de estabilidad, Gate 10).

### 11.5 Huecos de prueba actuales

No hay prueba conductual de `MessageBubble`, `ThreadHeader`, `ChatTabs`, `MessageReceipts`,
bandeja privada, hilo de sala, presencia, agrupación ni swipe. Cualquier integración debe añadirlas
**antes** de declarar el chat terminado.

---

## 12 · Riesgos y modos de fallo

| Riesgo | Señal | Mitigación |
|---|---|---|
| El prototipo asume reacciones | Menú con primera capa de emojis | Marcar `CONTRACT_CHANGE_REQUIRED`; no dibujar lo que no envía |
| El prototipo asume fotos en privados | Burbuja con imagen | `NOT_IMPLEMENTABLE`; mantener «Imagen no disponible» |
| El prototipo asume insignias | Dos chips junto al nombre | `CONTRACT_DEPENDENT` + Agent 2 |
| Se sustituye `ThreadHeader` y se pierde el back | Sin forma de volver en móvil | `ThreadHeader` mantiene `back` y `aria-label="Volver"` |
| Se reemplaza `Composer` y se pierde el borrador | Texto desaparece al fallar | Probar los 3 invariantes en cada iteración |
| Se reemplaza el shell y aparece barra inferior en hilo | Doble navegación | Conservar `inThread` |
| Se añade un botón «Responder» primario | Contradice al owner | Rechazo en checklist |
| Se usa un gradiente fuera de tokens | Paleta infiel | Sólo tokens de `styles.css`; nuevo token = decisión |
| Se «arregla» el vacío de `kind:'none'` mostrando una URL | Fuga de foto | Sólo iniciales o placeholder, nunca `src` |
| Se cachean blobs entre hilos | Fuga entre actores | Identidad con `scopeRevision` |

---

## 13 · Lo que este documento no decide

- No decide el diseño visual del chat: eso es del prototipo.
- No decide la taxonomía de rol ni la de disponibilidad.
- No decide si habrá sidebar/drawer: es cambio de shell y decisión de owner.
- No decide la colección de emojis ni la licencia de sus assets.
- No decide Pro/Free.
- No propone cambios a `src/contracts/**`; sólo identifica qué haría falta.
- No implementa, no crea rutas, no crea componentes.

---

## 14 · Veredicto

`V2_CHAT_MAGIC_PATTERNS_INTEGRATION_PREP_READY`

Terreno preparado en modo `READ_ONLY / DESIGN_ONLY / PREPARATION_ONLY`.
**Ningún archivo de V1 o V2 modificado; ninguna ruta ni componente creado; sin backend, sin SQL,
sin Supabase, sin contratos, sin Production, sin deploy, sin commit.**

**Se detiene aquí y se espera el prototipo. No se implementa el nuevo Chat hasta aprobación
explícita del prototipo por el owner.**
