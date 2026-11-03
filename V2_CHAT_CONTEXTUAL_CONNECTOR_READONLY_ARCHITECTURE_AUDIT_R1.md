# V2_CHAT_CONTEXTUAL_CONNECTOR_READONLY_ARCHITECTURE_AUDIT_R1

**Modo:** STRICT READ_ONLY AUDIT  
**Fecha de auditoría:** 2026-10-31  
**Repositorio:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`  
**Frontend canónico:** `v2-integration/approved`  
**Backend objetivo:** Supabase

## 1. Alcance y regla de evidencia

Se inspeccionó únicamente el código existente del frontend canónico, sus contratos, manifiesto de capabilities y harness de revisión. No se ejecutaron cambios, migraciones, SQL, deploy ni implementación de candidatos.

Todas las recomendaciones se clasifican como `CURRENT_PRODUCT_CAPABILITY`, `PARTIAL_EXISTING_CAPABILITY`, `BACKEND_CERTIFICATION_PENDING`, `NEW_RESEARCH_CANDIDATE`, `REQUIRES_OWNER_DECISION`, `REQUIRES_OWNER_REOPEN` o `NOT_RECOMMENDED`. Las hipótesis no se convierten en requisitos.

## 2. Modelo de producto y límites

- **Ahora:** `DISCOVERY DASHBOARD`.
- **OPIN:** `INTENTION ENGINE`.
- **Chat:** `CONTEXTUAL CONNECTION ENGINE`.
- **Esencias:** `COMPLEMENTARY MICROCONTENT`, embebido en Ahora y OPIN; standalone `HIDDEN`.

Chat no debe convertirse en dashboard, rail de Esencias, feed OPIN ni grid de descubrimiento. El foco es la conversación y el conector contextual hacia persona, intención, privado y seguridad.

## 3. FROZEN_100 auditado

Se consideran fuera de alcance: `ChatShell`, lista de salas, header de sala, geometría del transcript, lenguaje visual de burbujas, panel de miembros, composer, responsive/mobile navigation, arquitectura desktop de tres columnas, presentación de Privados y Solicitudes, stickers, reacciones, replies, spacing, tipografía y colores de Chat.

Una capacidad futura que requiera modificar estos elementos es `REQUIRES_OWNER_REOPEN`. Este audit no los reabre.

## 4. Inventario real del Chat

| Área | Evidencia exacta | Comportamiento actual | Frozen | Reutilizable |
|---|---|---|---|---|
| Shell/listas | `src/components/v2/ChatShell.tsx:32-115` | Master pane + thread; mobile thread full-screen; tercera columna sólo con hilo y `xl` | Sí | Sí, no modificar |
| Tabs | `src/components/v2/ChatParts.tsx:41-83` | Links `Salas/Privados/Solicitudes`, badges desde lecturas reales | Sí | Sí |
| Header | `src/components/v2/ChatParts.tsx:92-130` | Back mobile, title/subtitle, leading y actions; foco al montar | Sí | Sólo como seam aprobado |
| Sala real | `src/routes/_app/chat/salas/$threadId.tsx:85-133` | Room read, notice, transcript, reply, composer, participantes/presencia | Sí | Lecturas/acciones existentes |
| Privado real | `src/routes/_app/chat/privados/$threadId.tsx:18-92` | Conversation read, transcript, receipts, reply y composer | Sí | Lecturas/acciones existentes |
| Mensaje | `src/components/v2/ChatParts.tsx:219-389` | Avatar/nombre informativos; acciones Responder, Copiar, Denunciar | Sí | `MessageVM.author` y menu como seam, con reopen |
| Reply | `src/components/v2/chat-reply-selection.ts:1-80`, `ChatParts.tsx:457-545` | Selección local, quote en composer y `replyToMessageId` | Sí | Sí, sin nueva semántica |
| Reacciones/stickers | `src/review/ReviewRoomThread.tsx:16-17,86-153`, `src/review/stickers.tsx` | Demo/review; producción no tiene operación de sticker en `MessageInput` | Sí | Review-only |
| Miembros | `src/components/v2/ParticipantsDrawer.tsx:7-37`, `ChatRoomInfo.tsx:35-49` | Drawer real con estado pendiente; presencia no certificada | Sí | Modal/drawer, no contenido inventado |
| Review Chat | `src/review/ReviewRoomThread.tsx:53-225`, `src/review/fixtures.ts:279-286` | Demo densa con miembros, chips, replies, reactions, media, sticker y navegación a perfil | No producción | Sólo evidencia visual |
| Privados | `src/components/v2/RequestsPane.tsx:45-116`, `ChatShell.tsx:200-280` | Lista/solicitudes, filtros y acciones contractuales | Sí | Sí, sujeto a capability |
| Safety | `src/components/v2/SafetyActions.tsx:9-38`, `ChatParts.tsx:268-271` | Report dialog real; block action en perfil; reporte de mensaje en menú | Sí | Sí, no duplicar botones permanentes |
| Perfil/preview | `src/routes/_app/personas.tsx:57-149` | `PersonCard` abre `QuickView` local como drawer; perfil completo por link | No Chat | Patrón parcial reutilizable |

## 5. Avatar y nombre: punto de integración

En producción, `MessageBubble` renderiza `ChatAvatar` en `ChatParts.tsx:294-296` y el nombre dentro de la burbuja en `:318`, sin `onClick`, `Link` ni callback de perfil. El menu de `:259-270` sólo contiene `Responder`, `Copiar texto` y `Denunciar`.

La evidencia review sí tiene una acción contextual: `ReviewRoomThread.tsx:145-147` ofrece `Ver perfil` y `:214-221` navega a `/u/$personId`. Es review-only y no constituye Quick Profile de producción.

**Conclusión:** no existe hook de avatar/nombre para Quick Profile en Chat. El mejor seam futuro es un callback local en `MessageBubble` o una acción adicional del menu existente; ambos tocan una superficie FROZEN_100 y requieren `OWNER_REOPEN`. El `Modal` global no necesita modificación: ya soporta portal, Escape, foco, inert y restore (`src/components/v2/ui/Modal.tsx:81-129`).

## 6. Datos para Quick Profile

| Dato | Estado verificable | Clasificación |
|---|---|---|
| user/profile id | `AuthorVM.authorProfileId`, `ProfileVM.id` | `ALREADY_AVAILABLE_IN_CHAT_PAYLOAD` |
| display name | `AuthorVM.authorDisplayName` | `ALREADY_AVAILABLE_IN_CHAT_PAYLOAD` |
| avatar blurred | `AuthorVM.authorAvatarPresentation`, `photo.readBlurred` | `ALREADY_AVAILABLE_IN_CHAT_PAYLOAD`; operación real certificada para bytes blurred |
| photo privacy/reveal | `PhotoPresentation` tiene estado/capabilities; reveal request ops no certificadas | `PARTIAL_EXISTING_CAPABILITY` |
| edad | no existe en `ProfileVM`/`AuthorVM` | `BACKEND_CONTRACT_REQUIRED` |
| barrio/comuna | sólo `city` en `ProfileVM`; no neighborhood | `BACKEND_CONTRACT_REQUIRED` |
| bio | `ProfileVM.bio` | `AVAILABLE_ELSEWHERE_FRONTEND`, backend capability no certificada |
| presencia | `ProfileVM.presence`; `presence.*` y realtime no certificados | `BACKEND_CERTIFICATION_PENDING` |
| intención/qué busca | no existe en Chat/ProfileVM | `BACKEND_CONTRACT_REQUIRED` / `NEW_RESEARCH_CANDIDATE` |
| OPIN activo | no existe `opinId` en `AuthorVM`, `ProfileVM`, `MessageVM` | `BACKEND_CONTRACT_REQUIRED` |
| rol | no existe en los view models | `SHOULD_NOT_BE_EXPOSED` hasta contrato explícito |
| block relationship | sólo booleanos `canBlock`/capability; no relación en payload | `BACKEND_CERTIFICATION_PENDING` |
| private relationship/request | `canRequestPrivateChat`/`canStartPrivateChat` en author/profile; no source/context | `PARTIAL_EXISTING_CAPABILITY` |

Abrir hoy un Quick Profile completo requeriría datos de Chat más una lectura `profile.get`; el manifiesto mantiene `profile.get` como `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false`, `BACKEND_NOT_READY` (`contracts/capabilities.json:141-149`). Un read-model/RPC compuesto podría reducir consultas, pero es investigación; no se diseña aquí.

## 7. Preservación de contexto

`useChatScroll` conserva el ref y sigue el final mientras el thread permanece montado (`src/components/v2/chat-scroll.ts:30-137`). `Modal` se monta en portal, bloquea scroll, aplica inert, captura Tab/Escape y devuelve foco (`src/components/v2/ui/Modal.tsx:25-129`). Por tanto, una Quick Profile como overlay local puede mantener sala, scroll y mensaje.

La navegación a perfil completo desmonta el thread (`ReviewRoomThread.tsx:220` y `routes/_app/u/$personId.tsx:18-47`); no existe snapshot de `roomId`, `messageId` o `scrollTop`, ni listener `popstate` específico. Browser Back vuelve a la ruta, pero no hay garantía de mismo mensaje/scroll. **Context restoration = PARTIAL_EXISTING_CAPABILITY.**

## 8. Responder en privado desde mensaje

El menu real no tiene `Responder en privado`; sólo `Responder` local al hilo (`ChatParts.tsx:259-270`). `MessageVM` sí expone `authorProfileId` y capacidades del autor (`contracts/models.ts:45-50`), y el payload de envío soporta `replyToMessageId` (`contracts/ports.ts:10-13,52-58`).

No existe un modelo de solicitud con `source`, `roomId`, `messageId` o excerpt seguro. `requests.send` acepta sólo `profileId`, `message` y mutation id (`ports.ts:46-49`). La quote disponible es para reply de la misma conversación, no para contexto de primer contacto. Clasificación: `NEW_RESEARCH_CANDIDATE` + `BACKEND_CONTRACT_REQUIRED` + `REQUIRES_OWNER_REOPEN` para el trigger del menu.

## 9. Sala → privado / solicitud

La UI de solicitudes existe (`RequestsPane.tsx:45-116`) y `RequestActions` implementa aceptar, rechazar, cancelar y abrir conversación cuando la capability lo permite (`RequestActions.tsx:9-20`). Personas también tiene `ContactAction` con `requests.send` y `privateChat.open` (`routes/_app/personas.tsx:83-113`).

Sin embargo, `requests.*` está `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false`, `BACKEND_NOT_READY` (`capabilities.json:350-389`), y `privateChat.*` está igualmente no disponible con faltantes de consentimiento, autoría, idempotencia, reply/media/receipts (`capabilities.json:394-456`). No hay entry point desde una sala real. Clasificación: `PARTIALLY_SUPPORTED`, `BACKEND_CERTIFICATION_PENDING`; no afirmar que hoy existe primer contacto productivo.

La política de investigación propuesta (no implementada) es: primer mensaje sólo texto, uno inicial, receptor puede aceptar/ignorar/bloquear/reportar; media bloqueada hasta aceptación. Requiere owner, safety y contrato antes de cualquier gate.

## 10. OPIN ↔ Chat

`OpinActions` cubre like, reaction, favorite, share, edición, estado, eliminación y report (`src/components/v2/OpinActions.tsx:13-53`), pero no contiene CTA de privado ni metadata de origen. El CTA `Escribir en privado` aparece sólo en la demo review y muestra bloqueo contractual (`src/review/HiddenSurfacesReview.tsx:102-107`).

`NotificationIntent` puede apuntar a `opin.postId` (`contracts/models.ts:121-124`), pero no existe `opinId` en una solicitud privada ni source/context en `PrivateRequestVM` (`models.ts:83-88`). Clasificación: `OPIN_CONTEXT_LINK_EXISTS = NO`; puente OPIN→Chat requiere contrato nuevo y decisión del owner. Mantener `ESENCIAS_IN_CHAT = NO` y `OPIN_FULL_FEED_IN_CHAT = NO`.

## 11. Seguridad contextual

`SafetyActions` tiene `ReportDialog`, `ReportAction` y `BlockAction` (`SafetyActions.tsx:9-38`). `MessageBubble` ya abre denuncia desde su menú (`ChatParts.tsx:268-270,384-386`). En review, reportar/bloquear son avisos locales pendientes de backend (`ReviewRoomThread.tsx:145-147`).

El manifiesto marca `safety.block`, `safety.unblock`, `safety.report` y listados como `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false`, con faltantes de efectos bilaterales, targets tipados y resúmenes seguros (`capabilities.json:614-665`). No hay que añadir botones permanentes al Chat. Mejor reutilización futura: menú contextual existente, sólo después de certificación.

## 12. Photo / reveal

`ChatAvatar` sólo lee bytes blurred mediante `photo.readBlurred` y revoca Blob URLs (`ChatParts.tsx:167-206`). `PhotoPresentation` permite `canRequestReveal`/`canOpenOriginal`, pero reveal request/response/cancel/revoke no están certificados (`capabilities.json:746-797`). Blurred Quick Profile es técnicamente reutilizable; mostrar original o iniciar reveal desde Chat queda `PARTIAL` y de prioridad inferior. No recomendar P0 automáticamente.

## 13. Presence

`PresenceControls` ofrece lease manual sólo cuando `presence.join/heartbeat/leave` están certificados; de otro modo muestra “se activará cuando el servicio esté certificado” (`PresenceControls.tsx:7-36`). `ChatRoomInfo` también mantiene la lista pendiente (`ChatRoomInfo.tsx:44-48`). El manifiesto marca presencia y `realtime.presence` no disponibles (`capabilities.json:493-521,878-885`).

**PRESENCE_REAL_CERTIFIED = NO.** Review participants y sus puntos verdes son QA-only (`ReviewRoomThread.tsx:63-75`). No mostrar online real en Production.

## 14. Responsive integration

La arquitectura actual ya separa mobile/desktop en `ChatShell.tsx:70-115`: mobile muestra el thread completo y desktop conserva panes; `Modal` usa drawer desktop y bottom sheet mobile (`Modal.tsx:131-180`). No se deben fijar dimensiones nuevas como 340px o 58svh. Para Quick Profile, el patrón compatible es overlay local: drawer/side panel en desktop y bottom sheet/drawer existente en mobile, sujeto a pruebas en 360×800, 390×844, 430×932, 768×1024 y 1440×900.

## 15. Progressive disclosure map

**Siempre visible:** sólo el Chat existente.  
**Nivel contextual 1:** Quick Profile desde avatar/nombre; `Responder en privado` desde el menu de mensaje, si el owner abre el seam.  
**Nivel secundario 2:** Ver perfil completo, Reportar, Bloquear y otras acciones de baja frecuencia.  
**Fuera de Chat:** rail/feed de Esencias, widgets de Ahora, feed completo de OPIN, edición de perfil, centro global de notificaciones y grid de discovery.

## 16. Matriz de capabilities

| Capability | UI actual | Handler actual | Contrato | Backend/certificación | Reutilizable | Trabajo nuevo | Frozen impact | Fase |
|---|---|---|---|---|---|---|---|---|
| Quick Profile | Parcial en Personas | `QuickView` local | ProfileVM parcial | No listo | Sí, patrón | Trigger + datos | Reopen MessageBubble | P0 research |
| Perfil completo | Sí | Link `/u/:id` | `profile.get` | No certificado | Sí | Context restore opcional | Navega fuera de Chat | P1 |
| Sala → privado | No | No | requests/privateChat | No disponible | Parcial desde Personas | UI + safety + backend | Reopen menu/room seam | P1 |
| Reply privately quote | No | Reply local solamente | No source metadata | No | Reply id sí | Contrato nuevo | Reopen message menu | P1 research |
| Private request | Sí en Solicitudes/Personas | Sí | `requests.*` | No certificado | Sí | Contexto/origen | Reopen trigger | P1 |
| Accept/ignore | Accept/reject; no ignore explícito | Sí | `requests.respond` | No certificado | Sí | Producto decide “ignore” | No shell | P1 |
| Block | Sí en Perfil/review | Sí | `safety.block` | No certificado | Sí | Certificación | Menu seam si Chat | P1 |
| Report | Sí en mensaje/Perfil/OPIN | Sí | `safety.report` | No certificado | Sí | Certificación | Menu ya existente | P1 |
| Mute/hide local | No evidence | No | No | No | No | Research/contract | No implementar | P2 |
| OPIN → privado | CTA sólo review | Review notice | No source field | No | Parcial visual | Contract + backend | Reopen OPIN/Chat seam | P1 research |
| Active OPIN in Quick Profile | No | No | No field | No | No | Contract + read model | Reopen trigger | P1 |
| Photo/reveal | Blur real; reveal UI separada | Parcial | Photo ports | Blur certified; reveal no | Sí blur | Safety/reveal | Overlay only | P2 |
| Presence | Pending/QA demo | Lease gated | presence ports | No certificado | Sí pending UI | Backend/realtime | Members frozen | P2 |
| Context restoration | Modal local | No route snapshot | No | Frontend partial | Modal yes | Snapshot/state | Additive utility | P0 research |

## 17. Mapa exacto de impacto futuro

| Candidato | Archivos probables | Deben permanecer intactos | Primitivas/contratos | Clasificación |
|---|---|---|---|---|
| Quick Profile | `src/components/v2/ChatParts.tsx` o seam wrapper nuevo; patrón `routes/_app/personas.tsx` | `ChatShell`, transcript, composer, layout | `Modal`, `ProfileVM`, `profile.get` | `REQUIRES_OWNER_REOPEN` + backend pending |
| Context restoration | nuevo helper aislado o estado de ruta | Chat geometry y shell | router, `useChatScroll`, Modal | `NEEDS_ISOLATION` |
| Reply privately | menu en `ChatParts.tsx`, `RequestActions` reutilizable | bubble geometry, composer | `requests.send`, nuevo source metadata | `REQUIRES_OWNER_REOPEN` + contract |
| Private request real | `RequestsPane`, adapters/backend Supabase | presentation congelada | requests/privateChat/safety | `WAIT_BACKEND` |
| Contextual safety | `SafetyActions`, menu existente | no botones permanentes | safety contracts/RLS | `WAIT_BACKEND`, reuse possible |

## 18. Conflictos y dependencias

1. Avatar/nombre clickable o nueva acción en el menu toca `MessageBubble`, por lo que requiere `OWNER_REOPEN` aunque el overlay pueda ser aditivo.
2. Navegar al perfil completo duplica el patrón Chat→Perfil→Atrás y no garantiza scroll; Quick Profile es preferible como investigación, no como implementación autorizada.
3. Private request y private chat no están certificados; no se debe abrir un privado por tener un `profileId` o un path.
4. OPIN source/context no existe; no asociar solicitudes por inferencia.
5. Safety UI existe, pero backend/RLS/certificación no; no presentar confirmación productiva desde review.
6. Presence demo no es presencia real.
7. Stacked overlays deben usar el Modal existente; no crear otra primitive ni modificarla sin regresión demostrada.

## 19. Gates futuros quirúrgicos (no ejecutar)

### Gate A — `V2_CHAT_QUICK_PROFILE_RESEARCH_AND_LOCAL_SURFACE_R1`

Scope: especificar contenido mínimo y probar una overlay local usando `Modal`, sin rediseñar Chat. Frozen boundaries: `ChatShell`, bubble geometry, composer y responsive. Frontend probable: nuevo componente local + un único callback seam en `ChatParts.tsx` sólo tras `OWNER_REOPEN`. Backend: `profile.get`/photo projection pendiente. Owner decision: **YES**. Production mutation: **NO**. Orden: primero.

### Gate B — `V2_CHAT_CONTEXT_RESTORATION_SPEC_R1`

Scope: snapshot/restore de room, message focus y scroll al cerrar overlay o volver. No elegir dimensiones ni animaciones definitivas. Frontend probable: helper de route/context y pruebas; no tocar layout. Backend: none. Owner decision: **YES**. Production mutation: **NO**. Dependencia: Gate A.

### Gate C — `V2_CHAT_REPLY_PRIVATELY_CONTRACT_RESEARCH_R1`

Scope: definir primer contacto, excerpt seguro, `roomId/messageId/opinId` opcionales y límites de media. Frontend probable: menu seam y `RequestActions`; backend/contract: requests/privateChat/safety. Owner decision: **YES**. Production mutation: **YES** sólo en gate backend posterior. Dependencia: research de safety.

### Gate D — `V2_CHAT_PRIVATE_REQUEST_BACKEND_CERTIFICATION_R1`

Scope: certificar requests, consent, block, rate limit, accept/reject/ignore, private conversation y realtime. Frontend existente permanece congelado. Backend: Supabase/RLS/RPC según contrato aprobado. Owner decision: **YES**. Production mutation: **YES**. Dependencia: Gate C.

### Gate E — `V2_CHAT_CONTEXTUAL_SAFETY_CERTIFICATION_R1`

Scope: certificar block/report desde el menu existente sin botones permanentes; auditar receipts, bilateral effects y RLS. Frontend: `SafetyActions`/menu sólo si el owner reabre. Backend: safety capability. Owner decision: **YES**. Production mutation: **YES**. Puede correr en paralelo con D sólo tras contrato.

## 20. Executive output

### WHAT EXISTS TODAY

Chat shell, listas, tabs, headers, transcript, composer, reply local, report UI, private/request presentation, profile navigation, photo blurred read y review harness existen. El review harness usa router real con import map y fixtures sólo en `/__review` (`scripts/review-harness-plugin.ts:6-27`, `review/shims/contracts-runtime.ts:1-5`).

### WHAT IS ALREADY PARTIALLY BUILT

Personas tiene QuickView drawer; MessageVM ya transporta author id/capabilities; Modal ya resuelve focus/inert/restore; requests/privateChat/safety tienen ports y UI; review demo prueba profile navigation, chips, replies y actions. Todo lo backend permanece no certificado salvo las operaciones de foto indicadas.

### WHAT IS MISSING

Hook de Quick Profile en avatar/nombre, campos de edad/barrio/intención/OPIN, source metadata para solicitud, primer contacto contextual, ignore/mute si se desea, presencia certificada y snapshot de scroll/focus a través de navegación.

### WHAT CAN BE ADDED WITHOUT REOPENING CHAT

Sólo investigación, especificación, tests de contexto y un componente overlay aislado. La capacidad productiva de abrirlo desde avatar/nombre no puede añadirse sin reabrir el seam de mensaje. Por eso no se declara ningún candidato productivo como `purely additive` en este audit.

### WHAT WOULD REQUIRE OWNER_REOPEN

Cambiar avatar/nombre a interactivo, añadir acción al menu de mensaje, alterar geometría o header/composer, modificar miembros/presencia, o introducir cualquier navegación que reinterprete las superficies FROZEN_100.

### TOP PREPRODUCTION CANDIDATES

1. Quick Profile + contenido mínimo.
2. Context restoration.
3. Reply privately / solicitud contextual.
4. Certificación de private request/private chat.
5. Safety contextual.

### DO NOT IMPLEMENT

No Esencias dentro de Chat, no feed OPIN completo dentro de Chat, no online real sin certificación, no privado directo sin consentimiento, no reveal por inferencia, no mute inventado, no stacked custom modal y no cambios visuales al Chat congelado.

## 21. Final flags

```text
CHAT_SHELL_MODIFICATION_REQUIRED = NO
QUICK_PROFILE_EXISTING_COMPONENT_REUSABLE = PARTIAL
QUICK_PROFILE_BACKEND_DATA_READY = PARTIAL
REPLY_PRIVATELY_UI_HOOK_EXISTS = NO
MESSAGE_QUOTE_CONTEXT_AVAILABLE = PARTIAL
PRIVATE_REQUEST_UI_EXISTS = YES
PRIVATE_REQUEST_BACKEND_EXISTS = PARTIAL
OPIN_CONTEXT_LINK_EXISTS = NO
BLOCK_UI_EXISTS = YES
BLOCK_BACKEND_CERTIFIED = NO
REPORT_UI_EXISTS = YES
REPORT_BACKEND_CERTIFIED = NO
PRESENCE_REAL_CERTIFIED = NO
PHOTO_REVEAL_READY = PARTIAL
CONTEXT_RESTORATION_READY = PARTIAL
FROZEN_CHAT_CAN_REMAIN_INTACT = YES
REQUIRES_OWNER_REOPEN_COUNT = 5
BACKEND_GAPS_COUNT = 7
CONTRACT_GAPS_COUNT = 4
PURELY_ADDITIVE_CANDIDATES_COUNT = 0

CODE_CHANGED = NO
FILES_MODIFIED = 0 (source files; report-only artifact created)
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

## 22. Estado y veredicto

El Chat actual puede permanecer intacto. La integración contextual es viable como investigación y como overlays locales aislados, pero las capacidades productivas están parcialmente construidas y bloqueadas por contrato/certificación/backend. Se requiere decisión explícita del owner antes de reabrir cualquier seam FROZEN_100.

**VEREDICTO:** `V2_CHAT_CONTEXTUAL_CONNECTOR_READONLY_ARCHITECTURE_AUDIT_R1_COMPLETE`

No se modificó código, contrato, backend, Supabase, producción ni deploy. STOP.
