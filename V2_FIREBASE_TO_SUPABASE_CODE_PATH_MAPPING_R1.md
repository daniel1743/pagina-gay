# V2_FIREBASE_TO_SUPABASE_CODE_PATH_MAPPING_R1

**Modo:** STRICT READ_ONLY CODE AUDIT  
**Repositorio:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`  
**Canonical V2:** `v2-integration/approved`  
**Fecha de auditoría:** 2026-10-31

## 1. Alcance y método

Se inspeccionaron referencias estáticas a Firebase/Firestore/Storage/Functions, los servicios Supabase existentes, los puentes de `chat2`, los contratos V2 canónicos y las migraciones SQL presentes en el repositorio. No se ejecutaron escrituras contra Firebase, Supabase ni producción. Este informe es el único artefacto creado por este gate.

Regla de lectura: que un servicio tenga una rama Supabase no significa que el contrato V2 esté habilitado. El runtime canónico mantiene puertos `BACKEND_NOT_READY` salvo capacidades certificadas; los datos de `review/fixtures` y `review/shims` son QA-only.

## 2. CURRENT_V1_FIREBASE_READERS

| Path | Propósito / superficie Firebase leída |
|---|---|
| `src/config/firebase.js` | Inicializa, cuando está configurado, Auth, Firestore, Storage, Functions y Messaging; es el punto de acoplamiento histórico. |
| `src/contexts/AuthContext.jsx` | `onAuthStateChanged`, lectura de `users/{uid}` y listeners de perfil/guest; mantiene compatibilidad con sesiones Firebase y selecciona proveedor Supabase cuando corresponde. |
| `src/App.jsx` | Lee documentos `users` para estado/perfil de la aplicación. |
| `src/services/chatService.js` | Lee `rooms`, `messages`, reacciones y metadatos mediante `getDoc/getDocs/onSnapshot/query`; también lee referencias de media en Storage. Incluye rama Supabase (`supabaseChatService`) cuando la configuración lo permite. |
| `src/services/socialService.js` | Lee conversaciones privadas, inbox, invitaciones/solicitudes, mensajes privados y notificaciones desde colecciones Firestore; tiene rama Supabase para private chat. |
| `src/services/opinService.js` | Lee posts, comentarios, likes/reactions, follows/saves y acciones OPIN desde Firestore; conserva una rama Supabase (`supabaseOpinService`). |
| `src/services/userService.js` | Lee `public_user_profiles`/`users` y normaliza datos hacia el shape histórico; la rama Supabase usa `supabaseProfileService`/safe reads. |
| `src/services/blockService.js` | Lee `blocks/{blocker}/blockedUsers/{blocked}` y listeners de bloqueos; la rama Supabase consulta `blocks`. |
| `src/services/presenceService.js` | Lee listeners de presencia de salas/usuarios desde Firestore; la rama Supabase delega a `supabasePresenceService`. |
| `src/services/chatStatesService.js` | Lee estados de sala y reacciones de estado desde Firestore. |
| `src/services/messageDeliveryService.js` | Lee estados de entrega/lectura de mensajes desde Firestore. |
| `src/services/pushNotificationService.js` | Lee tokens/preferencias y arrays de notificaciones en documentos de usuario. |
| `src/services/badgeService.js` | Lee contadores/badges almacenados en documentos Firestore. |
| `src/services/systemNotificationsService.js` | Lee listeners/consultas de notificaciones históricas Firestore; convive con la implementación Supabase de notificaciones. |
| `src/services/moderationService.js` | Lee mensajes/eventos y acciones de moderación Firestore para herramientas operativas. |
| `src/services/sanctionsService.js` | Lee sanciones/acciones y sus listeners Firestore. |
| `src/services/ticketService.js` | Lee tickets, mensajes y logs de soporte desde Firestore. |
| `src/services/rewardsService.js` | Lee recompensas/estado de usuario y listeners Firestore. |
| `src/services/tarjetaService.js` | Lee tarjetas/actividad y listeners Firestore. |
| `src/services/verificationService.js` | Lee estado de verificación Firestore (la ruta V2 existente usa servicio Supabase para el estado certificado). |
| `src/services/analyticsService.js` | Lee/listens eventos y métricas Firestore para analytics históricos. |
| `src/services/activityService.js` | Lee actividad/ranking Firestore. |
| `src/components/chat/PrivateChatWindow.jsx` | Lee streams de conversaciones y mensajes privados Firestore directamente desde UI legacy. |
| `src/components/chat/PrivateChatWindowV2.jsx` | Lee streams privados Firestore directamente desde la variante legacy V2 de esa UI. |
| `src/components/admin/AdminChatWindow.jsx` | Lee rooms/mensajes Firestore para administración. |
| `src/pages/ChatPage.jsx` | Lee documentos de mensajes para acciones de la página legacy. |
| `src/pages/AdminPage.jsx` | Lee streams Firestore de administración. |
| `src/utils/chatDiagnostics.js` | Lee listeners/diagnóstico de rooms y mensajes. |

## 3. CURRENT_V1_FIREBASE_WRITERS

| Path | Propósito / escritura Firebase |
|---|---|
| `src/config/firebase.js` | Expone clientes Auth/Firestore/Storage/Functions/Messaging; no es un writer de dominio por sí solo, pero habilita todos los writers legacy. |
| `src/contexts/AuthContext.jsx` | `signInAnonymously`, `setDoc`/actualización de `users/{uid}` para guest/profile y sincronización de sesión. |
| `src/App.jsx` | `updateDoc`/`arrayUnion` sobre `users` para estado de aplicación. |
| `src/services/chatService.js` | Crea/actualiza/elimina rooms y mensajes, reacciones, recibos y media (Firestore + Storage); usa `addDoc`, `setDoc`, `updateDoc`, `deleteDoc`, transacciones y batches. |
| `src/services/socialService.js` | Crea/actualiza chats privados, inbox, solicitudes/invitaciones, mensajes privados y notificaciones Firestore. |
| `src/services/opinService.js` | Crea/edita/elimina posts/comentarios, likes/reactions y acciones OPIN Firestore. |
| `src/services/userService.js` | Actualiza documentos de usuario/perfil legacy cuando la rama Firebase está activa. |
| `src/services/blockService.js` | `setDoc/deleteDoc` de bloqueos Firestore; la rama Supabase hace upsert/delete sobre `blocks`. |
| `src/services/presenceService.js` | Escribe join/leave/heartbeat/estado de presencia Firestore; la rama Supabase escribe `room_presence`. |
| `src/services/chatStatesService.js` | Escribe estados/reacciones de sala (`room_states`, equivalentes legacy) con `setDoc/updateDoc/deleteDoc`. |
| `src/services/messageDeliveryService.js` | Actualiza entrega/lectura de mensajes con `updateDoc`. |
| `src/services/pushNotificationService.js` | Actualiza tokens/preferencias/arrays de notificación Firestore. |
| `src/services/badgeService.js` | Incrementa/actualiza contadores de badges Firestore. |
| `src/services/antiSpamService.js` | Registra intentos/eventos de anti-spam con `addDoc/setDoc`. |
| `src/services/contactSafetyTelemetryService.js` | Registra eventos de seguridad/contacto Firestore. |
| `src/services/moderationService.js` | Crea/actualiza acciones/eventos de moderación Firestore y listeners asociados. |
| `src/services/moderationAIService.js` | Persiste decisiones/eventos de moderación Firestore. |
| `src/services/sanctionsService.js` | Persiste sanciones/acciones Firestore. |
| `src/services/ticketService.js` | Crea/actualiza tickets, mensajes y logs Firestore. |
| `src/services/rewardsService.js` | Crea/actualiza/elimina recompensas Firestore. |
| `src/services/tarjetaService.js` | Persiste tarjetas/actividad Firestore. |
| `src/services/verificationService.js` | Persiste estado de verificación Firestore en la ruta legacy. |
| `src/components/chat/PrivateChatWindow.jsx` | Escribe mensajes/metadata privados Firestore desde la UI. |
| `src/components/chat/PrivateChatWindowV2.jsx` | Escribe mensajes/metadata privados Firestore desde la UI legacy V2. |
| `src/components/admin/AdminChatWindow.jsx` | Escribe mensajes/acciones administrativas Firestore. |
| `src/pages/ChatPage.jsx` | Elimina mensajes Firestore desde la página legacy. |
| `src/pages/AdminPage.jsx` / `src/utils/cleanupSpamMessages.js` | Eliminación operativa de mensajes/documentos Firestore. |

### Firebase media y Functions

`src/services/chatService.js` y componentes legacy usan Firebase Storage para media de chat. El cliente Firebase también expone Functions/Messaging desde `src/config/firebase.js`; no se encontró un contrato V2 que autorice portar llamadas directas a Functions, FCM o triggers legacy como si fueran puertos Supabase.

## 4. EXISTING_SUPABASE_SERVICES

| Path | Estado y reutilización segura |
|---|---|
| `src/services/supabaseChatService.js` | Implementación Supabase existente para rooms/mensajes, reacciones, lectura, borrado y realtime. Candidato de lectura/adaptación para `rooms.*`, pero no está conectado directamente al runtime canónico V2. |
| `src/services/supabasePrivateChatService.js` | Implementa conversaciones, mensajes privados, receipts, typing, requests, notificaciones, inbox, favoritos y contacto compartido. Es la fuente existente para mapear `privateChat.*`, `requests.*` y parte de `notifications.*`; varias capacidades siguen bloqueadas por contrato/capability. |
| `src/services/supabaseOpinService.js` | CRUD/feed de OPIN, comentarios, likes, reactions y acciones sobre tablas Supabase. Candidato para `opin.*`; la identidad histórica Firebase y la política de activación siguen siendo límites. |
| `src/services/supabaseProfileService.js` | Lectura/creación/actualización de `profiles`, preferencias y contacto privado; candidato para `profile.*`, sujeto a proyección/allowlist/eligibility V2. |
| `src/services/supabasePresenceService.js` | Join/leave/actualización y suscripciones sobre `room_presence`; algunas funciones son no-op (`typing`, actividad global), por lo que no satisface por sí sola el contrato de lease V2. |
| `src/services/supabaseAuthService.js` | Auth Supabase email/anónimo, sesión, logout, reset y actualización de perfil; reutilizable detrás de `SupabaseAuthProvider`/auth bridge. |
| `src/services/supabaseMediaService.js` | Validación, compresión, upload de avatar/chat/OPIN y URLs firmadas; reutilizable para el límite de media, pero no sustituye automáticamente los puertos V2 de foto privada/protegida. |
| `src/services/supabaseBaulService.js` | Servicio real de Personas/Baúl; aparece conectado al bridge `chat2` para cards/interés. No equivale por sí solo al contrato completo `people`/profile. |
| `src/services/reportService.js` | Supabase-only: crea/lista reportes y usa RPC administrativo para estado. Es la implementación existente más directa para `safety.report`/`safety.listOwnReports`. |
| `src/services/blockService.js` | Híbrido Firebase/Supabase; la rama Supabase ya usa `blocks` con upsert/delete/select. Reutilizable sólo mediante la rama Supabase explícita. |
| `src/services/systemNotificationsService.js` | Código híbrido/legacy de notificaciones; debe preferirse el contrato/servicio Supabase ya definido, no el listener Firestore incidental. |
| `src/contexts/SupabaseAuthProvider.jsx` | Proveedor de sesión Supabase existente; punto de identidad para bridges, no un adaptador de dominio completo. |
| `src/config/supabase.js` | Selección de proveedor y cliente Supabase; la configuración decide si la rama Supabase puede estar activa. |

## 5. EXISTING_MIGRATION_HELPERS

| Path | Utilidad observada |
|---|---|
| `src/services/r25SafeReadService.js` | Safe reads/proyección de perfiles y resolución de autores históricos; reutilizable para evitar exponer columnas no permitidas. |
| `src/integration/chat2/realServices.js` | Catálogo explícito de módulos Supabase que pueden cargarse sin inicialización implícita (`baul`, favoritos, blocks, reports, verification, media, esencias). Es un seam de composición, no un migrador de datos. |
| `src/integration/chat2/createHostBindings.js` | Inyecta servicios existentes en `createChat2Ports`; sólo cubre los métodos del catálogo `chat2` y deja capacidades bloqueadas si falta dependencia. |
| `src/adapters/chat2/ports.js` | Valida entradas, actor, identidad y mapea resultados a view-models del catálogo `chat2`; no cubre todos los contratos V2 canónicos de `v2-integration/approved`. |
| `src/bridges/chat2/authBridge.js` | Normaliza/valida sesión existente para el host; no hace migración Firebase→Supabase. |
| `src/services/supabaseMediaService.js` | Helper de almacenamiento Supabase y refresh de referencias efímeras. |
| `supabase/migrations/202608270001_identity_profiles.sql` | Define `profiles`, preferencias, `user_migration_map` y `rooms`. `user_migration_map` es la pista de identidad, no una migración ejecutada automáticamente por frontend. |
| `supabase/migrations/202608270002_chat_private_moderation.sql` | Define `messages`, `conversations`, `private_messages`, requests, presencia, notifications, blocks, reports y tablas de moderación. |
| `supabase/migrations/202608270003_opin_baul_media.sql` | Define `media_objects`, `opin_posts`, comentarios, likes/reactions/actions y tablas Baúl. |
| `supabase/migrations/202608270004_rls_storage_realtime.sql` | Guards/RLS/realtime y protección de ownership. |
| `supabase/migrations/202608270005_baul_rpc.sql` | RPCs de bloqueo, target y acciones Baúl. |
| `supabase/migrations/202608270006_private_chat_rpc.sql` y `202608270028_private_replies_rpc.sql` | RPCs de conversación, requests, mensajes y receipts privados. |
| `supabase/migrations/202608270008_private_contacts.sql` | RPCs/estado de contacto compartido. |
| `supabase/migrations/202608270009_moderation_rpc.sql`, `202608270010_public_chat_moderation.sql`, `202608270013_reports_moderation.sql` | Operaciones protegidas de moderación/reportes. |
| `supabase/migrations/202608270011_system_notifications.sql` y `202608270034_private_request_notification_state.sql` | Notificaciones de sistema y sincronización del estado de requests. |
| `supabase/migrations/202608270012_chat_states.sql` | Estados/reacciones de salas. |
| `supabase/migrations/202608270021_esencias.sql`, `202608270023_contact_safety.sql`, `202608270040_ch01_legacy_schema_reconciliation.sql` | Esencias, telemetría de seguridad y reconciliación de esquema legacy; requieren respetar las decisiones/capabilities V2. |
| `supabase/preflight/ch01_a52_pre_state_clone.sql`, `supabase/preflight/ch01_a52_pre_state_manifest.sql`, `supabase/VERIFICACION_FINAL_ESQUEMA.sql` | Evidencia/preflight de estado y esquema; no son adapters de runtime. |

## 6. Mapa V1 → Supabase existente → puerto V2

| Dominio | Fuente V1 Firebase | Reutilizable ahora | Puerto/contrato V2 | Estado / gap de adapter |
|---|---|---|---|---|
| Rooms y mensajes públicos | `chatService.js`, `ChatPage.jsx`, `AdminChatWindow.jsx` | `supabaseChatService.js`, migraciones `rooms/messages/message_reactions/message_receipts` | `rooms.list`, `rooms.listMessages`, `rooms.send` | **Gap:** falta adapter canónico que convierta IDs/DTOs, auth actor, `clientId`, reply/media/receipts y guards; runtime V2 permanece unavailable. |
| Presencia | `presenceService.js` y listeners Firebase | `supabasePresenceService.js`, `room_presence` | `presence.join/heartbeat/leave`, `realtime.presence` | **Gap:** servicio actual no demuestra lease/heartbeat seguro; typing/global activity son no-op; capability V2 NOT_IMPLEMENTED/blocked. |
| Private chat | `socialService.js`, `PrivateChatWindow*.jsx` | `supabasePrivateChatService.js`, RPCs privadas | `privateChat.list/open/getMessages/send/markDelivered/markRead` | **Gap:** falta mapeo autoritativo de conversación, consent/left_at, idempotencia, replies/media y receipts según contrato. No portar llamadas Firestore directas. |
| Requests | `socialService.js` (inbox/invites) | `supabasePrivateChatService.js`, `private_requests` + RPCs | `requests.list/send/respond/cancel` | **Gap:** cancelación/lista enviada/expiración y transiciones completas no están certificadas; catalogado BLOCKED_CH01/B06. |
| OPIN | `opinService.js` | `supabaseOpinService.js`, `opin_*` migrations | `opin.*` | **Gap:** corpus histórico Firebase, autores Firebase UID y media/eligibility requieren mapping y decisión de cutover; no migrar documentos Firestore desde cliente. |
| Profiles / people | `userService.js`, `AuthContext.jsx` | `supabaseProfileService.js`, `r25SafeReadService.js`, `supabaseBaulService.js` | `profile.*`, `people.list` | **Gap:** safe projection, allowlist, `profile_visible`, blocks, photo y elegibilidad; `public_user_profiles` legacy no es contrato V2 suficiente. |
| Photo/media | Firebase Storage en `chatService.js`/UI legacy | `supabaseMediaService.js`, photo runtime V2 ya certificado para lectura protegida | `photo.*` | **Gap:** upload legacy no debe saltarse operaciones/versiones/grants V2; usar sólo el runtime/ports certificados para photo privacy. |
| Safety: blocks | `blockService.js` Firebase branch | `blockService.js` Supabase branch, `blocks`/RPCs | `safety.block/unblock/listBlocked` | **Gap:** listBlocked/efectos bilaterales/cancelación de requests no están completos; sólo block/unblock básico está en el catálogo como READY. |
| Safety: reports | no hay que portar writer Firebase para el flujo V2 | `reportService.js`, `reports` + admin RPC | `safety.report/listOwnReports` | **Candidato fuerte:** servicio ya Supabase-only; requiere respetar target types del contrato V2 y no expandir capacidades. |
| Notifications | `socialService.js`, `systemNotificationsService.js`, `pushNotificationService.js` | partes en `supabasePrivateChatService.js` y migrations de notifications | `notifications.list/markRead/markAllRead` | **Gap:** schema/realtime/registry y fuente única no están certificados; no duplicar listener Firestore. |

## 7. V2_ADAPTER_GAPS

1. No existe un adapter completo que conecte `v2-integration/approved/src/contracts/ports.ts` con los servicios Supabase de rooms, private chat, requests, OPIN, profile, safety y presence. `createChat2HostBindings` es un seam parcial del catálogo `chat2`, no el runtime V2 canónico.
2. El runtime canónico (`v2-integration/approved/src/v2/runtime.tsx`) compone `createUnavailablePorts()` y sólo adjunta sesión/foto certificada; no debe sustituirse por llamadas directas a servicios legacy.
3. Falta normalización autoritativa Firebase UID → Supabase UUID para datos históricos. Existe `profiles.user_migration_map`, pero no un flujo de migración frontend ni autorización para inferir equivalencias.
4. Falta adapter de rooms que preserve `roomId/clientId`, actor servidor, replies, media references, reactions y receipts conforme a los DTO V2.
5. Falta adapter private/requests que use RPCs/consentimiento servidor y exponga estados idempotentes, no el modelo Firestore de inbox/invites.
6. Falta adapter de presencia con lease/heartbeat/expiry y canal realtime V2; las funciones no-op actuales no pueden elevarse a presencia real.
7. Falta adapter de notificaciones con fuente única Supabase y cursor/mark-read seguro; no combinarlo con listeners Firestore.
8. Falta adapter de safety para el target model V2 (`profile|opin|comment|message`) y resultados/recibos tipados; el bridge `chat2` acepta un subconjunto legacy (`user|public-message|private-message`).
9. Falta adapter de foto que use operaciones/versiones/grants V2; el uploader Supabase genérico no autoriza por sí solo `photo.readBlurred/readOriginal`.
10. Falta una capa de errores común que traduzca `BACKEND_NOT_READY`, RLS/RPC e identidad inválida a los resultados V2 sin inventar éxito.

## 8. V2_CONTRACT_GAPS

- **Identity:** no hay contrato aprobado para resolver automáticamente Firebase UID histórico a `profiles.id`; OPIN histórico conserva autores no equivalentes.
- **Profiles:** faltan proyección segura, allowlist, `profile_visible`, elegibilidad por bloqueos y reglas de foto en lecturas públicas.
- **Rooms/messages:** faltan en el substrate/adapter garantías V2 de actor servidor, `clientId`/idempotencia, reply/media/receipts y políticas de audiencia.
- **Private chat:** faltan consentimiento/estado de miembro (`left_at`), conflicto de creación, idempotencia, reply/media y receipts completos.
- **Requests:** falta contrato completo para sent list, cancelación, expiración, preferencias y carreras entre pares; las RPC existentes no equivalen automáticamente al contrato V2.
- **Presence:** falta lease seguro con heartbeat/expiry y contrato realtime de presencia; la existencia de `room_presence` no basta.
- **Safety:** faltan targets OPIN/comentario, evidencia, efectos bilaterales de block y cancelación de solicitudes; el contrato V2 es más estricto que el bridge legacy.
- **Notifications:** falta fuente/cursor/realtime único y contrato de estado leído consistente.
- **Photo:** faltan ports de reveal/grants/version invalidation para el media uploader legacy; sólo las rutas certificadas del runtime V2 son válidas.
- **Review data:** fixtures/shims de `v2-integration/approved/src/review` son demostración visual y no un contrato de producción.

## 9. REUSE_CANDIDATES

1. `src/services/supabaseChatService.js` como implementación de transporte para un futuro adapter `rooms`, después de cerrar guards/DTOs V2.
2. `src/services/supabasePrivateChatService.js` y las RPC/migrations privadas como base de `privateChat`, `requests` y notificaciones, sin elevar funciones bloqueadas.
3. `src/services/supabaseOpinService.js` como base de lectura/escritura OPIN cuando identidad/corpus/media estén resueltos.
4. `src/services/supabaseProfileService.js` + `src/services/r25SafeReadService.js` para proyecciones de perfil seguras.
5. `src/services/supabaseMediaService.js` sólo como helper de validación/upload; el contrato final de photo debe seguir `v2-integration/approved`.
6. `src/services/reportService.js` para `safety.report`/`listOwnReports`, con el target model V2 validado.
7. Rama Supabase de `src/services/blockService.js` para block/unblock básico, no las rutas Firestore.
8. `src/integration/chat2/realServices.js`, `createHostBindings.js`, `src/adapters/chat2/ports.js` y `src/bridges/chat2/authBridge.js` como patrones de inyección, validación y normalización; no como sustituto de los ports V2.
9. Migraciones/RPCs Supabase listadas en §5 como fuente de esquema y límites de seguridad; no ejecutar desde frontend ni duplicarlas.

## 10. DO_NOT_PORT

- Acoplamiento de cliente Firebase (`src/config/firebase.js`, `firebase/firestore`, `firebase/storage`, Firebase Functions/Messaging) dentro de V2.
- Readers/writers Firestore directos desde `ChatPage`, `PrivateChatWindow*`, `AuthContext` u otras UI legacy.
- Legacy mocks, `review/fixtures`, `review/shims` y cualquier dataset QA como datos de producción.
- Presencia falsa/no-op o indicadores de presencia sin lease/heartbeat servidor.
- Behavior de Functions obsoleto, triggers implícitos y side effects que no tengan puerto/contrato V2.
- IDs Firebase usados como si fueran UUID Supabase sin una relación verificada en `user_migration_map`.
- DML directo de tablas protegidas donde el contrato exige RPC/guard/actor servidor.
- Listeners Firestore duplicando notificaciones, requests, presencia o mensajes ya encaminados por Supabase.
- Migración de OPIN histórica desde el navegador: el informe de auditoría de OPIN documenta autores Firebase no resueltos y no autoriza una conversión automática.

## 11. Resultado del gate

```text
CURRENT_V1_FIREBASE_READERS = documentados en §2
CURRENT_V1_FIREBASE_WRITERS = documentados en §3
EXISTING_SUPABASE_SERVICES = documentados en §4
EXISTING_MIGRATION_HELPERS = documentados en §5
V2_ADAPTER_GAPS = documentados en §7 (10)
V2_CONTRACT_GAPS = documentados en §8 (10 grupos)
REUSE_CANDIDATES = documentados en §9 (9)
DO_NOT_PORT = documentados en §10

FILES_CHANGED = 0 (source/config; sólo se creó este informe)
CODE_CHANGED = NO
FIREBASE_CHANGED = NO
SUPABASE_CHANGED = NO
DEPLOY = NO

VEREDICTO = V2_FIREBASE_TO_SUPABASE_CODE_PATH_MAPPING_R1_COMPLETE
```

