# CHATACTIVO CHAT2-01 — Master Product Flow Audit

Estado: `CHAT2_01_PRODUCT_DECISIONS_REQUIRED`  
Fecha de auditoría: 2026-10-19 (America/Santiago)  
Propósito: reconstruir el producto visible actual antes del prototipo de Magic Patterns.

## 1. Alcance, evidencia e integridad

La auditoría fue estática y de solo lectura. Se revisaron `src/App.jsx`, páginas, componentes, contextos, hooks, servicios, configuración, migraciones, reglas, assets, documentación y pruebas. No se ejecutaron cuentas, mensajes, reportes, uploads ni escrituras remotas. No se modificó código de producto, backend, esquema, migraciones, RLS, RPC, CH-01, ni se hizo commit, push o deploy.

La línea base observada fue:

| Evidencia | Valor |
|---|---|
| HEAD | `4634076a547962c3584cf1a09f1ac8c967cacffd` |
| Estado inicial | árbol ya modificado por trabajo CH-01; no se hizo reset/clean/checkout |
| Rutas declaradas en `src/App.jsx` | 113 entradas, incluyendo aliases, trailing slash, legacy y dev-only |
| Archivos JSX bajo `src/pages`/`src/components` | 195 |
| Servicios exportados | 50 archivos; capacidades de auth, chat, social, OPIN, media, presencia, notificaciones y moderación |
| Pruebas de contrato ejecutadas | 7 archivos, 70 tests, `70 passed` |
| Cambios de producto durante esta auditoría | 0 |

El árbol compartido estaba en `MOVING_BASELINE`: había 143 archivos modificados/no rastreados antes de comenzar, muchos pertenecientes a CH-01. Las conclusiones describen el contenido leído en esa línea de trabajo y deben revalidarse si CH-01 sigue escribiendo los mismos archivos.

Este mismo archivo incorpora el cierre de completitud solicitado en la segunda pasada. Las etiquetas históricas de las secciones 2–10 se conservan para trazabilidad; cuando el Anexo F aporta evidencia más reciente, su `CURRENT_PRODUCT_TRUTH` prevalece sobre la etiqueta histórica. No se generó otro informe Markdown.

## 2. Clasificación y resumen ejecutivo

| Clasificación | Hallazgos de capacidad |
|---|---:|
| `YA_EXISTE` | 58 |
| `EXISTE_PERO_VISUALMENTE_CAMBIA` | 21 |
| `EXISTE_PARCIAL` | 27 |
| `NO_EXISTE` | 16 |
| `NO_APORTA` | 8 |
| `INCIERTO` | 19 |
| Total de afirmaciones clasificadas | 149 |

Las cifras son filas de capacidad auditadas, no cantidad de componentes. Una fila exige evidencia de archivo/componente, trigger, resultado y dependencia. Los detalles están consolidados en los anexos B–E de este mismo documento.

### Hallazgos críticos

1. **Eliminación de cuenta:** no existe pantalla, confirmación, reautenticación ni operación visible. `supabaseAuthService.resetPassword` sí existe, pero tampoco tiene ruta `/reset-password` ni UI.
2. **Bloqueo incompleto:** `blockService.blockUser` se invoca desde `UserActionsModal` con `window.confirm`, pero no hay UI de lista/desbloqueo. No se pudo probar en el front el efecto sobre OPIN, comentarios, discovery, notificaciones, presencia y conversaciones existentes.
3. **Reportes parciales:** `ReportModal` cubre usuario/mensaje desde chat con seis motivos; `AvatarMenu.handleReport` es un TODO que solo muestra “próximamente”. No hay evidencia de flujo completo para OPIN, comentario, media o mensaje privado.
4. **Invitación privada:** hay estados de solicitud enviada/recibida, aceptar/rechazar y toasts, pero la expiración, cancelación, duplicados, bloqueo mientras está pendiente y el efecto de rechazo no tienen una superficie completa verificable.
5. **Media privada:** `supabaseMediaService` soporta upload, pero la UI V2 debe confirmarse por estado de fallo/reintento/visor en cada superficie; no hay una única especificación consistente para avatar, OPIN, público y privado.
6. **Navegación móvil:** `ChatBottomNav` existe y contiene privados sugeridos/recientes, OPIN y Baúl condicional; la equivalencia completa con desktop y el comportamiento en todas las rutas no está formalizada.
7. **Moderación:** existen paneles admin, sanciones, tickets y alertas, pero el usuario reportante no tiene estado de seguimiento claro y las consecuencias visibles de moderación no son uniformes.
8. **Selective reveal:** no se encontró blur/reveal revocable de fotos equivalente a la hipótesis de producto; debe tratarse como futuro `NO_EXISTE`, no como funcionalidad actual.

## 3. Inventario de rutas

### Superficies principales

| Ruta | Pantalla/componente | Acceso | Resultado actual |
|---|---|---|---|
| `/` | `SEOLandingHome` | público | landing SEO; CTA lleva a chat/auth |
| `/auth` | `AuthPage` | público | login/registro, edad >=18, rol y aceptación de normas |
| `/home`, `/inicio`, `/lobby` | `LobbyPage` | protegido; guests según `authGuard` | lobby con entradas a chat, OPIN, Baúl, eventos y modales |
| `/chat/:roomId` | `ChatPage` | público/guest autenticado según sala | mensajes, presencia, reacciones, reportes, privados y media |
| `/opin` | `OpinFeedPage` | público | feed de OPIN, estados, reacciones, comentarios y CTA privado |
| `/opin/new` | `OpinComposerPage` | protegido | crear intención OPIN; sustituir/eliminar intención activa |
| `/baul` | `BaulPage` | layout principal | tarjeta diaria, likes/matches/actividad; varias piezas pausadas o condicionadas |
| `/profile` | `ProfilePage` | protegido | edición, avatar/foto, favoritos, comentarios, verificación, ticket |
| `/profile/:userId` | `ProfileViewPage` + `PublicProfileView` | público | perfil de otro usuario y botón de mensaje; acciones sociales vienen de modales |
| `/premium` | `PremiumAccessRoute` | registrado o notice público | página informativa; checkout no operativo |
| `/normas-comunidad` | `CommunityPolicyPage` | público | normas, seguridad, sanciones y privacidad |
| `/faq`, `/preguntas-frecuentes` | `FAQPage` | público | preguntas frecuentes |
| `/anonymous-chat` | `AnonymousChatPage` | público | superficie anónima separada |
| `/thread/:threadId` | `ThreadDetailPage` | público | legacy/foro no indexable |
| `/admin`, `/admin/tickets`, `/admin/tickets/:ticketId` | `AdminPage`, `AdminTicketsPage`, `TicketDetailPage` | protegido; rol efectivo se verifica dentro | reportes, analytics, sanciones, tickets, notificaciones y herramientas admin |

### Aliases, legacy y rutas internas

Las rutas `/gay`, `/landing`, `/chat-gay-chile`, regionales (`/ar`, `/br`, `/mx`, `/es`, ciudades), `/hetero/*`, `/mas-30`, `/santiago` y `/global` son landings/SEO. `/chat`, `/chat/global`, `/chat/conversas-libres`, `/chat/amistad`, `/chat/quedar-ya`, `/chat/gaming` y `/chat-secondary/:roomId` muestran aviso legacy o redirigen a `/chat/principal`. `/anonymous-forum`, `/foro-gay`, `/gaming` y `/video-chat-gay` redirigen a la sala principal. `/test`, `/test-modal` y `/es-test` solo se registran en desarrollo. El wildcard `*` redirige a `/chat/principal`; por tanto no hay pantalla 404 independiente.

### Apéndice A — las 113 entradas declaradas

La siguiente lista se extrajo literalmente de las etiquetas `<Route path>` de `src/App.jsx`. Las barras finales son aliases independientes para el router, aunque comparten pantalla.

`/test`, `/test-modal`, `/`, `/gay`, `/gay/`, `/landing`, `/landing/`, `/chat-gay-chile`, `/chat-gay-chile/`, `/chat-gay-santiago-centro`, `/chat-gay-santiago-centro/`, `/hetero`, `/hetero/`, `/hetero/chat`, `/hetero/chat/`, `/hetero/amistad`, `/hetero/amistad/`, `/argentina`, `/ar`, `/modal-arg`, `/modal-arg/`, `/brasil`, `/br`, `/modal-br`, `/modal-br/`, `/mexico`, `/mx`, `/mx/cdmx`, `/modal-mx`, `/modal-mx/`, `/españa`, `/es`, `/es/madrid`, `/modal-es`, `/modal-es/`, `/es-test`, `/es/`, `/mx/`, `/ar/`, `/br/`, `/mx/cdmx/`, `/ar/buenos-aires`, `/ar/buenos-aires/`, `/es/madrid/`, `/br/sao-paulo`, `/br/sao-paulo/`, `/argentina/`, `/brasil/`, `/mexico/`, `/españa/`, `/argentina/buenos-aires`, `/argentina/buenos-aires/`, `/brasil/sao-paulo`, `/brasil/sao-paulo/`, `/home`, `/inicio`, `/lobby`, `/auth`, `/normas-comunidad`, `/faq`, `/preguntas-frecuentes`, `/global`, `/gaming`, `/video-chat-gay`, `/video-chat-gay/`, `/mas-30`, `/santiago`, `/chat/conversas-libres`, `/chat/conversas-libres/`, `/chat`, `/chat/`, `/chat/global`, `/chat/global/`, `/chat/hablar-primero`, `/chat/hablar-primero/`, `/chat/mas-30`, `/chat/mas-30/`, `/chat/santiago`, `/chat/santiago/`, `/chat/es-main`, `/chat/es-main/`, `/chat/br-main`, `/chat/br-main/`, `/chat/mx-main`, `/chat/mx-main/`, `/chat/ar-main`, `/chat/ar-main/`, `/chat/amistad`, `/chat/amistad/`, `/chat/quedar-ya`, `/chat/quedar-ya/`, `/chat/gaming`, `/chat/gaming/`, `/chat/:roomId`, `/chat-secondary/:roomId`, `/anonymous-chat`, `/anonymous-forum`, `/anonymous-forum/`, `/foro-gay`, `/foro-gay/`, `/thread/:threadId`, `/baul`, `/opin`, `/opin/new`, `/profile/:userId`, `/profile`, `/premium`, `/premium/`, `/admin`, `/admin/tickets`, `/admin/tickets/:ticketId`, `/admin/cleanup`, `*`.

### Guardas y navegación

`PrivateRoute` usa `resolveProtectedRoute` y muestra “Verificando sesión…” mientras hidrata; sin autorización envía a `/auth`. `HomeRoute` envía al chat principal si no hay usuario. `LandingRoute` redirige a `/home` o `/chat/principal` para usuarios registrados. El refresh conserva la sesión mediante `AuthContext`; la sesión expirada cae en `/auth` cuando el guard recibe usuario nulo. No hay deep-link público documentado para abrir una conversación privada ni una notificación con destino validado en todas las variantes.

## 4. Navegación y controles globales

`Header` ofrece Chat (`/chat/principal`), OPIN (`/opin`) y Baúl cuando `ENABLE_BAUL`; en desktop agrega avatar menu, campana de notificaciones y enlaces de ayuda. `ChatBottomNav` adapta Chat, OPIN, Baúl y una bandeja de privados en móvil. `AvatarMenu` ofrece inicio, perfil, editar perfil, cambiar foto, ajustes de notificaciones, admin y cerrar sesión. Para invitados ofrece cambiar nombre, crear perfil/iniciar sesión y un “Hacer denuncia” que actualmente es un TODO.

`Footer` enlaza FAQ, términos, privacidad, aviso legal y “Centro de Seguridad”; este último emite `openDenunciaModal`, pero la existencia de un listener global debe verificarse antes de prototipar como flujo funcional. `OfflineNotice` muestra offline/reconectando; `ErrorBoundary` permite recargar o volver a inicio.

## 5. Matriz de capacidades por dominio

| Dominio | Evidencia actual (archivo → trigger → resultado) | Clasificación |
|---|---|---|
| Entrada/SEO | `App.jsx` → cargar ruta → landing regional/redirect/chat | `YA_EXISTE` |
| Login | `AuthPage` → submit email/password → `AuthContext.login`, toast y destino redirect | `YA_EXISTE` |
| Registro | `AuthPage` → edad, rol, checkbox normas → `AuthContext.register`, perfil y destino | `YA_EXISTE` |
| Invitado | `GuestUsernameModal`/`signInAsGuest` → alias/edad/normas → sesión anónima y límites | `YA_EXISTE` |
| Verificación de email | servicios Firebase/Supabase disponibles, no hay pantalla de verificación visible | `INCIERTO` |
| Recuperar contraseña | `supabaseAuthService.resetPassword` → email `/reset-password`; no existe ruta/UI | `EXISTE_PARCIAL` |
| Logout | `AvatarMenu`/`ProfilePage` → `logout` → `/landing` o estado guest | `YA_EXISTE` |
| Eliminar cuenta | búsqueda de UI/servicios no encontró operación de cuenta | `NO_EXISTE` |
| Perfil propio | `ProfilePage`/`EditProfileModal` → guardar → actualización de perfil | `YA_EXISTE` |
| Avatar/foto | `AvatarSelector`, `PhotoUploadModal`, `photoUploadService` → picker/compress/upload | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| Perfil público | `ProfileViewPage` → `/profile/:userId` → `getPublicProfileExtended` | `YA_EXISTE` |
| Like | OPIN `toggleLike`; Baúl `darLike` → persistencia y contadores | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| Favorito | `UserActionsModal` → add/remove → lista propia, límite 15, toast | `YA_EXISTE` |
| Bloquear | `UserActionsModal` → confirm → `blockUser` → toast | `EXISTE_PARCIAL` |
| Desbloquear | `blockService.unblockUser` existe; no entry point visible | `EXISTE_PARCIAL` |
| Reportar usuario/mensaje | `ReportModal` → motivo → `createReport` → toast | `EXISTE_PARCIAL` |
| OPIN crear | `OpinComposerPage` → texto/intención → `createOpinPost` | `YA_EXISTE` |
| OPIN editar/eliminar | `OpinCard`/composer → service → soft delete/status | `YA_EXISTE` |
| OPIN reacciones | `OpinCard` → emoji → `toggleReaction` | `YA_EXISTE` |
| OPIN comentarios | `OpinCommentsModal` → add/delete/reply preview | `YA_EXISTE` |
| OPIN report/block | no trigger equivalente completo en card/comment | `INCIERTO` |
| Chat público | `ChatPage`/`ChatMessages`/`ChatInput` → send/subscribe/reaction/delete | `YA_EXISTE` |
| Chat público media | `ChatInput` → picker/upload → preview/send; fallos dependen de servicio | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| Presencia | `presenceService` → join/heartbeat/typing → columnas y dots | `YA_EXISTE` |
| Invitar a privado | `socialService`, `PrivateChatRequestModal`, invite toast → request/accept/reject | `EXISTE_PARCIAL` |
| Chat privado | `PrivateChatContext`/`PrivateChatWindowV2` → inbox, send, reply, receipts, typing | `YA_EXISTE` |
| Chat privado media | `supabaseMediaService.uploadPrivateChatPhotoToSupabase` + V2 UI | `EXISTE_PARCIAL` |
| Notificaciones | `NotificationBell`, panels, `socialService`/system service → badge, read, delete | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| Discovery/personas | lobby, presencia, sugerencias privadas y comunas; no search único | `EXISTE_PARCIAL` |
| Baúl | `BaulPage`, tarjeta/matches/actividad/metricas | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| Reglas/legal | footer, `CommunityPolicyPage`, notice en registro | `YA_EXISTE` |
| Ajustes | `AvatarMenu` push interests; `AjustesModal` contiene CTA Próximamente | `EXISTE_PARCIAL` |
| Premium | `/premium`, límites y CTA Premium | `EXISTE_PARCIAL` |
| Moderación admin | `AdminPage`, `moderationService`, `sanctionsService`, tickets | `YA_EXISTE` |
| PWA/offline | splash PWA, install banner, OfflineNotice | `EXISTE_PERO_VISUALMENTE_CAMBIA` |

## 6. Estados globales que deben entrar al prototipo

| Área | Estados evidenciados |
|---|---|
| Auth | hidrata, loading, credenciales inválidas, usuario inexistente, bloqueado, demasiados intentos, red caída, registro edad/rol/normas inválidos |
| Chat público | loading, sala vacía, error de carga, offline, reconnecting, unread/new marker, typing, upload/send failure, mensaje borrado, moderado, bloqueado |
| Chat privado | inbox vacío, request pending/received, unread, typing, older messages, read/delivered, failure/retry, contact-share locked/revocable, partner blocked/deleted |
| OPIN | loading skeleton, feed vacío contextual, error, post pausado/cerrado/deleted, comments loading/error, invite error |
| Perfil | profile loading/not found, oculto, guest restrictions, missing avatar, favorites loading/empty, verification progress |
| Media | picker cancel, invalid MIME/size, compress, progress, preview, failure, delete, signed URL refresh |
| Seguridad | report validation/error/success, block confirmation/success/failure, sanction/ban, removed-content placeholder |
| Navegación | session pending, protected redirect, legacy notice, fallback wildcard, offline notice, ErrorBoundary |

## 7. Dependencias de backend y orfandad

### Inventario de servicios orientado a capacidades visibles

| Servicio | Métodos relevantes | Superficie UI | Resultado auditado |
|---|---|---|---|
| `supabaseAuthService.js` / `AuthContext.jsx` | `signUpWithEmail`, `signInWithEmail`, `signInAnonymously`, `signOut`, `resetPassword`, `updatePassword` | `/auth`, guest modal | signup/login/logout visibles; recovery/update password sin pantalla |
| `userService.js` / `supabaseProfileService.js` | `createUserProfile`, `getUserProfile`, `getPublicProfileExtended`, `updateUserProfile`, `updateSupabaseProfile`, `updateSupabasePreferences` | `ProfilePage`, `EditProfileModal`, `ProfileViewPage` | perfil propio/público visible |
| `blockService.js` | `blockUser`, `unblockUser`, `isBlocked`, `isBlockedBetween`, `subscribeToBlockedUsers` | `UserActionsModal`, `ChatPage` | block visible; unblock/list no |
| `reportService.js` | `createReport`, `getUserReports`, `getAllReports`, `updateReportStatus` | `ReportModal`, `AdminPage` | user/message + admin status; OPIN/private/media incompleto |
| `chatService.js` / `supabaseChatService.js` | `sendMessage`, `subscribeToRoomMessages`, `addReactionToMessage`, `deleteMessageWithMedia`, `markMessagesAsRead`, `updateMessage` | `ChatPage`, `ChatMessages`, `ChatInput` | público realtime y delete/reaction |
| `presenceService.js` / `supabasePresenceService.js` | `joinRoom`, `leaveRoom`, `subscribeToRoomUsers`, `updateTypingStatus`, `setAvailabilityForConversation` | room sidebars, typing, private window | presencia/typing visible; privacy/multi-tab no probado |
| `socialService.js` / `supabasePrivateChatService.js` | `sendPrivateChatRequest`, `respondToPrivateChatRequest`, `getOrCreatePrivateChat`, `sendMessageToPrivateChat`, `sendRichPrivateChatMessage`, `subscribeToPrivateInbox`, `addToFavorites`, `getFavorites` | action modal, request toast/modal, private V2, profile | mayoría visible; edge states parciales |
| `supabaseMediaService.js` / `photoUploadService.js` | `uploadProfilePhotoToSupabase`, `uploadPrivateChatPhotoToSupabase`, `uploadPublicChatPhotoToSupabase`, `uploadOpinPhotoToSupabase`, `deleteSupabaseMedia` | photo modal, chat input, OPIN composer | upload surfaces; policy/error parity incompleta |
| `opinService.js` / `supabaseOpinService.js` | `createOpinPost`, `getOpinFeed`, `editOpinPost`, `deleteOpinPost`, `toggleLike`, `toggleReaction`, `addComment`, `deleteComment`, `updateOpinStatus` | OPIN feed/card/composer/comments | visible y persistente |
| `systemNotificationsService.js` / `userNotificationDispatchService.js` | `createSystemNotification`, `subscribeToSystemNotifications`, `markNotificationAsRead`, `deleteNotifications`, `dispatchUserNotification` | bell/panels/admin broadcast | visible; destinos y duplicados parciales |
| `pushNotificationService.js` | `requestNotificationPermission`, `savePushInterestPreferences`, `updateAppBadge` | avatar notification settings | visible para registrado; permission denied visible |
| `sanctionsService.js` / `moderationService.js` | `createSanction`, `checkUserSanctions`, `moderateMessage`, `resolveModerationAlert` | login gate, ChatPage, AdminPage | admin/backend y algunos mensajes |
| `ticketService.js` | `createTicket`, `getUserTickets`, `subscribeToTicket`, `sendTicketMessage`, `updateTicketStatus` | profile ticket, admin tickets | visible |
| `tarjetaService.js` / `supabaseBaulService.js` | `crearTarjetaAutomatica`, `darLike`, `verificarMatch`, `obtenerMisMatches`, `enviarMensajeTarjeta`, `dejarHuella` | Baúl/card/matches/activity | visible, feature/legacy parity pendiente |
| `eventosService.js` | `obtenerEventosVisibles`, `unirseAEvento`, `registrarParticipacionEvento`, `desactivarEvento` | lobby/event banners/calendar | visible parcial |
| `geolocationService.js` | `requestAndSaveLocation`, `getUserLocation`, `disableUserLocation` | comuna/location prompts | backend/service; UI completa incierta |
| `rewardsService.js` | `subscribeToUserRewards`, `applyRewardToUser`, `revokeReward` | reward modal/profile badges | visible en listener, consecuencias de entitlement parciales |

### Capacidades backend sin una superficie de usuario completa

`resetPassword`, `unblockUser`, `getUserReports`, `getFavoriteAudienceCount`, `getPrivateChatSharedContacts`, `respondToPrivateChatContactShare`, `deleteSupabaseMedia`, `markIncomingMessagesStatus`, `getOpinPostsForAdmin`, `updateUserPreferences`, varios métodos de ticket y las consultas de sanción tienen servicio, pero no un journey de usuario final completo o verificable. Deben clasificarse como `BACKEND_WITHOUT_UI` o como superficie admin antes del handoff.

### Controles de UI sin backend/resultado completo

`AvatarMenu.handleReport` solo muestra “Sistema de denuncias próximamente disponible”; `AjustesModal` presenta funcionalidad futura; botones de premium conducen a una página informativa sin compra; varias acciones de perfil dependen de `UserActionsModal` y no están presentes directamente en `PublicProfileView`; no hay delete-account action. Son `UI_WITHOUT_BACKEND` o `PARTIAL_FLOW`.

## 8. Consecuencias cross-feature (resumen)

| Acción | Perfil | Discovery | OPIN/comentarios | Público | Privado | Favoritos | Notificaciones | Presencia |
|---|---|---|---|---|---|---|---|---|
| Bloquear | botón y toast; perfil destino no especificado | exclusión no probada | filtro no probado | filtro por `isBlockedBetween` en ChatPage | error `BLOCKED`; cierre/conversación existente no especificado | no se elimina explícitamente | no se purgan explícitamente | no se documenta |
| Desbloquear | sin entry point | no verificado | no verificado | no verificado | no verificado | no verificado | no verificado | no verificado |
| Favorito | lista propia, máximo 15 | integración parcial | ninguna consecuencia probada | ninguna | ninguna | persistencia y remove | no hay notificación social confirmada | muestra online en lista |
| Reportar | ReportModal desde chat; perfil no uniforme | no | no | mensaje reportable | participante/mensaje no uniforme | no | admin puede actualizar estado | sanciones admin |
| Eliminar cuenta | no implementado | desconocido | desconocido | desconocido | desconocido | desconocido | desconocido | desconocido |
| Eliminar OPIN | soft delete propio | desaparece del feed de servicio | comentarios dejan de ser accesibles según query | n/a | invitaciones derivadas no documentadas | n/a | destino de notificación no documentado | n/a |
| Aceptar invitación | abre privado | candidato queda en privado | OPIN puede ser fuente | n/a | conversación creada/activa | n/a | notification read | presencia privada |

## 9. Completeness proof

| Requisito | Resultado |
|---|---|
| A. 100% rutas clasificadas | **Parcial:** las 113 entradas están enumeradas en el apéndice y agrupadas por pantalla; las rutas lazy legacy requieren validación visual adicional. |
| B. Navegación completa | **Parcial:** Header, bottom nav, avatar y footer mapeados; listeners globales y equivalencia móvil/desktop pendientes. |
| C. Controles primarios | **Parcial:** controles de auth/chat/OPIN/profile/admin mapeados; secundarios de componentes legacy y admin requieren inventario lineal adicional. |
| D. Servicios | **Parcial:** exports listados y orfandades señaladas; falta prueba runtime de cada provider Firebase/Supabase. |
| E. Tests | **Cumplido para suite existente:** 7 archivos, 70/70; no prueba journeys completos ni UI de cuenta borrada. |
| F. Text search | **Cumplido:** búsquedas de bloquear/desbloquear/reportar/eliminar/favoritos/privado/invitar/foto/perfil/normas/mensaje/reacción/notificación. |
| G. Orphan detection | **Parcial:** backend sin UI y UI sin backend principales identificados; faltan componentes admin/legacy de baja prioridad. |
| Blueprint Magic Patterns | **Cumplido en documentos asociados**, condicionado a cerrar críticos. |

## 10. Decisión de handoff

**Registro histórico de la primera pasada:** `CHAT2_01_INCOMPLETE_AUDIT`. En esa fecha todavía faltaba separar ausencia de evidencia y decisión de producto. El cierre actualizado, con esos huecos clasificados y con su evidencia, está en el Anexo F como `CHAT2_01_PRODUCT_DECISIONS_REQUIRED`.

---

# Anexo B — Catálogo unificado de pantallas

Cada pantalla conserva entry/exit, acciones, estados y clasificación. `S42–S44` son huecos actuales que deben aparecer en el prototipo futuro.

| ID | Ruta/modal | Entry points y propósito | Acciones / exits | Estados exigidos | Clasificación |
|---|---|---|---|---|---|
| S01 | `/` SEO home | entrada pública y landings regionales | CTA → chat/auth | first/returning/redirect | `YA_EXISTE` |
| S02 | `/auth` login | Header, CTA, protected redirect | login, registro, volver | credenciales, red, banned | `YA_EXISTE` |
| S03 | `/auth` registro | tab/quick signup | edad, rol, email, password, normas → home | validación, duplicado, weak password | `YA_EXISTE` |
| S04 | guest identity modal | landing/chat | nombre, edad, normas → chat | loading/error/duplicate | `YA_EXISTE` |
| S05 | `/home` lobby | sesión/login | sala, OPIN, Baúl, eventos, signup | loading/no rooms/guest gate | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S06 | `/chat/:roomId` shell | lobby, SEO, deep link | sidebar/header/bottom nav | loading/unauthorized/legacy | `YA_EXISTE` |
| S07 | public room messages | ChatPage | send, reply, react, delete, report, profile | loading/empty/offline/reconnect/send failure/moderated | `YA_EXISTE` |
| S08 | public chat input | room shell | text, emoji, quick phrase, comuna, photo | validation/limit/upload progress/failure | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S09 | room user/profile modal | avatar/message | profile, private, favorite, comment, block, report | guest/blocked/deleted | `EXISTE_PARCIAL` |
| S10 | report modal | message/user/security candidate | reason → create report | guest/missing reason/success/error | `EXISTE_PARCIAL` |
| S11 | private invite toast | realtime notification | accept/decline/close timeout | pending/duplicate/expiry | `EXISTE_PARCIAL` |
| S12 | private request modal | sender/receiver request | accept/reject/close | sender pending/receiver decision | `YA_EXISTE` |
| S13 | private inbox sheet | mobile nav/global window | search, suggested, recent, open/close/remove | empty/unread/loading | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S14 | private chat V2 | profile/inbox/invite | text/photo/reply/emoji/receipts/typing/contact share | loading/older/failure/retry/blocked/deleted | `EXISTE_PARCIAL` |
| S15 | `/opin` feed | Header/bottom nav | create/filter/comments/react/profile/private invite | skeleton/empty/error/paused/closed/deleted | `YA_EXISTE` |
| S16 | `/opin/new` composer | feed CTA/protected redirect | text/status/publish/replace/cancel | validation/limit/duplicate active | `YA_EXISTE` |
| S17 | OPIN card | feed | reaction/comments/delete own/Baúl/private | stable/paused/closed/media error | `YA_EXISTE` |
| S18 | OPIN comments modal | card | add/delete/quick reply/invite | loading/empty/blocked/error | `YA_EXISTE` |
| S19 | `/baul` | lobby/header | card, like, visit, huella, match, message | empty/day rotation/auth gate | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S20 | Baúl editor | own card | edit intent/profile/hours/photo | validation/save error | `EXISTE_PARCIAL` |
| S21 | Baúl matches/activity | card CTA | profile/message/read | empty/unread/loading | `EXISTE_PARCIAL` |
| S22 | `/profile` | avatar menu | edit/avatar/photo/favorites/comments/ticket/verify/logout | loading/missing/upload failure | `YA_EXISTE` |
| S23 | edit profile modal | own profile | save/cancel fields | unsaved/validation | `YA_EXISTE` |
| S24 | avatar/photo modals | profile/avatar | choose/upload/remove | cancel/MIME/size/progress/failure | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S25 | `/profile/:userId` | OPIN/chat/favorites/notifications | back/profile/send | loading/not found/hidden/blocked/deleted | `EXISTE_PARCIAL` |
| S26 | favorites modal | own profile | select → actions → public profile | loading/empty/removed | `YA_EXISTE` |
| S27 | notification panel | bell | destination/read/delete | empty/unread/stale destination | `EXISTE_PARCIAL` |
| S28 | notification interests | avatar menu | push permission/toggles | denied/guest restriction | `YA_EXISTE` |
| S29 | `/premium` | limits CTA/nav | information → chat/auth | no checkout/expired entitlement | `EXISTE_PARCIAL` |
| S30 | `/normas-comunidad` | footer/registration | read legal/safety | version/mobile | `YA_EXISTE` |
| S31 | `/faq` | footer | read/back | static loading/error | `YA_EXISTE` |
| S32 | footer security | footer | emits `openDenunciaModal` | listener absent/unknown | `INCIERTO` |
| S33 | offline notice | network loss | reconnect/retry implicit | offline/reconnecting/online | `YA_EXISTE` |
| S34 | PWA splash/install | standalone/banner | dismiss/install | first session/unsupported | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S35 | `/admin` dashboard | admin menu | analytics/reports/notifications/moderation/rooms | denied/empty/error | `YA_EXISTE` |
| S36 | admin report card | reports tab | status/open chat/sanction/resolve/reject | loading/no reports/concurrency | `YA_EXISTE` |
| S37 | admin sanctions | report/user | warning/mute/ban/restore | permission/confirm/failure | `YA_EXISTE` |
| S38 | `/admin/tickets` | profile/admin | list/search/status/assign | empty/unauthorized/realtime | `YA_EXISTE` |
| S39 | ticket detail | ticket list | message/status/priority/assign | send failure/closed | `YA_EXISTE` |
| S40 | legacy notice | archived chat routes | CTA principal | no independent content | `NO_APORTA` |
| S41 | wildcard fallback | unknown route | redirect principal | no 404 detail | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S42 | account deletion | settings/profile expected | warning/reauth/final cleanup | all consequences | `NO_EXISTE` |
| S43 | password recovery | login expected | email/reset route | invalid/expiry | `EXISTE_PARCIAL` |
| S44 | blocked users list | settings expected | unblock | empty/blocked profile | `EXISTE_PARCIAL` |

Regla de prototipo: cada pantalla debe tener variantes `loading`, `empty`, `error`, `permission denied`, `not found`, `blocked`, `deleted`, `offline/reconnecting` cuando aplique.

# Anexo C — Catálogo unificado de journeys

| ID | Journey y secuencia | Resultado actual | Clasificación |
|---|---|---|---|
| J01 | visitante → landing → guest/auth → chat | edad/normas condicionan guest | `YA` |
| J02 | registro → edad/rol/email/password/normas → home | perfil básico y redirect | `YA` |
| J03 | login → sanciones → redirect/home | errores y banned toast | `YA` |
| J04 | avatar/profile → logout → landing | sesión limpia | `YA` |
| J05 | login → `resetPassword` | no link ni `/reset-password` | `NO` |
| J06 | perfil propio → edit → save | campos, avatar, fotos, intereses, comuna, visibilidad | `YA` |
| J07 | chat → avatar → perfil público | modal, `/profile/:id`, back | `YA` |
| J08 | OPIN → autor/comment → perfil | acción depende de card/modal | `PARCIAL` |
| J09 | user action → favorite toggle | persistencia, límite 15, toast | `YA` |
| J10 | user action → confirm → block | toast; cross-feature incompleto | `PARCIAL` |
| J11 | blocked list → unblock | service sin entry point | `NO` |
| J12 | chat user → report modal → reason → report | success/error; guest → auth | `PARCIAL` |
| J13 | OPIN/comment → report | trigger completo no demostrado | `INCIERTO` |
| J14 | private/media → report | UI uniforme no demostrada | `INCIERTO` |
| J15 | OPIN → composer → publish | active intent y replacement | `YA` |
| J16 | OPIN card → reaction/comments/profile/private | interacción visible | `YA` |
| J17 | OPIN own intent → pausado/cerrado/delete | lifecycle visible | `YA` |
| J18 | room → validate/moderate → send → realtime | optimistic/failure/retry/reconnect | `YA` |
| J19 | public media → compress/upload/preview/send | failure matrix incompleta | `PARCIAL` |
| J20 | public message → reply/react/delete/report/block | moderation parcial | `PARCIAL` |
| J21 | profile → private request/open | depende del servicio/estado | `PARCIAL` |
| J22 | invite received → accept/reject | toast/modal y pending sender | `YA` |
| J23 | invite duplicate/expire/cancel/block/report | state machine incompleta | `PARCIAL` |
| J24 | private inbox → text → receipts/typing | V2/context/service | `YA` |
| J25 | private photo → upload/viewer/send | failure/retry incierto | `PARCIAL` |
| J26 | private → report/block/contact share | report entry incompleta | `PARCIAL` |
| J27 | favorites → profile → remove | empty/max 15 | `YA` |
| J28 | notifications → destination/read/delete | producer/destination parcial | `PARCIAL` |
| J29 | notification settings → permission/toggles | persistence y denied | `YA` |
| J30 | settings → blocked users → unblock | missing UI | `NO` |
| J31 | settings → delete account | absent | `NO` |
| J32 | Baúl → card like/visit/huella/match | feature/legacy states | `PARCIAL` |
| J33 | events → calendar/reminder/join | services y popup | `PARCIAL` |
| J34 | admin → reports → sanction/status/chat | user status sparse | `YA` |
| J35 | login/chat → sanctions → denial/mute/ban | visible | `YA` |
| J36 | network loss → offline → reconnect | global notice; parity variable | `PARCIAL` |

**Bloqueo:** `UserActionsModal` → `window.confirm` → `blockService.blockUser` → toast. `ChatPage` usa `isBlocked/isBlockedBetween` y algunos sends devuelven `BLOCKED`; no hay evidencia suficiente para eliminar favorito, ocultar OPIN/comentarios, excluir discovery, purgar notificaciones/presencia, cerrar conversación, ocultar media, mostrar unblock o definir la vista recíproca.

**Eliminación de cuenta:** no hay entry point ni service method conectado; quedan sin definir perfil, OPIN, comentarios, mensajes, favoritos, bloqueos, reportes, media, notificaciones, presencia, reactivación y registro posterior.

# Anexo D — Máquina de estados relacionales

```mermaid
stateDiagram-v2
  [*] --> strangers
  strangers --> viewed: open profile / click avatar
  viewed --> liked: OPIN/Baúl like
  viewed --> favorited: addToFavorites
  favorited --> viewed: removeFromFavorites
  viewed --> invite_sent: sendPrivateChatRequest
  invite_sent --> invite_received: notification subscription
  invite_received --> private_active: accept
  invite_received --> strangers: reject
  invite_sent --> strangers: timeout/close (UI not proven)
  invite_sent --> blocked_pending: block while pending (not proven)
  private_active --> blocked: blockUser
  blocked --> viewed: unblockUser (service exists; UI absent)
  viewed --> reported: createReport
  private_active --> reported: report participant/message (UI partial)
  liked --> private_active: open private CTA
```

`liked` es like de OPIN/Baúl; `favorited` es perfil guardado. No deben fusionarse.

| A bloquea a B | Evidencia/estado |
|---|---|
| A/B ve perfiles | matriz completa no demostrada; `getPublicProfileExtended` puede seguir abriendo |
| Mensajería | algunos caminos devuelven `BLOCKED`; reciprocidad exacta parcial |
| Discovery | no hay filtro único documentado |
| Conversación existente | cierre/preservación no especificados |
| OPIN/comentarios | consecuencia UX no definida (`NO_EXISTE`) |
| Favoritos/likes | no hay limpieza visible |
| Invitación pendiente | cancelación/invalidación no visible |
| Notificaciones/presencia/media | purge, privacidad y ocultación no probados |
| Desbloquear | `unblockUser` existe, sin botón/lista |

| Estado de invitación | Trigger / servicio | Resultado |
|---|---|---|
| `no_relationship` | user action / `UserActionsModal` | CTA privado con gates |
| `invite_sent` | `sendPrivateChatRequest` | modal sender; auto-close 5 s |
| `invite_received` | notification / invite toast/modal | accept/reject; auto-close 10 s |
| `private_active` | accept / `getOrCreatePrivateChat` | ventana persistente |
| `rejected` | `respondToPrivateChatRequest(false)` | feedback; reenvío no claro |
| `cancelled` | no trigger encontrado | `NO_EXISTE` |
| `expired` | timers/local memory | persistencia UX parcial |
| `duplicate` | service guards/limits | visual no uniforme |
| `blocked_pending` | block durante request | `INCIERTO` |
| `reported_pending` | report request/user | `INCIERTO` |

| Acción | Efectos visibles | Efectos faltantes |
|---|---|---|
| Like | toggle/contador y match Baúl según servicio | notificación social uniforme |
| Favorite | toast, lista, límite 15, remove | notificación y bloqueo cruzado |
| Report | `reports`, admin inbox, success/error | status al reportante, duplicate safeguard, OPIN/private/media |
| Block | confirm/toast, algunos sends bloqueados | matriz completa, unblock, cleanup |
| Delete OPIN | soft delete y filtro active | notificaciones/invites derivados |
| Delete message | borrado y media en algunos paths | placeholder uniforme y paridad private/public |
| Accept invite | private chat, unread/read/presence | dedupe y expiry |
| Delete account | nada | cadena completa de consecuencias |

# Anexo E — Especificación consolidada para Magic Patterns

## Tesis y navegación futura

Chatactivo es la red social de lo que está pasando ahora: entrar, descubrir con quién vale la pena hablar ahora, pasar de OPIN a reacción, conversación y conexión privada.

```mermaid
flowchart TD
  Landing[Landing / SEO] --> Auth[Acceso / Registro]
  Landing --> Chat[Chat principal]
  Auth --> Home[Home / Lobby]
  Home --> Chat
  Home --> Opin[OPIN]
  Home --> Baul[Baúl]
  Chat --> Profile[Perfil público]
  Opin --> Profile
  Baul --> Profile
  Profile --> Private[Invitación / Chat privado]
  Chat --> Private
  Opin --> Private
  Home --> Own[Mi perfil]
  Own --> Settings[Ajustes y seguridad]
  Settings --> Blocked[Usuarios bloqueados]
  Settings --> Delete[Eliminar cuenta]
  Settings --> Notifications[Notificaciones]
```

## Prioridad del prototipo

| Prioridad | Must exist | Variantes obligatorias | Evidencia actual |
|---|---|---|---|
| P0 | landing → guest/auth → chat | first/returning, age gate, redirect | SEO/Auth/Guest |
| P0 | login/register | invalid, banned, network, duplicate, norms | AuthContext/AuthPage |
| P0 | public room | empty/loading/offline/reconnect/unread/typing | ChatPage/Messages/Input |
| P0 | profile action sheet | private/favorite/comment/block/report/guest | UserActionsModal |
| P0 | invite state machine | sent/received/accept/reject/expiry/duplicate | request modal/toast/social |
| P0 | private chat | text/photo/reply/receipts/typing/failure/blocked | PrivateChatWindowV2 |
| P0 | OPIN | active/paused/closed/deleted/reaction/comment error | feed/composer/comments |
| P0 | account deletion | warning/reauth/final/post-delete | gap actual |
| P0 | blocked users/unblock | list/empty/confirm/restored relationship | gap actual |
| P0 | report | user/message/OPIN/comment/private/media/status | modal actual parcial |
| P1 | own profile/media | edit/cancel/upload/crop/delete photo | profile/services |
| P1 | favorites | list/empty/max 15/removed user | profile/favorites |
| P1 | notifications | social/system/private/badge/read/delete/destination | panels/services |
| P1 | Baúl/admin moderation | card/match/activity; reports/sanctions/tickets | services/pages |
| P2 | PWA/offline/push | install/denied/reconnect | PWA/offline components |

## Current truth vs recommendation

| Área | CURRENT_PRODUCT_TRUTH | CHAT2_REDESIGN_RECOMMENDATION |
|---|---|---|
| Auth | Firebase/Supabase email/password, guest anonymous, edad/rol/normas | entry única, redirect preservado, recovery y session state visibles |
| Home | lobby mixto con feature flags y legacy CTAs | dashboard “Ahora”: personas, room, OPIN pulse, inbox |
| Chat | room realtime, moderación, presencia y widgets | shell único con state strip y progressive disclosure |
| Profile actions | private/favorite/comment/block y report parcial | action sheet de seguridad con consecuencias y undo seguro |
| Block | service y guards; efecto cruzado no documentado | matriz explícita, discovery/mensajes/invites y ubicación de unblock |
| Report | seis motivos desde chat | wizard contextual, duplicate protection y destino de estado |
| OPIN | feed, intent statuses, reactions/comments | pulse live con estados e invitación privada explícitos |
| Private | ventana persistente, inbox, requests, typing, receipts | inbox-first móvil y estados sent/received/pending/blocked |
| Media | compresión/upload multi-superficie; parity incierta | contrato compartido MIME/size/progress/cancel/retry/viewer/privacy |
| Notifications | social/private/system panels | destinos tipados, unread/read/delete, stale destination |
| Legal | policy page, footer y aceptación en registro | safety center desde cada acción de riesgo |
| Premium | página informativa y límites; sin checkout | secundario hasta tener entitlement; no inventar checkout |
| Selective reveal | no equivalente encontrado | concepto futuro: blur, reveal explícito, revoke, signed original |

## Matriz de estados del prototipo

```mermaid
flowchart LR
  Happy[Happy path] --> Loading
  Happy --> Empty
  Happy --> Error
  Happy --> Permission
  Happy --> Blocked
  Happy --> Deleted
  Happy --> Offline
  Offline --> Reconnecting --> Happy
```

Incluir `loading`, `empty`, `error`, `permission denied`, `not found`, `blocked`, `deleted user/content`, `offline`, `reconnecting`, `retry`, unread, pending, typing, upload progress y moderation placeholder.

No crear checkout Premium, selective reveal ni foro activo sin evidencia. Mantener separadas las etiquetas “actual” y “recomendado”. El estado actualizado de completitud queda documentado en el Anexo F.

---

# Anexo F — Cierre de completitud y reconciliación de hallazgos

## F.1 Método, alcance y veredicto

Esta pasada aplica el prompt `CHATACTIVO_CHAT2_01_MASTER_FLOW_COMPLETENESS_CLOSURE` sobre el árbol existente. Fue una inspección estática y de solo lectura: búsquedas de texto, lectura de componentes/servicios/migraciones, inventario de rutas y controles, hashes de evidencia y la suite contractual existente. No se crearon cuentas, no se enviaron mensajes/reportes/uploads, no se ejecutaron escrituras remotas y no se tocaron código de producto, backend, esquema, RLS, RPC, CH-01, commits, push ni deploy.

**Veredicto final:** `CHAT2_01_PRODUCT_DECISIONS_REQUIRED`.

La auditoría técnica queda cerrada porque cada hueco P0 tiene ahora una verdad observable, una capacidad backend explícita o una ausencia demostrada. Persisten decisiones de producto que no se pueden inferir del código: semántica de borrado, alcance exacto del bloqueo, cobertura de reportes que hoy no tiene trigger, expiración/cancelación de invitaciones, limpieza de media, preferencias de notificaciones y paridad final móvil. No queda un `INCIERTO` P0 sin dueño; los `INCIERTO` residuales son preguntas de decisión o de validación visual/runtime, no afirmaciones inventadas.

### F.1.1 Conteo consolidado después del cierre

| Métrica | Resultado revalidado | Lectura |
|---|---:|---|
| Entradas `<Route>` | 113 | incluye aliases, trailing slash, legacy y dev-only |
| Archivos JSX en páginas/componentes | 195 | inventario estático |
| Superficies modal/drawer/sheet/dialog/toast/prompt nombradas | 45 | heurística por nombre de archivo; no equivale a instancias montadas |
| Pantallas catalogadas | 44 | Anexo B |
| Journeys catalogados | 36 | Anexo C |
| Afirmaciones de capacidad de la primera pasada | 149 | se conservan como histórico |
| `YA_EXISTE` / visual / parcial / no / no aporta / incierto históricos | 58 / 21 / 27 / 16 / 8 / 19 | no se reescriben para no perder trazabilidad |
| `INCIERTO` P0 después del cierre | **0** | cada P0 tiene verdad actual o decisión explícita |
| Decisiones de producto requeridas | 12 | F.7 |
| Capacidades backend sin UI final | 9 | F.4 |
| UI sin backend/resultado completo | 5 | F.4 |
| Tests contractuales | **7 archivos, 70/70** | `npm test` ejecutado en esta pasada |

## F.2 Matriz de verdad actual por dominio

### F.2.1 Cuenta: eliminación y recuperación de contraseña

| Capacidad | CURRENT_PRODUCT_TRUTH | Evidencia | Clasificación de cierre |
|---|---|---|---|
| Eliminar cuenta desde UI | No hay ruta, CTA, modal, confirmación ni reautenticación. El texto “Derecho al Olvido” de `GamingLandingPage` es marketing y no una operación. | búsquedas en `src`; no aparece `deleteAccount`/`deleteUser` de auth | `NO_UI` |
| Borrado de perfil en Supabase | Existe política `profiles_delete_self` (`id = auth.uid()`). `profiles.id` referencia `auth.users(id) ON DELETE CASCADE`; filas dependientes de perfil usan cascades o `SET NULL` según tabla. | `202608270004_rls_storage_realtime.sql`, `202608270001_identity_profiles.sql`, `202608270002_chat_private_moderation.sql`, `202608270003_opin_baul_media.sql` | `BACKEND_CAPABILITY_WITHOUT_UI` |
| Borrado de identidad `auth.users` | No se encontró llamada cliente ni función/RPC de administrador que elimine la identidad. Borrar `profiles` no prueba que la cuenta Auth quede eliminada. | `supabaseAuthService.js` exporta login/logout/recovery/update, no delete | `TECHNICAL_GAP` |
| Cascada de datos | Mensajes públicos/privados, membresías, presencia, notificaciones, bloqueos, reportes del denunciante, tickets y varias filas sociales dependen de perfil; reportes sobre el usuario y targets de moderación tienen `SET NULL` en partes del esquema. El objeto físico de Storage no tiene limpieza demostrada. | migraciones 001–004 y 002 | `CURRENT_TRUTH_WITH_PRODUCT_DECISION` |
| Recuperar contraseña | `resetPassword(email)` llama `auth.resetPasswordForEmail` con redirect `/reset-password`; `updatePassword` existe. No existe ruta ni pantalla `/reset-password`. | `src/services/supabaseAuthService.js`, `src/App.jsx`, `AuthPage.jsx` | `BACKEND_CAPABILITY_WITHOUT_UI` |
| Reautenticación, token inválido/expirado y retorno | No hay estados UI observables. | ausencia de ruta/componente | `PRODUCT_DECISION_REQUIRED` |

**Decisiones necesarias:** si eliminar cuenta borra identidad o solo perfil, qué datos se anonimizan, cómo se limpian objetos Storage, si existe ventana de gracia, cómo se informa el cascado de OPIN/comentarios/favoritos/bloqueos/reportes/tickets/Baúl, y qué UX cubre recuperación inválida/expirada.

### F.2.2 Bloqueo y desbloqueo

| Superficie | CURRENT_PRODUCT_TRUTH | Clasificación |
|---|---|---|
| Crear bloqueo | `UserActionsModal`, `UserProfileModal`, chat privado y Baúl invocan `blockUser`; hay confirmación/toast. RLS exige que el actor sea `blocker_id`. | `YA_EXISTE` |
| Consultar relación | `isBlocked`, `isBlockedBetween` y suscripción de bloqueados existen. | `BACKEND_CAPABILITY` |
| Mensajería privada | `get_or_create_direct_conversation`, `send_private_request`, `send_private_message` y replies consultan ambos sentidos y levantan `BLOCKED`. | `YA_EXISTE_TECHNICALLY` |
| OPIN, comentarios y Baúl | `opinService`, `tarjetaService` y acciones sociales también consultan `isBlockedBetween` en operaciones relevantes; no se demostró una política única de ocultamiento retroactivo del feed ya cargado. | `EXISTE_PARCIAL` |
| Descubrimiento/presencia/favoritos/notificaciones | No existe una regla central que purgue o filtre todas estas listas al crear el bloqueo. | `PRODUCT_DECISION_REQUIRED` |
| Desbloqueo | `unblockUser` y delete RLS existen, pero no hay lista de bloqueados, entry point, confirmación ni estado restaurado en UI. | `BACKEND_CAPABILITY_WITHOUT_UI` |
| Bloquear con conversación abierta | Se rechazan nuevos accesos/envíos; no se define si el hilo existente se cierra, se conserva en solo lectura o se oculta. | `PRODUCT_DECISION_REQUIRED` |
| Desbloquear | La fila puede desaparecer y las RPC futuras dejan de devolver `BLOCKED`; no hay UX para reanudar ni criterio de historial. | `PRODUCT_DECISION_REQUIRED` |

### F.2.3 Reportes y moderación

| Target | Trigger/UI actual | Backend/destino | Cierre |
|---|---|---|---|
| Usuario público | `ReportModal` desde chat y `DenunciaModal` desde Centro de Seguridad/Footer cuando `LobbyPage` escucha el evento. | `createReport` inserta `reported_user_id`, razón, detalle y notifica al denunciante. | `EXISTE_PARCIAL` |
| Mensaje público | `ReportModal` recibe `messageId`; admin puede revisar/eliminar. | `reports.message_id`, `getAllReports`, `admin_update_report_status`. | `EXISTE` |
| Participante privado | `PrivateChatWindow` abre report dialog y reporta al participante con `context: private_chat`. | `reported_user_id`; seguimiento en notificación/admin. | `EXISTE_PARCIAL` |
| Mensaje privado específico | El diálogo privado no pasa `privateMessageId`; la columna/backend sí existe. | `private_message_id` disponible en esquema/servicio. | `BACKEND_CAPABILITY_WITHOUT_UI` |
| OPIN/post | No se encontró trigger de reporte en card/feed/composer. | La tabla report admite target, pero no hay entry point. | `NO_UI` |
| Comentario/perfil photo | No se encontró trigger contextual. | No hay flujo de adjuntar evidencia ni target normalizado probado. | `NO_UI` |
| Media pública/privada | El botón de evidencia de `DenunciaModal` dice “Función en desarrollo”; no hay reporte sobre imagen/video desde visor. | Upload de media existe por otros motivos, no como evidencia de denuncia. | `NO_UI` |
| Motivos/validación | General: Acoso, Violencia, Drogas, Ventas, Otras + descripción/usuario; chat: seis motivos, sin texto libre. | Inserción requiere sesión Supabase. | `EXISTE_PARCIAL` |
| Guest | `ReportModal` redirige a `/auth`; `DenunciaModal` queda deshabilitada o devuelve error si Supabase/auth no está disponible. | No hay política única de guest. | `PRODUCT_DECISION_REQUIRED` |
| Duplicados | No se encontró constraint o deduplicación explícita por denunciante/target/ventana. | Servicio acepta nuevas filas. | `PRODUCT_DECISION_REQUIRED` |
| Seguimiento del denunciante | `getUserReports` y notificaciones de recepción/estado existen; no hay historial de reportes de usuario dedicado. | `reportService.js`, `ReportStatusDropdown`. | `BACKEND_CAPABILITY_WITHOUT_UI` |
| Admin | `AdminPage`/`ReportStatusDropdown` listan, resuelven/descartan y notifican. | RPC admin y auditoría de moderación. | `YA_EXISTE_ADMIN` |

### F.2.4 Invitación privada y máquina de estados

| Estado/transición | Supabase directo | Firestore/grupo/UX | Cierre |
|---|---|---|---|
| Enviar | RPC `send_private_request`; evita duplicado pendiente en la misma dirección y bloquea ambos sentidos. | Toast/modal muestran “enviada”. | `YA_EXISTE` |
| Recibir | Notificación persistida `private_request`; panel permite aceptar/rechazar. | Toast se auto-cierra a 10 s, pero no borra la fila. | `YA_EXISTE` |
| Aceptar | RPC crea/recupera conversación y marca `accepted`; envía `private_request_accepted`. | Abre privado. | `YA_EXISTE` |
| Rechazar | RPC marca `rejected`; no crea conversación. | Panel muestra rechazado. | `YA_EXISTE` |
| Reenviar después de rechazo | El índice único solo cubre `pending`; el RPC permite una nueva solicitud posterior. No existe copy/CTA dedicado de “reenviar”. | Sin botón explícito. | `EXISTE_PARCIAL` |
| Cancelar por emisor | No hay RPC/UI observado que marque `cancelled` para la solicitud directa. | `cancelled` existe en check de tabla, pero no en el journey. | `BACKEND/SCHEMA_WITHOUT_UI` |
| Expiración directa | `private_requests` no tiene `expires_at` ni job/trigger de timeout. | El cierre visual de toast/modal no expira la solicitud. | `PRODUCT_DECISION_REQUIRED` |
| Expiración de grupo | Firestore guarda `expiresAtMs` y la respuesta rechaza/actualiza si expiró. | Corresponde a invite de grupo legacy/provider, no a RPC Supabase directo. | `EXISTE_PROVIDER_ESPECÍFICO` |
| Bloqueo mientras pendiente | El envío/aceptación consulta bloqueo al momento de ejecutar; no se observó transición automática `pending → blocked` ni notificación de cancelación. | Sin estado visual uniforme. | `PRODUCT_DECISION_REQUIRED` |
| Conversación ya existente | `get_or_create_direct_conversation` recupera la misma conversación y reabre la membresía. | Inbox/chat no presenta un estado único de “ya conectado”. | `EXISTE_PARCIAL` |

### F.2.5 Chat privado, media y estados de fallo

`PrivateChatWindowV2` conecta texto, reply, typing, receipts, historial paginado, emoji, selector de imagen y `uploadPrivateChatPhotoToSupabase`. El servicio limita entrada a 10 MB, comprime a aproximadamente 140 KB y 960 px, y la migración SQL limita media de mensaje a 143 360 bytes. Las URLs firmadas se renuevan; si fallan, la UI muestra `Imagen no disponible`.

| Caso | Verdad actual | Cierre |
|---|---|---|
| Upload válido | Existe picker, compresión, envío optimista y persistencia. | `YA_EXISTE` |
| MIME/tamaño inválido | Servicio valida MIME/tamaño; el estado visual de error está en el flujo V2, pero no hay contrato único entre todas las superficies. | `EXISTE_PARCIAL` |
| Cancelar/reintentar upload | El picker puede cancelarse; no se encontró un CTA de retry/cancel uniforme después de un fallo. | `PRODUCT_DECISION_REQUIRED` |
| URL firmada expirada | `refreshSignedMediaUrl` y estado de imagen fallida existen. | `EXISTE_PARCIAL` |
| Eliminar media/mensaje privado | `deleteSupabaseMedia` y soporte de borrado existen en servicio/RPC; V2 no expone una acción completa verificable para todos los mensajes. | `BACKEND_CAPABILITY_WITHOUT_UI` |
| Usuario eliminado | FKs pueden borrar filas relacionadas y las queries excluyen `deleted_at`; no se probó limpieza física de Storage. | `CURRENT_TRUTH_WITH_PRODUCT_DECISION` |
| Bloqueo durante hilo abierto | Nuevos sends/open/request se bloquean; lectura/historial y cierre visual no están normados. | `PRODUCT_DECISION_REQUIRED` |
| Guest | Límite de texto y CTA de registro; no fotos/emoji en privado guest. | `YA_EXISTE_WITH_LIMIT` |

### F.2.6 Notificaciones: productor → destinatario → destino

| Tipo/productor | Destinatario | Badge/read/delete | Destino actual | Estado |
|---|---|---|---|---|
| `private_chat_request` / `send_private_request` | recipient | bell + panel; marcar leído, borrar, aceptar/rechazar | panel de solicitudes; aceptar abre privado | `COMPLETO` |
| `private_chat_accepted` / `respond_private_request` | requester | bell/panel; read/delete | abre o permite abrir conversación si `conversation_id` | `EXISTE_PARCIAL` |
| `direct_message` / social/private service | recipient | bell/panel; read/delete | privado si `chatId`; sin `chatId` queda sin navegación | `DESTINO_CONDICIONAL` |
| `private_group_invite_request` y estados de grupo | recipient/participantes | Firebase toast/panel según provider; Supabase lanza `GROUP_INVITES_PENDING_SUPABASE_SCHEMA` | no hay destino Supabase completo | `BACKEND/PROVIDER_GAP` |
| `opin_reply` | autor del OPIN | bell/panel; read/delete | `/opin?postId=...&openComments=1` | `COMPLETO` |
| `profile_comment` | propietario de perfil | productor social; panel específico no consistente | no se observó destino único | `NOTIFICATION_WITHOUT_DESTINATION` |
| reporte recibido/estado | reporter | `createReport`/admin insertan system notification; read/delete en panel de sistema | modal/panel, sin deep link de caso | `DESTINO_INFORMATIVO` |
| `ticket_reply`/`ticket_resolved` | dueño del ticket | panel; read/delete | navega `/tickets/:id`, pero App declara `/admin/tickets/:ticketId`; destino potencialmente stale | `STALE_DESTINATION` |
| system welcome/update/news/broadcast | usuario o audiencia | panel de sistema; read/delete; links opcionales | link si existe; sin link abre detalle/modal | `COMPLETO_CONDICIONAL` |
| match/like/Baúl y productores no emitidos | actor relacionado | no se encontró productor Supabase único para cada caso | sin badge/destino uniforme | `PRODUCT_DECISION_REQUIRED` |

Conteo mínimo cerrado: **4 familias de notificación sin destino dedicado o con destino no confiable** (`profile_comment`, respuesta privada sin `chatId`, reportes sin deep link, y grupos Supabase pendientes), más **1 destino stale** (`/tickets/:id`). La operación read/delete sí existe en los paneles; la ausencia de destino no se oculta como “completo”.

### F.2.7 Paridad desktop/mobile

| Capacidad | Desktop | Mobile | Resultado |
|---|---|---|---|
| Chat público | Header/sidebar, input, acciones de mensaje | `ChatBottomNav`, sheets, input adaptado, acciones de mensaje | mismo backend; layout y densidad distintos |
| Inbox privado | acceso desde header/panel y ventana | inbox sheet/quick access y ventana full width | `EXISTE_PARCIAL`: no todos los estados tienen entrada móvil dedicada |
| OPIN | nav Header, feed/card/comments | bottom nav y feed responsive | misma ruta/servicio; report trigger sigue ausente en ambos |
| Baúl | Header/lobby/card | item condicional en bottom nav | parity depende de feature flag |
| Perfil/Avatar | menú global, perfil propio/público | menú global y hojas responsive | acciones principales iguales; unblock/recovery faltan en ambos |
| Notificaciones | bell + panel | bell/header; no hay tab móvil exclusivo | mismo panel, menor discoverability móvil |
| Reporte/Centro de Seguridad | footer/lobby y acciones de chat | acciones de chat; footer puede quedar fuera de viewport | no hay trigger universal por superficie |
| Ajustes | `AjustesModal`/notificación settings | mismo modal responsive | settings completo aún no existe |
| Media privada | V2 desktop y responsive | V2 `isMobile`, picker/visor adaptado | contrato técnico compartido; retry/delete no uniforme |

No se puede declarar paridad 100%: las diferencias restantes son entry points y estados ausentes, no solo CSS. El prototipo debe conservar la misma verdad backend y hacer visibles estos estados antes de reclamar equivalencia.

## F.3 Inventario de controles secundarios y superficie requerida

| Familia | Controles observados | Dependencia/estado | Requisito de prototipo |
|---|---|---|---|
| Header/global | Chat, OPIN, Baúl, bell, avatar, theme, logout, perfil, cambiar foto, ajustes de notificación, admin | globales; algunos condicionales por auth/rol | conservar orden, permisos y destinos |
| Lobby/Footer | cards de chat/OPIN/Baúl, eventos, nearby, settings, Centro de Seguridad | varios “Próximamente”; `openDenunciaModal` depende de listener de `LobbyPage` | representar enabled/disabled y ruta efectiva |
| Chat público | emoji, frases rápidas, foto, voz futura, reply, chips rol/comuna, checklist, send, reaction, delete/report | voz y algunas shortcuts son placeholders; delete admin/owner según provider | estados keyboard/mobile, permiso y error |
| Chat privado V2 | minimizar/cerrar, contact share accept/reject/revoke, historial, emoji, photo, reply por swipe, visor signed URL | profile comments y group invites lanzan errores de schema en Supabase | estados pending/accepted/expired/blocked/failure |
| Perfil/acciones | private, favorite, comment, block, report, edit, upload/crop/delete avatar, verify, ticket, FAQ | unblock/delete-account/recovery ausentes | action sheet de seguridad y consecuencias |
| OPIN | reacción, comentario, edit/delete propio, status, Baúl, invite privado | report de post/comentario no tiene trigger | añadir solo cuando exista contrato/backend acordado |
| Notificaciones | search, pin local, read/all, delete/all, accept/reject request | destino ticket stale; varias notificaciones no navegan | destino tipado o estado sin destino explícito |
| Admin | tabs, report status, sanction, open chat, tickets, analytics, broadcast | admin-only; no confundir con user journey | prototipo separado de usuario final |
| Legacy/dev | `/chat-secondary`, forum redirects, `/test`, landing aliases, simulation controls | dead/legacy/dev-only | etiquetar como legacy/dead; no diseñar como core |

## F.4 Orfandad consolidada y consecuencias cross-feature

### Backend con UI incompleta (9)

1. `resetPassword`/`updatePassword` sin pantalla ni ruta de recovery.
2. `unblockUser`/suscripción de bloqueados sin lista ni entry point.
3. `getUserReports` sin historial del denunciante.
4. `deleteSupabaseMedia` sin acción uniforme de borrado de media privada.
5. `private_message_id` en reportes sin selector de mensaje privado.
6. `respondToPrivateChatContactShare` completo en RPC pero secundario y no equivalente a invitación de chat.
7. `sendProfileComment` en Supabase termina en `PROFILE_COMMENTS_PENDING_SUPABASE_SCHEMA`.
8. `respondToPrivateGroupInvite` en Supabase termina en `GROUP_INVITES_PENDING_SUPABASE_SCHEMA`.
9. política de delete-self de `profiles` sin operación de eliminación de identidad Auth ni limpieza Storage.

### UI sin backend/resultado completo (5)

1. `AvatarMenu.handleReport` muestra “próximamente” en la rama guest.
2. Evidencia fotográfica de `DenunciaModal` es botón TODO.
3. Reportar OPIN, comentario, foto de perfil y media no tiene trigger contextual.
4. `AjustesModal` presenta capacidades futuras sin una ruta de settings completa.
5. Premium/checkout y selective reveal siguen siendo marketing/prototipo, no capacidades actuales.

### Consecuencias cerradas

| Acción | Consecuencia demostrada | Consecuencia que requiere decisión |
|---|---|---|
| Bloquear | impide nueva conversación, request, send y varias acciones sociales con `BLOCKED`; fila de bloqueo persiste | ocultar discovery/feed/historial, purgar notificaciones/favoritos, estado de hilo abierto y reanudación al desbloquear |
| Desbloquear | RPC/servicio puede eliminar la fila; futuras guardas dejan de bloquear | entry point, confirmación, qué historial y listas se restauran |
| Reportar | inserta caso y notifica al reporter; admin cambia estado | cobertura de targets sin trigger, dedupe, evidencia y deep link de seguimiento |
| Eliminar cuenta | cascadas de filas de perfil están definidas en schema | auth identity, anonimización, Storage, gracia y copy de pérdida de datos |
| Aceptar invitación | crea/recupera conversación, marca accepted, notifica requester | expiración directa, cancelación, bloqueo mientras pending, “already connected” |
| Eliminar media | soporte de servicio/SQL existe en ciertas superficies | CTA, retry, cleanup Storage y placeholder semántico de borrado |

## F.5 Reconciliación de clasificaciones iniciales

La primera pasada marcó 19 capacidades `INCIERTO` porque faltaba separar “no observado” de “no existe”. Con la evidencia de cierre, se normalizan así:

| Grupo histórico | Resolución actual |
|---|---|
| eliminación de cuenta | `NO_UI` + capacidad schema; decisión de producto pendiente |
| recovery password | `BACKEND_WITHOUT_UI`; ruta/pantalla ausentes |
| bloqueo cruzado | guardas técnicas confirmadas para privado, requests y operaciones sociales; efectos de listas/historial siguen siendo decisiones |
| reportes | cobertura presente para usuario/mensaje público/participante privado; targets OPIN/comentario/media y evidencia son ausencias explícitas |
| invitaciones | directo Supabase: pending/accepted/rejected y dedupe; sin expiry/cancel; grupo Firestore sí tiene expiry |
| media privada | upload/compresión/signed URL/failure confirmados; retry/delete/cross-surface parity incompletos |
| notificaciones | registry/panel/read/delete confirmados; destinos faltantes/stale enumerados |
| mobile parity | shell responsive confirmado; entry points y estados no equivalentes enumerados |

Por lo tanto, los `INCIERTO` residuales ya no representan falta de lectura. Se convierten en `PRODUCT_DECISION_REQUIRED`, `BACKEND_CAPABILITY_WITHOUT_UI`, `NO_UI`, `STALE_DESTINATION` o `VISUAL_RUNTIME_VALIDATION`, según la tabla correspondiente.

## F.6 Baseline, hashes y revalidación

| Control | Resultado |
|---|---|
| HEAD | `4634076a547962c3584cf1a09f1ac8c967cacffd` |
| Estado | `MOVING_BASELINE`; el árbol ya tenía cambios CH-01 y artefactos no rastreados; no se hizo reset/clean |
| Suite | `npm test`: 7 archivos, 70 tests, **70 passed** en 10.45 s |
| Artefacto generado por test | `public/version.json` se restauró al contenido de HEAD después de la ejecución; no queda como cambio de auditoría |
| Cambios de producto en el cierre | 0 |

Hashes SHA-256 de evidencia leída durante el cierre:

```text
src/App.jsx                                      4E03C7AD2462D216BD09ABAF6CFA7EA8E0CAC32E7D6BFEAEC0DCB08ED12AF0AC
src/components/chat/UserActionsModal.jsx         37EF52D626C8671CB20FD81337B809CC37E3F8479AD4F8CF5C1A3EE47B4E1558
src/components/chat/PrivateChatWindowV2.jsx      A93D990A7F4ABFAA054FD3D29746353FB3BF2A77EBC5BAD24F80AC99652DE613
src/components/lobby/DenunciaModal.jsx            5DAC43D94E1C7AAEC828AF592006DD2A7686D7D12B8BA39F89BC91E9244F69D6
src/services/reportService.js                    6F601958D9B29D7D073AFEB13F8D4AA4ECD37FAB85EBDE3B794F71DD643DD452
src/services/blockService.js                     32581EF4865C35681E780EEBBF59FFB5D02E3F59765DE9E531EE3652EB294415
src/services/supabasePrivateChatService.js       DEEDFDFBB13A5AFE17AA7F174E089B27FB86E9D362CCBA45585E8FBEF6309B9C
src/services/supabaseMediaService.js             D6A1939B10E9A09423EB3CF7E7842971E219A1AEA09E5DF47992638AA6C57FFA
src/components/notifications/NotificationsPanel.jsx E29FB3FDE06D074CB384FF5B808F82F099C055238DB58271C32AAB83C2BE74DD
src/services/supabaseAuthService.js              A48440C99D10DD4E2D8EF3B80ABAA2B1D94B9BCEF9289DE3ABD90DE1AE43B28C
supabase/migrations/202608270002_chat_private_moderation.sql 59529C7E2C402C2CDF4BF31D840F66E71ADFAA55BA534A78BF564A261F113397
supabase/migrations/202608270004_rls_storage_realtime.sql    5E46B6861D165B66AAEDF021024594EDFEBD7869459A08DE59542D258AC33BE8
supabase/migrations/202608270006_private_chat_rpc.sql        9680F0C5D87B143887B9F49A668FD3DAC466D94704C4CD84C68313E3A7AF8FD7
supabase/migrations/202608270008_private_contacts.sql        7DB1C04FF55D2338CC2EFD176DA3601493CA5ACBFF9677DCAECD22F0B08F98DD
supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql 5445EAF722A7B9206F918A5A76A8EBA2A4133624DE67803E068F08FC055C549B
```

## F.7 Decisiones de producto requeridas antes del prototipo final

1. ¿Eliminar cuenta borra `auth.users`, anonimiza, o inicia una gracia reversible?
2. ¿Qué datos conserva/anonymiza/elimina: OPIN, comentarios, favoritos, bloqueos, reportes, tickets, Baúl, mensajes y media Storage?
3. ¿Dónde vive la lista de bloqueados y qué reaparece al desbloquear?
4. ¿Bloquear oculta historial, presencia, discovery, favoritos y notificaciones o solo impide acciones nuevas?
5. ¿Se reportan OPIN, comentarios, avatar y media? ¿Qué dedupe y evidencia exige el equipo de moderación?
6. ¿El mensaje privado se reporta como unidad seleccionable o solo el participante?
7. ¿Las solicitudes directas expiran, se pueden cancelar y se puede reenviar después de rechazar?
8. ¿Qué ocurre con una solicitud pendiente al bloquear, borrar cuenta o cerrar la conversación?
9. ¿Cuál es el contrato único de upload: MIME, peso, compresión, retry, cancelación, borrado y Storage cleanup?
10. ¿Cada tipo de notificación tiene deep link, o se acepta un estado informativo sin navegación?
11. ¿Qué entry points móviles son obligatorios para notificaciones, seguridad, Baúl e inbox?
12. ¿Se autoriza el handoff de Magic Patterns solo con verdad actual, o después de resolver estas decisiones?

## F.8 Estado de handoff

La documentación consolidada ya contiene el mapa actual, las 44 pantallas, los 36 journeys, la máquina de relaciones, la especificación de estados y las reconciliaciones de cierre de los Anexos F y G en **un solo Markdown**. El estado técnico de CHAT2-01 sigue siendo `CHAT2_01_PRODUCT_DECISIONS_REQUIRED`; el Anexo G añade la auditoría forense de capacidades ocultas, legacy y latentes sin alterar esa verdad actual. No se debe presentar checkout Premium, foro activo, eliminación de cuenta, unblock, reportes de OPIN/media ni expiry/cancel de invitaciones como capacidades existentes. La implementación de reveal selectivo encontrada en Baúl queda documentada como superficie oculta y condicionada, no como capacidad pública actual.

# Anexo G — Auditoría forense de features ocultas, legacy y latentes (CHAT2-02)

## G.1 Veredicto y método

Este anexo responde a `CHATACTIVO_CHAT2_02_HIDDEN_LEGACY_LATENT_FEATURES_FORENSIC_AUDIT` y permanece dentro de este mismo Markdown. La revisión fue estática, de solo lectura, sobre el árbol actual, imports y rutas, servicios, hooks, contextos, flags, variables de entorno, migraciones SQL, assets, pruebas y el historial Git local. No se hicieron lecturas de tablas remotas, consultas de Firebase/Supabase, escrituras, migraciones, resets, limpieza, commits, pushes ni deploys.

El veredicto de completitud forense es `CHAT2_02_HIDDEN_FEATURES_AUDIT_PASS`: no queda una familia de código relevante sin clasificar. Cuando el repositorio contiene el contrato pero no se consultó el entorno remoto, la clasificación explícita es `SCHEMA_ONLY` o `UNKNOWN_REMOTE_NOT_QUERIED`; eso limita la certeza sobre filas reales, pero no deja sin auditar la capacidad. Los conteos de esta sección son conteos de capacidades, no de archivos; una capacidad puede tener varias etiquetas técnicas.

## G.2 Conteo consolidado

| Indicador requerido | Conteo | Lectura operativa |
|---|---:|---|
| Implementado pero oculto | 10 | Existe UI o servicio utilizable, pero la ruta actual, el montaje o una condición evita su exposición. |
| Desactivado por flag | 2 | `ENABLE_BAUL=false` y `ENABLE_PRIVATE_TYPING=false`. |
| Histórico con datos/contrato | 12 | Hay tabla, RPC, colección o servicio; el estado de filas remotas es desconocido. |
| Firebase legacy | 8 | Ramas históricas todavía presentes; no todas son muertas porque auth/Firebase siguen siendo el proveedor por defecto. |
| Backend Supabase sin UI actual | 9 | RPC, tabla o servicio sin una superficie de usuario completa en el shell vigente. |
| Parcial recuperable | 11 | Hay una ruta técnica clara, pero faltan una decisión, un montaje, una migración o un contrato de estado. |
| Idea a medias | 8 | Hay prototipo, placeholder, comentario o una sola capa sin journey completo. |
| Dead/unreachable | 10 | Redirección, componente sin consumidor real, backup o asset histórico sin camino de producto. |
| Recuperar ahora | 2 | Baúl y Esencias, sujeto a las decisiones de seguridad y ubicación descritas abajo. |
| Soporte del núcleo | 8 | Contacto seguro, moderación/reportes, notificaciones, verificación, PWA/push, recompensas, eventos y favoritos. |
| Candidatos a tercer pilar | 0 | Ninguna capacidad tiene hoy evidencia suficiente para competir con chat + OPIN como pilar. |
| Después | 6 | Foro, agenda de eventos ampliada, grupos, comentarios de perfil, ranking de participantes y premium. |
| Descartar | 5 | Gaming autónomo, video/voz, companion AI, geolocalización exacta y boosts artificiales. |

Estos números no suman un inventario disjunto: una fila como Baúl es simultáneamente oculta, desactivada, histórica, Supabase-backed y recuperable.

## G.3 Flags, gates y configuración efectiva

| Gate/configuración | Valor actual | Evidencia | Efecto de producto | Clasificación |
|---|---|---|---|---|
| `ENABLE_BAUL` | `false` | `src/config/featureFlags.js`, `BaulPage`, `BaulSection`, `tarjetaService` | La pantalla muestra pausa; el servicio evita lecturas/acciones de Baúl. El editor, actividad, matches y card detail quedan fuera del shell visible. | `DESACTIVADO_POR_FLAG`, `PARCIAL_RECUPERABLE` |
| `ENABLE_PRIVATE_TYPING` | `false` | `src/config/featureFlags.js`, `PrivateChatWindowV2` | El contrato de typing y su UI existen, pero no se publican. | `DESACTIVADO_POR_FLAG`, `SOPORTE_DEL_NUCLEO` |
| `VITE_ENABLE_SUPABASE` | `false` por defecto | `.env.example`, `src/config/supabase.js` | Supabase solo se activa con URL/key y provider Supabase; el default continúa en Firebase. | `LEGACY_FIREBASE`/puente de transición |
| `VITE_AUTH_PROVIDER` | Firebase por defecto | `.env.example`, `firebase.js`, `supabase.js` | No se puede interpretar cada rama Firebase como dead code: auth, FCM y varias ramas de dominio siguen dependiendo de este default. | `YA_EXISTE`, con deuda de convergencia |
| `isSupabaseOpinEnabled()` | `false` fijo | `src/config/supabase.js` | OPIN histórico permanece en Firestore; no existe bridge de identidad Supabase para publicarlo. | `LEGACY_FIREBASE`, `NO_APORTA` para una migración automática |
| Variables `VITE_USE_SUPABASE_AUTH`, `VITE_DATA_BACKEND`, `VITE_USE_SUPABASE_CHAT`, `VITE_USE_SUPABASE_OPIN`, `VITE_CHACTIVO_*` antiguas | sin consumidores efectivos | `.env.example` + búsqueda de referencias | Son ruido/deprecación, no flags de producto activos. | `NO_APORTA` |

La cercanía actual no usa GPS exacto. `NearbyUsersModal` es un placeholder de privacidad y `BaulSection` pasa `ubicacion = null`; el camino activo usa comuna/recencia cuando corresponde. No se debe reactivar el prototipo histórico con coordenadas sintéticas.

## G.4 Inventario de superficies ocultas o no alcanzables

| Capacidad/superficie | Evidencia actual | Estado y clasificación |
|---|---|---|
| Esencias | `EsenciasColumn`, `CreateEsenciaModal`, `EsenciaCard`, `esenciasService`, migración `202608270021_esencias.sql`; no hay montaje actual | `IMPLEMENTADO_PERO_OCULTO`, `BACKEND_SIN_UI`, `PARCIAL_RECUPERABLE`. Mensajes efímeros de 7 días, máximo 300 caracteres y hasta 15 activos. |
| Agenda de eventos de usuario | `EventoBanner`, `EventsCalendar`, `EventReminderPopup` existen; `EventsCalendar` solo aparece en `ChatLandingPage` comentado y el banner/reminder no tienen montaje actual | `IMPLEMENTADO_PERO_OCULTO`, `PARCIAL_RECUPERABLE`. El panel admin sí está montado. |
| Eventos programados | `scheduledEvents.js` conserva rotaciones virtuales para principal, gaming, +30 y Santiago | `DEAD_OR_UNREACHABLE` como UI actual; no se presentan como eventos publicados. |
| Foro/listado anónimo | `AnonymousForumPage` y `forumService` son funcionales, pero `/anonymous-forum` y `/foro-gay` redirigen; `/thread/:threadId` aún puede abrir detalle | `IMPLEMENTADO_PERO_OCULTO`, `LEGACY_FIREBASE`, `PARCIAL_RECUPERABLE`. |
| Chat states strip | `ChatStatesStrip.jsx` sin consumidor actual | `IMPLEMENTADO_PERO_OCULTO`, candidato de soporte del núcleo. |
| Sugerencia de match privado | `PrivateMatchSuggestionCard.jsx` sin montaje; el estado y suscripciones viven en servicios/chat | `BACKEND_SIN_UI`, `IMPLEMENTADO_PERO_OCULTO`. |
| Preferencias de intereses de notificación | `NotificationInterestsMenu.jsx` sin consumidor estático; hay menú general de notificaciones | `IMPLEMENTADO_PERO_OCULTO`, `BACKEND_SIN_UI`. |
| Ranking de participantes | `TopParticipantsSidebarCards.jsx` sin montaje de usuario; panel admin y RPC `get_top_20_active_users` sí existen | `BACKEND_SIN_UI`, `DESPUES`. |
| Baúl y sus piezas | `BaulPage`, `BaulSection`, editor, actividad, métricas, matches y reveal se alcanzan solo con el flag habilitado | `DESACTIVADO_POR_FLAG`, `PARCIAL_RECUPERABLE`. |
| Cercanía | `NearbyUsersModal` muestra pausa de privacidad; `LocationPermissionBanner` devuelve null | `IDEA_A_MEDIAS`, `DESACTIVADO_POR_FLAG` de seguridad; no es una capability vigente. |
| Companion/assistant | `CompanionWidget.jsx` sin consumidor | `DEAD_OR_UNREACHABLE`, `NO_APORTA` para el núcleo actual. |
| CTA/landing/premium antiguos | `LandingCaptureToast`, `PremiumCTA`, `PremiumLandingHero` y landings regionales tienen evidencia de componentes, pero no un camino completo actual | `UI_SIN_BACKEND` o `DEAD_OR_UNREACHABLE`; Premium informativo no equivale a checkout. |
| Gaming, video y voz | `/gaming`, `/chat/gaming` y `/video-chat-gay` redirigen; botón de voz está comentado/ComingSoon; no hay WebRTC o MediaRecorder funcional | `DEAD_OR_UNREACHABLE`, `IDEA_A_MEDIAS`, estratégico `DESCARTAR`. |

El parser de imports encontró candidatos estáticos sin consumidor, pero se corrigió manualmente por agregadores y lazy imports: `NotificationsPanel` sí llega por `NotificationBell`; `PrivateChatWindowV2` llega por `GlobalPrivateChatWindow`; las piezas de Baúl son alcanzables al activar el flag. Por eso la tabla no convierte automáticamente cada archivo no importado en “dead”.

## G.5 Reconstrucción forense de Personas, tarjetas y Baúl

La familia de tarjetas es una de las capacidades históricas más completas del repositorio. `tarjetaService.js` conserva el contrato Firestore `tarjetas/{uid}` con nombre/username, edad, sexo, rol, altura/peso/etnia, bio, buscando/intención y expiración, comuna, fotos thumb/full/segunda foto, presencia, última conexión, likes, visitas, impresiones, mensajes, actividad, flags pro/premium y métricas. `crearTarjetaAutomatica` se llama durante registro/auth; la presencia actualiza online/last seen, pero las lecturas y acciones de Baúl quedan cortadas por `ENABLE_BAUL`.

`BaulSection` y `TarjetaUsuario` incluyen descubrimiento reciente, editor de card, feed de actividad, métricas, likes, huellas con tope de 15 diarias, visitas, impresiones, matches, notas/mensajes y entrada a chat. El reveal selectivo de foto sensible **sí existe dentro de esta superficie oculta**: usa blur y una revelación de sesión en `sessionStorage`; no existe en la ruta pública actual ni un contrato remoto equivalente de revocación. Esto corrige la ausencia aparente del primer cierre sin cambiar el estado del producto visible.

La alternativa `supabaseBaulService` y las migraciones `202608270003_opin_baul_media.sql`, `202608270005_baul_rpc.sql`, `202608270026_baul_media_paths.sql`, `202608270030_baul_set_like.sql`, `202608270031_baul_match_reads.sql` y `202608270032`/`035` muestran una ruta server-authoritative para cards, likes, huellas, visitas, impresiones, notas, matches, media y lecturas. El estado remoto es `UNKNOWN_REMOTE_NOT_QUERIED`.

El commit `9f34a00d` (2025-10-17) introdujo un demo de usuarios cercanos estilo Grindr con personas, coordenadas de Santiago, radio máximo de 1000 m y acciones Zap/Heart/Flame. Ese material es evidencia histórica de intención, no usuarios reales ni una base segura para restauración. El código actual lo reemplazó por una pausa de privacidad. El commit `138e08d6` (2025-11-17) también contiene contadores sintéticos de salas que ya no deben presentarse como actividad real.

## G.6 Matriz de datos históricos y contratos

| Dominio | Colección/tabla/RPC | UI actual | Estado de datos | Clasificación |
|---|---|---|---|---|
| Baúl/cards | `baul_cards`, `baul_likes`, `baul_footprints`, `baul_visits`, `baul_impressions`, `baul_notes`, `baul_matches`, media y RPC Baúl | Pausada por flag | `SCHEMA_ONLY`, `UNKNOWN_REMOTE_NOT_QUERIED` | Recuperar ahora |
| Esencias | `esencias`, `esenciasService` | Sin montaje | `SCHEMA_ONLY` | Recuperar ahora |
| Eventos | `events`, `event_attendees`, `eventosService` | Admin activo; user banner/calendar ocultos | `SCHEMA_ONLY` | Soporte del núcleo / después |
| Foro | `forum_threads`, `forum_replies`, `forum_votes` | Detalle alcanzable; listado redirigido | `SCHEMA_ONLY` | Después |
| Recompensas/badges | `user_rewards`, RPC admin/active, `badgeService` | Inbox usuario y admin activos; entitlements parciales | `SCHEMA_ONLY` | Soporte del núcleo |
| Favoritos/contactos | `saved_profiles`, `contacts`, `profile_private_contacts`, `private_contact_shares` | Favoritos y compartir contacto en privado | `SCHEMA_ONLY` | Soporte del núcleo |
| Typing privado | `private_typing` y listeners | UI preparada pero flag off | `SCHEMA_ONLY` | Soporte del núcleo |
| Verificación | `user_verification`, `get_my_verification_status`, `set_my_verification` | Modal/admin activos | `SCHEMA_ONLY` | Soporte del núcleo |
| Moderación/reportes | `reports`, `moderation_actions`, `audit_events`, funciones de moderación | Flujos principales auditados en Anexo F | `SCHEMA_ONLY` | Soporte del núcleo |
| Notificaciones | `notifications`, RPCs de sistema, productores Baúl/eventos/rewards | Panel general activo; destinos Baúl no completos | `SCHEMA_ONLY` | Parcial recuperable |
| Analítica/límites | `analytics_events`, `daily_user_limits` y RPCs | Servicios/controles internos | `SCHEMA_ONLY` | Soporte interno; no feature de usuario |
| Ads destacados | `featured_ads`, click RPC | `FeaturedChannelsColumn` y admin activos | `SCHEMA_ONLY` | Ya existe |

La matriz no afirma que existan filas, usuarios, fotos o eventos publicados. Esa información requeriría acceso remoto autorizado y no forma parte de esta auditoría estática.

## G.7 Mapa de Firebase legacy

| Capacidad | Rama Firebase | Equivalente Supabase | Estado de recuperación |
|---|---|---|---|
| Tarjetas/Baúl | `tarjetaService` sobre `tarjetas/{uid}` | `supabaseBaulService` + RPC/RLS | Recuperable, pero gated y pendiente de decisión de privacidad/storage. |
| Foro | `forumService` Firestore | `202608270022_forum.sql` + servicio dual | Recuperable con route/UI y migración de contenido si se decide. |
| Comentarios de perfil | `socialService.sendProfileComment` | Supabase lanza `PROFILE_COMMENTS_PENDING_SUPABASE_SCHEMA` | Legacy Firebase; falta contrato Supabase. |
| Invitaciones a grupos privados | social/Firebase con `expiresAtMs` y estados | Supabase lanza `GROUP_INVITES_PENDING_SUPABASE_SCHEMA`; la migración actual es 1:1 | Legacy Firebase; parcial, no presentar como cross-provider completo. |
| Recompensas | rama Firebase y `rewardsService` dual | `user_rewards` + RPC admin/active | Parcial recuperable; entitlement Premium no está cerrado. |
| Eventos | rama Firebase y `eventosService` dual | `events`/`event_attendees` | Recuperable; la agenda user-facing no está montada. |
| Esencias | colección Firebase y servicio dual | `esencias` | Recuperable; falta ubicación en el shell. |
| Ads/ranking | ramas históricas Firebase | `featured_ads` para ads; ranking user-facing no equivalente completo | Ads ya existe; ranking queda backend-only. |

Firebase no es un bloque descartable: es el proveedor de auth por defecto, FCM depende de su configuración y varias capacidades siguen ofreciendo esa rama. “Legacy” aquí describe deuda de convergencia y dualidad, no una afirmación de que el servicio remoto haya sido borrado.

## G.8 Backend sin UI y servicios sin consumidores

Se encontraron nueve grupos de backend sin una superficie user-facing completa: Baúl/likes/matches cuando el flag está off; Esencias; typing privado; user events banner/calendar; destino específico de notificaciones Baúl; comentarios Supabase; invitaciones de grupos Supabase; ranking de participantes; y algunas preferencias/analytics. Sus migraciones y RPC están identificadas arriba, pero el estado de filas se mantiene en `SCHEMA_ONLY`.

Servicios o variantes sin consumidor vigente claro: `engagementBoostService.js` (API no-op; no hay boosts artificiales), `geolocationService.js` (GPS exacto deshabilitado), `spamDetectionService.js` (detector histórico sin consumidor actual visible), `vocService.js` (API no-op), y `photoUploadService.BACKUP.js`/`photoUploadService.OPTIMIZADO.js` (variantes backup). Se clasifican como `DEAD_OR_UNREACHABLE` o `NO_APORTA`, salvo que una decisión futura les asigne un contrato nuevo. No se deben activar por el mero hecho de existir.

## G.9 Evidencia de historial Git

| Commit/fecha aproximada | Descubrimiento | Verdad actual |
|---|---|---|
| `9f34a00d` — 2025-10-17 | Demo de cercanía con coordenadas y usuarios sintéticos | Reemplazado por pausa de privacidad; no restaurar datos simulados. |
| `138e08d6` — 2025-11-17 | Tarjetas/salas con contadores sintéticos | La actividad sintética fue retirada del shell actual. |
| `2b38ad7f` — 2025-10-09 | Invitación a tarjeta, acciones sociales y notificaciones | Quedan piezas sociales y ramas Firebase; no es un journey único completo. |
| `f55471c2` — 2025-12-28 | Foro nuevo, rutas y PWA splash | UI/servicio existen, rutas de listado hoy redirigen. |
| `0d62d394` — 2025 | Eventos planificados | Schema/admin existen; agenda de usuario no montada. |
| `e4af58c1` / `f9039beb` — 2025 | Recompensas y badges | Inbox/admin activos; entitlements aún parciales. |
| `83b575b2` — 2025 | Push notifications | PWA/FCM condicionales siguen activos. |
| `43f00d43`, `c4cfe38b`, `85571bdd`, `7d341022`, `9a745c16`, `da54ee56`, `50d69b34` — 2026 | Evolución de Baúl/cards | La capacidad existe en código, pero está pausada por flag. |
| `be82befa` / `77b26eef` — 2026-08-27 | Preparación y auditoría de Baúl/private chat | Se conserva la decisión de pausa segura. |
| `d81512b4` / `d22c542b` / `487cd768` | Retiro de landings, OPIN público y eliminación de AI/bots intrusivos | El shell actual prioriza chat, OPIN, seguridad y moderación. |

## G.10 Ideas a medias y TODOs de producto

| Idea/pendiente | Evidencia | Decisión preliminar |
|---|---|---|
| Premium | Página informativa, CTA/hero antiguos, sin checkout ni entitlement operativo | `UI_SIN_BACKEND`, `DESPUES`. |
| Voz/video | Botón comentado/ComingSoon y redirecciones; no WebRTC/MediaRecorder | `IDEA_A_MEDIAS`, `DESCARTAR` para el núcleo actual. |
| Gaming autónomo | Rutas que redirigen y eventos programados históricos | `DEAD_OR_UNREACHABLE`, `DESCARTAR`. |
| Cercanía/GPS | Placeholder de privacidad, no permission/read/write GPS | `IDEA_A_MEDIAS`, `DESPUES` solo con contrato de aproximación y consentimiento. |
| Companion/AI | Componente sin consumidor y antecedentes de retiro de bots | `DEAD_OR_UNREACHABLE`, `DESCARTAR`. |
| Reveal selectivo | Blur/reveal de sesión en TarjetaUsuario; falta política de revocación y deep-link público | `PARCIAL_RECUPERABLE`, condicionado a Baúl y seguridad. |
| Comentarios de perfil | Firebase funciona; Supabase lanza error de schema pendiente | `LEGACY_FIREBASE`, `DESPUES` o soporte opcional. |
| Grupos/invites | Firebase con expiración; Supabase pendiente | `PARCIAL_RECUPERABLE`, `DESPUES`. |
| Eventos user-facing | Admin/schema completos; banner/calendar sin montaje y modal dice “No hay eventos publicados” | `PARCIAL_RECUPERABLE`, solo publicar con agenda real. |

## G.11 Filtro de valor del producto (0–5)

Escala: 0 = no aporta al núcleo; 5 = impacto directo y repetible. Las columnas son señales de decisión, no métricas de uso remoto.

| Capacidad | Chat/conexión | Descubrimiento | Retorno | Seguridad/confianza | Reuso Magic Patterns | Coste/riesgo | Bucket |
|---|---:|---:|---:|---:|---:|---:|---|
| Baúl/card + matches | 5 | 5 | 5 | 3 | 5 | 3 | Recuperar ahora |
| Esencias | 4 | 4 | 4 | 3 | 4 | 2 | Recuperar ahora |
| Eventos reales | 4 | 3 | 4 | 3 | 4 | 3 | Soporte / después |
| Favoritos/saved profiles | 4 | 3 | 4 | 4 | 4 | 2 | Soporte del núcleo |
| Contacto seguro con expiry | 5 | 1 | 3 | 5 | 4 | 3 | Soporte del núcleo |
| Verificación | 3 | 2 | 3 | 5 | 3 | 3 | Soporte del núcleo |
| Recompensas/badges | 3 | 2 | 4 | 3 | 3 | 3 | Soporte del núcleo |
| PWA/push | 4 | 1 | 5 | 4 | 3 | 2 | Soporte del núcleo |
| Foro async | 3 | 3 | 3 | 3 | 3 | 3 | Después |
| Comentarios/grupos | 3 | 2 | 3 | 2 | 2 | 4 | Después |
| Ranking participantes | 2 | 2 | 3 | 2 | 2 | 4 | Después |
| Premium checkout | 2 | 1 | 2 | 1 | 2 | 4 | Después |
| Nearby/GPS exacto | 3 | 4 | 3 | 0 | 2 | 5 | Después/condicionado |
| Gaming autónomo | 1 | 2 | 2 | 1 | 1 | 5 | Descartar |
| Video/voz | 2 | 2 | 2 | 1 | 1 | 5 | Descartar |
| Companion AI/boosts | 1 | 1 | 2 | 1 | 1 | 5 | Descartar |

Ninguna fila supera la prueba de tercer pilar: no hay evidencia actual de un journey completo, seguro, recurrente y diferenciado que pueda sostenerse junto a chat + OPIN sin decisiones adicionales.

## G.12 Impacto en Magic Patterns

Si el propietario autoriza recuperación, el alcance visual mínimo sería:

1. **Baúl:** rail/grid de descubrimiento, detalle de card, editor propio, actividad/métricas, matches y entry point de chat; responsive para móvil y desktop.
2. **Esencias:** rail/lista efímera y modal de creación/expiración; no requiere un backend nuevo, sí una ubicación visible y estados vacíos honestos.
3. **Eventos:** banner/calendar, detalle y reminder; solo con eventos publicados reales y deep link definido.
4. **Foro:** listado, crear hilo, detalle/respuestas; mantenerlo como después hasta resolver moderation/route y proveedor.
5. **Preferencias/privacidad:** sheet de intereses de notificación y, si se decide cercanía, consentimiento aproximado por comuna sin GPS exacto.

No se necesitan nuevas pantallas para hacer visibles las capacidades ya activas de contacto seguro, rewards inbox, verificación, moderación, PWA/push o ads destacados; requieren completar estados, deep links y contratos, no inventar superficies.

## G.13 Cruce con CHAT2-01 y correcciones

El Anexo F documenta 44 pantallas, 36 journeys, 149 filas históricas de capacidad y las decisiones de cuenta, bloqueo, reports, invitaciones, media, notificaciones y móvil. Este Anexo G añade lo que el mapa visible no podía demostrar por sí solo:

- Baúl no es una idea vacía: tiene UI, servicios, migraciones, RPC, media y reveal de sesión, pero el flag lo mantiene fuera del producto visible.
- Esencias y el user-facing de eventos son implementaciones reales sin montaje actual; no deben contarse como “no existen” ni como features públicas.
- El foro tiene backend/UI histórico y solo el detalle permanece alcanzable; su listado no está activo.
- La demo de nearby con coordenadas y personas sintéticas es histórica y no es evidencia de usuarios reales.
- El reveal selectivo sí fue localizado dentro de TarjetaUsuario/Baúl; la corrección no cambia el cierre de CHAT2-01 porque esa ruta sigue oculta y carece de contrato público de revocación.
- Gaming, video, voz, premium checkout y companion AI no alcanzan el estándar de capability actual.
- Las notificaciones producidas por Baúl (`baul_like`, `baul_match`, `baul_footprint`, `baul_visit`, `baul_note`) tienen productores/RPC, pero el panel no ofrece todavía un destino específico completo.

## G.14 Cierre de integridad

No se modificó producto ni backend para producir este anexo. Las pruebas y hashes consignados en los Anexos F y anteriores siguen siendo la evidencia de la línea base; esta ampliación solo agrega documentación. Los archivos auxiliares de probes no se convierten en fuente de verdad y ningún resultado remoto se inventa.

La conclusión para el producto total es: **chat, OPIN, seguridad/moderación, notificaciones/PWA y varias capacidades privadas ya forman el núcleo actual; Baúl y Esencias son las dos recuperaciones con mayor valor y evidencia técnica; eventos, rewards, favoritos y verificación sostienen el núcleo; foro, grupos, comentarios, ranking y premium esperan decisiones; gaming, video/voz, GPS exacto, companion y boosts se descartan por ahora.**

**Veredicto CHAT2-02:** `CHAT2_02_HIDDEN_FEATURES_AUDIT_PASS` — inventario forense completo con límites remotos explícitos y anexado al único Markdown maestro.

# Anexo H — Paquete final de decisión de arquitectura de producto (CHAT2-03)

## H.1 Propósito, herencia y estado

Este anexo responde a `CHATACTIVO_CHAT2_03_FINAL_PRODUCT_ARCHITECTURE_DECISION_PACK`. Convierte la verdad técnica de CHAT2-01 y CHAT2-02 en una propuesta de arquitectura que el propietario puede aprobar antes de cerrar la especificación de Magic Patterns. No implementa UI, backend, esquema, migraciones ni integraciones remotas; tampoco crea un prompt final para Magic Patterns ni lo envía.

| Herencia | Estado utilizado |
|---|---|
| CHAT2-01 | `CHAT2_01_PRODUCT_DECISIONS_REQUIRED`; 44 pantallas, 36 journeys, 0 incógnitas P0 sin clasificar, 12 decisiones de propietario |
| CHAT2-02 | `CHAT2_02_HIDDEN_FEATURES_AUDIT_PASS`; 10 ocultas, 11 recuperables parciales, 9 backends sin UI, 8 ramas Firebase legacy, 0 candidatos de tercer pilar |
| Integridad de este paquete | cambios de producto 0, cambios backend 0, cambios schema 0, escrituras remotas 0, migraciones aplicadas 0, commits 0, pushes 0, deploys 0 |

## H.2 Arquitectura recomendada para Chatactivo 2

La tesis recomendada es: **Chatactivo es el producto social para descubrir qué está pasando ahora y encontrar con quién vale la pena hablar ahora.** El loop central queda:

`DESCUBRIR → PINS/OPIN/ESENCIAS → INTERÉS → PERSONA/PERFIL → CHAT → CONEXIÓN → NOTIFICACIÓN → REGRESO`.

### Dos pilares y una capa de descubrimiento

| Nivel | Decisión | Qué incluye | Qué no incluye |
|---|---|---|---|
| Pilar 1: **Pins** | OPIN es la superficie pública de intención; Esencias es un subtipo efímero y ligero | feed, crear intención, reacciones, comentarios, estados, Esencias con expiración | no convertir cada microinteracción en una red separada |
| Pilar 2: **Chat** | Chat es la acción principal y el lugar de conexión | salas públicas, privado, typing cuando se habilite, media, receipts, compartir contacto seguro | no esconder el inbox detrás de una ruta legacy |
| Capa: **Personas** | Baúl se renombra/reencuadra como discovery de personas que alimenta Pins y Chat | cards, recencia/presencia, comuna aproximada, likes, favoritos, matches y entrada a privado | no se presenta como tercer pilar autónomo |
| Orquestador: **Ahora/Home** | Home reúne señales verificadas de Pins, Personas, salas y notificaciones | resumen accionable y rail de descubrimiento | no inventa contadores ni actividad para llenar el vacío |

No se recomienda un tercer pilar. Baúl resuelve descubrimiento y Esencias resuelve expresión efímera dentro de Pins; ninguno tiene hoy un need recurrente claramente distinto que Pins + Chat + Personas no cubran.

### Navegación primaria propuesta

**Desktop:** `Ahora` · `Pins` · `Chat` · `Personas` · `Mi perfil`. La campana de notificaciones queda global en el header; seguridad, ajustes y ayuda viven en el menú de perfil. El inbox privado se abre desde Chat y desde la campana, con deep link estable.

**Mobile:** cinco destinos persistentes: `Chat` · `Pins` · `Personas` · `Inbox` · `Perfil`. `Ahora` puede ser la vista inicial de Chat/Home y no necesita un sexto tab. Notificaciones se muestran en header/badge y también deben abrir desde Inbox cuando el evento sea conversacional.

**Relación de superficies:** Ahora muestra “qué ocurre”; Pins muestra intención; Personas ofrece a quién conocer; Perfil concentra identidad y controles; Chat convierte interés en conversación; Notificación trae de vuelta a la acción exacta. Las rutas legacy redirigen sin aparecer en la navegación primaria.

## H.3 Decisión de Baúl: **Personas/Descubrir como capa de discovery**

### Opciones evaluadas

| Opción | Ventaja | Riesgo |
|---|---|---|
| Recuperar Baúl como está | reutiliza mucho código | conserva lenguaje ambiguo, métricas internas, legado Firebase y expectativa de “juego” de likes |
| Renombrar/reencuadrar como Personas/Descubrir | hace explícito que alimenta Pins y Chat; permite una UX segura y actual | exige migrar copy, rutas, flags y algunos contratos |
| Embebido solo en Home | reduce navegación | dificulta volver a descubrir personas y oculta una capacidad de alto valor |
| Embebido dentro de Chat | acorta el salto a conversación | mezcla discovery con lectura/escritura de mensajes y empeora el foco |
| Tab separada “Baúl” | visible | perpetúa el concepto legacy y sugiere un tercer pilar |
| Merge parcial con perfiles | evita duplicar datos | puede eliminar el browsing recurrente y convertir discovery en una acción profunda |

**Recomendación:** opción **renombrar/reencuadrar como Personas/Descubrir**, con tab propia en desktop/mobile y un rail resumido en Ahora. El detalle de una persona reutiliza `ProfileView`/`TarjetaUsuario`; la card es una entrada de discovery, no un perfil paralelo.

### Se conserva al recuperar

- Card, foto y segunda foto solo con permisos y estados de privacidad explícitos.
- Presencia/recencia real; `online` debe distinguirse de “visto recientemente”.
- Comuna aproximada si el usuario la publica; nunca coordenadas exactas por defecto.
- Like, favorito, match y entrada directa a conversación privada.
- Visitas/huellas solo si el propietario decide que son visibles, limitadas y revocables.
- Editor propio, bloqueo, reporte, ocultar card y control de visibilidad.

### Desaparece o queda solo interno

- Impresiones crudas, contadores de engagement y métricas que incentiven mirar números.
- Cualquier contador sintético de sala, “usuarios cerca” fabricados o boosts artificiales.
- Coordenadas GPS exactas, radio tipo 1000 m y usuarios demo del commit `9f34a00d`.
- Lenguaje de “tarjeta diaria” si hace creer que la disponibilidad es artificialmente limitada.
- Campos de peso/etnia y cualquier atributo que no tenga utilidad clara, consentimiento y política de exposición.

### Controles de privacidad mínimos

Visibilidad de card y fotos, ciudad/comuna aproximada opcional, ocultar presencia, incognito/pausa, bloqueo y reporte desde cada card, eliminación de fotos, expiración de enlaces privados y revocación de reveal. Las visitas/huellas requieren opt-in del propietario y un límite de frecuencia; nunca deben anunciar ubicación exacta.

## H.4 Decisión de Esencias: **subtipo efímero de Pins con rail en Ahora**

### Opciones evaluadas

| Opción | Evaluación |
|---|---|
| Superficie independiente | aporta visibilidad, pero duplica feed, moderación y navegación; no recomendada |
| Subtipo de Pin | conserva la semántica de expresión y separa intención durable de señal ligera; recomendada |
| Status temporal dentro de Perfil/Card | simple, pero reduce descubrimiento y retorno desde Home |
| Rail de Home | excelente entry point, pero debe apuntar al modelo de Pins para no crear una segunda base de contenido |

**Recomendación:** Esencias es un **subtipo de Pin efímero**, visible en un rail de Ahora y en Pins con filtro “Efímeras”. Mantiene expiración de 7 días, límite de 300 caracteres y máximo de 15 activas como base técnica, pero esos límites quedan sujetos a moderación y a una decisión final de producto. No obtiene tab propia ni feed completamente separado.

**Diferencia frente a OPIN:** OPIN comunica una intención o conversación que puede permanecer y recibir comentarios; Esencia comunica “esto estoy viviendo ahora” con baja fricción, baja duración y una acción primaria de reacción/chat. Si el contenido necesita historia, comentario largo o persistencia, se convierte en OPIN o se descarta.

## H.5 Buckets finales de features ocultas y latentes

Cada capacidad significativa aparece una sola vez en el bucket estratégico recomendado. Las etiquetas técnicas de CHAT2-02 pueden coexistir, pero esta tabla fija la decisión de producto.

| Capacidad | Bucket único | Decisión de producto |
|---|---|---|
| OPIN/Pins | `CORE` | Pilar de expresión pública y entrada a conversación. |
| Chat público y privado | `CORE` | Acción central y destino de conexión. |
| Baúl/Personas | `DISCOVERY_SUPPORT` | Discovery que alimenta Pins, perfiles y Chat; no tercer pilar. |
| Esencias | `CORE` | Subtipo efímero de Pins, rail en Ahora. |
| Private typing | `CORE` | Completa la sensación de conversación; activar solo con contrato de presencia y mobile definido. |
| Private match suggestion | `DISCOVERY_SUPPORT` | Sugerencia contextual de a quién hablar; no ranking. |
| Events | `RETENTION_SUPPORT` | Regreso y conversación situada; mostrar solo agenda real. |
| Forum | `LATER` | Async útil, pero no necesario para el loop actual. |
| Notification interests | `RETENTION_SUPPORT` | Controla qué trae al usuario de vuelta. |
| Ranking de participantes | `LATER` | Riesgo de gamificación y comparación; admin puede conservar métricas internas. |
| Favoritos/saved profiles | `DISCOVERY_SUPPORT` | Memoria de personas y retorno a conversaciones. |
| Safe contact sharing | `SAFETY_SUPPORT` | Conexión fuera del chat con expiry, consentimiento y revocación. |
| Verification | `SAFETY_SUPPORT` | Señal de confianza; no debe bloquear el acceso básico al chat. |
| Rewards/badges | `RETENTION_SUPPORT` | Incentivo ligero para conductas reales; sin comprar confianza. |
| PWA/push | `RETENTION_SUPPORT` | Vuelve a conversaciones y Pins accionables. |
| Profile comments | `LATER` | Duplican señales sociales y tienen provider gap. |
| Private groups | `LATER` | Requieren contrato Supabase, moderación y lifecycle propio. |
| Premium | `LATER` | No hay entitlement/checkout cerrado; no entra al prototipo núcleo. |
| Nearby/GPS | `LATER` | Solo aproximación voluntaria y segura; nunca GPS exacto como shortcut de discovery. |
| Gaming | `DISCARD` | No hay producto funcional ni necesidad distinta probada. |
| Voice/video | `DISCARD` | Coste, moderación y privacidad desproporcionados para el loop actual. |
| Companion AI | `DISCARD` | Historial de retiro de bots y bajo aporte frente a conversación real. |

## H.6 Las 12 decisiones de propietario

Las recomendaciones son una propuesta para aprobación; no sustituyen la decisión del propietario. La consecuencia de Magic Patterns indica qué estados deben dibujarse; la consecuencia backend indica qué contrato debe existir antes de construir.

| # | Decisión | Opción A | Opción B | Opción C | Recomendada | Razón | Consecuencia Magic Patterns | Consecuencia backend |
|---:|---|---|---|---|---|---|---|---|
| 1 | Eliminación de cuenta | Borrado inmediato de identidad y datos | Anonimización permanente | Gracia de 30 días y luego borrado/anónimo según retención | **C** | Protege contra arrepentimiento y permite cerrar identidad sin conservar un perfil activo indefinidamente. | Pantalla de advertencia, reauth, cuenta pendiente, cancelar gracia, confirmación final y estado post-borrado. | Job/estado de gracia, borrado de `auth.users`, cascadas/anónimo, Storage cleanup y auditoría. |
| 2 | Datos al eliminar | Borrar todo salvo registros legales | Anonimizar contenido público; borrar privados, favoritos y media personal; conservar reportes/tickets anonimizados | Borrado total incluyendo moderación | **B** | Preserva seguridad y obligaciones de moderación sin mantener identidad ni contenido privado. | Resumen por categoría: OPIN, comentarios, mensajes, favoritos, bloqueos, reportes, tickets, Baúl y media. | Matriz de retención, `deleted_at`/anonymized actor, Storage deletion y políticas por tabla. |
| 3 | Usuarios bloqueados | Lista solo en ajustes | Acción contextual sin lista | Lista en Ajustes > Seguridad + acceso contextual | **C** | Permite recuperar control sin llenar perfiles de controles complejos. | Pantalla de lista, empty state, unblock confirm y retorno al perfil restaurado. | Query/RLS de bloqueos, orden, paginación y efectos al desbloquear. |
| 4 | Alcance del bloqueo | Solo impide acciones nuevas | Oculta todo y borra historial visible | Híbrido: oculta discovery/presencia/notificaciones y bloquea nuevas acciones; conserva hilo solo si se decide lectura | **C** | Reduce contacto no deseado sin destruir evidencia o contexto automáticamente. | Estado bloqueado consistente en Perfil, Personas, Pins, Chat, Inbox y notificaciones. | Predicados centrales `isBlockedBetween`, filtros de feed/presencia y política de conversaciones existentes. |
| 5 | Alcance de reportes | Usuario y mensaje público | Todos los targets sin evidencia | Todos los targets con evidencia contextual, dedupe y estado al reportante | **C** | La seguridad debe cubrir OPIN, comentario, foto y media sin crear spam de reportes. | Report wizard contextual, selección de target, adjunto opcional, duplicado y seguimiento. | Normalización de target, `private_message_id`, evidencia segura, dedupe por ventana y auditoría. |
| 6 | Reporte de privado | Solo participante | Mensaje específico | Ambos: participante o mensaje específico | **C** | Permite sancionar conducta sin perder el contexto del mensaje. | Acción “Reportar persona” y menú por mensaje con confirmación de contexto. | RLS para actor, mensaje y conversación; snapshot de evidencia y acceso admin limitado. |
| 7 | Lifecycle de solicitud privada | Sin expiración ni cancelación | Expira en 7 días, emisor puede cancelar y puede reenviar tras rechazo | Expira en 72 h con límites más estrictos | **B** | Da cierre entendible sin castigar una oportunidad social razonable. | Estados sent/received/pending/expired/cancelled/rejected y CTA reenviar solo cuando corresponda. | `expires_at`, `cancelled_at`, índices de pending, job/consulta de expiración y reglas de reenvío. |
| 8 | Solicitud pendiente ante bloqueo/borrado/conversación | Se invalida siempre | Se conserva hasta decisión del receptor | Bloqueo cancela; borrado anonimiza/invalida; conversación existente se conserva en solo lectura | **C** | Evita contacto pendiente no deseado y conserva contexto legítimo. | Mensaje de solicitud cancelada/bloqueada, conversación solo lectura y estado de cuenta eliminada. | Transiciones atómicas pending→cancelled/invalid, FKs, guardas y política de lectura histórica. |
| 9 | Contrato de upload | Mantener contratos por superficie | Contrato único: MIME permitido, 10 MB original, compresión ~140 KB/960 px, progreso, retry, cancel, delete y cleanup | Contrato único más un pipeline de moderación previo | **B** | Reduce divergencia y permite diseñar estados una sola vez; moderación puede añadirse después. | Picker, validación, compresión, progreso, cancelar, retry, visor, borrado y “no disponible”. | Helper compartido, límites server-side, signed URLs cortas, objetos huérfanos y política de Storage. |
| 10 | Navegación de notificaciones | Toda notificación accionable tiene deep link | Se aceptan notificaciones informativas sin destino | Híbrido: deep link obligatorio para acciones; informativas llevan a detalle/centro | **C** | Evita badges sin salida y no fuerza deep links artificiales para avisos. | Registry de tipos, destino stale, fallback informativo, read/delete y retorno. | Esquema de payload tipado, validación de rutas, `entity_id`, permisos y migración de destinos viejos. |
| 11 | Entradas móviles | Chat, Pins, Personas, Inbox, Perfil | Cuatro tabs y inbox dentro de Chat | Cinco tabs + notificaciones en header/badge | **C** | Hace visibles las acciones frecuentes sin sacrificar espacio de seguridad/perfil. | Bottom nav persistente, badges de Inbox/Pins, sheets de acciones y deep links. | No requiere tabla nueva; sí contratos de routing, unread y session restore. |
| 12 | Handoff Magic Patterns | Entregar ya con anotaciones | Esperar todas las decisiones y entregar especificación final | Prototipo exploratorio separado de especificación aprobada | **B** | El objetivo es diseñar con verdad actual y no fijar supuestos irreversibles en el prototipo final. | Primer scope de pantallas puede avanzar como candidato; handoff final queda bloqueado por checklist. | No cambia backend ahora; después de aprobar, se convierten decisiones en migrations/RPC/UI contracts. |

## H.7 Decisión de selective photo reveal

### Opciones

1. **No usarlo:** elimina una superficie de riesgo y simplifica el producto.
2. **Reveal solo de sesión:** mantiene el comportamiento actual de `sessionStorage`, pero no da control al propietario.
3. **Reveal basado en reciprocidad:** ambos usuarios deben aceptar; mejora confianza, pero introduce una máquina social adicional.
4. **Reveal explícito controlado por el propietario con revocación:** el dueño decide quién puede ver el original, por cuánto tiempo y puede revocar.

**Recomendación:** opción **4**, solo dentro de Personas/Chat privado y después de cerrar el contrato de privacidad. El blur actual se puede conservar como estado visual, pero no se debe presentar `sessionStorage` como permiso de seguridad.

Contrato mínimo: owner opt-in por foto, request/accept si aplica, permiso por conversación o usuario, revocación visible, URLs privadas firmadas de TTL corto, original fuera de buckets públicos, placeholder inmediato al revocar y registro de auditoría. Como una URL ya emitida puede sobrevivir hasta su expiración, el TTL debe ser corto y el visor debe validar permiso antes de cada renovación. Nunca debe haber exposición permanente solo porque la UI ya fue revelada.

## H.8 Loop de retención recomendado

1. **Entrada hoy:** el usuario abre Ahora/Chat y ve solo señales verificadas: Pins recientes, Esencias activas, personas disponibles por recencia real, salas y respuestas pendientes.
2. **Descubrimiento:** explora un Pin, un rail de Esencias o una card de Personas; el contenido muestra edad/rol/comuna únicamente según visibilidad publicada.
3. **Interacción:** reacciona, guarda, visita el perfil, envía interés o entra al chat; el primer CTA siempre es humano y explícito.
4. **Conversación:** pasa a sala pública o solicita privado; typing, media, receipts y contacto seguro completan el puente.
5. **Conexión:** se acepta la solicitud, se mantiene una conversación o se comparte contacto con consentimiento/expiry; match no debe ser una caja negra.
6. **Regreso mañana:** una respuesta, reacción, Pin relevante, Esencia nueva, evento real o recordatorio elegido trae al usuario a una acción concreta.

Reglas de integridad: no fake online counts, no synthetic activity, no fake people, no coordenadas inventadas, no artificial engagement boosts. Si no hay actividad real, la UI debe mostrar vacío, pausa o “no hay publicaciones” con honestidad.

## H.9 Pre-scope candidato para Magic Patterns

Esto es un alcance candidato, no el prompt final ni una orden de implementación.

### Pantallas que definitivamente pertenecen

- Auth/guest, edad/normas, session pending y recuperación cuando se apruebe.
- Ahora/Home con rail de Pins, Esencias, Personas, salas y notificaciones reales.
- Pins: feed, crear OPIN, crear Esencia, comentarios/reacciones y estados paused/closed/deleted.
- Chat público: shell, input/media, presencia, moderation states, offline/reconnect.
- Inbox/chat privado: requests, sent/received/accepted/rejected/expired, mensajes, receipts, typing, media y contact sharing.
- Personas: rail/grid, card detail, perfil público, favorito, interés, block/report y entry a privado.
- Perfil propio, ajustes/seguridad, notificaciones, PWA/offline y centro de reportes.

### Pantallas que dependen de decisión de propietario

- Delete account y grace period.
- Lista de bloqueados/unblock y consecuencias del bloqueo.
- Report wizard completo, evidencia y estado del caso.
- Selective reveal con revoke.
- Eventos/calendar/reminders.
- Foro, comentarios de perfil, grupos y premium.
- Nearby aproximado solo si se aprueba el contrato de privacidad.

### Estados obligatorios

Loading/skeleton, vacío honesto, error, retry, permiso denegado, usuario eliminado, contenido borrado/moderado, bloqueado, solicitud pendiente/expirada/cancelada, offline/reconnecting, upload progress/cancel/retry, notificación stale, deep link inválido, guest gate y cuenta en grace period.

### Comportamiento responsive

Desktop usa navegación primaria y rail lateral para Personas/Esencias; mobile usa los cinco tabs y sheets de acción. El mismo contrato de datos, unread, permisos y estados debe gobernar ambos; no se acepta paridad solo visual. Chat e Inbox conservan acceso desde todas las superficies de interés.

### Features ocultas que se pueden recuperar en el candidato

Baúl reencuadrado como Personas, Esencias como subtipo de Pins, typing privado después de aprobar, sugerencia de match privado, preferencias de notificación y eventos solo si existe agenda. Forum/ranking/groups/premium no entran al primer scope; gaming, voz/video, nearby exacto y companion quedan fuera.

## H.10 Checklist de aprobación del propietario

Antes de producir la especificación final de Magic Patterns, el propietario debe aprobar explícitamente:

- [ ] Arquitectura de dos pilares: Pins + Chat.
- [ ] Personas/Descubrir como capa de discovery, no tercer pilar.
- [ ] Rol de Esencias como subtipo efímero de Pins.
- [ ] Las 12 decisiones de H.6.
- [ ] Contrato de selective reveal o decisión de no usarlo.
- [ ] Buckets `CORE`, `DISCOVERY_SUPPORT`, `SAFETY_SUPPORT`, `RETENTION_SUPPORT`, `LATER` y `DISCARD`.
- [ ] Features de `LATER` y `DISCARD` sin retorno accidental por código histórico.
- [ ] Estados y entry points móviles/desktop del pre-scope.
- [ ] Criterio de no synthetic users, no fake counts, no boosts y no GPS exacto.

**Estado final:** `OWNER_APPROVAL_REQUIRED`.

Este paquete queda anexado al único Markdown maestro. La siguiente acción válida es obtener la aprobación de arquitectura y decisiones; después se puede redactar la especificación final de Magic Patterns. No se implementa nada en este paso.

