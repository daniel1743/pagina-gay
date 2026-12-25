# CHACTIVO V2 — Auditoría unificada de arquitectura y migración

Owner: Daniel. Encargo `CHACTIVO-V2-UNIFIED-ARCHITECTURE-MIGRATION-AUDIT` v1.0. **AUDIT_RECOMMEND_ONLY**, 20-10-2026, America/Santiago. Un solo informe integrado. No es una migración aplicada ni una certificación productiva.

La decisión actual sustituye el antiguo plan de reskin dentro de V1: **frontend V2 limpio basado en Magic, paralelo a V1 y con Supabase exclusivo durante funcionamiento normal**. Se conserva marca Chactivo y dominio chactivo.com. Los documentos previos son evidencia histórica; no deben deshacer esta decisión.

## 1. Executive verdict

**Sí es viable. Recomiendo mantener el Supabase actual como backend canónico después de reparaciones y extensiones delimitadas. No recomiendo trasladar el frontend viejo ni duplicar sus tablas como tablas V2. El backend aún no está certificado para el nuevo producto y el mapping actual de OPIN es insuficiente para importar de forma segura.**

Firebase sigue muy presente: 53 archivos de src importan SDK/config, 30 servicios importan Firestore y 45 importadores son alcanzables desde la entrada V1. Se identifican 264 sitios de lectura y 211 de escritura/fábrica de transacción o batch; no son solicitudes observadas en runtime. Se migran los datos y reglas necesarios, sin copiar esas implementaciones.

Supabase expone 30 tablas y 9 nombres RPC. Son aprovechables las estructuras de perfiles, OPIN, mensajes, privados, receipts, bloqueos, reportes, notificaciones y media. Diez índices y seis tablas de publicación del catálogo acotado CH-01 constituyen base reutilizable. No es honesto asignar un porcentaje de backend terminado: objeto existente no equivale a flujo funcional y falta catálogo completo de seguridad.

Lectura nueva: **265 posts y 470 comentarios OPIN en Firestore; 0 y 0 en Supabase**. Dos vínculos de identidad existentes resuelven sólo **1 post**. Quedan 264 posts sin autor canónico resuelto; hay 8 posts explícitamente sembrados, 18 comentarios sin padre en el corpus actual y 241 posts con expiración pasada. Se puede conservar patrimonio histórico con atribución y cuarentena; no publicarlo indiscriminadamente como actividad vigente.

Antes de encargar a Lovable una implementación funcional completa: contrato remoto reconciliado, RLS y consentimiento reparados, identidad/atribución histórica decidida y onboarding/fotos/reveal definidos por ingeniería. Lovable construye UI y, después de contratos, wrappers cliente/realtime/upload; no inventa seguridad para hacer funcionar el diseño.

Se abandona con V1 su selector dual, providers mixtos, servicios Firestore, depuradores y vistas reemplazadas. No se abandona sin evaluar el contenido histórico ni datos de seguridad/retención. No hace falta terminar toda la migración del frontend V1 antes de construir V2.

| Fase | Complejidad relativa | Dependencia |
| --- | --- | --- |
| Contratos y visibilidad | Media | Catálogo SQL completo y export correcto Firebase |
| Reparaciones backend | Alta | RLS, perfiles, consentimiento, OPIN |
| Foto obligatoria + blur/reveal | Alta | Pipeline servidor y autorización revocable |
| Frontend nuevo | Alta, divisible por vertical | Puertos estables y estados honestos |
| Migración identidad/OPIN | Alta | Atribución, huérfanos, ledger y reconciliación |
| Beta privada | Alta | Usuarios reales y pruebas A/B/C/anon |
| Dominio y retiro | Media | Delta final, SW/SEO/retorno y retención |

No son estimaciones de días/precio: faltan equipo, presupuesto y tamaño del resto de Firebase. Camino recomendado: arreglar y extender el núcleo Supabase, frontend nuevo y migración controlada; no portar toda V1.

**Gates de esta entrega:**

- `CHACTIVO_V2_AUDIT_BLOCKED_SUPABASE_VISIBILITY`: OpenAPI y manifiesto acotado no sustituyen catálogo SQL completo ni runtime de permisos.
- `CHACTIVO_V2_AUDIT_BLOCKED_FIREBASE_DATA_VISIBILITY`: OPIN fue legible, pero Auth/users, resto de colecciones, objetos y despliegues no se inventariaron remotamente con privilegios del proyecto correcto.
- `CHACTIVO_V2_AUDIT_BLOCKED_OPIN_MAPPING_UNRESOLVED`: autoría e integridad histórica pendientes.

El prototipo estuvo disponible y su hash coincide. No se emiten como alcanzados `CHACTIVO_V2_UNIFIED_AUDIT_PASS`, `V2_ARCHITECTURE_DECISION_READY` ni `LOVABLE_HANDOFF_READY_FOR_OWNER_REVIEW`. La propuesta es revisable; los gates de éxito requieren resolver los bloqueos correspondientes.

## 2. Final V2 product principles

1. Supabase Auth único; Database, Storage y Realtime también Supabase. Ningún fallback Firebase, dual write permanente o segunda identidad canónica.
2. Login obligatorio para Ahora, OPIN, Chat, Personas, Perfil, perfiles ajenos e interacciones. Públicos sólo auth/registro/recovery y legales requeridos. Sin guests ni Auth anonymous como miembro.
3. Onboarding no termina hasta foto válida procesada y confirmada por servidor, además de edad/política/confirmación necesarias. Sin omitir ni avatar vacío de cumplimiento.
4. Foto normal = derivado blurred generado por servidor. Original privado; nunca enviarlo al browser no autorizado para desenfocarlo con CSS.
5. Dueño solicita/concede/revoca revelado por destinatario y versión. Backend manda; block y cambio de foto afectan permisos según contrato.
6. Una foto no certifica identidad ni humanidad. No selfie/liveness/documento de pago ahora; arquitectura extensible sin afirmar esa verificación.
7. OPIN histórico real se conserva con autoría/fechas/estados. No convertir antigüedad en online ni fabricar actividad/contenido para llenar la app.
8. Reusar objetos canónicos. Ledger privado de importación y permisos de foto son extensiones justificables, no duplicados de usuarios/posts V2.
9. Result explícito y error/loading/empty distintos. False/{error}/undefined no son éxito. Capability no sustituye autorización.
10. Misma marca/dominio. V1 temporal y separada; no dependencia ordinaria de V2.

La privacidad de foto abarca cards, snapshots OPIN, mensajes, previews, notificaciones, favoritos y metadata. Cambiar sólo el perfil deja fugas.

## 3. Current Chactivo V1 architecture

Repo: `C:/Users/Lenovo/Desktop/proyectos desplegados importante/gay chat`; HEAD `4634076a547962c3584cf1a09f1ac8c967cacffd` más árbol local preexistente con cambios. No equivale a la versión desplegada. V1 usa React/JSX, Vite4/Router7, Auth/Theme/PrivateChat, servicios mixtos y efectos acoplados a páginas grandes. Magic usa TSX/Router6/Vite5: fuente visual, no manifiesto para instalar sobre V1. V2 aislada puede fijar su propio toolchain compatible.

Entorno local efectivo: VITE_AUTH_PROVIDER ausente → default Firebase en authProvider.js. VITE_ENABLE_SUPABASE=true sólo habilita cliente. isSupabaseOpinEnabled() retorna false incondicional. Bridge Firebase→Supabase local deshabilitado; etiqueta IDENTITY_SOURCE no es el selector canónico usado por src. No se cambiaron flags ni se afirma que este entorno coincida con el deployment.

OPIN escribe/lee Firestore, puede subir media Supabase y el perfil consulta OPIN Supabase directamente: corpus dividido. Un nombre de servicio Supabase no acredita sus columnas/RPC remotos.

**CH-01 actualizado:** Step2 está aplicado y aceptado: `CH01_A52_WINDOW_A_PASS_WITH_VERIFICATION_INCIDENT`. C1–C3 fueron falsos negativos del runner; C4 restauró ACL pre-Step2 indebidamente y fue corregido dentro de aquella operación. Cierre registrado: freeze inactivo, marker ausente, 0 diferencias contra post certificado y 45 comprobaciones API PASS. No repetir Step2, segunda Window A o rollback para “terminarlo”.

B01 permanece OPEN: hotfix de recursión preparado, autorización válida registrada y ejecución detenida sin DDL. Ese permiso histórico no convierte este encargo de auditoría en permiso de ejecución. PREP_PASS y 26 checks locales no prueban aplicación remota. Hotfix no añade consentimiento privado, Storage o fotos.

Hotfix SHA256 `75E4F669936D020185976909721D60B1629BB547A66ECD18322083CB88696E65`; rollback `A8C76FD0644C9BC01FF5D88348A13E74BB49C41D55C87DE38B5B90D75EFA4FD7`. Ninguno se ejecutó aquí.

Precedencia documental: pedido actual → lectura remota nueva para objetos observados → cierre Window A/B01 recientes → código actual → suites CHAT2 con sus límites → auditoría Magic/macrodocumento antiguos. El macro anterior al apply y a esta decisión ya no sirve para afirmar Step2 pendiente ni exigir reskin dentro de V1.

### Método, evidencia y límites

359 archivos src parseados mediante AST Babel, cero errores. Grafo resuelve imports relativos, alias @/, reexports e imports dinámicos literales; no es cobertura de ejecución ni tree shaking. ZIP extraído a temporal validando rutas, sin ejecutar App/instalar dependencias. No build: el existente puede reescribir archivos.

**41 GET remotos, 0 mutaciones**, captura `2026-10-20T19:29:50.518977+00:00` (16:29:50 Chile). OpenAPI, conteos exactos tablas, listado Auth admin sólo lectura, buckets y OPIN público Firestore. Credenciales locales no se incluyen. GET service_role evita RLS: éxito no certifica permiso de usuario. Catálogo SQL heredado acotado `_post_close2.json`, `2026-10-20T17:11:36.649939Z`; no es la captura nueva ni snapshot global consistente. No se crearon sesiones/cuentas.

## 4. Exact Firebase/Firestore dependency inventory

Los conteos son exactos en su definición estática. Alcanzable puede tener una rama apagada; no alcanzable no prueba código muerto (ej. kit CHAT2 no montado). No borrar por ese indicador.

| Medida | Resultado | Definición |
| --- | --- | --- |
| Fuentes src | 359 | JS/JSX/TS/TSX/mjs/cjs; sin node_modules |
| SDK o config Firebase | 53 | Imports directos SDK o config/firebase |
| SDK directo | 52 | firebase/* |
| Archivos Firestore | 47 | Import firebase/firestore |
| Servicios Firestore | 30 | src/services |
| Importadores alcanzables | 45 | Clausura desde main.jsx |
| Importadores no alcanzables | 8 | Incluye2backups; no certificado dead |
| Backups explícitos | 2 | photoUploadService.BACKUP / OPTIMIZADO |
| Expresiones Firestore | 1475 | Incluye referencias/query/utils |
| Sitios lectura | 264 | getDoc/getDocs/onSnapshot/getCountFromServer |
| Sitios escritura/factory | 211 | addDoc/setDoc/updateDoc/deleteDoc/runTransaction/writeBatch |
| Sitios alcanzables lectura/escritura | 251 / 200 | Potenciales, no runtime medido |
| Archivos Auth SDK | 2 | config/firebase y AuthContext |
| Rutas JSX V1 | 113 | Declaraciones path, no113productos |

writeBatch/runTransaction son fábricas contadas, no documentos escritos; métodos batch.set/tx.update no se suman en ese total. Las referencias dinámicas sin resolver quedan explícitas. No confundir 211 con todos los writes ni 475 sitios con peticiones efectivas.

| Archivo (53) | Alcanzable | R | W/factory | Clasificación | Destino |
| --- | --- | --- | --- | --- | --- |
| src/App.jsx | True | 1 | 1 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/components/admin/AdminChatWindow.jsx | True | 4 | 3 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/components/baul/BaulPromoCard.jsx | False | 2 | 0 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/components/chat/PrivateChatWindow.jsx | False | 3 | 3 | DELETE_WITH_V1 | No portar código; revisar datos/retención antes de retiro. |
| src/components/chat/PrivateChatWindowV2.jsx | True | 10 | 2 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/components/layout/AvatarMenu.jsx | True | 1 | 0 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/components/layout/Header.jsx | True | 1 | 0 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/config/firebase.js | True | 0 | 0 | TEMPORARY_MIGRATION_TOOL | Sólo extracción aislada en V2; V1 conserva configuración hasta retiro. |
| src/contexts/AuthContext.jsx | True | 3 | 2 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/lib/avatars/avatarStorage.js | False | 1 | 1 | DELETE_WITH_V1 | No portar código; revisar datos/retención antes de retiro. |
| src/pages/AdminCleanup.jsx | True | 1 | 1 | DELETE_WITH_V1 | No portar código; revisar datos/retención antes de retiro. |
| src/pages/AdminPage.jsx | True | 3 | 0 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/pages/ChatPage.jsx | True | 0 | 1 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/activityService.js | True | 8 | 0 | NEEDS_OWNER_DECISION | Opcional; no añadir al núcleo automáticamente. |
| src/services/adminFeaturePulseService.js | True | 3 | 0 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/adminRoomHistoryService.js | True | 0 | 0 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/adminService.js | True | 7 | 10 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/analyticsService.js | True | 13 | 0 | NEEDS_OWNER_DECISION | Opcional; no añadir al núcleo automáticamente. |
| src/services/antiSpamService.js | True | 1 | 2 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/badgeService.js | True | 2 | 1 | NEEDS_OWNER_DECISION | Opcional; no añadir al núcleo automáticamente. |
| src/services/blockService.js | True | 2 | 2 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/chatService.js | True | 9 | 11 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/chatStatesService.js | False | 4 | 5 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/contactSafetyTelemetryService.js | True | 0 | 2 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/esenciasService.js | False | 2 | 1 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/eventosService.js | True | 13 | 6 | NEEDS_OWNER_DECISION | Opcional; no añadir al núcleo automáticamente. |
| src/services/eventTrackingService.js | True | 0 | 0 | NEEDS_OWNER_DECISION | Opcional; no añadir al núcleo automáticamente. |
| src/services/featuredAdsService.js | True | 3 | 7 | NEEDS_OWNER_DECISION | Opcional; no añadir al núcleo automáticamente. |
| src/services/forumService.js | True | 7 | 15 | NEEDS_OWNER_DECISION | Opcional; no añadir al núcleo automáticamente. |
| src/services/limitService.js | True | 3 | 4 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/messageDeliveryService.js | True | 2 | 2 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/moderationAIService.js | True | 1 | 2 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/moderationService.js | True | 3 | 3 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/opinService.js | True | 29 | 21 | MIGRATE_DATA_ONLY | Preservar corpus/interacciones; nuevo adaptador Supabase. |
| src/services/photoUploadService.BACKUP.js | False | 0 | 0 | DELETE_WITH_V1 | No portar código; revisar datos/retención antes de retiro. |
| src/services/photoUploadService.OPTIMIZADO.js | False | 0 | 0 | DELETE_WITH_V1 | No portar código; revisar datos/retención antes de retiro. |
| src/services/presenceService.js | True | 3 | 9 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/pushNotificationService.js | True | 0 | 3 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/rewardsService.js | True | 11 | 11 | NEEDS_OWNER_DECISION | Opcional; no añadir al núcleo automáticamente. |
| src/services/sanctionsService.js | True | 7 | 4 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/secureUserDataService.js | True | 0 | 0 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/socialService.js | True | 32 | 39 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/systemNotificationsService.js | True | 7 | 3 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/tarjetaService.js | True | 15 | 6 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/ticketService.js | True | 12 | 9 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/topParticipantsService.js | True | 12 | 6 | NEEDS_OWNER_DECISION | Opcional; no añadir al núcleo automáticamente. |
| src/services/userNotificationDispatchService.js | True | 0 | 0 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/userService.js | True | 12 | 7 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/services/verificationService.js | True | 3 | 5 | REBUILD_IN_V2_SUPABASE | Conservar reglas/datos pertinentes, no imports ni selector legacy. |
| src/utils/adminDebugger.js | True | 2 | 0 | DELETE_WITH_V1 | No portar código; revisar datos/retención antes de retiro. |
| src/utils/chatDiagnostics.js | True | 4 | 0 | DELETE_WITH_V1 | No portar código; revisar datos/retención antes de retiro. |
| src/utils/cleanupSpamMessages.js | False | 1 | 1 | DELETE_WITH_V1 | No portar código; revisar datos/retención antes de retiro. |
| src/utils/ticketPermissionDebugger.js | True | 1 | 0 | DELETE_WITH_V1 | No portar código; revisar datos/retención antes de retiro. |

### Colecciones y referencias cliente

Se identificaron 33 raíces literales con lectura y 31 con escritura; 36 raíces distintas en su unión. Quedaron 14 sitios de lectura y 32 de escritura/factory con raíz dinámica/no resuelta. Son nombres referidos por el cliente, no conteo de todas las colecciones remotas.

La tabla agrupa raíz literal. Subcolecciones y refs dinámicas se detallan en el registro por sitio; no es inventario remoto completo. Cero sitios en una columna no prueba cero documentos.

| Raíz literal | R | W/factory |
| --- | --- | --- |
| adminChats | 1 | 3 |
| admin_logs | 0 | 1 |
| analytics_events | 4 | 0 |
| analytics_stats | 9 | 1 |
| blocks | 1 | 0 |
| chat_photo_privileges | 1 | 2 |
| contactSafetyEvents | 0 | 1 |
| esencias | 2 | 1 |
| eventos | 8 | 6 |
| featured_ads | 3 | 5 |
| featured_participants | 6 | 3 |
| forum_replies | 3 | 5 |
| forum_threads | 4 | 9 |
| guests | 4 | 4 |
| matches | 4 | 1 |
| moderationLogs | 0 | 2 |
| moderation_alerts | 2 | 2 |
| opin_actions | 1 | 1 |
| opin_comments | 8 | 3 |
| opin_posts | 19 | 16 |
| private_chat_group_invites | 1 | 4 |
| private_chats | 25 | 14 |
| public_user_profiles | 3 | 0 |
| reports | 2 | 0 |
| rewards | 5 | 3 |
| roomPresence | 9 | 9 |
| rooms | 22 | 8 |
| sanctions | 6 | 3 |
| secondary-rooms | 3 | 1 |
| systemNotifications | 4 | 2 |
| tarjetas | 18 | 8 |
| tickets | 11 | 8 |
| userModerationState | 2 | 2 |
| user_connections | 3 | 3 |
| usernames | 2 | 0 |
| users | 54 | 48 |
| Dinámicos/no resueltos | 14 | 32 |

| Producto | Evidencia local | Destino/límite |
| --- | --- | --- |
| Auth | config/firebase y AuthContext; guests | Supabase sólo; Firebase Auth total UNKNOWN |
| Storage | Config, utilidades avatar, backups y limpieza Cloud Functions | Migrar objetos referenciados; inventario remoto desconocido |
| Realtime Database | Sin import firebase/database o getDatabase hallado | No dependencia encontrada; no certifica inexistencia remota |
| Functions | 15 exports en functions/index.js, us-central1 | Reimplementar seguridad/capacidades necesarias; deployed UNKNOWN |
| Messaging | pushNotificationService + firebase-messaging-sw.js SDK compat | No copiar FCM; inbox primero, push nuevo sólo contratado |
| Hosting | firebase.json y vercel.json | No prueba host/DNS productivo; verificar antes del corte |
| Rules | firestore.rules/storage.rules | Mantener V1 hasta retiro; traducir invariantes a RLS |

| Cloud Function local | Trigger | Destino |
| --- | --- | --- |
| cleanupPrivateChatMessageMedia | onDocumentDeleted | REBUILD_IN_V2_SUPABASE |
| enforceCriticalRoomSafety | onDocumentCreated | REBUILD_IN_V2_SUPABASE |
| enforceCriticalPrivateChatSafety | onDocumentCreated | REBUILD_IN_V2_SUPABASE |
| enforceRoomRetention | onDocumentCreated | REBUILD_IN_V2_SUPABASE |
| enforceRoomRetentionScheduled | onSchedule | REBUILD_IN_V2_SUPABASE |
| dispatchUserNotification | onCall | REBUILD_IN_V2_SUPABASE |
| recordTarjetaInteraction | onCall | NEEDS_OWNER_DECISION |
| updateTarjetaPresence | onCall | NEEDS_OWNER_DECISION |
| cleanupRoomMessageMedia | onDocumentDeleted | REBUILD_IN_V2_SUPABASE |
| syncPublicUserProfileMirror | onDocumentWritten | REBUILD_IN_V2_SUPABASE |
| backfillPublicUserProfiles | onCall | REBUILD_IN_V2_SUPABASE |
| getPrivateChatSharedContacts | onCall | REBUILD_IN_V2_SUPABASE |
| getFavoriteAudienceCount | onCall | NEEDS_OWNER_DECISION |
| createModerationIncidentAlert | onCall | REBUILD_IN_V2_SUPABASE |
| generateAdminRoomHistoryReport | onCall | NEEDS_OWNER_DECISION |

Retención/limpieza se reimplementan según política, sin autorizar borrar chats. getPrivateChatSharedContacts no concede foto. Mirrors se reemplazan por proyección autenticada segura. Servicios chat/social/tarjeta/user/block/verification/esencias/notificaciones y otros contienen switches legacy; rescatar invariantes, no sus branches. V2 sin configuración Supabase falla cerrado, sin Firebase fallback.

<details>
<summary>Registro completo de 475 sitios operativos Firestore cliente</summary>

| Archivo:línea | Operación | Referencia estática | Función |
| --- | --- | --- | --- |
| src/App.jsx:234 | getDoc | users/{user.id} | loadSeenFromProfile |
| src/App.jsx:327 | updateDoc | users/{user.id} | handleAcceptReward |
| src/components/admin/AdminChatWindow.jsx:49 | getDoc | users/{targetUserId} | validateAndGetUsername |
| src/components/admin/AdminChatWindow.jsx:67 | getDoc | reports/{reportId} | validateAndGetUsername |
| src/components/admin/AdminChatWindow.jsx:113 | getDoc | roomPresence/{roomDoc.id}/users/{targetUserId} | checkUserActivity |
| src/components/admin/AdminChatWindow.jsx:158 | setDoc | adminChats/admin_chat_{chatIds[0]}_{chatIds[1]} | — |
| src/components/admin/AdminChatWindow.jsx:178 | onSnapshot | adminChats/admin_chat_{chatIds[0]}_{chatIds[1]}/messages | — |
| src/components/admin/AdminChatWindow.jsx:208 | addDoc | adminChats/admin_chat_{chatIds[0]}_{chatIds[1]}/messages | handleSendMessage |
| src/components/admin/AdminChatWindow.jsx:222 | setDoc | adminChats/admin_chat_{chatIds[0]}_{chatIds[1]} | handleSendMessage |
| src/components/baul/BaulPromoCard.jsx:42 | getDocs | tarjetas | obtenerConteoUsuarios |
| src/components/baul/BaulPromoCard.jsx:52 | getDocs | tarjetas | obtenerConteoUsuarios |
| src/components/chat/PrivateChatWindow.jsx:420 | getDoc | users/{user.id} | loadFriendStatus |
| src/components/chat/PrivateChatWindow.jsx:442 | onSnapshot | private_chats/{chatId}/messages | — |
| src/components/chat/PrivateChatWindow.jsx:582 | onSnapshot | tarjetas/{isGroupChat ? null : (primaryParticipant.userId &#124;&#124; null)} | — |
| src/components/chat/PrivateChatWindow.jsx:927 | updateDoc | private_chats/{chatId}/messages/{message.id} | handlePrivateImageReaction |
| src/components/chat/PrivateChatWindow.jsx:949 | addDoc | private_chats/{chatId}/messages | notifyLeaveOnce |
| src/components/chat/PrivateChatWindow.jsx:1119 | writeBatch | {db} | markIncomingMessagesStatus |
| src/components/chat/PrivateChatWindowV2.jsx:365 | onSnapshot | public_user_profiles/{fallbackPrimaryParticipant.userId} | — |
| src/components/chat/PrivateChatWindowV2.jsx:486 | getDoc | private_chats/{chatId} | loadChatMeta |
| src/components/chat/PrivateChatWindowV2.jsx:534 | getDoc | guests/{user.id} | syncGuestPrivateCounter |
| src/components/chat/PrivateChatWindowV2.jsx:650 | onSnapshot | private_chats/{chatId}/messages | — |
| src/components/chat/PrivateChatWindowV2.jsx:743 | getDoc | private_chats/{chatId} | refreshChatMeta |
| src/components/chat/PrivateChatWindowV2.jsx:910 | getDoc | tarjetas/{primaryParticipant.userId} | loadPartnerPresence |
| src/components/chat/PrivateChatWindowV2.jsx:1140 | setDoc | guests/{user.id} | persistGuestPrivateMessageCount |
| src/components/chat/PrivateChatWindowV2.jsx:1162 | writeBatch | {db} | markIncomingMessagesStatus |
| src/components/chat/PrivateChatWindowV2.jsx:1273 | getDocs | private_chats/{chatId}/messages | loadOlderMessages |
| src/components/chat/PrivateChatWindowV2.jsx:1330 | getDoc | private_chats/{chatId} | handleRequestContactShare |
| src/components/chat/PrivateChatWindowV2.jsx:1370 | getDoc | private_chats/{chatId} | handleRespondContactShare |
| src/components/chat/PrivateChatWindowV2.jsx:1403 | getDoc | private_chats/{chatId} | handleRevokeContactShare |
| src/components/layout/AvatarMenu.jsx:118 | getDoc | users/{user.id} | checkAdminRole |
| src/components/layout/Header.jsx:73 | getDoc | users/{user.id} | checkAdminRole |
| src/contexts/AuthContext.jsx:354 | getDoc | guests/{firebaseUser.uid} | — |
| src/contexts/AuthContext.jsx:410 | setDoc | guests/{firebaseUser.uid} | — |
| src/contexts/AuthContext.jsx:450 | getDoc | guests/{firebaseUser.uid} | — |
| src/contexts/AuthContext.jsx:703 | onSnapshot | users/{user.id} | — |
| src/contexts/AuthContext.jsx:1314 | setDoc | guests/{user.id} | updateAnonymousUserProfile |
| src/lib/avatars/avatarStorage.js:37 | updateDoc | users/{userId &#124;&#124; auth.currentUser?.uid} | saveAvatarSelection |
| src/lib/avatars/avatarStorage.js:87 | getDoc | users/{userId &#124;&#124; auth.currentUser?.uid} | loadAvatarSelection |
| src/pages/AdminCleanup.jsx:71 | getDocs | rooms/{roomId}/messages | cleanupRoom |
| src/pages/AdminCleanup.jsx:86 | deleteDoc | rooms/{roomId}/messages/{messageDoc.id} | cleanupRoom |
| src/pages/AdminPage.jsx:287 | getDoc | users/{user.id} | checkAdmin |
| src/pages/AdminPage.jsx:310 | getDoc | users/{user.id} | — |
| src/pages/AdminPage.jsx:360 | onSnapshot | reports | — |
| src/pages/ChatPage.jsx:6574 | deleteDoc | rooms/{useState(roomId)}/messages/{sentMessage.id} | — |
| src/services/activityService.js:55 | getDocs | rooms | countMessagesToday |
| src/services/activityService.js:66 | getDocs | rooms/{roomDoc.id}/messages | countMessagesToday |
| src/services/activityService.js:94 | getDocs | rooms | countUniqueInteractions |
| src/services/activityService.js:103 | getDocs | rooms/{roomDoc.id}/messages | countUniqueInteractions |
| src/services/activityService.js:126 | getDocs | rooms/{roomId}/messages | countUniqueInteractions |
| src/services/activityService.js:166 | getDocs | private_chats | countPrivateChats |
| src/services/activityService.js:188 | getDocs | private_chats | getTopConversationPartner |
| src/services/activityService.js:203 | getDocs | private_chats/{chatDoc.id}/messages | getTopConversationPartner |
| src/services/adminFeaturePulseService.js:82 | getDoc | analytics_stats/{dayKey} | — |
| src/services/adminFeaturePulseService.js:94 | getDocs | analytics_events | readAnalyticsEventsBetween |
| src/services/adminFeaturePulseService.js:104 | getDocs | private_chats | buildPrivateFeatureMetrics |
| src/services/adminService.js:84 | getDoc | usernames/{username.toLowerCase()} | checkUsernameAvailability |
| src/services/adminService.js:134 | runTransaction | {db} | changeUsername |
| src/services/adminService.js:187 | addDoc | tickets/{ticketId}/logs | changeUsername |
| src/services/adminService.js:226 | getDoc | users/{userId} | validateUsernameChange |
| src/services/adminService.js:281 | getDoc | users/{userId} | changeUserEmail |
| src/services/adminService.js:289 | updateDoc | users/{userId} | changeUserEmail |
| src/services/adminService.js:297 | addDoc | tickets/{ticketId}/logs | changeUserEmail |
| src/services/adminService.js:337 | getDoc | users/{userId} | updateUserRole |
| src/services/adminService.js:345 | updateDoc | users/{userId} | updateUserRole |
| src/services/adminService.js:373 | updateDoc | users/{userId} | resetGuestMessageLimit |
| src/services/adminService.js:381 | addDoc | tickets/{ticketId}/logs | resetGuestMessageLimit |
| src/services/adminService.js:411 | getDoc | users/{userId}/sanctions/{sanctionId} | removeSanction |
| src/services/adminService.js:418 | updateDoc | users/{userId}/sanctions/{sanctionId} | removeSanction |
| src/services/adminService.js:445 | getDoc | users/{userId} | getUserInfo |
| src/services/adminService.js:473 | getDoc | usernames/{username.toLowerCase()} | findUserByUsername |
| src/services/adminService.js:526 | addDoc | admin_logs | logAdminAction |
| src/services/adminService.js:552 | writeBatch | {db} | batchUpdateUsers |
| src/services/analyticsService.js:203 | getDoc | analytics_stats/{new Date().toISOString().split('T')[0]} | getTodayStats |
| src/services/analyticsService.js:247 | getDoc | analytics_stats/{yesterday.toISOString().split('T')[0]} | getYesterdayStats |
| src/services/analyticsService.js:310 | getDoc | analytics_stats/{date.toISOString().split('T')[0]} | getStatsForDays |
| src/services/analyticsService.js:368 | getDoc | analytics_stats/{date.toISOString().split('T')[0]} | getMostUsedFeatures |
| src/services/analyticsService.js:437 | getDoc | analytics_stats/{date.toISOString().split('T')[0]} | getExitPages |
| src/services/analyticsService.js:484 | onSnapshot | analytics_stats/{new Date().toISOString().split('T')[0]} | subscribeToTodayStats |
| src/services/analyticsService.js:544 | getDocs | analytics_events | getUniqueUsersToday |
| src/services/analyticsService.js:645 | getDocs | analytics_events | getFunnelMetrics |
| src/services/analyticsService.js:648 | getDocs | analytics_events | getFunnelMetrics |
| src/services/analyticsService.js:729 | getDoc | analytics_stats/{new Date().toISOString().split('T')[0]} | getTimeDistribution |
| src/services/analyticsService.js:795 | getDoc | analytics_stats/{new Date().toISOString().split('T')[0]} | getTrafficSources |
| src/services/analyticsService.js:847 | getDocs | roomPresence/{roomId}/users | getActiveUsersNow |
| src/services/analyticsService.js:874 | onSnapshot | roomPresence/{roomId}/users | subscribeToActiveUsers |
| src/services/antiSpamService.js:979 | getDoc | userModerationState/{userId} | getModerationState |
| src/services/antiSpamService.js:1013 | setDoc | userModerationState/{userId} | persistModerationState |
| src/services/antiSpamService.js:1066 | addDoc | moderationLogs | logModerationEvent |
| src/services/badgeService.js:79 | getDoc | users/{userId} | getUserBadge |
| src/services/badgeService.js:107 | getDoc | users/{userId} | incrementEventosParticipados |
| src/services/badgeService.js:114 | updateDoc | users/{userId} | incrementEventosParticipados |
| src/services/blockService.js:35 | setDoc | {getBlockDoc(blockerId, blockedUserId)} | blockUser |
| src/services/blockService.js:60 | deleteDoc | {getBlockDoc(blockerId, blockedUserId)} | unblockUser |
| src/services/blockService.js:79 | getDoc | {getBlockDoc(blockerId, blockedUserId)} | isBlocked |
| src/services/blockService.js:128 | onSnapshot | blocks/{userId}/blockedUsers | subscribeToBlockedUsers |
| src/services/chatService.js:430 | addDoc | {ref} | — |
| src/services/chatService.js:507 | setDoc | guests/{auth.currentUser.uid} | doSendMessage |
| src/services/chatService.js:717 | onSnapshot | rooms/{roomId}/messages | subscribeToRoomMessages |
| src/services/chatService.js:838 | updateDoc | rooms/{roomId}/messages/{messageId} | addReactionToMessage |
| src/services/chatService.js:842 | getDoc | rooms/{roomId}/messages/{messageId} | addReactionToMessage |
| src/services/chatService.js:877 | getDoc | {getRoomMessageDocRef(roomId, messageId, roomScope)} | deleteMessageWithMedia |
| src/services/chatService.js:888 | deleteDoc | {getRoomMessageDocRef(roomId, messageId, roomScope)} | deleteMessageWithMedia |
| src/services/chatService.js:907 | writeBatch | {db} | deleteMessageDocsAndMedia |
| src/services/chatService.js:958 | getDocs | {getRoomMessagesCollectionRef(roomId, roomScope)} | deleteUserMessagesInRoom |
| src/services/chatService.js:998 | getDocs | {getRoomMessagesCollectionRef(roomId, roomScope)} | deleteAllMessagesInRoom |
| src/services/chatService.js:1036 | getDocs | rooms/{roomId}/messages | markMessagesAsRead |
| src/services/chatService.js:1040 | updateDoc | {doc.ref} | — |
| src/services/chatService.js:1066 | addDoc | rooms/{roomId}/messages | createWelcomeMessage |
| src/services/chatService.js:1089 | addDoc | rooms/{roomId}/messages | createSystemRoomMessage |
| src/services/chatService.js:1237 | addDoc | {ref} | — |
| src/services/chatService.js:1340 | onSnapshot | secondary-rooms/{roomId}/messages | subscribeToSecondaryRoomMessages |
| src/services/chatService.js:1399 | getDocs | secondary-rooms/{roomId}/messages | markSecondaryMessagesAsRead |
| src/services/chatService.js:1403 | updateDoc | {doc.ref} | — |
| src/services/chatService.js:1423 | updateDoc | secondary-rooms/{roomId}/messages/{messageId} | addReactionToSecondaryMessage |
| src/services/chatService.js:1427 | getDoc | secondary-rooms/{roomId}/messages/{messageId} | addReactionToSecondaryMessage |
| src/services/chatStatesService.js:102 | getDocs | {getStatesCollectionRef(roomId)} | fetchRoomStates |
| src/services/chatStatesService.js:130 | getDoc | {getStateDocRef(roomId, userId)} | getOwnStateCooldown |
| src/services/chatStatesService.js:187 | getDoc | {getUserDocRef(userId)} | publishRoomState |
| src/services/chatStatesService.js:210 | setDoc | {getStateDocRef(roomId, userId)} | publishRoomState |
| src/services/chatStatesService.js:222 | setDoc | {getUserDocRef(userId)} | publishRoomState |
| src/services/chatStatesService.js:248 | deleteDoc | {getStateDocRef(roomId, ownerId)} | deleteRoomState |
| src/services/chatStatesService.js:268 | getDocs | {getStateReactionsCollectionRef(roomId, stateUserId)} | fetchStateReactions |
| src/services/chatStatesService.js:308 | setDoc | {getStateReactionDocRef(roomId, stateUserId, auth.currentUser.uid)} | setStateReaction |
| src/services/chatStatesService.js:334 | deleteDoc | {getStateReactionDocRef(roomId, stateUserId, auth.currentUser.uid)} | clearStateReaction |
| src/services/contactSafetyTelemetryService.js:94 | addDoc | contactSafetyEvents | recordContactSafetyEvent |
| src/services/contactSafetyTelemetryService.js:95 | setDoc | users/{userId} | recordContactSafetyEvent |
| src/services/esenciasService.js:148 | setDoc | esencias/ | createEsencia |
| src/services/esenciasService.js:206 | onSnapshot | esencias | startFallbackListener |
| src/services/esenciasService.js:227 | onSnapshot | esencias | startPrimaryListener |
| src/services/eventosService.js:76 | addDoc | eventos | crearEvento |
| src/services/eventosService.js:103 | getDocs | eventos | obtenerEventosVisibles |
| src/services/eventosService.js:135 | getDocs | eventos | obtenerTodosLosEventos |
| src/services/eventosService.js:154 | getDoc | eventos/{eventoId} | obtenerEventoPorId |
| src/services/eventosService.js:184 | onSnapshot | eventos | suscribirseAEventos |
| src/services/eventosService.js:229 | getDoc | eventos/{eventoId}/asistentes/{user.id} | unirseAEvento |
| src/services/eventosService.js:232 | setDoc | eventos/{eventoId}/asistentes/{user.id} | unirseAEvento |
| src/services/eventosService.js:239 | updateDoc | eventos/{eventoId} | unirseAEvento |
| src/services/eventosService.js:266 | getDocs | eventos/{eventoId}/asistentes | contarAsistentes |
| src/services/eventosService.js:316 | getCountFromServer | {queryRef} | safeCount |
| src/services/eventosService.js:356 | getDocs | eventos | registrarParticipacionEvento |
| src/services/eventosService.js:361 | setDoc | eventos/{eventoDoc.id}/asistentes/{user.id} | registrarParticipacionEvento |
| src/services/eventosService.js:422 | getDocs | eventos/{evento.id}/asistentes | — |
| src/services/eventosService.js:423 | getDocs | rooms/{evento.roomId}/messages | — |
| src/services/eventosService.js:425 | getDocs | rooms/{evento.roomId}/messages | — |
| src/services/eventosService.js:432 | getDocs | roomPresence/{evento.roomId}/users | — |
| src/services/eventosService.js:433 | getDocs | rooms/{evento.roomId}/messages | obtenerMetricasEvento |
| src/services/eventosService.js:492 | updateDoc | eventos/{eventoId} | desactivarEvento |
| src/services/eventosService.js:511 | deleteDoc | eventos/{eventoId} | eliminarEvento |
| src/services/featuredAdsService.js:153 | onSnapshot | featured_ads | subscribeFeaturedAdsPublic |
| src/services/featuredAdsService.js:187 | onSnapshot | featured_ads | subscribeFeaturedAdsAdmin |
| src/services/featuredAdsService.js:209 | addDoc | featured_ads | createFeaturedAd |
| src/services/featuredAdsService.js:227 | updateDoc | featured_ads/{adId} | updateFeaturedAd |
| src/services/featuredAdsService.js:236 | deleteDoc | featured_ads/{adId} | deleteFeaturedAd |
| src/services/featuredAdsService.js:242 | updateDoc | featured_ads/{adId} | toggleFeaturedAdActive |
| src/services/featuredAdsService.js:254 | writeBatch | {db} | reorderFeaturedAds |
| src/services/featuredAdsService.js:286 | getDocs | featured_ads | ensureSortOrderForAds |
| src/services/featuredAdsService.js:288 | writeBatch | {db} | ensureSortOrderForAds |
| src/services/featuredAdsService.js:310 | updateDoc | featured_ads/{adId} | trackFeaturedAdClick |
| src/services/forumService.js:48 | addDoc | forum_threads | createThread |
| src/services/forumService.js:121 | getDocs | forum_threads | getThreads |
| src/services/forumService.js:170 | getDoc | forum_threads/{threadId} | getThreadById |
| src/services/forumService.js:207 | addDoc | forum_replies | addReply |
| src/services/forumService.js:218 | updateDoc | forum_threads/{threadId} | addReply |
| src/services/forumService.js:254 | getDocs | forum_replies | getReplies |
| src/services/forumService.js:287 | updateDoc | forum_threads/{threadId} | voteThread |
| src/services/forumService.js:332 | updateDoc | forum_replies/{replyId} | voteReply |
| src/services/forumService.js:374 | updateDoc | forum_threads/{threadId} | incrementViews |
| src/services/forumService.js:406 | addDoc | forum_threads | createThreadAsAdmin |
| src/services/forumService.js:442 | updateDoc | forum_threads/{threadId} | updateThreadAsAdmin |
| src/services/forumService.js:469 | getDocs | forum_replies | deleteThreadAsAdmin |
| src/services/forumService.js:471 | deleteDoc | {doc.ref} | — |
| src/services/forumService.js:476 | deleteDoc | forum_threads/{threadId} | deleteThreadAsAdmin |
| src/services/forumService.js:502 | addDoc | forum_replies | addReplyAsAdmin |
| src/services/forumService.js:514 | updateDoc | forum_threads/{threadId} | addReplyAsAdmin |
| src/services/forumService.js:541 | updateDoc | forum_replies/{replyId} | updateReplyAsAdmin |
| src/services/forumService.js:563 | deleteDoc | forum_replies/{replyId} | deleteReplyAsAdmin |
| src/services/forumService.js:568 | getDoc | forum_threads/{threadId} | deleteReplyAsAdmin |
| src/services/forumService.js:571 | updateDoc | forum_threads/{threadId} | deleteReplyAsAdmin |
| src/services/forumService.js:595 | getDocs | forum_threads | getAllThreadsAsAdmin |
| src/services/forumService.js:625 | getDocs | forum_replies | getAllRepliesAsAdmin |
| src/services/limitService.js:198 | getDoc | users/{userId}/limits/{getTodayDate()} | incrementChatInvites |
| src/services/limitService.js:201 | updateDoc | users/{userId}/limits/{getTodayDate()} | incrementChatInvites |
| src/services/limitService.js:206 | setDoc | users/{userId}/limits/{getTodayDate()} | incrementChatInvites |
| src/services/limitService.js:250 | getDoc | users/{userId}/limits/{getTodayDate()} | incrementDirectMessages |
| src/services/limitService.js:253 | updateDoc | users/{userId}/limits/{getTodayDate()} | incrementDirectMessages |
| src/services/limitService.js:258 | setDoc | users/{userId}/limits/{getTodayDate()} | incrementDirectMessages |
| src/services/limitService.js:293 | getDoc | users/{userId}/limits/{getTodayDate()} | syncLimitsFromFirestore |
| src/services/messageDeliveryService.js:93 | getDoc | rooms/{roomId}/messages/{messageId} | — |
| src/services/messageDeliveryService.js:116 | updateDoc | rooms/{roomId}/messages/{messageId} | — |
| src/services/messageDeliveryService.js:149 | getDoc | rooms/{roomId}/messages/{messageId} | — |
| src/services/messageDeliveryService.js:161 | updateDoc | rooms/{roomId}/messages/{messageId} | — |
| src/services/moderationAIService.js:449 | getDoc | userModerationState/{userId} | getModerationState |
| src/services/moderationAIService.js:498 | setDoc | userModerationState/{userId} | updateModerationState |
| src/services/moderationAIService.js:527 | addDoc | moderationLogs | logModeration |
| src/services/moderationService.js:92 | addDoc | moderation_alerts | createModerationAlert |
| src/services/moderationService.js:120 | onSnapshot | moderation_alerts | subscribeToModerationAlerts |
| src/services/moderationService.js:140 | updateDoc | moderation_alerts/{alertId} | resolveModerationAlert |
| src/services/moderationService.js:160 | getDocs | moderation_alerts | getModerationStats |
| src/services/moderationService.js:200 | onSnapshot | users | subscribeToContactSafetyAlerts |
| src/services/moderationService.js:241 | updateDoc | users/{userId} | reviewContactSafetyAlert |
| src/services/opinService.js:279 | getDocs | opin_posts | canCreatePost |
| src/services/opinService.js:287 | getDocs | opin_posts | canCreatePost |
| src/services/opinService.js:441 | addDoc | opin_posts | createOpinPost |
| src/services/opinService.js:477 | getDocs | opin_posts | getOpinFeed |
| src/services/opinService.js:511 | updateDoc | opin_posts/{postId} | incrementViewCount |
| src/services/opinService.js:531 | updateDoc | opin_posts/{postId} | incrementProfileClickCount |
| src/services/opinService.js:566 | getDocs | opin_actions | checkActionLimit |
| src/services/opinService.js:591 | addDoc | opin_actions | logAction |
| src/services/opinService.js:620 | getDoc | opin_posts/{postId} | editOpinPost |
| src/services/opinService.js:674 | updateDoc | opin_posts/{postId} | editOpinPost |
| src/services/opinService.js:698 | getDoc | opin_posts/{postId} | deleteOpinPost |
| src/services/opinService.js:710 | deleteDoc | opin_posts/{postId} | deleteOpinPost |
| src/services/opinService.js:733 | getDocs | opin_posts | getMyOpinPosts |
| src/services/opinService.js:781 | getDocs | opin_posts | — |
| src/services/opinService.js:816 | getDoc | opin_posts/{postId} | getOpinPostById |
| src/services/opinService.js:828 | getDoc | users/{auth.currentUser.uid} | getPersistedFollowedOpinPostIds |
| src/services/opinService.js:844 | setDoc | users/{auth.currentUser.uid} | savePersistedFollowedOpinPostIds |
| src/services/opinService.js:861 | getDoc | opin_posts/{postId} | updateOpinStatus |
| src/services/opinService.js:872 | updateDoc | opin_posts/{postId} | updateOpinStatus |
| src/services/opinService.js:945 | getDoc | opin_posts/{postId} | toggleLike |
| src/services/opinService.js:958 | updateDoc | opin_posts/{postId} | toggleLike |
| src/services/opinService.js:967 | updateDoc | opin_posts/{postId} | toggleLike |
| src/services/opinService.js:1014 | getDoc | opin_posts/{postId} | toggleReaction |
| src/services/opinService.js:1049 | updateDoc | opin_posts/{postId} | toggleReaction |
| src/services/opinService.js:1062 | updateDoc | opin_posts/{postId} | toggleReaction |
| src/services/opinService.js:1152 | getDoc | opin_posts/{postId} | addComment |
| src/services/opinService.js:1165 | getDocs | opin_comments | addComment |
| src/services/opinService.js:1176 | getDoc | users/{auth.currentUser.uid} | addComment |
| src/services/opinService.js:1188 | addDoc | opin_comments | addComment |
| src/services/opinService.js:1192 | updateDoc | opin_posts/{postId} | addComment |
| src/services/opinService.js:1238 | getDocs | opin_comments | getPostComments |
| src/services/opinService.js:1247 | getDocs | opin_comments | getPostComments |
| src/services/opinService.js:1275 | getDocs | opin_posts | getStableOpinPosts |
| src/services/opinService.js:1324 | getDoc | users/{auth.currentUser.uid} | createStableOpinPost |
| src/services/opinService.js:1355 | addDoc | opin_posts | createStableOpinPost |
| src/services/opinService.js:1369 | getDoc | opin_posts/{postId} | updateStableOpinPost |
| src/services/opinService.js:1408 | updateDoc | opin_posts/{postId} | updateStableOpinPost |
| src/services/opinService.js:1422 | getDoc | opin_posts/{postId} | deleteStableOpinPost |
| src/services/opinService.js:1431 | deleteDoc | opin_posts/{postId} | deleteStableOpinPost |
| src/services/opinService.js:1456 | getDoc | opin_comments/{commentId} | deleteComment |
| src/services/opinService.js:1469 | deleteDoc | opin_comments/{commentId} | deleteComment |
| src/services/opinService.js:1473 | updateDoc | opin_posts/{commentData.postId} | deleteComment |
| src/services/opinService.js:1500 | getDocs | opin_comments | getReplyPreview |
| src/services/opinService.js:1508 | getDocs | opin_comments | getReplyPreview |
| src/services/opinService.js:1531 | getDocs | opin_comments | getRecentReplyPreview |
| src/services/opinService.js:1538 | getDocs | opin_comments | getRecentReplyPreview |
| src/services/opinService.js:1594 | getDoc | opin_posts/{postId} | addAdminReply |
| src/services/opinService.js:1608 | addDoc | opin_comments | addAdminReply |
| src/services/opinService.js:1612 | updateDoc | opin_posts/{postId} | addAdminReply |
| src/services/opinService.js:1649 | getDocs | opin_posts | getOpinPostsForAdmin |
| src/services/presenceService.js:128 | setDoc | roomPresence/{roomId}/users/{auth.currentUser.uid} | setAvailabilityForConversation |
| src/services/presenceService.js:148 | getDoc | roomPresence/{roomId}/users/{userId} | getRoomPresenceUser |
| src/services/presenceService.js:199 | setDoc | roomPresence/{roomId}/users/{canJoinAsBotInTesting ? userData.userId : auth.currentUser.uid} | joinRoom |
| src/services/presenceService.js:251 | deleteDoc | roomPresence/{roomId}/users/{auth.currentUser.uid} | leaveRoom |
| src/services/presenceService.js:271 | setDoc | roomPresence/{roomId}/users/{auth.currentUser.uid} | setInPrivateChat |
| src/services/presenceService.js:293 | setDoc | roomPresence/{roomId}/users/{auth.currentUser.uid} | clearInPrivateChat |
| src/services/presenceService.js:316 | setDoc | roomPresence/{roomId}/users/{auth.currentUser.uid} | updatePresenceFields |
| src/services/presenceService.js:349 | onSnapshot | roomPresence/{roomId}/users | subscribeToRoomUsers |
| src/services/presenceService.js:423 | onSnapshot | roomPresence/{roomId}/users | — |
| src/services/presenceService.js:524 | setDoc | roomPresence/{roomId}/users/{auth.currentUser.uid} | updateUserActivity |
| src/services/presenceService.js:573 | setDoc | roomPresence/{roomId}/users/{botData.userId} | registerBotPresenceForTesting |
| src/services/presenceService.js:600 | deleteDoc | roomPresence/{roomId}/users/{botUserId} | removeBotPresenceForTesting |
| src/services/pushNotificationService.js:126 | updateDoc | users/{auth.currentUser.uid} | requestNotificationPermission |
| src/services/pushNotificationService.js:164 | updateDoc | users/{auth.currentUser.uid} | requestNotificationPermission |
| src/services/pushNotificationService.js:277 | updateDoc | users/{userId &#124;&#124; authUserId} | savePushInterestPreferences |
| src/services/rewardsService.js:71 | setDoc | analytics_stats/{getPhotoMetricsDocId()} | recordPhotoPrivilegeMetric |
| src/services/rewardsService.js:86 | getDoc | chat_photo_privileges/{userId} | grantChatPhotoPrivilegeByAdmin |
| src/services/rewardsService.js:92 | setDoc | chat_photo_privileges/{userId} | grantChatPhotoPrivilegeByAdmin |
| src/services/rewardsService.js:116 | setDoc | chat_photo_privileges/{userId} | revokeChatPhotoPrivilegeByAdmin |
| src/services/rewardsService.js:190 | addDoc | rewards | createReward |
| src/services/rewardsService.js:200 | deleteDoc | rewards/{docRef.id} | createReward |
| src/services/rewardsService.js:268 | updateDoc | users/{userId} | applyRewardToUser |
| src/services/rewardsService.js:277 | getDoc | tarjetas/{userId} | applyRewardToUser |
| src/services/rewardsService.js:288 | updateDoc | tarjetas/{userId} | applyRewardToUser |
| src/services/rewardsService.js:291 | setDoc | tarjetas/{userId} | applyRewardToUser |
| src/services/rewardsService.js:335 | getDocs | rewards | getUserActiveRewards |
| src/services/rewardsService.js:380 | getDocs | {q} | getAllRewards |
| src/services/rewardsService.js:408 | getDoc | rewards/{rewardId} | revokeReward |
| src/services/rewardsService.js:417 | updateDoc | rewards/{rewardId} | revokeReward |
| src/services/rewardsService.js:491 | updateDoc | users/{userId} | removeRewardFromUser |
| src/services/rewardsService.js:500 | getDoc | tarjetas/{userId} | removeRewardFromUser |
| src/services/rewardsService.js:502 | updateDoc | tarjetas/{userId} | removeRewardFromUser |
| src/services/rewardsService.js:542 | onSnapshot | rewards | subscribeToRewards |
| src/services/rewardsService.js:583 | getDocs | rewards | getRewardStats |
| src/services/rewardsService.js:635 | getDocs | users | getTop20ActiveUsers |
| src/services/rewardsService.js:636 | getDocs | sanctions | getTop20ActiveUsers |
| src/services/rewardsService.js:763 | onSnapshot | rewards | subscribeToUserRewards |
| src/services/sanctionsService.js:90 | addDoc | sanctions | createSanction |
| src/services/sanctionsService.js:109 | updateDoc | users/{userId} | updateUserBanStatus |
| src/services/sanctionsService.js:147 | getDocs | sanctions | getUserActiveSanctions |
| src/services/sanctionsService.js:168 | getDocs | sanctions | getUserActiveSanctions |
| src/services/sanctionsService.js:228 | getDocs | {q} | getAllSanctions |
| src/services/sanctionsService.js:256 | getDoc | sanctions/{sanctionId} | revokeSanction |
| src/services/sanctionsService.js:265 | updateDoc | sanctions/{sanctionId} | revokeSanction |
| src/services/sanctionsService.js:308 | getDoc | users/{userId} | checkUserSanctions |
| src/services/sanctionsService.js:323 | updateDoc | sanctions/{sanction.id} | checkUserSanctions |
| src/services/sanctionsService.js:373 | onSnapshot | sanctions | subscribeToSanctions |
| src/services/sanctionsService.js:412 | getDocs | sanctions | getSanctionStats |
| src/services/socialService.js:164 | getDocs | private_chats/{chatId}/messages | evaluatePrivateChatContactGate |
| src/services/socialService.js:193 | setDoc | {chatRef} | evaluatePrivateChatContactGate |
| src/services/socialService.js:282 | addDoc | private_chats/{chatId}/messages | appendPrivateChatSystemMessage |
| src/services/socialService.js:305 | setDoc | {chatRef} | syncPrivateChatSystemEvent |
| src/services/socialService.js:353 | setDoc | {chatRef} | ensurePrivateChatCompatibilityMetadata |
| src/services/socialService.js:454 | setDoc | users/{ownerUserId}/private_inbox/{chatId} | — |
| src/services/socialService.js:523 | getDoc | users/{fromUserId} | signalPrivateChatOpen |
| src/services/socialService.js:527 | getDoc | private_chats/{chatId} | signalPrivateChatOpen |
| src/services/socialService.js:592 | getDoc | private_chats/{buildPrivateGroupChatId(participantIds)} | getOrCreatePrivateGroupChat |
| src/services/socialService.js:611 | setDoc | private_chats/{buildPrivateGroupChatId(participantIds)} | getOrCreatePrivateGroupChat |
| src/services/socialService.js:686 | getDoc | users/{auth?.currentUser?.uid &#124;&#124; inviterId} | sendPrivateGroupInvite |
| src/services/socialService.js:706 | addDoc | private_chat_group_invites | sendPrivateGroupInvite |
| src/services/socialService.js:743 | getDoc | users/{fromUserId} | sendDirectMessage |
| src/services/socialService.js:767 | addDoc | users/{fromUserId}/sent_messages | sendDirectMessage |
| src/services/socialService.js:804 | getDoc | users/{auth?.currentUser?.uid &#124;&#124; fromUserId} | sendPrivateChatRequest |
| src/services/socialService.js:874 | getDoc | private_chats/{sortedIds[0]}_{sortedIds[1]} | getOrCreatePrivateChat |
| src/services/socialService.js:920 | getDocs | private_chats | getOrCreatePrivateChat |
| src/services/socialService.js:961 | setDoc | private_chats/{sortedIds[0]}_{sortedIds[1]} | getOrCreatePrivateChat |
| src/services/socialService.js:1021 | getDoc | private_chats/{chatId} | requestPrivateChatContactShare |
| src/services/socialService.js:1046 | getDoc | users/{requesterId} | requestPrivateChatContactShare |
| src/services/socialService.js:1071 | updateDoc | private_chats/{chatId} | requestPrivateChatContactShare |
| src/services/socialService.js:1146 | getDoc | private_chats/{chatId} | respondToPrivateChatContactShare |
| src/services/socialService.js:1178 | updateDoc | private_chats/{chatId} | respondToPrivateChatContactShare |
| src/services/socialService.js:1247 | getDoc | private_chats/{chatId} | revokePrivateChatContactShare |
| src/services/socialService.js:1264 | updateDoc | private_chats/{chatId} | revokePrivateChatContactShare |
| src/services/socialService.js:1338 | getDoc | private_chats/{chatId} | sendMessageToPrivateChat |
| src/services/socialService.js:1369 | addDoc | private_chats/{chatId}/messages | sendMessageToPrivateChat |
| src/services/socialService.js:1385 | setDoc | private_chats/{chatId} | sendMessageToPrivateChat |
| src/services/socialService.js:1451 | getDoc | private_chats/{chatId} | sendMessageToPrivateChat |
| src/services/socialService.js:1510 | getDoc | private_chats/{chatId} | sendRichPrivateChatMessage |
| src/services/socialService.js:1544 | addDoc | private_chats/{chatId}/messages | sendRichPrivateChatMessage |
| src/services/socialService.js:1563 | setDoc | private_chats/{chatId} | sendRichPrivateChatMessage |
| src/services/socialService.js:1646 | getDoc | private_chats/{chatId} | sendRichPrivateChatMessage |
| src/services/socialService.js:1689 | getDoc | users/{userId}/notifications/{notificationId} | respondToPrivateGroupInvite |
| src/services/socialService.js:1705 | getDoc | private_chat_group_invites/{notificationData.inviteId} | respondToPrivateGroupInvite |
| src/services/socialService.js:1709 | updateDoc | users/{userId}/notifications/{notificationId} | respondToPrivateGroupInvite |
| src/services/socialService.js:1724 | updateDoc | private_chat_group_invites/{notificationData.inviteId} | respondToPrivateGroupInvite |
| src/services/socialService.js:1728 | updateDoc | users/{userId}/notifications/{notificationId} | respondToPrivateGroupInvite |
| src/services/socialService.js:1737 | updateDoc | users/{userId}/notifications/{notificationId} | respondToPrivateGroupInvite |
| src/services/socialService.js:1763 | updateDoc | users/{userId}/notifications/{notificationId} | respondToPrivateGroupInvite |
| src/services/socialService.js:1768 | updateDoc | private_chat_group_invites/{notificationData.inviteId} | respondToPrivateGroupInvite |
| src/services/socialService.js:1775 | getDoc | users/{userId} | respondToPrivateGroupInvite |
| src/services/socialService.js:1786 | runTransaction | {db} | respondToPrivateGroupInvite |
| src/services/socialService.js:1819 | updateDoc | users/{userId}/notifications/{notificationId} | respondToPrivateGroupInvite |
| src/services/socialService.js:1836 | updateDoc | private_chat_group_invites/{notificationData.inviteId} | respondToPrivateGroupInvite |
| src/services/socialService.js:1898 | getDocs | users/{auth?.currentUser?.uid &#124;&#124; null}/private_chat_request_logs | sendPrivateChatRequestFromOpin |
| src/services/socialService.js:1942 | getDocs | users/{toUserId}/notifications | sendPrivateChatRequestFromOpin |
| src/services/socialService.js:1975 | addDoc | users/{auth?.currentUser?.uid &#124;&#124; null}/private_chat_request_logs | sendPrivateChatRequestFromOpin |
| src/services/socialService.js:2017 | getDoc | users/{fromUserId} | sendProfileComment |
| src/services/socialService.js:2041 | addDoc | users/{fromUserId}/sent_messages | sendProfileComment |
| src/services/socialService.js:2070 | setDoc | private_chats/{chatId}/typing/{userId} | updatePrivateChatTypingStatus |
| src/services/socialService.js:2085 | deleteDoc | private_chats/{chatId}/typing/{userId} | updatePrivateChatTypingStatus |
| src/services/socialService.js:2101 | onSnapshot | private_chats/{chatId}/typing | subscribeToPrivateChatTyping |
| src/services/socialService.js:2157 | getDoc | users/{userId}/notifications/{notificationId} | respondToPrivateChatRequest |
| src/services/socialService.js:2180 | updateDoc | users/{userId}/notifications/{notificationId} | respondToPrivateChatRequest |
| src/services/socialService.js:2189 | getDoc | users/{userId} | respondToPrivateChatRequest |
| src/services/socialService.js:2238 | updateDoc | users/{userId}/notifications/{notificationId} | respondToPrivateChatRequest |
| src/services/socialService.js:2256 | getDoc | users/{userId} | — |
| src/services/socialService.js:2298 | getDoc | users/{userId} | addToFavorites |
| src/services/socialService.js:2305 | updateDoc | users/{userId} | addToFavorites |
| src/services/socialService.js:2324 | updateDoc | users/{userId} | removeFromFavorites |
| src/services/socialService.js:2362 | onSnapshot | users/{userId}/notifications | subscribeToNotifications |
| src/services/socialService.js:2431 | onSnapshot | users/{userId}/private_inbox | subscribeToPrivateInbox |
| src/services/socialService.js:2467 | onSnapshot | users/{userId}/private_match_state | subscribeToPrivateMatchState |
| src/services/socialService.js:2494 | setDoc | users/{userId}/private_match_state/{targetUserId} | upsertPrivateMatchState |
| src/services/socialService.js:2510 | setDoc | users/{userId}/private_inbox/{conversationId} | markPrivateInboxConversationRead |
| src/services/socialService.js:2532 | updateDoc | users/{userId}/notifications/{notificationId} | markNotificationAsRead |
| src/services/socialService.js:2555 | updateDoc | users/{userId}/notifications/{notificationId} | — |
| src/services/socialService.js:2576 | deleteDoc | users/{userId}/notifications/{notificationId} | deleteNotification |
| src/services/socialService.js:2595 | deleteDoc | users/{userId}/notifications/{notificationId} | — |
| src/services/socialService.js:2612 | getDoc | users/{userId} | getFavorites |
| src/services/systemNotificationsService.js:110 | addDoc | systemNotifications | createSystemNotification |
| src/services/systemNotificationsService.js:197 | getDocs | users | createBroadcastNotification |
| src/services/systemNotificationsService.js:217 | getDocs | guests | createBroadcastNotification |
| src/services/systemNotificationsService.js:269 | getDocs | systemNotifications | getUserSystemNotifications |
| src/services/systemNotificationsService.js:327 | onSnapshot | systemNotifications | subscribeToSystemNotifications |
| src/services/systemNotificationsService.js:412 | updateDoc | systemNotifications/{notificationId} | markNotificationAsRead |
| src/services/systemNotificationsService.js:441 | getDocs | systemNotifications | markAllNotificationsAsRead |
| src/services/systemNotificationsService.js:446 | updateDoc | {doc.ref} | — |
| src/services/systemNotificationsService.js:484 | getDocs | systemNotifications | getUnreadNotificationsCount |
| src/services/systemNotificationsService.js:563 | getDocs | users | sendWelcomeToAllExistingUsers |
| src/services/tarjetaService.js:277 | setDoc | tarjetas/{usuario} | crearTarjetaAutomatica |
| src/services/tarjetaService.js:345 | setDoc | tarjetas/{usuario} | crearTarjetaAutomatica |
| src/services/tarjetaService.js:365 | getDoc | tarjetas/{odIdUsuari} | obtenerTarjeta |
| src/services/tarjetaService.js:428 | setDoc | tarjetas/{odIdUsuari} | actualizarTarjeta |
| src/services/tarjetaService.js:499 | getDocs | tarjetas | obtenerTarjetasCercanas |
| src/services/tarjetaService.js:514 | getDocs | tarjetas | obtenerTarjetasCercanas |
| src/services/tarjetaService.js:639 | getDocs | tarjetas | obtenerTarjetasRecientes |
| src/services/tarjetaService.js:654 | getDocs | tarjetas | obtenerTarjetasRecientes |
| src/services/tarjetaService.js:805 | getDocs | matches | obtenerMisMatches |
| src/services/tarjetaService.js:813 | getDocs | matches | obtenerMisMatches |
| src/services/tarjetaService.js:847 | getDoc | matches/{matchId} | marcarMatchLeido |
| src/services/tarjetaService.js:854 | updateDoc | matches/{matchId} | marcarMatchLeido |
| src/services/tarjetaService.js:871 | getDoc | matches/{sortedIds[0]}_{sortedIds[1]} | verificarMatch |
| src/services/tarjetaService.js:1131 | addDoc | tarjetas/{tarjetaId}/actividad | agregarActividad |
| src/services/tarjetaService.js:1156 | getDocs | tarjetas/{miUserId}/actividad | obtenerMiActividad |
| src/services/tarjetaService.js:1193 | getDoc | tarjetas/{userId1} | verificarInteresMutuo |
| src/services/tarjetaService.js:1194 | getDoc | tarjetas/{userId2} | verificarInteresMutuo |
| src/services/tarjetaService.js:1226 | getDoc | tarjetas/{miUserId} | obtenerMetricasTarjeta |
| src/services/tarjetaService.js:1227 | getDocs | tarjetas/{miUserId}/actividad | obtenerMetricasTarjeta |
| src/services/tarjetaService.js:1299 | setDoc | tarjetas/{miUserId} | marcarActividadLeida |
| src/services/tarjetaService.js:1319 | onSnapshot | tarjetas/{miUserId} | suscribirseAMiTarjeta |
| src/services/ticketService.js:185 | addDoc | tickets | createTicket |
| src/services/ticketService.js:190 | addDoc | tickets/{docRef.id}/messages | createTicket |
| src/services/ticketService.js:202 | addDoc | tickets/{docRef.id}/logs | createTicket |
| src/services/ticketService.js:250 | getDocs | {q} | getAllTickets |
| src/services/ticketService.js:311 | getDocs | tickets | getTicketsAdvanced |
| src/services/ticketService.js:347 | getDocs | tickets | getUserTickets |
| src/services/ticketService.js:375 | getDoc | tickets/{ticketId} | getTicketById |
| src/services/ticketService.js:411 | onSnapshot | tickets/{ticketId} | subscribeToTicket |
| src/services/ticketService.js:470 | updateDoc | tickets/{ticketId} | updateTicketStatus |
| src/services/ticketService.js:474 | addDoc | tickets/{ticketId}/logs | updateTicketStatus |
| src/services/ticketService.js:524 | writeBatch | {db} | updateTicketStatusAdvanced |
| src/services/ticketService.js:595 | writeBatch | {db} | assignTicket |
| src/services/ticketService.js:647 | writeBatch | {db} | updateTicketPriority |
| src/services/ticketService.js:698 | getDocs | tickets/{ticketId}/messages | getTicketMessages |
| src/services/ticketService.js:730 | onSnapshot | tickets/{ticketId}/messages | subscribeToTicketMessages |
| src/services/ticketService.js:776 | writeBatch | {db} | sendTicketMessage |
| src/services/ticketService.js:857 | getDocs | tickets/{ticketId}/logs | getTicketLogs |
| src/services/ticketService.js:928 | getDocs | tickets | searchTickets |
| src/services/ticketService.js:979 | getDocs | tickets | getTicketStats |
| src/services/ticketService.js:1037 | onSnapshot | tickets | subscribeToTickets |
| src/services/ticketService.js:1078 | onSnapshot | tickets | subscribeToUserTickets |
| src/services/topParticipantsService.js:419 | getDocs | rooms/principal/messages | buildFallbackFromUsers |
| src/services/topParticipantsService.js:430 | getDocs | public_user_profiles | buildFallbackFromUsers |
| src/services/topParticipantsService.js:472 | onSnapshot | featured_participants | subscribeTopParticipantsPublic |
| src/services/topParticipantsService.js:555 | onSnapshot | featured_participants | subscribeRealtimeTopParticipants |
| src/services/topParticipantsService.js:569 | onSnapshot | roomPresence/{options?.isSecondaryRoom ? 'principal' : roomId &#124;&#124; 'principal'}/users | subscribeRealtimeTopParticipants |
| src/services/topParticipantsService.js:583 | onSnapshot | rooms/{options?.isSecondaryRoom ? 'principal' : roomId &#124;&#124; 'principal'}/messages | subscribeRealtimeTopParticipants |
| src/services/topParticipantsService.js:612 | onSnapshot | featured_participants | subscribeTopParticipantsAdmin |
| src/services/topParticipantsService.js:635 | setDoc | featured_participants/{participantInput.userId} | upsertTopParticipant |
| src/services/topParticipantsService.js:667 | updateDoc | featured_participants/{userId} | updateTopParticipant |
| src/services/topParticipantsService.js:675 | deleteDoc | featured_participants/{userId} | removeTopParticipant |
| src/services/topParticipantsService.js:685 | getDocs | featured_participants | setParticipantPinnedRank |
| src/services/topParticipantsService.js:686 | writeBatch | {db} | setParticipantPinnedRank |
| src/services/topParticipantsService.js:714 | writeBatch | {db} | reorderTopParticipants |
| src/services/topParticipantsService.js:729 | getDocs | featured_participants | syncTopParticipantsFromActivity |
| src/services/topParticipantsService.js:734 | writeBatch | {db} | syncTopParticipantsFromActivity |
| src/services/topParticipantsService.js:782 | getDocs | featured_participants | getTopParticipantsFromRoomActivity |
| src/services/topParticipantsService.js:783 | getDocs | roomPresence/{options?.isSecondaryRoom ? 'principal' : roomId &#124;&#124; 'principal'}/users | getTopParticipantsFromRoomActivity |
| src/services/topParticipantsService.js:784 | getDocs | rooms/{options?.isSecondaryRoom ? 'principal' : roomId &#124;&#124; 'principal'}/messages | getTopParticipantsFromRoomActivity |
| src/services/userService.js:63 | getDocs | public_user_profiles | checkUsernameAvailability |
| src/services/userService.js:135 | setDoc | users/{uid} | createUserProfile |
| src/services/userService.js:159 | getDoc | users/{uid} | getUserProfile |
| src/services/userService.js:179 | setDoc | users/{uid} | getUserProfile |
| src/services/userService.js:219 | updateDoc | users/{uid} | updateUserProfile |
| src/services/userService.js:239 | getDoc | users/{uid} | updateUserTheme |
| src/services/userService.js:243 | updateDoc | users/{uid} | updateUserTheme |
| src/services/userService.js:268 | getDoc | users/{uid} | addQuickPhrase |
| src/services/userService.js:272 | updateDoc | users/{uid} | addQuickPhrase |
| src/services/userService.js:294 | getDoc | users/{uid} | removeQuickPhrase |
| src/services/userService.js:298 | updateDoc | users/{uid} | removeQuickPhrase |
| src/services/userService.js:316 | updateDoc | users/{uid} | upgradeToPremium |
| src/services/userService.js:356 | getDocs | users | searchUsers |
| src/services/userService.js:394 | getDoc | users/{userId} | getUserById |
| src/services/userService.js:436 | getDoc | {getPublicUserProfileRef(userId)} | getPublicProfileById |
| src/services/userService.js:469 | getDoc | {getPublicUserProfileRef(userId)} | — |
| src/services/userService.js:552 | getDocs | opin_posts | fetchRecentOpinPosts |
| src/services/userService.js:560 | getDocs | opin_posts | fetchRecentOpinPosts |
| src/services/userService.js:616 | getDoc | tarjetas/{userId} | getPublicProfileExtended |
| src/services/verificationService.js:39 | getDoc | user_connections/{userId} | recordUserConnection |
| src/services/verificationService.js:111 | setDoc | user_connections/{userId} | recordUserConnection |
| src/services/verificationService.js:172 | updateDoc | user_connections/{userId} | verifyUser |
| src/services/verificationService.js:178 | updateDoc | users/{userId} | verifyUser |
| src/services/verificationService.js:212 | updateDoc | user_connections/{userId} | unverifyUser |
| src/services/verificationService.js:219 | updateDoc | users/{userId} | unverifyUser |
| src/services/verificationService.js:251 | getDoc | user_connections/{userId} | getUserVerificationStatus |
| src/services/verificationService.js:308 | getDoc | user_connections/{userId} | checkVerificationMaintenance |
| src/utils/adminDebugger.js:79 | getDoc | users/{auth.currentUser.uid} | checkAdminStatus |
| src/utils/adminDebugger.js:188 | getDoc | users/{auth.currentUser.uid} | diagnosePermissions |
| src/utils/chatDiagnostics.js:96 | getDocs | rooms | checkFirestoreConnection |
| src/utils/chatDiagnostics.js:190 | getDocs | rooms/{roomId}/messages | checkMessageSubscription |
| src/utils/chatDiagnostics.js:244 | getDocs | rooms/{roomId}/messages | checkFirestorePermissions |
| src/utils/chatDiagnostics.js:324 | onSnapshot | rooms/{roomId}/messages | monitorMessages |
| src/utils/cleanupSpamMessages.js:37 | getDocs | rooms/{roomId}/messages | cleanupSpamMessagesInRoom |
| src/utils/cleanupSpamMessages.js:54 | deleteDoc | rooms/{roomId}/messages/{messageDoc.id} | cleanupSpamMessagesInRoom |
| src/utils/ticketPermissionDebugger.js:67 | getDoc | users/{user.uid} | getCurrentUserInfo |

</details>

## 5. Historical OPIN audit and migration readiness

Firestore producción chat-gay-3016f: opin_posts y opin_comments paginados hasta fin. Comparación por ID con cuatro exports locales; Supabase conteo exacto. Ningún import realizado.

| Dato | Resultado | Lectura correcta |
| --- | --- | --- |
| Posts/comments origen | 265 / 470 | Fuente mutable, no snapshot transaccional |
| Posts/comments destino | 0 / 0 | Ninguno importado en tablas observadas |
| Autores post distintos | 215 | userId presente en265; profileId=userId265 |
| Links existentes/referencialmente válidos | 2 / 2 | Coinciden Auth/perfil; ceremonia de enlace no certificada |
| Posts resolubles | 1 | Sólo1de215 autores |
| Posts sin mapping | 264 | 214 autores distintos no enlazados; no significa eliminados |
| Autores comments distintos/enlazados | 171 / 0 | Requiere claim o atribución histórica |
| isSeeded=true | 8 | Cuarentena; no actividad real |
| No marcado seed=true | 257 | Candidatos, no autenticidad certificada |
| Comments sin padre | 18 | 7IDs de padre; no FK falsa |
| Expirados | 241 | isActive=true no los reactiva |
| imageUrl no vacío | 0 | 13claves imageUrl vacías, no13imágenes |
| Avatar snapshot | 262vacíos,3relativos | Resolver assets relativos con procedencia |
| likedBy entries / UID reactions | 77 / 171 | Entradas; no usuarios únicos certificados |
| IDs posts repetidos | 0 | Destino aún necesita clave de procedencia |
| createdAt | 2026-01-13 a 2026-10-20 | Conservar UTC/precisión; no fecha import |
| Ubicación | Sin city/comuna/location/geo/lat/lon hallados | No inventar; perfiles privados no legibles |

| Snapshot local | Registros | IDs presentes ahora | Ausentes ahora | Nuevos |
| --- | --- | --- | --- | --- |
| _auditoria_opin_firebase_supabase\dump_opin_comments.json | 455 | 455 | 0 | 15 |
| _auditoria_opin_firebase_supabase\dump_opin_posts.json | 262 | 262 | 0 | 3 |
| _auditoria_opin_firebase_supabase\ch01_dryrun\live_opin_comments.json | 462 | 462 | 0 | 8 |
| _auditoria_opin_firebase_supabase\ch01_dryrun\live_opin_posts.json | 264 | 264 | 0 | 1 |

Octubre8:262posts455 comments; dryrun264/462; todos esosIDs siguen en la lectura nueva. No sumar snapshots duplicados: unión observada265/470. No prueba ausencia de contenido en backups desconocidos u otras colecciones. Autor eliminado es UNKNOWN mientras users/Auth no sea legible; sin link no equivale a borrado.

Status post: ausente115,buscando142,hablando6,quiero_mas1,pausado1. Type: ausente252,crush7,encuentro5,amistad1. isActive=true265; expiresAt presente 254 y pasado 241. Comments sin status470. No normalizar seis intents Magic por semejanza ni reabrir expirados. Archivo histórico visible sólo si moderación/privacidad lo permiten; no todo histórico debe ser activo.

| Fuente | Destino propuesto | Invariante |
| --- | --- | --- |
| docID | Ledger source_project/collection/legacy_id→UUID | Unique, idempotente, no hash del texto |
| userId/profileId | author_id canónico o atribución histórica | No UUID fabricado ni Auth fake |
| username/avatar | Snapshot permitido y photo presentation seguro | No reenviar original en avatar histórico |
| post.text/title/color | body canónico + title/color | Remoto conserva body/content: elegir autoridad y compatibilidad explícita |
| comment.comment | opin_comments.body | Fuente NO text; no perder cuerpo |
| comment.postId | FK post_id vía mapa | 18 huérfanos en cuarentena |
| createdAt/updateTime/editedAt | Fechas originales + provenance | Separar tiempo de creación, edición e import |
| status/active/expires/stable | Estado canónico+raw en ledger | No resucitar retirados/expirados |
| likedBy/reactions/counts | Tablas correspondientes y métricas históricas | Actor mapping; no inventar usuarios para cuadrar contador |
| imageUrl | Storage/media durable | 0URLs en este corte; revisar delta y otras referencias |
| type/location | Valor validado o null | Sin taxonomía/comuna fixture |
| seed/adminReply | Provenance/moderación | 8 seeds;4isAdminReply no otorgan rol |

Import recomendado: export autorizado completo con corte/checksum → separar seeds/moderación → mapping o atribución histórica → ledger idempotente → padres elegibles → comentarios con FK resuelta → interacciones atribuibles → media referenciada → reconciliar conteos/hashes → lectura autenticada → delta final. Cada registro termina imported/already_present/quarantined/rejected con motivo; no descarte silencioso.

265 es el universo leído, no número prometido de posts visibles. Tampoco los 470 comments son todos directamente publicables. No preservar actividad ilegalmente retirada por conservar números. Mantener export bruto protegido y decisiones reproducibles. La recomendación híbrida del informe OPIN de octubre8 queda sustituida: ningún Firebase runtime en V2.

**OPIN no listo:** restricciones/mapping, contrato body/status, autoría 264 posts y 18 comments huérfanos aún pendientes. Los conteos no certifican integridad referencial ni migración.

## 6. Existing Supabase inventory

Canónico recomendado: uvggszuvxdrdbaaedqyr. OpenAPI expone30 tablas y 9 rutas RPC; no todos los esquemas privados, índices, policies o funciones. Sin canal SQL completo disponible. Fuera del manifiesto acotado, seguridad/constraints/indexes son NO VERIFICADOS, no ausentes.

Auth tiene 4 usuarios:2 email y 2 anónimos, todos con profiles. public.users tiene 0: no confundir con auth.users ni crear otra identidad para llenarlo. Los anónimos no satisfacen el contrato V2 sin guests. No se eliminaron cuentas ni consultaron passwords. Conteos: profiles4, rooms10, auth_identity_links2; otras27 tablas expuestas0. Cero filas no prueba permisos correctos.

| Tabla | Filas | Decisión | Acción |
| --- | --- | --- | --- |
| audit_events | 0 | EXTEND | Trazabilidad servidor; sin exposición de identidad. |
| auth_identity_links | 2 | REUSE_AFTER_FIX | Prueba de control y unicidad;2 links no cubren corpus. |
| blocks | 0 | EXTEND | Pares existentes; discovery/requests/reveal también. |
| conversation_members | 0 | REUSE_AFTER_FIX | Recursión RLS; cliente no crea membresías. |
| conversations | 0 | REUSE_AFTER_FIX | IDs/direct_key; consentimiento y mínimo privilegio. |
| media_objects | 0 | EXTEND | Ownership/path; purpose/version/processing/recipe/hash. |
| message_reactions | 0 | REUSE_AFTER_FIX | Públicos, no privados; actor y mensaje visible. |
| message_receipts | 0 | REUSE_AFTER_FIX | Semántica/RLS completa pendiente; distinto de privado. |
| messages | 0 | REUSE_AFTER_FIX | Índices/clientId; cerrar lectura anon y probar moderación. |
| moderation_actions | 0 | EXTEND | Targets existentes; permisos/RPC/atomicidad pendientes. |
| notifications | 0 | REUSE_AFTER_FIX | Contrato remoto mixto; un store por actor, is_read/resource*. |
| opin_actions | 0 | REUSE_AFTER_FIX | record_opin_action no expuesto; reconciliar métricas. |
| opin_comments | 0 | REUSE_AFTER_FIX | body/visible; no content/deleted_at del servicio viejo. |
| opin_follows | 0 | REUSE_AFTER_FIX | Remoto post_id/follower_id; follow POST, no persona. |
| opin_likes | 0 | REUSE_AFTER_FIX | Actor real/unicidad; interacciones históricas atribuibles. |
| opin_posts | 0 | REUSE_AFTER_FIX | body/content, estados/procedencia/autoría histórica. |
| opin_reactions | 0 | REUSE_AFTER_FIX | Emoji/counts; no confundir like. |
| opin_saves | 0 | EXTEND | Tabla existente; falta recorrido y permisos certificados. |
| private_message_receipts | 0 | REUSE_AFTER_FIX | Estructura Step2; permisos y timestamps reales. |
| private_messages | 0 | REUSE_AFTER_FIX | Consentimiento/RPC/dedup/UPDATE/DELETE/receipts. |
| private_requests | 0 | EXTEND | Listado/cancel/expire/cooldown/idempotencia; server accept. |
| profile_private_settings | 0 | EXTEND | Reusar age_gate/política; enforcement y grants; hoy0 filas. |
| profiles | 4 | REUSE_AFTER_FIX | age_range/política; onboarding y proyección sin originales. |
| reports | 0 | REUSE_AFTER_FIX | target_*/category; ya targets OPIN/comments, servicio incorrecto. |
| room_presence | 0 | EXTEND | Heartbeat/expiry/privacy/blocks actuales. |
| rooms | 10 | REUSE_AFTER_FIX | 10 filas no autorizan10salas; catálogo/login/onboarding. |
| tarot_cards | 0 | NOT_NEEDED_V2 | Fuera del núcleo requerido; no borrar por auditoría. |
| user_migration_map | 0 | EXTEND | supabase_user_id requerido; no modela autor no reclamado. |
| user_preferences | 0 | REUSE_AFTER_FIX | Columnas explícitas, no preferences JSON; privacy real. |
| users | 0 | NOT_NEEDED_V2 | No segunda identidad; revisar FKs/dependencias antes de retirar. |

### Mismatches concretos

- supabaseProfileService.js:1–18,156–164 espera email/age/community_policy_* en profiles; remoto ofrece age_range y política/age gate en profile_private_settings. Corregir contrato; no poner email público.
- supabaseProfileService.js:243 usa user_preferences.preferences JSON. Remoto tiene theme/language/hidden_from_discovery/show_online_status/allow_private_requests.
- supabaseOpinService.js:363,371,380 inserta/lee content, status=active y deleted_at para comentarios. Remoto body/status default visible, sin content/deleted_at. Posts tienen body y content: elegir autoridad, no mantener dos corpus.
- reportService.js:34–37,68,101 usa reported_user_id/message_id/private_message_id/reason y admin_update_report_status. Remoto tiene target_user_id/target_message_id/target_private_message_id/target_opin_post_id/target_opin_comment_id/category; RPC no expuesta. La antigua afirmación de falta de targets OPIN ya no describe el remoto.
- opin_follows remoto es post_id/follower_id; el followed_id de SQL inicial no es su contrato. No alias follow persona.
- rooms remoto ofrece is_active/is_indexable/slug/category/rules; no min_age/is_public. No copiar columnas de target inicial como realidad actual.

Estos conflictos invalidan interpretar “binding disponible” como operación remota terminada. Rebaselinar capabilities, no habilitar por nombre/export.

<details>
<summary>Columnas completas expuestas: tipo, required, default y referencias OpenAPI</summary>

required es lo declarado por OpenAPI; no sustituye nulabilidad/constraints SQL completa ni triggers. Referencia no descrita no se declara ausente.

#### audit_events

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | bigint | True | — | Note:<br>This is a Primary Key.<pk/> |
| actor_id | uuid | False | — |  |
| event_name | text | True | — |  |
| resource_type | text | False | — |  |
| resource_id | uuid | False | — |  |
| metadata | jsonb | True | — |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### auth_identity_links

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| supabase_user_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| firebase_uid | text | True | — |  |
| email_normalized | text | True | — |  |
| mapping_type | text | True | — |  |
| created_at | timestamp with time zone | True | now() |  |
| updated_at | timestamp with time zone | True | now() |  |

#### blocks

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| blocker_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| blocked_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| reason | text | False | — |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### conversation_members

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| conversation_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/><br>This is a Foreign Key to `conversations.id`.<fk table='conversations' column='id'/> |
| user_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| member_role | text | True | member |  |
| joined_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| last_read_at | timestamp with time zone | False | — |  |
| left_at | timestamp with time zone | False | — |  |
| muted | boolean | True | False |  |

#### conversations

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| conversation_type | text | True | private |  |
| created_by | uuid | True | — |  |
| title | text | False | — |  |
| is_active | boolean | True | True |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| kind | text | True | direct |  |
| direct_key | text | False | — |  |
| last_message_id | uuid | False | — |  |
| last_message_at | timestamp with time zone | False | — |  |
| last_message_preview | text | False | — |  |
| last_message_type | text | False | — |  |
| last_message_sender_id | uuid | False | — | Note:<br>This is a Foreign Key to `profiles.id`.<fk table='profiles' column='id'/> |

#### media_objects

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| owner_id | uuid | True | — |  |
| bucket_id | text | True | user-media |  |
| object_path | text | True | — |  |
| media_type | text | True | — |  |
| mime_type | text | False | — |  |
| byte_size | bigint | False | — |  |
| visibility | text | True | private |  |
| moderation_status | text | True | pending |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### message_reactions

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| message_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/><br>This is a Foreign Key to `messages.id`.<fk table='messages' column='id'/> |
| user_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| reaction | text | True | — | Note:<br>This is a Primary Key.<pk/> |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### message_receipts

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| message_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/><br>This is a Foreign Key to `messages.id`.<fk table='messages' column='id'/> |
| user_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| delivered_at | timestamp with time zone | False | — |  |
| read_at | timestamp with time zone | False | — |  |

#### messages

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| room_id | text | True | — | Note:<br>This is a Foreign Key to `rooms.id`.<fk table='rooms' column='id'/> |
| user_id | uuid | False | — | Note:<br>This is a Foreign Key to `users.id`.<fk table='users' column='id'/> |
| username | text | True | — |  |
| content | text | True | — |  |
| type | text | False | text |  |
| timestamp | timestamp with time zone | False | now() |  |
| _unauthenticated | boolean | False | False |  |
| sender_uid | text | False | — |  |
| author_id | uuid | False | — | Note:<br>This is a Foreign Key to `profiles.id`.<fk table='profiles' column='id'/> |
| client_id | text | False | — |  |
| username_snapshot | text | False |  |  |
| avatar_url_snapshot | text | False | — |  |
| city_snapshot | text | False | — |  |
| message_type | text | False | text |  |
| media | jsonb | False | — |  |
| reply_to_id | uuid | False | — |  |
| status | text | False | sent |  |
| is_guest | boolean | False | False |  |
| created_at | timestamp with time zone | False | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | False | timezone('utc'::text, now()) |  |
| deleted_at | timestamp with time zone | False | — |  |
| edited_at | timestamp with time zone | False | — |  |
| media_path | text | False | — |  |
| media_bucket | text | False | — |  |
| media_mime | text | False | — |  |
| media_size | integer | False | — |  |

#### moderation_actions

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| moderator_id | uuid | False | — |  |
| target_user_id | uuid | False | — |  |
| target_message_id | uuid | False | — | Note:<br>This is a Foreign Key to `messages.id`.<fk table='messages' column='id'/> |
| target_private_message_id | uuid | False | — | Note:<br>This is a Foreign Key to `private_messages.id`.<fk table='private_messages' column='id'/> |
| target_opin_post_id | uuid | False | — | Note:<br>This is a Foreign Key to `opin_posts.id`.<fk table='opin_posts' column='id'/> |
| target_opin_comment_id | uuid | False | — | Note:<br>This is a Foreign Key to `opin_comments.id`.<fk table='opin_comments' column='id'/> |
| action_type | text | True | — |  |
| reason | text | False | — |  |
| metadata | jsonb | True | — |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### notifications

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| user_id | uuid | False | — | Note:<br>This is a Foreign Key to `users.id`.<fk table='users' column='id'/> |
| title | text | True | — |  |
| message | text | True | — |  |
| type | text | False | info |  |
| read | boolean | False | False |  |
| created_at | timestamp with time zone | False | now() |  |
| actor_id | uuid | False | — |  |
| notification_type | text | False | system |  |
| body | text | False |  |  |
| resource_type | text | False | — |  |
| resource_id | uuid | False | — |  |
| is_read | boolean | False | False |  |

#### opin_actions

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| user_id | uuid | True | — |  |
| post_id | uuid | False | — | Note:<br>This is a Foreign Key to `opin_posts.id`.<fk table='opin_posts' column='id'/> |
| action_type | text | True | — |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### opin_comments

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| post_id | uuid | True | — | Note:<br>This is a Foreign Key to `opin_posts.id`.<fk table='opin_posts' column='id'/> |
| author_id | uuid | True | — |  |
| username_snapshot | text | True | — |  |
| avatar_url_snapshot | text | False | — |  |
| body | text | True | — |  |
| status | text | True | visible |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### opin_follows

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| post_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/><br>This is a Foreign Key to `opin_posts.id`.<fk table='opin_posts' column='id'/> |
| follower_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### opin_likes

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| post_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/><br>This is a Foreign Key to `opin_posts.id`.<fk table='opin_posts' column='id'/> |
| user_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### opin_posts

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| author_id | uuid | True | — |  |
| username_snapshot | text | True | — |  |
| avatar_url_snapshot | text | False | — |  |
| title | text | True |  |  |
| body | text | True | — |  |
| color | text | True | coral |  |
| intention | text | True | buscando |  |
| city | text | False | — |  |
| availability | text | False | — |  |
| is_active | boolean | True | True |  |
| is_stable | boolean | True | False |  |
| is_seeded | boolean | True | False |  |
| is_guest | boolean | True | False |  |
| expires_at | timestamp with time zone | False | — |  |
| last_interaction_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| last_comment_at | timestamp with time zone | False | — |  |
| view_count | integer | True | 0 |  |
| profile_click_count | integer | True | 0 |  |
| like_count | integer | True | 0 |  |
| comment_count | integer | True | 0 |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| content | text | False | — |  |
| status | text | True | buscando |  |
| type | text | True | crush |  |
| intent_type | text | False | — |  |
| intent_expires_at | timestamp with time zone | False | — |  |
| contact_method | text | True | chactivo |  |
| contact_value | text | False | — |  |
| image_url | text | False | — |  |
| reaction_counts | jsonb | True | — |  |
| deleted_at | timestamp with time zone | False | — |  |

#### opin_reactions

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| post_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/><br>This is a Foreign Key to `opin_posts.id`.<fk table='opin_posts' column='id'/> |
| user_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| reaction | text | True | — | Note:<br>This is a Primary Key.<pk/> |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### opin_saves

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| post_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/><br>This is a Foreign Key to `opin_posts.id`.<fk table='opin_posts' column='id'/> |
| user_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### private_message_receipts

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| private_message_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/><br>This is a Foreign Key to `private_messages.id`.<fk table='private_messages' column='id'/> |
| user_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/><br>This is a Foreign Key to `profiles.id`.<fk table='profiles' column='id'/> |
| delivered_at | timestamp with time zone | False | — |  |
| read_at | timestamp with time zone | False | — |  |

#### private_messages

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| conversation_id | uuid | True | — | Note:<br>This is a Foreign Key to `conversations.id`.<fk table='conversations' column='id'/> |
| author_id | uuid | True | — |  |
| content | text | True | — |  |
| message_type | text | True | text |  |
| media | jsonb | True | — |  |
| status | text | True | sent |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| sender_id | uuid | True | — | Note:<br>This is a Foreign Key to `profiles.id`.<fk table='profiles' column='id'/> |
| client_id | text | False | — |  |
| reply_to | jsonb | False | — |  |
| deleted_at | timestamp with time zone | False | — |  |
| edited_at | timestamp with time zone | False | — |  |
| media_path | text | False | — |  |
| media_bucket | text | False | — |  |
| media_mime | text | False | — |  |
| media_size | integer | False | — |  |

#### private_requests

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| from_user_id | uuid | True | — |  |
| to_user_id | uuid | True | — |  |
| source_type | text | True | profile |  |
| source_id | uuid | False | — |  |
| status | text | True | pending |  |
| message | text | False | — |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| conversation_id | uuid | False | — | Note:<br>This is a Foreign Key to `conversations.id`.<fk table='conversations' column='id'/> |

#### profile_private_settings

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| user_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| birth_year | integer | False | — |  |
| age_gate_accepted | boolean | True | False |  |
| age_gate_accepted_at | timestamp with time zone | False | — |  |
| community_policy_accepted | boolean | True | False |  |
| community_policy_version | text | False | — |  |
| email_notifications | boolean | True | True |  |
| push_notifications | boolean | True | False |  |
| location_enabled | boolean | True | False |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### profiles

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| username | text | True | — |  |
| display_name | text | False | — |  |
| avatar_url | text | False | — |  |
| pronouns | text | False | — |  |
| age_range | text | False | — |  |
| profile_role | text | False | — |  |
| city | text | False | — |  |
| comuna | text | False | — |  |
| intention | text | False | — |  |
| availability | text | False | — |  |
| bio | text | False | — |  |
| interests | text[] | True | — |  |
| is_guest | boolean | True | False |  |
| verified_state | text | True | none |  |
| is_active | boolean | True | True |  |
| last_seen_at | timestamp with time zone | False | — |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| is_premium | boolean | True | False |  |
| verified | boolean | True | False |  |
| role | text | True | user |  |
| profile_visible | boolean | True | True |  |

#### reports

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| reporter_id | uuid | True | — |  |
| target_user_id | uuid | False | — |  |
| target_message_id | uuid | False | — | Note:<br>This is a Foreign Key to `messages.id`.<fk table='messages' column='id'/> |
| target_private_message_id | uuid | False | — | Note:<br>This is a Foreign Key to `private_messages.id`.<fk table='private_messages' column='id'/> |
| target_opin_post_id | uuid | False | — | Note:<br>This is a Foreign Key to `opin_posts.id`.<fk table='opin_posts' column='id'/> |
| target_opin_comment_id | uuid | False | — | Note:<br>This is a Foreign Key to `opin_comments.id`.<fk table='opin_comments' column='id'/> |
| category | text | True | — |  |
| details | text | False | — |  |
| status | text | True | open |  |
| moderator_notes | text | False | — |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### room_presence

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| room_id | text | True | — | Note:<br>This is a Primary Key.<pk/><br>This is a Foreign Key to `rooms.id`.<fk table='rooms' column='id'/> |
| user_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| is_online | boolean | True | True |  |
| connection_status | text | True | connected |  |
| available_for_chat | boolean | True | False |  |
| available_for_chat_expires_at | timestamp with time zone | False | — |  |
| in_private_with | uuid | False | — |  |
| comuna | text | False | — |  |
| chat_seeking_badge_key | text | False | — |  |
| chat_seeking_badge_label | text | False | — |  |
| last_seen_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### rooms

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | text | True | — | Note:<br>This is a Primary Key.<pk/> |
| name | text | True | — |  |
| description | text | False | — |  |
| created_at | timestamp with time zone | False | now() |  |
| slug | text | False | — |  |
| category | text | False | general |  |
| rules | text | False | — |  |
| is_active | boolean | False | True |  |
| is_indexable | boolean | False | False |  |
| updated_at | timestamp with time zone | False | timezone('utc'::text, now()) |  |

#### tarot_cards

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| card_key | text | True | — |  |
| slug | text | True | — |  |
| name | text | True | — |  |
| arcana | text | True | — |  |
| number | integer | False | — |  |
| suit | text | False | — |  |
| rank | text | False | — |  |
| summary | text | True | — |  |
| upright_meaning | text | True | — |  |
| reversed_meaning | text | False | — |  |
| keywords | jsonb | True | — |  |
| reflection_question | text | False | — |  |
| yes_no_tendency | text | True | open |  |
| image_key | text | True | — |  |
| display_order | integer | True | 0 |  |
| status | text | True | draft |  |
| is_demo | boolean | True | False |  |
| seo_title | text | False | — |  |
| seo_description | text | False | — |  |
| published_at | timestamp with time zone | False | — |  |
| created_at | timestamp with time zone | True | now() |  |
| updated_at | timestamp with time zone | True | now() |  |

#### user_migration_map

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| legacy_provider | text | True | firebase | Note:<br>This is a Primary Key.<pk/> |
| legacy_uid | text | True | — | Note:<br>This is a Primary Key.<pk/> |
| supabase_user_id | uuid | True | — |  |
| migration_status | text | True | pending |  |
| source_collection | text | False | — |  |
| last_error | text | False | — |  |
| imported_at | timestamp with time zone | False | — |  |
| verified_at | timestamp with time zone | False | — |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### user_preferences

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| user_id | uuid | True | — | Note:<br>This is a Primary Key.<pk/> |
| theme | text | True | dark |  |
| language | text | True | es |  |
| hidden_from_discovery | boolean | True | False |  |
| show_online_status | boolean | True | True |  |
| allow_private_requests | boolean | True | True |  |
| created_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |
| updated_at | timestamp with time zone | True | timezone('utc'::text, now()) |  |

#### users

| Columna | Tipo/formato | Required | Default | Referencia/descripción |
| --- | --- | --- | --- | --- |
| id | uuid | True | gen_random_uuid() | Note:<br>This is a Primary Key.<pk/> |
| email | text | False | — |  |
| username | text | True | — |  |
| avatar | text | False | — |  |
| role | text | False | user |  |
| is_premium | boolean | False | False |  |
| verified | boolean | False | False |  |
| created_at | timestamp with time zone | False | now() |  |
| updated_at | timestamp with time zone | False | now() |  |

</details>

### RPC y callers

No se invocaron RPC mutantes. Helper sin .rpc literal puede ser llamado por policies/SQL. Existencia no garantiza consentimiento o RLS.

**get_or_create_direct_conversation** — FIX consentimiento: hoy puede crear sin request accepted. Callers: src/services/supabasePrivateChatService.js:142.

Shape OpenAPI: `[{"properties":{"target_user_id":{"format":"uuid","type":"string"}},"required":["target_user_id"],"type":"object"}]`.

**is_conversation_member** — FIX recursión: sobrecarga2 args invoker; hotfix sin aplicar. Callers: ninguno literal; posible SQL.

Shape OpenAPI: `[{"properties":{"target_conversation_id":{"format":"uuid","type":"string"},"target_user_id":{"format":"uuid","type":"string"}},"required":["target_conversation_id","target_user_id"],"type":"object"}]`.

**mark_private_conversation_read** — FIX/verificar miembro/hilo visible/atomicidad. Callers: src/services/supabasePrivateChatService.js:522.

Shape OpenAPI: `[{"properties":{"target_conversation_id":{"format":"uuid","type":"string"}},"required":["target_conversation_id"],"type":"object"}]`.

**mark_private_message_receipts** — FIX/verificar delivered/read reales. Callers: src/services/supabasePrivateChatService.js:249.

Shape OpenAPI: `[{"properties":{"mark_read":{"format":"boolean","type":"boolean"},"target_conversation_id":{"format":"uuid","type":"string"},"target_message_ids":{"format":"uuid[]","items":{"type":"string"},"type":"array"}},"required":["target_conversation_id"],"type":"object"}]`.

**record_opin_profile_click** — FIX wrapper contra RPC real/abuso. Callers: ninguno literal; posible SQL.

Shape OpenAPI: `[{"properties":{"p_post_id":{"format":"uuid","type":"string"}},"required":["p_post_id"],"type":"object"}]`.

**record_opin_view** — FIX wrapper/antiinflado. Callers: ninguno literal; posible SQL.

Shape OpenAPI: `[{"properties":{"p_post_id":{"format":"uuid","type":"string"}},"required":["p_post_id"],"type":"object"}]`.

**respond_private_request** — EXTEND transiciones/notifs/idempotencia. Callers: src/services/supabasePrivateChatService.js:301.

Shape OpenAPI: `[{"properties":{"accept_request":{"format":"boolean","type":"boolean"},"target_request_id":{"format":"uuid","type":"string"}},"required":["target_request_id","accept_request"],"type":"object"}]`.

**send_private_message** — FIX actor/consentimiento/block/clientId. Callers: src/services/supabasePrivateChatService.js:171.

Shape OpenAPI: `[{"properties":{"target_client_id":{"format":"text","type":"string"},"target_content":{"format":"text","type":"string"},"target_conversation_id":{"format":"uuid","type":"string"},"target_media_bucket":{"format":"text","type":"string"},"target_media_mime":{"format":"text","type":"string"},"target_media_path":{"format":"text","type":"string"},"target_media_size":{"format":"integer","type":"integer"},"target_message_type":{"format":"text","type":"string"},"target_reply_to":{"format":"jsonb"}},"required":["target_conversation_id","target_client_id"],"type":"object"}]`.

**send_private_request** — EXTEND lista/cancelación/expiración. Callers: src/services/supabasePrivateChatService.js:289.

Shape OpenAPI: `[{"properties":{"request_message":{"format":"text","type":"string"},"target_user_id":{"format":"uuid","type":"string"}},"required":["target_user_id"],"type":"object"}]`.

33 nombres RPC llamados no están expuestos en esta OpenAPI. Eso no demuestra inexistencia de función SQL privada; sí impide asumir endpoint cliente. No crear33funciones por esta lista: filtrar alcance V2 primero.

| RPC llamada no expuesta | Callers estáticos |
| --- | --- |
| admin_broadcast_system_notification | src/services/systemNotificationsService.js:175 |
| admin_create_moderation_action | src/services/sanctionsService.js:58 |
| admin_create_reward | src/services/rewardsService.js:147 |
| admin_delete_public_message | src/services/supabaseChatService.js:193 |
| admin_delete_public_messages | src/services/supabaseChatService.js:210; src/services/supabaseChatService.js:219 |
| admin_revoke_moderation_action | src/services/sanctionsService.js:250 |
| admin_revoke_reward | src/services/rewardsService.js:402 |
| admin_update_report_status | src/services/reportService.js:101 |
| create_system_notification | src/services/systemNotificationsService.js:80 |
| get_analytics_day | src/services/analyticsService.js:192; src/services/analyticsService.js:234; src/services/analyticsService.js:294 |
| get_my_active_rewards | src/services/rewardsService.js:318 |
| get_my_daily_limits | src/services/limitService.js:280 |
| get_my_moderation_state | src/services/antiSpamService.js:964; src/services/moderationAIService.js:427; src/services/sanctionsService.js:294 |
| get_my_verification_status | src/services/verificationService.js:241 |
| get_private_chat_shared_contacts | src/services/supabasePrivateChatService.js:582 |
| get_private_contact_state | src/services/supabasePrivateChatService.js:597 |
| get_top_20_active_users | src/services/rewardsService.js:622 |
| increment_forum_view | src/services/forumService.js:368 |
| increment_my_daily_limit | src/services/limitService.js:177; src/services/limitService.js:229 |
| increment_my_event_participation | src/services/badgeService.js:99 |
| record_analytics_event | src/services/analyticsService.js:68 |
| record_contact_safety_event | src/services/contactSafetyTelemetryService.js:68 |
| record_featured_ad_click | src/services/featuredAdsService.js:307 |
| record_moderation_event | src/services/antiSpamService.js:1046; src/services/moderationAIService.js:511; src/services/moderationService.js:26 |
| record_moderation_violation | src/services/antiSpamService.js:1002; src/services/moderationAIService.js:480 |
| record_opin_action | src/services/supabaseOpinService.js:297 |
| record_user_connection | src/services/verificationService.js:27 |
| request_private_contact_share | src/services/supabasePrivateChatService.js:546 |
| respond_private_contact_share | src/services/supabasePrivateChatService.js:560 |
| revoke_private_contact_share | src/services/supabasePrivateChatService.js:572 |
| send_ticket_message | src/services/ticketService.js:755 |
| set_my_verification | src/services/verificationService.js:159; src/services/verificationService.js:199 |
| toggle_forum_vote | src/services/forumService.js:280; src/services/forumService.js:325 |

| Nombre .from no expuesto (24) | Callers |
| --- | --- |
| _health | src/config/supabase.js:94 |
| analytics_events | src/services/analyticsService.js:419; src/services/analyticsService.js:527; src/services/analyticsService.js:591; src/services/analyticsService.js:716; src/services/analyticsService.js:785 |
| baul_cards | src/components/baul/BaulPromoCard.jsx:25; src/services/supabaseBaulService.js:140; src/services/supabaseBaulService.js:184; src/services/supabaseBaulService.js:232 |
| baul_footprints | src/services/supabaseBaulService.js:410; src/services/supabaseBaulService.js:423 |
| baul_impressions | src/services/supabaseBaulService.js:425 |
| baul_likes | src/services/supabaseBaulService.js:339; src/services/supabaseBaulService.js:422 |
| baul_match_reads | src/services/supabaseBaulService.js:368 |
| baul_matches | src/services/supabaseBaulService.js:352; src/services/supabaseBaulService.js:365 |
| baul_visits | src/services/supabaseBaulService.js:424 |
| esencias | src/services/esenciasService.js:119; src/services/esenciasService.js:172 |
| event_attendees | src/services/eventosService.js:216; src/services/eventosService.js:261; src/services/eventosService.js:343; src/services/eventosService.js:396 |
| events | src/services/eventosService.js:49; src/services/eventosService.js:92; src/services/eventosService.js:128; src/services/eventosService.js:149; src/services/eventosService.js:340; src/services/eventosService.js:487; src/services/eventosService.js:506 |
| featured_ads | src/services/featuredAdsService.js:140; src/services/featuredAdsService.js:174; src/services/featuredAdsService.js:204; src/services/featuredAdsService.js:222; src/services/featuredAdsService.js:235; src/services/featuredAdsService.js:241; src/services/featuredAdsService.js:251; src/services/featuredAdsService.js:281; src/services/featuredAdsService.js:282 |
| forum_replies | src/services/forumService.js:198; src/services/forumService.js:243; src/services/forumService.js:494; src/services/forumService.js:535; src/services/forumService.js:556; src/services/forumService.js:619 |
| forum_threads | src/services/forumService.js:40; src/services/forumService.js:85; src/services/forumService.js:164; src/services/forumService.js:399; src/services/forumService.js:436; src/services/forumService.js:459; src/services/forumService.js:589 |
| private_typing | src/services/supabasePrivateChatService.js:262; src/services/supabasePrivateChatService.js:266; src/services/supabasePrivateChatService.js:276 |
| profile_private_contacts | src/services/supabaseProfileService.js:177; src/services/supabaseProfileService.js:186; src/services/supabaseProfileService.js:190 |
| room_state_reactions | src/services/chatStatesService.js:258; src/services/chatStatesService.js:293; src/services/chatStatesService.js:327 |
| room_states | src/services/chatStatesService.js:91; src/services/chatStatesService.js:116; src/services/chatStatesService.js:164; src/services/chatStatesService.js:170; src/services/chatStatesService.js:238; src/services/chatStatesService.js:255; src/services/chatStatesService.js:290; src/services/chatStatesService.js:324 |
| saved_profiles | src/services/supabasePrivateChatService.js:537; src/services/supabasePrivateChatService.js:538; src/services/supabasePrivateChatService.js:539 |
| ticket_logs | src/services/ticketService.js:147; src/services/ticketService.js:448; src/services/ticketService.js:509; src/services/ticketService.js:589; src/services/ticketService.js:638; src/services/ticketService.js:849 |
| ticket_messages | src/services/ticketService.js:145; src/services/ticketService.js:690 |
| tickets | src/services/ticketService.js:143; src/services/ticketService.js:234; src/services/ticketService.js:271; src/services/ticketService.js:335; src/services/ticketService.js:368; src/services/ticketService.js:446; src/services/ticketService.js:507; src/services/ticketService.js:587; src/services/ticketService.js:636; src/services/ticketService.js:922 |
| user_rewards | src/services/rewardsService.js:355 |

### Seguridad y catálogo acotado CH-01

_post_close2.json cubre 8 tablas RLS enabled,21 policies, 9 firmas consultadas (8 presentes; send_private_message de 8 argumentos ausente y de 9 argumentos presente), 10 índices,3 constraints,1 trigger y 4 ACL. No las 30 tablas ni storage.objects. Definiciones a 17:11Z; no recaptura SQL nueva.

Helper membresía2 args sigue SECURITY INVOKER en ese catálogo; consulta conversation_members bajo policy que lo llama, recursión documentada B01. Hotfix preparado propone DEFINER acotado/search_path seguro/anti-oráculo; ejecutar y verificar por proceso propio antes de runtime. Otros DEFINER requieren revisar owner/search_path/ACL/auth.uid; atributo no prueba seguridad.

messages_select_public y message_reactions_select_public incluyen anon, contrario al acceso autenticado V2 aunque React bloquee páginas. Hay grants amplios anon y privilegios TRUNCATE/MAINTAIN ajenos al usuario normal. RLS no reemplaza mínimo privilegio. Falta delete notification en el set capturado: no darlo funcional. Consentimiento exige revisar RPC y writes directos/UPDATE claves/carreras.

Publicación observada de 6 tablas: messages/message_reactions/notifications/private_messages/private_message_receipts/room_presence. Conservar y probar autorización/delivery/cleanup. private_typing no expuesta; no fingir typing. OPIN puede empezar con paginación e invalidación; realtime sólo si requerido y certificado.

<details>
<summary>Detalle heredado de RLS, policies, índices, constraints, funciones, grants y trigger</summary>

| Tabla | RLS enabled | forced |
| --- | --- | --- |
| conversation_members | True | False |
| conversations | True | False |
| message_reactions | True | False |
| messages | True | False |
| notifications | True | False |
| private_message_receipts | True | False |
| private_messages | True | False |
| room_presence | True | False |

| Policy | Tabla/comando | Roles | USING | WITH CHECK |
| --- | --- | --- | --- | --- |
| conversation_members_member_select | conversation_members/SELECT | authenticated | is_conversation_member(conversation_id, auth.uid()) | — |
| conversation_members_self_insert | conversation_members/INSERT | authenticated | — | ((user_id = auth.uid()) AND ((EXISTS ( SELECT 1<br>   FROM conversations c<br>  WHERE ((c.id = conversation_members.conversation_id) AND (c.created_by = auth.uid())))) OR is_conversation_member(conversation_id, auth.uid()))) |
| conversation_members_self_update | conversation_members/UPDATE | authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) |
| conversations_create_self | conversations/INSERT | authenticated | — | (created_by = auth.uid()) |
| conversations_member_select | conversations/SELECT | authenticated | is_conversation_member(id, auth.uid()) | — |
| conversations_owner_update | conversations/UPDATE | authenticated | (created_by = auth.uid()) | (created_by = auth.uid()) |
| message_reactions_owner | message_reactions/ALL | authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) |
| message_reactions_select_public | message_reactions/SELECT | anon,authenticated | (EXISTS ( SELECT 1<br>   FROM messages m<br>  WHERE ((m.id = message_reactions.message_id) AND (m.deleted_at IS NULL)))) | — |
| messages_delete_self | messages/DELETE | authenticated | (author_id = auth.uid()) | — |
| messages_insert_self | messages/INSERT | authenticated | — | (author_id = auth.uid()) |
| messages_select_public | messages/SELECT | anon,authenticated | (deleted_at IS NULL) | — |
| messages_update_self | messages/UPDATE | authenticated | (author_id = auth.uid()) | (author_id = auth.uid()) |
| notifications_owner_select | notifications/SELECT | authenticated | (user_id = auth.uid()) | — |
| notifications_owner_update | notifications/UPDATE | authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) |
| private_message_receipts_member_select | private_message_receipts/SELECT | authenticated | ((user_id = auth.uid()) OR (EXISTS ( SELECT 1<br>   FROM private_messages pm<br>  WHERE ((pm.id = private_message_receipts.private_message_id) AND is_conversation_member(pm.conversation_id, auth.uid()))))) | — |
| private_messages_member_insert | private_messages/INSERT | authenticated | — | ((sender_id = auth.uid()) AND is_conversation_member(conversation_id, auth.uid())) |
| private_messages_member_select | private_messages/SELECT | authenticated | (is_conversation_member(conversation_id, auth.uid()) AND (deleted_at IS NULL)) | — |
| private_messages_sender_delete | private_messages/DELETE | authenticated | (sender_id = auth.uid()) | — |
| private_messages_sender_update | private_messages/UPDATE | authenticated | ((sender_id = auth.uid()) AND is_conversation_member(conversation_id, auth.uid())) | ((sender_id = auth.uid()) AND is_conversation_member(conversation_id, auth.uid())) |
| room_presence_owner | room_presence/ALL | authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) |
| room_presence_select_public | room_presence/SELECT | authenticated | (auth.uid() IS NOT NULL) | — |

| Índice | Tabla | Unique | Definición |
| --- | --- | --- | --- |
| conversation_members_user_idx | conversation_members | False | CREATE INDEX conversation_members_user_idx ON public.conversation_members USING btree (user_id, joined_at DESC) |
| conversations_direct_key_uidx | conversations | True | CREATE UNIQUE INDEX conversations_direct_key_uidx ON public.conversations USING btree (direct_key) WHERE (direct_key IS NOT NULL) |
| messages_author_created_idx | messages | False | CREATE INDEX messages_author_created_idx ON public.messages USING btree (author_id, created_at DESC) |
| messages_room_author_client_uidx | messages | True | CREATE UNIQUE INDEX messages_room_author_client_uidx ON public.messages USING btree (room_id, author_id, client_id) WHERE (client_id IS NOT NULL) |
| messages_room_created_idx | messages | False | CREATE INDEX messages_room_created_idx ON public.messages USING btree (room_id, created_at DESC) |
| private_message_receipts_user_idx | private_message_receipts | False | CREATE INDEX private_message_receipts_user_idx ON public.private_message_receipts USING btree (user_id, read_at, delivered_at) |
| private_messages_conversation_created_idx | private_messages | False | CREATE INDEX private_messages_conversation_created_idx ON public.private_messages USING btree (conversation_id, created_at DESC) |
| private_messages_conversation_sender_client_uidx | private_messages | True | CREATE UNIQUE INDEX private_messages_conversation_sender_client_uidx ON public.private_messages USING btree (conversation_id, sender_id, client_id) WHERE (client_id IS NOT NULL) |
| private_messages_sender_created_idx | private_messages | False | CREATE INDEX private_messages_sender_created_idx ON public.private_messages USING btree (sender_id, created_at DESC) |
| private_requests_open_pair_idx | private_requests | True | CREATE UNIQUE INDEX private_requests_open_pair_idx ON public.private_requests USING btree (from_user_id, to_user_id) WHERE (status = 'pending'::text) |

**constraints**

```json
{
  "name": "conversations_last_message_sender_id_fkey",
  "type": "f",
  "table": "conversations",
  "exists": true,
  "schema": "public",
  "definition": "FOREIGN KEY (last_message_sender_id) REFERENCES profiles(id) ON DELETE SET NULL"
}
```

```json
{
  "name": "messages_author_id_fkey",
  "type": "f",
  "table": "messages",
  "exists": true,
  "schema": "public",
  "definition": "FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE CASCADE"
}
```

```json
{
  "name": "private_messages_sender_id_fkey",
  "type": "f",
  "table": "private_messages",
  "exists": true,
  "schema": "public",
  "definition": "FOREIGN KEY (sender_id) REFERENCES profiles(id) ON DELETE CASCADE"
}
```

**triggers**

```json
{
  "name": "profiles_protect_system_fields",
  "table": "profiles",
  "exists": true,
  "schema": "public",
  "definition": "CREATE TRIGGER profiles_protect_system_fields BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION protect_profile_system_fields()"
}
```

| Función/firma | Security/owner | EXECUTE | SHA256 definición capturada |
| --- | --- | --- | --- |
| get_or_create_direct_conversation(uuid) | definer/postgres | PUBLIC,anon,authenticated,postgres,service_role | be1756fa8970481ffeaefb3f54e1eee07fcda1a6114278a0cf56ccfe7c246c2a |
| is_conversation_member(uuid, uuid) | invoker/postgres | PUBLIC,anon,authenticated,postgres,service_role | 525c43ba965b0efca424f0fc7aa02ec594a780664b2e64a6ca1878fa323685c4 |
| mark_private_conversation_read(uuid) | definer/postgres | PUBLIC,anon,authenticated,postgres,service_role | a463eb3dd1276feffc40a9cacaa9b0d308757cdc9a816037f654d02a88c048f5 |
| mark_private_message_receipts(uuid, uuid[], boolean) | definer/postgres | PUBLIC,anon,authenticated,postgres,service_role | e3d69630df0370f28b6a2d3cbd622435934cc8bebf845f9938be244dca8673f5 |
| protect_profile_system_fields() | invoker/postgres | PUBLIC,anon,authenticated,postgres,service_role | 051e3324ee8df853385dd386e2767955766844de24e5879f591be7bb37062c5b |
| respond_private_request(uuid, boolean) | definer/postgres | PUBLIC,anon,authenticated,postgres,service_role | 3a0082aed379fb8a1a19e18ec4c81d8ffe4d01377134f67a1e88466d76e0ae02 |
| send_private_message(uuid, text, text, text, text, text, text, integer) [AUSENTE] | None/ |  | e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 |
| send_private_message(uuid, text, text, text, text, text, text, integer, jsonb) | definer/postgres | PUBLIC,anon,authenticated,postgres,service_role | 9674b085b2dff304c1bf4f1bdd006b3cb3f9ff0a004bd1858019e068abd20517 |
| send_private_request(uuid, text) | definer/postgres | PUBLIC,anon,authenticated,postgres,service_role | 1b2764b3e31a87b722c63df73770c490e6ccf09f2e75ed813dfb01633f86ba30 |

| Tabla | Grantee | Privilegios |
| --- | --- | --- |
| conversation_members | postgres | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| conversation_members | anon | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| conversation_members | authenticated | SELECT, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| conversation_members | service_role | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |

| Tabla | Grantee | Privilegios |
| --- | --- | --- |
| conversations | postgres | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| conversations | anon | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| conversations | authenticated | SELECT, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| conversations | service_role | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |

| Tabla | Grantee | Privilegios |
| --- | --- | --- |
| messages | postgres | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| messages | anon | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| messages | authenticated | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| messages | service_role | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |

| Tabla | Grantee | Privilegios |
| --- | --- | --- |
| private_message_receipts | postgres | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| private_message_receipts | anon | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| private_message_receipts | authenticated | SELECT, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| private_message_receipts | service_role | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |

</details>

### Storage y SQL local

Sólo bucket user-media, privado, sin límites MIME/tamaño declarados; no se listaron objetos. Buckets avatars/card-media/chat-public/chat-private del helper no están. No crearlos idénticos por defecto: avatar original V2 nunca público. Evaluar reutilizar user-media con prefixes/policies de original/blur/chat/OPIN; buckets privados separados sólo si aislamiento/cache lo justifican, sin duplicar negocio. Falta inventario de objetos/policies.

supabaseMediaService genera getPublicUrl para avatars y URLs firmadas de 1 hora para otros; uploader avatar debe reemplazarse. Hay 39 migraciones locales (001–038 y 040, sin 039), no prueba de aplicación completa. No db push de todo para tapar diferencias.

| Migración local | Límite de evidencia |
| --- | --- |
| 202608270001_identity_profiles.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270002_chat_private_moderation.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270003_opin_baul_media.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270004_rls_storage_realtime.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270005_baul_rpc.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270006_private_chat_rpc.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270007_opin_metrics.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270008_private_contacts.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270009_moderation_rpc.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270010_public_chat_moderation.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270011_system_notifications.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270012_chat_states.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270013_reports_moderation.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270014_events.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270015_verification.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270016_rewards.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270017_activity_ranking.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270018_tickets.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270019_analytics.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270020_daily_limits.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270021_esencias.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270022_forum.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270023_contact_safety.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270024_badges.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270025_featured_ads.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270026_baul_media_paths.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270027_chat_replies_profile_guards.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270028_private_replies_rpc.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270029_security_definer_grants.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270030_baul_set_like.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270031_baul_match_reads.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270032_baul_media_read_policies.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270033_ticket_log_hardening.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270034_private_request_notification_state.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270035_explicit_table_grants.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270036_opin_media_read_policies.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270037_opin_posts_align_columns.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270038_opin_posts_status_pausado.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |
| 202608270040_ch01_legacy_schema_reconciliation.sql | 040 aplicada según cierre; demás contrastar por objeto, no inferir del archivo. |

## 7. Supabase reuse/fix/extend/rebuild matrix

Sección6 clasifica todas las 30 tablas. Se reusa estructura/invariante; no archivo completo ni promesa de producción.

| Capacidad | Clasificación | Conservar | Corregir/extender |
| --- | --- | --- | --- |
| 10 índices observados | REUSE_AS_IS estructura | Paginación/clientId/direct_key | Verificar carga/duplicados/queries nuevas; no índice V2 gemelo |
| Publicación6 tablas | REUSE_AS_IS configuración base | Objetos existentes | Autorización/end-to-end/cleanup pendientes |
| Result/resources puros | REUSE_AS_IS semántica | ok/error/scope/stale protection | Contratos nuevos/versionado |
| Provider/selector V1 | REBUILD | Reglas y D01/pruebas | Auth Supabase puro sin AuthContext mixto ni guests |
| Perfiles/preferences | REUSE_AFTER_FIX | Objetos canónicos | Fields reales, gate servidor y proyección segura |
| Privados/requests | REUSE_AFTER_FIX + EXTEND | Tablas/RPC Step2 | RLS, consentimiento, blocks, cancel/lista/typing requerido |
| OPIN | REUSE_AFTER_FIX + EXTEND | Tablas existentes | body/status/import/atribución/métricas |
| Media/foto | REBUILD pipeline + EXTEND media_objects | Storage privado/owner | Generación blur servidor, versiones, gate |
| Reveal | EXTEND | Sin equivalente foto certificado | Requests/grants/lookup/revoke/cache |
| Discovery/favoritos/Esencias | EXTEND | Semántica y SQL local como referencia | Objetos no expuestos: definir y certificar necesarios |
| Actividad/ID verification | NOT_NEEDED_V2 inicial | Historial si útil | No identidad/selfie paga |
| Tarot/gaming/rewards/ads/forum/events | NOT_NEEDED_V2 por defecto | No borrar datos de V1 | Sólo si owner amplía scope |
| Admin útil | FIX + EXTEND | reports/moderation_actions/audit_events | Permisos/atomicidad/targets |

No hay motivo observado para otro proyecto Supabase sólo por frontend limpio. Recomendación condicionada al catálogo completo; si aparece un problema estructural no reparable, revisar con evidencia, no inventar hoy otra migración de backend.

## 8. Identity migration

Cuenta V2 = auth.users Supabase no anónima + perfil + onboarding confirmado. UID Firebase no se transforma por formato. Dos links referencialmente válidos no certifican prueba de control original ni autoría completa.

Firestore /users devolvió403, no 0 usuarios. Credencial admin local encontrada pertenece a qa-gay-page, no chat-gay-3016f; no se usó para producción. Total Auth Firebase, providers, emailVerified, phones, eliminados/deshabilitados UNKNOWN. Obtener export correcto sólo lectura y guardar secretos/hashes fuera del prompt.

| Estrategia | Evaluación | Decisión recomendada |
| --- | --- | --- |
| Silenciosa/password | No certificada compatibilidad hash/params/tool | No prometer copia de passwords ni runtime Firebase |
| Magic link/OTP Supabase | Canal verificado con identidad elegible | Preferida reclaim; rate limit/allowlist/conflictos |
| Reset/reclaim | Prueba real canal | No email enviado por timer ni enumeración pública |
| Link primer login | Servidor con prueba fuerte; no alias/email enviado cliente | Unique bidireccional, transacción/audit/idempotencia |
| Autor no reclamable | Contenido puede conservarse como histórico | Atribución privada no autenticable, sin Auth fake/online |
| Firebase JWT runtime | Otro mecanismo técnico ajeno a dirección actual | Descartado para V2 ordinaria |

Supabase documenta herramientas Firebase y middleware para validar password al migrar; opción a evaluar, no permiso de Firebase runtime. Para este alcance, reclaim verificado Supabase es la vía más simple. [Migración Firebase Auth](https://supabase.com/docs/guides/platform/migrating-to-supabase/firebase-auth). Firebase limita los hashes que exporta; parámetros sensibles fuera del frontend y esta entrega. [Export Auth Firebase](https://firebase.google.com/docs/cli/auth).

Atribución propuesta: extender canónicos/ledger distinguiendo live_author de historical_unclaimed, snapshot permitido y referencia privada immutable de origen. Hoy author_id en posts/comments y supabase_user_id en user_migration_map son requeridos: no funciona asignando null en cliente. Otra entidad de autor histórico no autenticable puede ser registro de atribución, nunca cuenta fake o segundo login. Elegir una representación y revisar FKs/constraints antes de importar.

Claim posterior exige evidencia de control y transacción auditada, sin apropiación por conocer legacy_id/alias. Resolver duplicados y usuarios borrados/moderados conforme política; no reconstruir perfil con foto fixture. No extraer teléfono de texto OPIN para contactar automáticamente. Actividad histórica no autoriza publicar presencia actual.

## 9. Mandatory photo + secure blur/reveal architecture

### Contrato propuesto, no implementado

Estado servidor: registered → email_confirmed cuando aplique → policy_age_accepted → photo_pending_upload → photo_processing → photo_ready → complete. Fallo queda photo_failed con retry. Preview/upload no son complete. Recovery/legal/logout siguen disponibles; negocio exige cuenta no anonymous y onboarding completo tanto en UI como RLS/RPC. Cliente no escribe complete=true.

Servidor valida bytes/MIME real/decodificación/dimensiones/píxeles/orientación/EXIF-GPS/rate/owner. JPEG/PNG/WebP iniciales; no HEIC sin conversión probada. Cliente sólo mejora UX. Foto procesable/detector no prueban persona auténtica: norma y moderación, sin claims biométricos.

Original privado en cuarentena; generar blur servidor antes de publicar ref. Cliente no aporta blur confiable; podría subir original como supuesto derivado. Owner puede revisar original, discovery sólo derivado. Extender media_objects con purpose/photo_version/processing_state/source_hash/recipe_version/dimensiones. Referencia negocio media ID, no signedURL.

Permisos propuestos por owner/viewer/photo/version con request/state/granted_at/revoked_at/caducidad si aprobada y constraints/índices. Nombres finales tras catálogo; no crear v2_profiles/v2_photos por conveniencia. Consentimiento de teléfono/chat no concede foto.

| Intención conceptual NO RPC desplegada | Precondición servidor | Invariante |
| --- | --- | --- |
| photo.requestReveal | Viewer autenticado/onboarded/sin block | Pending idempotente, rate limit, sin original |
| photo.grantReveal | Owner auth.uid/request vigente/foto ready | Grant viewer+versión; notificación sin original |
| photo.revokeReveal | Owner; cascada block/borrado/sustitución | Cortar futuras entregas y pendientes; invalidación |
| photo.getPresentation | Visibilidad+auth+blocks+lookup | Blur default; acceso original sólo autorizado |
| photo.authorizeOriginal | Owner o grant activo/versión vigente/sin block | Bytes autenticados o URL breve según promesa |
| profile.completeOnboarding | Cuenta/policy/edad/photo_ready servidor | Estado durable protegido, no patch libre |

### Revocación y caché

Para revocación estricta de entregas futuras recomiendo endpoint de bytes autenticado con lookup en cada petición, sin redirigir a capability reutilizable. Cache-Control private,no-store; sin SW cache de originales; revocar blobURLs/VM al invalidar o cambiar sesión. Revisar rangos y solicitudes en vuelo. Storage no puede tener policy general “authenticated lee originales”; owner/camino autorizado o proxy con credencial sólo servidor.

Si se eligen signedURLs, aceptar ventana TTL explícita, p.ej.30–60s provisional para revisión, no 1 hora heredada. Revocar grant no invalida URL ya entregada. Documentación indica validez hasta expiry y soporte para revocar; no prometer revocación inmediata con URL firmada. [Serving assets](https://supabase.com/docs/guides/storage/serving/downloads).

No se retiran capturas/bytes ya descargados por alguien autorizado. La promesa real es impedir nuevas entregas tras revoke con semántica aprobada. Blur deja pistas de ropa/entorno/pose: no garantiza anonimato si alguien conoce la foto.

Derivado también privado para miembros con visibilidad/blocks; bucket público contradice login. Versionar paths/receta, no overwrite. Regeneración idempotente; fallo nunca cae al original. Nueva foto revoca grants de versión anterior por defecto; otra regla necesita decisión expresa.

| Procesamiento | Recomendación | Coste/latencia/riesgo |
| --- | --- | --- |
| Edge Supabase + ImageMagick WASM | Preferida inicial si benchmark cabe | Una generación por versión; hoy no pipeline desplegado certificado |
| Worker servidor + sharp | Alternativa si WASM no cabe | Infra adicional; backend datos/Auth/Storage sigue Supabase |
| Transforms Storage | Resize/formato útiles; no asumir blur soportado | Plan/cobro transforms no resuelve reveal |
| CSS blur original | Prohibido | Original llega a no autorizado |
| Blur cliente único | Inadecuado | Preview sí; derivado autorizado lo genera servidor |

Supabase documenta blur con magick-wasm; Sharp nativo no soportado en Edge alojado. [Image Manipulation](https://supabase.com/docs/guides/functions/examples/image-manipulation). Límites publicados256 MB/2 sCPU por request, distinto de wall time; falta benchmark cold/p95/fotos grandes. [Edge limits](https://supabase.com/docs/guides/functions/limits).

Invocaciones: Free 500.000 incluidas, Pro/Team 2 millones y excesoUS$2 por millón según cuotas/plan; no es precio total. Sumar base, Storage originales+derivados, egreso, reintentos y autorización. Plan/uso real del proyecto UNKNOWN. [Precios invocaciones](https://supabase.com/docs/guides/platform/manage-your-usage/edge-function-invocations). Transforms tienen tarifa por origen/plan propio; no prueban blur contratado. [Transforms Storage](https://supabase.com/docs/guides/storage/serving/image-transformations).

Presupuesto: Nfotos×(originalBytes+derivativeBytes)+versiones; generaciones/retries; Dvistas×derivativeBytes y Rrevelados×originalBytes. Generar una vez evita CPU por card. No heredar avatar80 KiB como original ni 10 MiB cliente como input Edge sin medir píxeles/memoria. Elegir límites servidor.

### Calibración realmente ejecutada

8 fotos sintéticas del ZIP, sin fotos de usuarios ni servicio externo. Procesamiento determinista en temporal con sharp instalado; no assets producto. Orientación+crop256×256; control original y Gaussian sigma 3/8/14/22/32; JPEG 80. 48 variantes generadas e inspeccionadas visualmente. No benchmark WASM/Edge ni reconocimiento biométrico.

| Sigma en256 px | Mediana local ms | Mediana KiB | Evaluación visual |
| --- | --- | --- | --- |
| 0 | 9.64 | 13.89 | Control: rasgos claros, no default. |
| 3 | 17.62 | 7.15 | Demasiado débil, rasgos evidentes. |
| 8 | 17.72 | 4.65 | No universal: primeros planos conservan estructura. |
| 14 | 18.85 | 3.57 | Mejor pose/foto; algunos planos conservan geometría. |
| 22 | 19.8 | 2.9 | Candidato conservador: menos rasgos, cabeza/pose aún visibles. |
| 32 | 20.52 | 2.58 | Varias muestras son manchas; pierde autenticidad visual. |

Selección provisional sigma 22 sobre 256 px, receta versionada servidor. No CSS ni parámetro portable ImageMagick sin comparar. Sigma 14 referencia alternativa, no fallback menos privado;32 pierde pose y 3/8 son débiles. Aprobación final pendiente de primeros planos extremos, cuerpo entero, luces, accesorios, múltiples personas, recortes/zoom y fotos consentidas representativas. No se certifica imposibilidad de reconocimiento. Si ninguna receta cumple ambas metas, rediseñar representación y ajustar promesa.

Tiempo medido sólo salida blur+encode ya normalizada en este equipo; no decode/upload/red/cold/p95. Falta comparar48/96/128/256 y ampliación. Hoja embebida (JPEG de presentación, SHA256 158f0488b4a266b53eba2cb07b03a51bd772f6e3803fff47d8172a43340949e7): columnas original fixture y sigmas 3/8/14/22/32,8 filas distintas. Algunos visores bloquean dataURI; receta/tabla siguen legibles.

<img alt="Prueba de desenfoque sobre ocho retratos sintéticos: original y sigma 3, 8, 14, 22, 32" src="data:image/jpeg;base64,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" />

Aceptación futura: A (dueño)/B (con permiso)/C (sin permiso) permiso/anon; DOM/network y Storage directo sin original para C; firma denegada; races grant/revoke/block y cambio versión; error processing no completa onboarding; cleanup caché/blob/logout/scope; EXIF/path sin secretos; rate limit. Ninguna prueba remota de autorización se ejecutó aquí.

## 10. CHAT2/Magic prototype audit

ZIP disponible133 archivos, SHA256 a 7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730 coincide. Árbol extraído inspeccionado sin ejecutar/instalar:18 páginas y 60 componentes. Inventario anterior174 interacciones/23 entidades/19 adapters se conserva con disposición V2; no certifica que cada control se ejerció ni ausencia de interacciones adicionales.

Magic aporta layout/jerarquía, no persistencia. Session/Social/PrototypeProvider, stores useChatStore/useOpinStore/useRelations/useInboxStore/useSafetyStore, fixtures, simulateRequest/usePageData/useMediaUpload simulan negocio. Draft/modal/dismiss PWA y preferencia cookie UI sí pueden ser locales legítimos.

RequireAuth usa sesión ficticia. Registro no exige foto y mock ignora birth/password; no gate servidor. Fotos claras, PhotoManager/likes/comentarios sin álbum real y reveal seguro ausente. Cambian todos los avatars, no sólo perfil.

| Página | Delta V2 |
| --- | --- |
| src/pages/Admin.tsx | Diseño con permisos/targets servidor; no sanción setState. |
| src/pages/Ahora.tsx | Fuentes reales/error parcial; archivo separado de actualidad. |
| src/pages/auth/Login.tsx | Supabase sin guest; hydrating distinto signed-out. |
| src/pages/auth/RecoverPassword.tsx | No enumerante, resultado real; quitar enlace demo. |
| src/pages/auth/Register.tsx | Edad/policy/email/onboarding foto obligatorio servidor. |
| src/pages/auth/ResetPassword.tsx | Recovery real, no query estado=expirado como prueba. |
| src/pages/Chat.tsx | Auth+onboarding, salas/privados/requests reales; sin autorrespuestas. |
| src/pages/Landing.tsx | Públicos sólo auth/legal; / entrada o redirect; AI no contratada. |
| src/pages/Legal.tsx | Textos aprobados, no legal demo vigente. |
| src/pages/Notifications.tsx | Store único actor/deep links autorizados; sin original en payload. |
| src/pages/OpinDetail.tsx | Histórico/autoría/comments reales, mappingID. |
| src/pages/OpinFeed.tsx | Supabase only, archivo/acciones separadas; sin fixtures. |
| src/pages/OwnProfile.tsx | Foto privada obligatoria/grants/versiones; no álbum sin contrato. |
| src/pages/Personas.tsx | Discovery visible auth+blur/presencia real/interés separado. |
| src/pages/PublicProfile.tsx | Proyección miembro sin email/phone, blur/request/reveal. |
| src/pages/Settings.tsx | Preferencias efectivas/grants; no delete/selfie/sessions/push demo. |
| src/pages/SystemGallery.tsx | Dev-only; fixtures fuera de producto. |
| src/pages/SystemPages.tsx | 404/forbidden/recovery reales; URL no confirma borrado. |

Shell/nav/cards mantienen diseño con callbacks nuevos. Composer/bubbles usan clientId/reply/receipts reales. Todas las miniaturas usan photo presentation seguro. Match no abre chat ni revela foto. ReportWizard target/evidencia tipados. DeleteAccountFlow/sessions/selfie ausentes hasta backend. MediaUploader compresión real/progreso indeterminado si no bytes; PWA evento real.

Inter y colores #1762F0/#18202F/#FF2D95, light/dark; una fuente tema V2. Frontend aislado ya no exige scope .chat2 para globals V1, aunque puede ayudar. No copiar manifests sin fijar versiones. Dialog con focus trap/inert/retorno/Escape/scroll; aria-modal solo no basta.

Móvil 360/390/768/1024/1440, safe-area/teclado/zoom200/landscape/reduced-motion. Header 56/64 y bottomnav 68 como referencias, no bloqueo scroll. Hilo con volver/composer visible; no CTA tapado. Reveal sin preload/srcset original.

<details>
<summary>Inventario133 archivos ZIP y tratamiento</summary>

| Archivo | Bytes | SHA256 | Disposición |
| --- | --- | --- | --- |
| .eslintrc.cjs | 436 | 48fbb93fc59962f7f52881f89adcc7254a2e164afa8c01cd7628f299f0b485ec | Revisar helpers/tokens; no App/config/manifests automáticamente |
| .gitignore | 253 | fe718e7babb14f3cbad2d97f08889b9ce5215ed3fe0e43b2b8cfbfb3b9b844e8 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| index.html | 382 | aaff6f3b491872d9b31a279237c8c0be0107c37280be528e23a56c0d73b4aea7 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| package.json | 1089 | 4859af2bb4273c21b91d8f6c27c6d1bca4633a3d763b45a0a5e34259409444f0 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| postcss.config.js | 80 | 190c877db466995bf1482f4a16abd06e04a89ede3119341e2a86ff96e1737b27 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| public/46757a51-a362-437c-a1d0-2369f9e2814c.jpg | 145123 | 9013905d3cf89416a02be102f68f9bc14648694a422a0b0913b1a74ad32bfe78 | Hero/skyline posibles; retratos sintéticos nunca usuarios |
| public/4df7466f-71e2-4a68-82c1-b7224b7186f8.jpg | 135904 | fbd1ae1f7f586283db0ba7d92bf5f47ce609cb0e37123c47fe35fdfd8f3e3ab0 | Hero/skyline posibles; retratos sintéticos nunca usuarios |
| public/50340062-538a-414e-823d-299bdc5f65c2.jpg | 136907 | eb3386537660406f87d23b56b71008caf147e81307321f7010f25c8ce5bfa94c | Hero/skyline posibles; retratos sintéticos nunca usuarios |
| public/56409ea4-a4d7-4bdf-b42e-b7ec1db062bd.jpg | 110695 | 04bf74d6f7ee1538969dab3b66f711d3e43f6960b3263143fff8cd654c9734b4 | Hero/skyline posibles; retratos sintéticos nunca usuarios |
| public/8326a395-a164-4c57-b9c0-2ae681fd825b.jpg | 187331 | c4c7c4a8d02f02ad2edf588c7c1d313da0f8d10b6b9bfd6e0c1f345493d5e91f | Hero/skyline posibles; retratos sintéticos nunca usuarios |
| public/a19525cd-1504-4b0d-a8ff-45f4796b0269.jpg | 201134 | 37278a048c3ea0ba8ead003292909a9c67fb8b5c81cae7427235d104048009e5 | Hero/skyline posibles; retratos sintéticos nunca usuarios |
| public/aecccbb2-b3a1-4072-8b9a-da6334a76b25.jpg | 119740 | ec073b2c4f8d9853315be7135ba4e4c4ecf559891f404df5fc48c28792803e1e | Hero/skyline posibles; retratos sintéticos nunca usuarios |
| public/b1b7c8be-1263-4d64-9fba-463ba3170cdd.jpg | 215849 | d6e71e7be3a3ff8034937c5cb0c945faf8ea59bb1af064d222818a781da3a0ee | Hero/skyline posibles; retratos sintéticos nunca usuarios |
| public/c0f44f50-614b-409b-909c-729dcc72ea58.jpg | 130419 | a22289f579e68b4c3b8e095aadfa507e1d1d7db713a216bbb170e699d0191104 | Hero/skyline posibles; retratos sintéticos nunca usuarios |
| public/f19cfb3c-9d24-4384-a393-8778a36b42ad.jpg | 133904 | 8daf75fa9541244ec1aa5e150fd8b31f94a71441e1c492c28f88c42d5c9ed0b3 | Hero/skyline posibles; retratos sintéticos nunca usuarios |
| public/favicon-chactivo.svg | 1229 | d69a1342f49f234b5f0c74a585cb23e896ca15b76ab76b941c9f6065a86f148e | Hero/skyline posibles; retratos sintéticos nunca usuarios |
| README.md | 257 | 5fb67c4e4c3d5e685a5b94bc308353ca4c00d1c001326ff8158843e833ce08f3 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| src/App.tsx | 4753 | c48c37d64d22bd10f7e5dc1da6bfbe4578887ebbc833e6fd519b552d376b349e | Revisar helpers/tokens; no App/config/manifests automáticamente |
| src/components/auth/AuthLayout.tsx | 4353 | cdb37035fb8fcd56d2fa35ae86663ac369cee289f69f033e7d0176d375286c9a | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/auth/FormAlert.tsx | 1322 | 3dfe3563e737f84ca886b6aa5842a1b87d7c225aec3d0e4b01de04570a7e9d0b | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/brand/BrandFire.tsx | 1441 | 7a2d0d618995d8f6c8681c7faf85204f094403b1917acbda71674c7f6f30cf0d | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/brand/FireLoader.tsx | 2485 | eeffc513ee9158ee05c96e031452cd7ef5b495877bcef0c8380e1759227a4f2d | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/brand/Logo.tsx | 954 | 5b7ebee16df694e6afece96c10bd3e33b291fb68ab2cf2978eafc10c3f465d48 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/chat/ChatComposer.tsx | 6807 | ce8f9fd9ed3bdfc204cec019347bc8620d08e05ae39b020e2642240790db4172 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/chat/ConversationList.tsx | 4823 | 4a4f1c3d7a01381e6079ec399d01e18c1ff876b9bd78e901f4709ed1a3a4aa4b | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/chat/MessageBubble.tsx | 10301 | 3cd318bcee915e88ff0b588f3b60336890fd4de491e092a4b6f002d73a51d1fe | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/chat/MessageList.tsx | 2689 | 5ffd966830df3865e139f4e5ee38ddb8215bfd1bc41ca5939a256db52505fdda | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/chat/ParticipantsList.tsx | 2009 | d65982627151a5ec899c950f448430245508d91967b8f09462bc14f85a980022 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/chat/PrivateThread.tsx | 5473 | 130ef2663b6012edd5e546545c44fcba88178edd6089c32e439c07f1bacb7d71 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/chat/RequestPrivateModal.tsx | 5733 | 85d70438191a1a48db1b76e3e4d88be62cc0051cc3f15a9661876175996e20cb | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/chat/RequestsList.tsx | 6731 | 983f5f48abbcbbe5cbf573105e395e07be263569a97eb3efc2e7427b5c36a70d | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/chat/RoomIcon.tsx | 1282 | 298d9da4e6f45006e2921082050bfb3f0c631f39ce4416f3643e2d899383060a | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/chat/RoomList.tsx | 2238 | 0cbb930f9ead8f72540436d41e18e6b8e2de452b7aba939c91c577acd6429b63 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/chat/RoomThread.tsx | 4519 | 13cde7284bc11233dc11cf3c662d44ba16a2a0002bb8e710ea30b4a473283bef | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/landing/AIAdvisor.tsx | 9947 | 64063589f9ce40cc77352a8845419d4c86368c3efd41aedffa1599466be3e6dc | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/landing/AuthGateModal.tsx | 1939 | 2a387cb25eaf0acb57ae9643811ed83421a5cbcac4a903e0379690b935d171b5 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/landing/CapabilityList.tsx | 2295 | 0522ae57aa6dfe9f88a1a034ac37ab7ce06b2cd6c32779142865a853a199757b | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/layout/AppShell.tsx | 9138 | 73233ab2a703382a35f535fadfe881fe7fb76a023cb4dd540e38218d2ae497eb | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/layout/navItems.ts | 1075 | 09bd68c4b4a7653bfeb15c16e8a0bcec0f52274f686f6689af36607dddf9ddd4 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/layout/NotificationsDropdown.tsx | 3136 | 1dbcb1149e9e3100049b29e61b38c8d64fa990907b96820e29a400b53fe962a4 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/layout/PageHeader.tsx | 1285 | 3a4e1067eb338e4b63e1d07564e81a3fd068d923d115018eccaeda5e3f39ca4d | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/layout/PublicFooter.tsx | 1157 | 30638b0ed56dce1bcf4f70c725264475e0507458475d0da48abb9ab215e5482c | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/layout/PublicHeader.tsx | 2135 | f106389c0c82746b09ba13229707cbece83268e59b025a97fcbe1615fc6f90da | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/layout/RouteHelpers.tsx | 1452 | 35fc9c737941248ec555f3d60b94b66ae2b4f60833e438981988335ed76f6965 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/layout/SystemBanners.tsx | 2659 | e30bd6a2fe900d7916e7dae12012878cb6476287614d316bb45e02f8b74fdf51 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/legal/CookieBanner.tsx | 2157 | 3acf604eb3f6c0030ec1939eee999332fa3e4c3940288e4e5dbadd1dda45d990 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/legal/CookiePreferences.tsx | 2078 | c14ced4b4943d43256c7613b0fa8516dd5db1c95115aef4189eb756ddfd34bae | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/media/MediaUploader.tsx | 5602 | 0a37f105086fad6a657aed9b2aa32d7297a443fde70c0fd8d9ff11e9909cbe25 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/notifications/NotificationItem.tsx | 4183 | b760e0131e25c9cc5ad9728071c0ee71c545fff3bce47e90531a727596e88fba | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/opin/EsenciaRail.tsx | 5254 | 5c777ade47d6d5f14c41f32164a5b4817bc614cd7735cb66760ac263f545a681 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/opin/OPINCard.tsx | 8958 | 9d6b457df9966721beff7856cd7abc7d54d5c15875c6fccca7816b77e5e0b045 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/opin/OPINComposer.tsx | 6107 | da83f2ec25944e1057797a25aaf6f02f0ecf59a27730883f0dc7bb8605e755a1 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/personas/MatchModal.tsx | 2326 | 439c78fdb7b382d8e59f88878fa63236da6a7211dce9a8dc4a28fda490a30470 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/personas/PersonCard.tsx | 4198 | 04cc9ccb72d1401fabd133ebec259cdb8c6ad7e4aae467cc569154f73a9dff7f | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/personas/ProfilePreview.tsx | 3624 | 767357f50e6bbc22651930a3d4b81d02146382236a92a4c42aa6ca03ff99fdf0 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/personas/RelationActions.tsx | 3188 | 9b4f0482fc746cc8824df31e9e0c955373fce8e85de43cfdea02a5db887426ab | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/profile/EditProfileModal.tsx | 3930 | 98d83f7f2a05928745a041071a34d3c03f392504d888251914341a609d256068 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/profile/PhotoManager.tsx | 3183 | 0d95f470c19ff9463b3e47863f9e4e8123883e0c68029d9ca0976b3c8badf459 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/profile/ReceivedComments.tsx | 2301 | 9ea3be8f323a4de674d6d36bfa24a6eba20c8966df56db9df87ea9fde8a11496 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/profile/RelationsList.tsx | 2565 | b3f118c74cbb0278626eca21dd438b101b468da1addc977202c0d84ccb94295b | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/pwa/InstallPrompt.tsx | 4858 | 9bd0908c8320eb43efc011a7790dc61c3c15f55db0cc0b38c78bd39f2081b37b | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/safety/BlockDialogs.tsx | 2810 | 045d9087d3df5b476f1bacd717af1b2dfede65a25115e7737f2a561fb1a41f73 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/safety/ReportWizard.tsx | 8606 | 5e32815dad300cc4f56dfeb92c956ed8c80b20ce7cfb399fe2cdde685f579cff | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/settings/DeleteAccountFlow.tsx | 6349 | 6c0d7ac414a1ba626eaf52d8dffd691b2425f4b0f5e49aea0df29a8d35ea5b66 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/Avatar.tsx | 1938 | 7d3907aada82b85620b048a25e022a1187cb11a44bc67167dd85bb3975ea0ebd | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/Badge.tsx | 1038 | fbf788359ffdafe6aec40ec49935f24d69655578cf83c52475d7fdf3c1d06a7d | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/Button.tsx | 2268 | 83d27a362bd24d7c9c31d3ddf3720de62d4f32acfdd8314a1d62870b2e87046a | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/Chip.tsx | 1625 | c51ce50af3690331676dbff520e20c2253cda777cb60814e3bf783a27a85eff3 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/ConfirmDialog.tsx | 1959 | 78ef3a8ea48b70482f70d29fb9c6d08cbe2ded2c53993574c072f144b05eadcd | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/FormControls.tsx | 5983 | da2aaffb34a7cc770b91b00fe1474ae7f05c5d5b4a607b2b910f8ea349095d36 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/IconButton.tsx | 1965 | 62c36be76999b738502a5278590f68c909891e9c4cc001ce1e4f909094aa39bc | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/Input.tsx | 2338 | c13241c5d390b5f1141f6909614cce162f213e0fa570207a38812daa7fedb79d | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/Menu.tsx | 6184 | 682283df38d853b6bf4042af46fc26a795cb8719e89dbe8ec5c24f75fbd13219 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/Modal.tsx | 4835 | 4b4f83b64db06e1d5f4738ca6195d45ba2246358e703ec02290a429c3c375ee6 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/SegmentedTabs.tsx | 1954 | 6e1707f379f88f8e7389f32059109bf005463e1e0454ae3cd30700eb08257cc5 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/Skeleton.tsx | 1535 | d50c580c5d203e80eb63421923533dfbd0c49cc229970c45a2ea2b3aa875aeea | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/StatePanel.tsx | 3087 | d8736de4266c6201a68ceb99c9af78dd8758e48142ed2fa3dee188564b6b735f | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/components/ui/Textarea.tsx | 2034 | f058b94f422ae39d8066de3c70e0132cc1999257a4ea30636268bf641f3479f8 | PORTAR_PRESENTACIÓN; revisar callbacks/foto/a11y |
| src/contexts/ConsentContext.tsx | 1817 | 051a9c6b773777d14f773eb5ce86580a00828ff05109fe276cea1592a29acc6b | NO runtime producto; sólo pruebas/diseño |
| src/contexts/OverlayContext.tsx | 2653 | 02c290a4dd8fbdcfb502446f9efcd7150fff415d8636cd21d0c0e6e2e2379ff2 | NO runtime producto; sólo pruebas/diseño |
| src/contexts/PrototypeContext.tsx | 1481 | 01ca1b574e9d3eea721ee0aca29e604ab3d63cd2b5dc8f8af7f2106af39b1337 | NO runtime producto; sólo pruebas/diseño |
| src/contexts/SessionContext.tsx | 2459 | 3ada6aa4216d1d3fdc6a90f5aa8aae3731b6db387e293f376df809157968628a | NO runtime producto; sólo pruebas/diseño |
| src/contexts/SocialContext.tsx | 3548 | 613b59dadce5351bba63ce5ea6e47ce5d511680c1880bcdf745d45733def9849 | NO runtime producto; sólo pruebas/diseño |
| src/data/admin.ts | 3916 | e87466dfe7268dd703755594f4117327b46fe4a01250557c1d2509116fd249f6 | NO runtime producto; sólo pruebas/diseño |
| src/data/advisor.ts | 6817 | 4e71beec74071bd2d6940669b710485e97ee865b1389a2816e4b1e47533d3c82 | NO runtime producto; sólo pruebas/diseño |
| src/data/config.ts | 808 | 7a3444dd5ab0adc79c8b378e58c1ee7899dbeb2cfdab89a299c43a8df27deec6 | NO runtime producto; sólo pruebas/diseño |
| src/data/images.ts | 631 | 89ab10a0f71d9a99a873c230285962594d18469a7ed3a353d9338006278b4ce8 | NO runtime producto; sólo pruebas/diseño |
| src/data/inbox.ts | 4479 | c98ad093b9c79bf9d3c08c348a1cc714d20cebc58cb7dce0c5e05323bf2b19eb | NO runtime producto; sólo pruebas/diseño |
| src/data/intents.ts | 737 | 983432c10a2ac4c3bb664f01ac938031f239e4b405f5550d6d079ed02fbb278a | NO runtime producto; sólo pruebas/diseño |
| src/data/legal.ts | 5350 | 58e419d3ff7e04f87259688d8e15000d3bcedc405d91572d7179bdc82f5a0f8b | NO runtime producto; sólo pruebas/diseño |
| src/data/opins.ts | 3914 | 91592e5a7192c84c103b42305367624c7558aa833e00b685665c84ae2871ec5f | NO runtime producto; sólo pruebas/diseño |
| src/data/people.ts | 4134 | 1de9c292c2dafe5ca49c09cd175499b3c17008a8e727da605e609dd8cf1a2aa4 | NO runtime producto; sólo pruebas/diseño |
| src/data/profile.ts | 1218 | 565e744318b7a3f9e52fd5ebb6d1958038ea78735ac5847f987ad9c7c404dedc | NO runtime producto; sólo pruebas/diseño |
| src/data/rooms.ts | 2844 | 850e521dd432f276510ddb962ddde02e8f991810e06ae2c45894b553d2e2e741 | NO runtime producto; sólo pruebas/diseño |
| src/hooks/social/useChatStore.ts | 5395 | aa5429b9ab85d9918d65a80814d0d2bd43a60d2fd19f95bf16ea2390b18ba8c6 | NO runtime producto; sólo pruebas/diseño |
| src/hooks/social/useInboxStore.ts | 2151 | 7ce08c4416ff36f993cea983145c9a1d4b19b6516991de40e339fc2c75dc3f7d | NO runtime producto; sólo pruebas/diseño |
| src/hooks/social/useOpinStore.ts | 1860 | 134d982fb663067145e8bde2ff89d0b8505e28ab2e861e793e2a5280952b2e98 | NO runtime producto; sólo pruebas/diseño |
| src/hooks/social/useRelations.ts | 1459 | 1ecd12e88a2273f7cae3383d8d5f6ffeefb392c87af1ad504d4f93f972a218d3 | NO runtime producto; sólo pruebas/diseño |
| src/hooks/social/useSafetyStore.ts | 1867 | 696ffeebc24591e7f55168913977cd66f21cd162e063451577d8708501e6fd32 | NO runtime producto; sólo pruebas/diseño |
| src/hooks/useDocumentMeta.ts | 1605 | b027f27e7a4bc3442cc7482952742dbb02a8f10e23406ef9e6c75109078f802e | Revisar helpers/tokens; no App/config/manifests automáticamente |
| src/hooks/useMediaQuery.ts | 512 | 5af3645e6bafd1958d3f053ea9c18914ec2dc27255e4d7492a952587825bb3f7 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| src/hooks/useMediaUpload.ts | 2853 | cb05ee94396d446f170bb55071608ee5a21bb915dab2ab926b93af41de91ed7c | NO runtime producto; sólo pruebas/diseño |
| src/hooks/usePageData.ts | 697 | 2d8f45202b34f112d07d05aef29c182ef3acd8d4883f3ca3d55325459b2fa620 | NO runtime producto; sólo pruebas/diseño |
| src/index.css | 4241 | 9ae598e4209c05427f6d8005b9b61b31f1adc24d7aefc29f88f9c128b40758b7 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| src/index.tsx | 230 | 961107c7abf3a898d63a28794676da760891e64dad70b179819999f1ed6e5b85 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| src/package.json | 346 | c95fe4781de5210f8725ce17d28c18be2f39b552757ba6637fc1472ca9214824 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| src/pages/Admin.tsx | 18138 | ab0958489caa8fbf76203a4b422f02dad541735b28a5e0a771eeae8feb1d1869 | Diseño con permisos/targets servidor; no sanción setState. |
| src/pages/Ahora.tsx | 11895 | 1645fce80265bf2164b5bb832bf06f6dc76515d299da489c23122ccb4fe06a99 | Fuentes reales/error parcial; archivo separado de actualidad. |
| src/pages/auth/Login.tsx | 6052 | e0561730ee581d8aaef1dd955a0b66721192b77ab8a96b12b990d3acbfe3a89f | Supabase sin guest; hydrating distinto signed-out. |
| src/pages/auth/RecoverPassword.tsx | 3197 | db8a86fcdc06fd956cb7f4574e9023dafb2a319189767cbc94e837af50fc99a5 | No enumerante, resultado real; quitar enlace demo. |
| src/pages/auth/Register.tsx | 11480 | 21a53f01210db5e459a64e5c919251807703216441dab2587955ae93aa1aee2a | Edad/policy/email/onboarding foto obligatorio servidor. |
| src/pages/auth/ResetPassword.tsx | 3600 | 05d8955b1bffae9b85cb03595d96185408f96ad9ea986a5938723c11859bac17 | Recovery real, no query estado=expirado como prueba. |
| src/pages/Chat.tsx | 7665 | 70cc90b0545d1312a048109f096ad450cf1bdb9c159d1592d79c98ada6ff1e8f | Auth+onboarding, salas/privados/requests reales; sin autorrespuestas. |
| src/pages/Landing.tsx | 3643 | 0940da008b8f71540a86678518b4489878caaf4356ba290b9738c6e1ea3cfe7d | Públicos sólo auth/legal; / entrada o redirect; AI no contratada. |
| src/pages/Legal.tsx | 3650 | baaea34f9a84e08d0aadcf536d5030d3cf51e3d7d790e612e6f23604d88e1810 | Textos aprobados, no legal demo vigente. |
| src/pages/Notifications.tsx | 3369 | febe621ed3e2379892372c0bc000a4b43629741b53d78cf46d5ef3217b2a29cd | Store único actor/deep links autorizados; sin original en payload. |
| src/pages/OpinDetail.tsx | 5996 | 100599e6d737794ba72ae8fdc2dca4ac7d7154398e3e4252077f4253477265c4 | Histórico/autoría/comments reales, mappingID. |
| src/pages/OpinFeed.tsx | 6692 | 2c6230758882641480e994d4b7e238343f48938c5d1095b675c7f4306566fef9 | Supabase only, archivo/acciones separadas; sin fixtures. |
| src/pages/OwnProfile.tsx | 7038 | 30e85f9eb2dd76b1ce4195b501d47cda8ba5f58c44ba162bc01f430b5cdf218e | Foto privada obligatoria/grants/versiones; no álbum sin contrato. |
| src/pages/Personas.tsx | 5193 | 280e354cfcc34abc15a1931ad07555099b60061b0a4040518c6ca4d05d0d818e | Discovery visible auth+blur/presencia real/interés separado. |
| src/pages/PublicProfile.tsx | 12690 | 32f42fdb2b1c3adc6b6012182e96ee5c83c654e4a25ddaf04b15d06dd75435bb | Proyección miembro sin email/phone, blur/request/reveal. |
| src/pages/Settings.tsx | 18554 | caf3ad668a3122d12f7b944bdda4bf39dfc75b2310d18fd4d967a581021a978f | Preferencias efectivas/grants; no delete/selfie/sessions/push demo. |
| src/pages/SystemGallery.tsx | 14833 | 6039307ef48e1e0cecdeb8dc71de63cd984f2a5e95b5ab6c4e1ed08369b4cf37 | Dev-only; fixtures fuera de producto. |
| src/pages/SystemPages.tsx | 1822 | 73aee4d46796986afff45543a170b00211fb02478caafceef6c4a4becc963bce | 404/forbidden/recovery reales; URL no confirma borrado. |
| src/types/social.ts | 3017 | 168bbbac1f6a0cbd2bfa60b903a814da24d81a165e523b6c5067f1e5d670bdb8 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| src/utils/advisor.ts | 1738 | a908c1319a92162358030ba2fd3a0cd65162ddfc94c051327a2a1dbe057e0414 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| src/utils/cn.ts | 180 | 4decfb09197e0370c4418893434c0ffd7b67e359766ff195a85dc8e7d8fbccc0 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| src/utils/presence.ts | 601 | bba9619ba0d2ee6a46ff3db6990eb18840a2a1429363a616386e6dfcc5e94ab5 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| src/utils/simulate.ts | 533 | 8ec39f96efd5c07a89a350e8c01239a4068e9f61d4754f460ba3f533a628e968 | NO runtime producto; sólo pruebas/diseño |
| tailwind.config.js | 1821 | 37da42e06d5aae2b426a7718b5e7e07d6451b665d01d2547e89e154ef8016e52 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| tsconfig.json | 605 | 980d6cbe977ddfb52d3ab1bdd3fba30f8c1db9371b3b14aa4557d32bb00ce54b | Revisar helpers/tokens; no App/config/manifests automáticamente |
| tsconfig.node.json | 233 | bb9fd8592a9e364641441219f10d84daae9ba2ca5cc85db798efad6913bb8257 | Revisar helpers/tokens; no App/config/manifests automáticamente |
| vite.config.ts | 163 | 2d8b8a9c0291a6635f5efef200ae0fae8bfd0f5d57b3e456125e71aea661be6a | Revisar helpers/tokens; no App/config/manifests automáticamente |

</details>

<details>
<summary>Trazabilidad174 interacciones anteriores y disposición V2</summary>

Restricción anterior es referencia histórica, NO estado remoto certificado. Delta V2 prevalece en público/guests, reports/OPIN y frontend limpio.

| ID/área | Control | Fuente | Restricción anterior | Delta V2 |
| --- | --- | --- | --- | --- |
| I001 Landing | Enviar consulta/chip | `M:src/components/landing/AIAdvisor.tsx:1` | Magic scriptedAdvisor responde por keywords en 700ms; real es guía temática de onboarding, no IA libre | Guía explícita o AI backend aprobado; sin endpoint ficticio. |
| I002 Landing | Reintentar consulta fallida | `M:src/components/landing/AIAdvisor.tsx:1` | No repetir historial ni incluir datos de sala; endpoint backend pendiente | Guía explícita o AI backend aprobado; sin endpoint ficticio. |
| I003 Landing | Ocultar/abrir conversación | `M:src/components/landing/AIAdvisor.tsx:1` | Estado visual local reutilizable | Guía explícita o AI backend aprobado; sin endpoint ficticio. |
| I004 Landing | Entrar | `M:src/pages/Landing.tsx:1` | Reskin sobre lógica existente | Auth/legal públicos, producto auth+onboarding; tema/cookies reales. |
| I005 Landing | Crear cuenta | `M:src/pages/Landing.tsx:1` | Reskin sobre lógica existente | Auth/legal públicos, producto auth+onboarding; tema/cookies reales. |
| I006 Landing | Atajos Chat/OPIN/Personas/Salas/Intenciones | `M:src/pages/Landing.tsx:1` | Todos requieren cuenta en target; decisión pública actual distinta | Auth/legal públicos, producto auth+onboarding; tema/cookies reales. |
| I007 Landing | Redirect sesión existente | `M:src/pages/Landing.tsx:1` | Esperar hidratación real | Auth/legal públicos, producto auth+onboarding; tema/cookies reales. |
| I008 Landing | Cambiar tema | `M:src/components/layout/PublicHeader.tsx:1` | Reskin sobre lógica existente | Auth/legal públicos, producto auth+onboarding; tema/cookies reales. |
| I009 Legal | Abrir términos/privacidad/cookies/normas/seguridad | `M:src/pages/Legal.tsx:1` | No asumir textos demo vigentes | Auth/legal públicos, producto auth+onboarding; tema/cookies reales. |
| I010 Legal | Configurar cookies desde landing/footer/seguridad | `M:src/pages/Legal.tsx:1` | ConsentContext guarda localStorage, falta enforcement de trackers | Auth/legal públicos, producto auth+onboarding; tema/cookies reales. |
| I011 Legal | Aceptar todas/rechazar opcionales/guardar preferencias | `M:src/pages/Legal.tsx:1` | No confundir persistencia de preferencia local con backend falso | Auth/legal públicos, producto auth+onboarding; tema/cookies reales. |
| I012 Auth | Enviar email/contraseña | `M:src/pages/auth/Login.tsx:1` | No email prefijo bloqueado ni contraseña error1234 | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I013 Auth | Mostrar/ocultar contraseña y recordar | `M:src/pages/auth/Login.tsx:1` | Recordar es estado local sin efecto real en Magic; no cambiar persistencia SDK en UI | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I014 Auth | Enlace recuperar y crear cuenta | `M:src/pages/auth/Login.tsx:1` | Resolver destinos locales tras auth | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I015 Auth | Cerrar sesión desde menú | `M:src/components/layout/AppShell.tsx:1` | Esperar logout real y cleanup de canales | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I016 Auth | OAuth Google/Apple | `M:src/components/auth/AuthLayout.tsx:1` | Botones disabled de presentación: no habilitar proveedor sin contrato/configuración | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I017 Registro | Validar alias/email/edad/contraseñas | `M:src/pages/auth/Register.tsx:1` | No usado* email ficticio; backend confirma colisión real y mayoría de edad | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I018 Registro | Datos comuna/bio/intereses + términos/privacidad | `M:src/pages/auth/Register.tsx:1` | Magic ignora birth al crear Person; mapear allowlist y consentimiento real | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I019 Registro | Crear cuenta y destino | `M:src/pages/auth/Register.tsx:1` | Destinos allowlist; confirmación email puede impedir sesión inmediata | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I020 Recovery | Solicitar enlace | `M:src/pages/auth/RecoverPassword.tsx:1` | Usar resetPassword y resultado error; no confirmar envío por timer | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I021 Recovery | Abrir enlace demo | `M:src/pages/auth/RecoverPassword.tsx:1` | Eliminar enlace demo; callback real actualmente apunta /reset-password sin ruta | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I022 Recovery | Validar token expirado | `M:src/pages/auth/ResetPassword.tsx:1` | La URL estado=expirado no verifica token real | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I023 Recovery | Guardar nueva contraseña | `M:src/pages/auth/ResetPassword.tsx:1` | No prometer cierre de otras sesiones sin backend probado | Supabase Auth/recovery; sin guest; foto obligatoria servidor. |
| I024 Ahora | Continuar conversación sin leer | `M:src/pages/Ahora.tsx:1` | Inbox real retorna boolean unread; badge cuenta conversaciones, no mensajes | Actualidad distinta de archivo; Esencia/interés requieren backend; blur. |
| I025 Ahora | Ver solicitudes pendientes | `M:src/pages/Ahora.tsx:1` | Lista recibida vía notificaciones es parcial | Actualidad distinta de archivo; Esencia/interés requieren backend; blur. |
| I026 Ahora/Esencias | Listar/abrir Esencia | `M:src/components/opin/EsenciaRail.tsx:1` | Leer esenciasService; no social.opins kind=esencia | Actualidad distinta de archivo; Esencia/interés requieren backend; blur. |
| I027 Ahora/Esencias | Crear Esencia | `M:src/components/opin/EsenciaRail.tsx:1` | Límite 15 Magic por usuario no corresponde a límite global de visualización real | Actualidad distinta de archivo; Esencia/interés requieren backend; blur. |
| I028 Ahora/Esencias | Reaccionar Esencia | `M:src/components/opin/EsenciaRail.tsx:1` | NO endpoint equivalente en esenciasService | Actualidad distinta de archivo; Esencia/interés requieren backend; blur. |
| I029 Ahora/Esencias | Invitar desde Esencia | `M:src/components/opin/EsenciaRail.tsx:1` | Usar autor real de esencias y A08 | Actualidad distinta de archivo; Esencia/interés requieren backend; blur. |
| I030 Ahora/Esencias | Reportar Esencia | `M:src/components/opin/EsenciaRail.tsx:1` | Esencia != post OPIN; target report contract pendiente | Actualidad distinta de archivo; Esencia/interés requieren backend; blur. |
| I031 Ahora | Personas disponibles/perfil | `M:src/pages/Ahora.tsx:1` | Presence real limitada a fuentes permitidas, no people.presence estática | Actualidad distinta de archivo; Esencia/interés requieren backend; blur. |
| I032 Ahora | Salas activas/entrar | `M:src/pages/Ahora.tsx:1` | No inferir actividad por mensajes hardcoded; catálogo real manda | Actualidad distinta de archivo; Esencia/interés requieren backend; blur. |
| I033 Ahora | OPIN para ti/abrir tarjetas | `M:src/pages/Ahora.tsx:1` | Composición sin ranking inventado; same OPIN handlers abajo | Actualidad distinta de archivo; Esencia/interés requieren backend; blur. |
| I034 Ahora | Novedades/abrir notificación | `M:src/pages/Ahora.tsx:1` | Reskin sobre lógica existente | Actualidad distinta de archivo; Esencia/interés requieren backend; blur. |
| I035 OPIN | Feed/listar/reintentar | `M:src/pages/OpinFeed.tsx:1` | Reintento real; no populated tras 900ms | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I036 OPIN | Filtros intención/todos | `M:src/pages/OpinFeed.tsx:1` | Taxonomía intención Magic distinta del type/intent_type real | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I037 OPIN | Mis OPIN | `M:src/pages/OpinFeed.tsx:1` | Preservar no activos propios; sin userId literal me | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I038 OPIN | Editar OPIN | `M:src/pages/OpinFeed.tsx:1` | Servicio owner; no reemplazo de post histórico | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I039 OPIN | Crear OPIN | `M:src/pages/OpinFeed.tsx:1` | Conservar límites y sanitización de opinService | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I040 OPIN | Publicar/guardar edición | `M:src/components/opin/OPINComposer.tsx:1` | Magic 500 y mínimo10; servicios actuales difieren; mantener validación real sin destruir posts largos | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I041 OPIN | Pausar/reanudar | `M:src/components/opin/OPINCard.tsx:1` | paused ↔ pausado; reanudar conserva buscando/hablando/quiero_mas | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I042 OPIN | Cerrar | `M:src/components/opin/OPINCard.tsx:1` | closed ↔ cerrado; no inferir is_active false para toda presentación | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I043 OPIN | Eliminar | `M:src/components/opin/OPINCard.tsx:1` | Magic borra array; real soft delete target y semántica legacy a preservar | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I044 OPIN | Agregar/quitar foto | `M:src/components/opin/OPINComposer.tsx:1` | No guardar blob URL ni URL firmada; metadata bucket/path real | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I045 OPIN | Corazón/reacción | `M:src/components/opin/OPINCard.tsx:1` | Magic un contador; real distingue toggleLike y toggleReaction por emoji | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I046 OPIN | Like separado | `M:src/components/opin/OPINCard.tsx:1` | Auditar aunque no exista UI Magic: toggleLike real no debe desaparecer por colapsar contador | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I047 OPIN | Abrir perfil/preview | `M:src/components/opin/OPINCard.tsx:1` | Hidratar identidad por backend; uid Firebase no se vuelve uuid | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I048 OPIN | Abrir comentarios/detalle | `M:src/components/opin/OPINCard.tsx:1` | Preservar getOpinPostById y métricas incrementViewCount/ incrementProfileClickCount | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I049 OPIN | Guardar OPIN | `M:src/components/opin/OPINCard.tsx:1` | opin_saves SQL existe; no API de save encontrada: EXISTE_PARCIAL, no favorito perfil | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I050 OPIN | Seguir OPIN/autor | `M:src/components/opin/OPINCard.tsx:1` | UI Personas sigue autor; actual feed sigue ID de post; resolver A09 | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I051 OPIN | Leer comentarios | `M:src/pages/OpinDetail.tsx:1` | Consulta separada getPostComments, nunca array embebido como DB | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I052 OPIN | Publicar comentario | `M:src/pages/OpinDetail.tsx:1` | Magic 280; real MAX_COMMENT_LENGTH 1200; sanitización y permisos vigentes | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I053 OPIN | Eliminar comentario propio | `M:src/pages/OpinDetail.tsx:1` | Esperar confirmación servidor; actual permisos owner | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I054 OPIN | Eliminar comentario ajeno como dueño post | `M:src/pages/OpinDetail.tsx:1` | CONFLICTO: Supabase deleteComment filtra author_id = actor | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I055 OPIN | Filtro Siguiendo | `M:src/pages/OpinFeed.tsx:1` | No tratar persisted post IDs como user IDs | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I056 OPIN | Contacto privado desde OPIN | `M:src/components/opin/OPINCard.tsx:1` | Preservar sendPrivateChatRequestFromOpin contexto y seguridad; alias Supabase pierde metadatos de origen | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I057 OPIN | Reportar/bloquear OPIN o autor | `M:src/components/opin/OPINCard.tsx:1` | Reporte OPIN requiere target real; bloquear llama A13, no report mutación genérica | OPIN body/status/import/autoría; avatar seguro; acciones separadas. |
| I058 Chat salas | Cambiar pestaña/listar salas | `M:src/pages/Chat.tsx:1` | /chat/salas hoy coincide con roomId=salas; rutas explícitas deben ir antes | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I059 Chat salas | Entrar sala | `M:src/pages/Chat.tsx:1` | Magic ocho temas no equivale a roomsData permitidas | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I060 Chat salas | Leer historial/recibir realtime | `M:src/pages/Chat.tsx:1` | Reusar subscribeToRoomMessages, no autorrespuesta de useChatStore | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I061 Chat salas | Enviar texto | `M:src/pages/Chat.tsx:1` | handleSendMessage conserva seguridad, dedup y estados | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I062 Chat salas | Reintentar fallido | `M:src/pages/Chat.tsx:1` | Mismo clientId; sin duplicar INSERT aceptado | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I063 Chat salas | Responder mensaje/cancelar reply | `M:src/pages/Chat.tsx:1` | reply_to estructura real con messageId/username/content/type | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I064 Chat salas | Reaccionar mensaje público | `M:src/pages/Chat.tsx:1` | Emoji Magic no equivale a keys like/dislike/fire/heart/devil; usar mapa explícito | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I065 Chat salas | Ver normas/ocultar aviso | `M:src/pages/Chat.tsx:1` | Presentación local; política global sigue vigente | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I066 Chat salas | Adjuntar/quitar/enviar imagen | `M:src/components/chat/ChatComposer.tsx:1` | Comprimir y subir antes de sendMessage; conservar draft al fallar; cleanup asset huérfano | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I067 Chat presencia | Abrir lista/drawer participantes | `M:src/components/chat/ParticipantsList.tsx:1` | Mismo selector presencia en xl y móvil | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I068 Chat presencia | Abrir perfil/invitar participante | `M:src/components/chat/ParticipantsList.tsx:1` | Revalidar disponibilidad y bloqueos al actuar | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I069 Chat presencia | Online y conteo sala | `M:src/components/chat/ParticipantsList.tsx:1` | Usar heartbeat/lastSeen reales; no perfiles falsos | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I070 Chat presencia | Escribiendo público | `M:src/components/chat/ParticipantsList.tsx:1` | Supabase subscribeToTypingUsers/updateTypingStatus son no-op: NO_EXISTE real en target | Catálogo permitido/auth+foto/dedup/presencia; typing sólo soportado. |
| I071 Chat privado | Listar inbox/abrir hilo | `M:src/components/chat/ConversationList.tsx:1` | Mantener una instancia PrivateChatContext/window | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I072 Chat privado | Filtro todos/no leídos | `M:src/components/chat/ConversationList.tsx:1` | Unread real boolean, no suma de mensajes | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I073 Chat privado | Leer historial/paginar/recibir realtime | `M:src/components/chat/ConversationList.tsx:1` | subscribeToPrivateChatMessages + getPrivateChatMessagesBefore | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I074 Chat privado | Enviar/reintentar texto | `M:src/components/chat/ConversationList.tsx:1` | sendRichPrivateChatMessage RPC y clientId persistente | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I075 Chat privado | Marcar conversación leída | `M:src/components/chat/ConversationList.tsx:1` | markPrivateInboxConversationRead sólo hilo visible; receipts vía markIncomingMessagesStatus | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I076 Chat privado | Responder privado | `M:src/components/chat/ConversationList.tsx:1` | Normalizar replyTo objeto; existe migración 028/040 | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I077 Chat privado | Escribiendo privado | `M:src/components/chat/ConversationList.tsx:1` | private_typing read/write + cleanup; no random REPLIES | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I078 Chat privado | Reaccionar mensaje privado | `M:src/components/chat/MessageBubble.tsx:1` | No endpoint/tabla private_message_reactions encontrada; no escribir message_reactions de salas | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I079 Chat privado | Marcar conversación favorita | `M:src/components/chat/PrivateThread.tsx:1` | Sólo saved_profiles favorito persona existe; no mezclar sin contrato específico | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I080 Chat privado | Imagen privada | `M:src/components/chat/ChatComposer.tsx:1` | chat-private ruta conversation/user/message; URL firmada sólo vista, RLS miembro | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I081 Chat privado | Compartir contacto Instagram/teléfono/otro | `M:src/components/chat/ChatComposer.tsx:1` | No serializar contact arbitrario como texto evitando seguridad; phone real requiere RPC consentimiento | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I082 Chat privado | Cuenta eliminada/bloqueada: impedir respuesta | `M:src/components/chat/PrivateThread.tsx:1` | RLS/membership manda; deleted real no tiene ciclo confirmado | Consentimiento/membresía/RLS/receipts; no reacción/contact inexistente. |
| I083 Solicitudes | Recibidas/enviadas/listar | `M:src/components/chat/RequestsList.tsx:1` | No API completa de enviados encontrada; notificaciones no son sustituto de tabla requests | Requests servidor/lista/cancel/expiry; no estado local autoridad. |
| I084 Solicitudes | Enviar con mensaje/origen | `M:src/components/chat/RequestsList.tsx:1` | Message max200 Magic vs500 real; origen no persistido por alias Supabase | Requests servidor/lista/cancel/expiry; no estado local autoridad. |
| I085 Solicitudes | Aceptar/ir a conversación | `M:src/components/chat/RequestsList.tsx:1` | Usar respond_private_request devuelve chatId, no ensureConversation local | Requests servidor/lista/cancel/expiry; no estado local autoridad. |
| I086 Solicitudes | Rechazar | `M:src/components/chat/RequestsList.tsx:1` | respond_private_request persiste rechazo; 040 no inserta notificación de rechazo. No extrapolar de ramas legacy | Requests servidor/lista/cancel/expiry; no estado local autoridad. |
| I087 Solicitudes | Cancelar enviada | `M:src/components/chat/RequestsList.tsx:1` | Sin servicio cancel; no confirmar hasta backend | Requests servidor/lista/cancel/expiry; no estado local autoridad. |
| I088 Solicitudes | Reenviar | `M:src/components/chat/RequestsList.tsx:1` | RPC actual idempotente pending y única pareja; cooldown/expiración sin contrato | Requests servidor/lista/cancel/expiry; no estado local autoridad. |
| I089 Solicitudes | Expirar y vence en siete días | `M:src/components/chat/RequestsList.tsx:1` | private_requests target no expires_at ni status expired | Requests servidor/lista/cancel/expiry; no estado local autoridad. |
| I090 Solicitudes | Solicitud recibida desde modal | `M:src/components/chat/RequestsList.tsx:1` | Igual contrato de aceptación, no bypass | Requests servidor/lista/cancel/expiry; no estado local autoridad. |
| I091 Solicitudes | Conversación ya existente | `M:src/components/chat/RequestsList.tsx:1` | No crear una conversación sólo por leer accepted local | Requests servidor/lista/cancel/expiry; no estado local autoridad. |
| I092 Personas | Descubrimiento/listar/reintentar | `M:src/pages/Personas.tsx:1` | Fuentes Baúl reutilizables, directorio target necesita ingeniería | Discovery blur; interés/favorito/follow separados; match no da chat/reveal. |
| I093 Personas | Buscar nombre/comuna/interés | `M:src/pages/Personas.tsx:1` | Filtrar sólo proyección visible cargada; intereses perfil no persistidos plenamente | Discovery blur; interés/favorito/follow separados; match no da chat/reveal. |
| I094 Personas | Filtro online | `M:src/pages/Personas.tsx:1` | Presencia real, no lastActive texto | Discovery blur; interés/favorito/follow separados; match no da chat/reveal. |
| I095 Personas | Filtros favoritos/mutuo/siguiendo | `M:src/pages/Personas.tsx:1` | Favorito/interés/follow son dominios distintos; follow falta | Discovery blur; interés/favorito/follow separados; match no da chat/reveal. |
| I096 Personas | Abrir tarjeta/preview/perfil | `M:src/pages/Personas.tsx:1` | No inventar distancia: Magic explícitamente no muestra distancias | Discovery blur; interés/favorito/follow separados; match no da chat/reveal. |
| I097 Personas | Marcar/quitar interés; mostrar match | `M:src/components/personas/RelationActions.tsx:1` | Reusar idempotencia set_baul_like sólo si contrato persona=tarjeta se ratifica; likesYou mock nunca autoridad | Discovery blur; interés/favorito/follow separados; match no da chat/reveal. |
| I098 Personas | Agregar/quitar favorito | `M:src/components/personas/RelationActions.tsx:1` | Reskin sobre lógica existente | Discovery blur; interés/favorito/follow separados; match no da chat/reveal. |
| I099 Personas | Seguir/dejar de seguir persona | `M:src/components/personas/RelationActions.tsx:1` | Schema opin_follows sí; falta API y lista followers/following reales | Discovery blur; interés/favorito/follow separados; match no da chat/reveal. |
| I100 Personas | Invitar privado desde preview/match | `M:src/components/personas/ProfilePreview.tsx:1` | Reskin sobre lógica existente | Discovery blur; interés/favorito/follow separados; match no da chat/reveal. |
| I101 Perfil público | Cargar perfil/ver como otros | `M:src/pages/PublicProfile.tsx:1` | Resolver /u/me a actor real; getPublicProfileExtended proyección, sin email/phone | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I102 Perfil público | Fotos principales/miniaturas | `M:src/pages/PublicProfile.tsx:1` | photos[] Magic no equivale al avatar único real | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I103 Perfil público | OPIN del perfil | `M:src/pages/PublicProfile.tsx:1` | Actual getter directo Supabase vs feed Firebase: unificar por ingeniería | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I104 Perfil público | Abrir conversación o solicitud | `M:src/pages/PublicProfile.tsx:1` | No getOrCreate automático antes de consentimiento target | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I105 Perfil público | Like de foto | `M:src/pages/PublicProfile.tsx:1` | No contrato persistente fotoLike ni álbum; key person:index no ID de media estable | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I106 Perfil público | Enviar comentario privado | `M:src/pages/PublicProfile.tsx:1` | Servicio Supabase lanza pending; no usar ProfileComments mock público | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I107 Perfil propio | Editar alias/comuna/bio/disponibilidad/intereses | `M:src/components/profile/EditProfileModal.tsx:1` | name→username, bio→bio; availability/interests/city no columnas permitidas; conservar falso fallo/true; edad no editable en este modal Magic | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I108 Perfil propio | Guardar/cancelar edición | `M:src/components/profile/EditProfileModal.tsx:1` | updateProfile real retorna false en fallo; await resuelto no basta para toast | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I109 Perfil propio | Abrir Ajustes/Privacidad/Seguridad | `M:src/components/profile/EditProfileModal.tsx:1` | Navegación local A17 | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I110 Perfil propio | Subir nueva foto | `M:src/components/profile/PhotoManager.tsx:1` | Sólo avatar principal real; no álbum nuevo local | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I111 Perfil propio | Usar foto principal | `M:src/components/profile/PhotoManager.tsx:1` | Reusar uploadProfilePhotoToSupabase y allowlist propia | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I112 Perfil propio | Eliminar foto adicional | `M:src/components/profile/PhotoManager.tsx:1` | deleteProfilePhoto servicio no implementa álbum; no confirmar borrado remoto | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I113 Perfil propio | Listar recibidos privados | `M:src/components/profile/ReceivedComments.tsx:1` | No fuente Supabase; comentarios hardcoded también en app real | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I114 Perfil propio | Eliminar recibido | `M:src/components/profile/ReceivedComments.tsx:1` | Falta persistencia/permiso receptor | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I115 Perfil propio | Reportar/bloquear autor recibido | `M:src/components/profile/ReceivedComments.tsx:1` | No hay botón responder en ReceivedComments; seguridad A13; profile-comment aún sin FK de reporte | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I116 Perfil propio | Favoritos/listar/quitar/abrir perfil | `M:src/components/profile/RelationsList.tsx:1` | Reusar getFavorites y proyección perfiles visible | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I117 Perfil propio | Seguidores/seguidos/intereses | `M:src/components/profile/RelationsList.tsx:1` | Followers hardcoded Magic; interfaz real sólo parcial | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I118 Perfil propio | Mis OPIN/editar | `M:src/components/profile/RelationsList.tsx:1` | Preservar A05; no confundir saved/followed | Foto obligatoria/blur/reveal; sin álbum/likes/follow persona sin backend. |
| I119 Notificaciones | Listar/grupar hoy/antes y reintentar | `M:src/pages/Notifications.tsx:1` | group y time son derivados de created_at con America/Santiago | Store único por actor/recurso autorizado; sin originales en payload. |
| I120 Notificaciones | No leídas/contador | `M:src/pages/Notifications.tsx:1` | is_read canónico remoto/040; read_at migraciones iniciales no escoger en UI | Store único por actor/recurso autorizado; sin originales en payload. |
| I121 Notificaciones | Marcar una leída | `M:src/pages/Notifications.tsx:1` | Esperar persistencia, no setState como autoridad | Store único por actor/recurso autorizado; sin originales en payload. |
| I122 Notificaciones | Marcar todas leídas | `M:src/pages/Notifications.tsx:1` | IDs cargados no son toda la historia; contrato bulk explícito | Store único por actor/recurso autorizado; sin originales en payload. |
| I123 Notificaciones | Eliminar notificación | `M:src/pages/Notifications.tsx:1` | Tabla RLS delete no verificada en delta; ingenieria certifica | Store único por actor/recurso autorizado; sin originales en payload. |
| I124 Notificaciones | Deep link/volver/detalle | `M:src/pages/Notifications.tsx:1` | Validar resource_type/resource_id y permisos; no URL libre de BD | Store único por actor/recurso autorizado; sin originales en payload. |
| I125 Notificaciones | Contenido retirado/stale | `M:src/pages/Notifications.tsx:1` | Resolver 404/bloqueado; stale no es campo garantizado | Store único por actor/recurso autorizado; sin originales en payload. |
| I126 Notificaciones | Dropdown desktop/campana móvil | `M:src/pages/Notifications.tsx:1` | Misma fuente y registry que página, no segunda suscripción física | Store único por actor/recurso autorizado; sin originales en payload. |
| I127 Ajustes privacidad | Perfil registrado/sólo conversaciones | `M:src/pages/Settings.tsx:1` | profile_visible es booleano global, no audiencia conversaciones | Preferencias efectivas/grants; no push/email falso. |
| I128 Ajustes privacidad | Fotos adicionales públicas/privadas | `M:src/pages/Settings.tsx:1` | Sin álbum + permisos de audiencia; no seguridad sólo por CSS | Preferencias efectivas/grants; no push/email falso. |
| I129 Ajustes privacidad | Mostrar presencia/reciprocidad | `M:src/pages/Settings.tsx:1` | No endpoint/enforcement de hidden o reciprocidad | Preferencias efectivas/grants; no push/email falso. |
| I130 Ajustes privacidad | Mostrar comuna | `M:src/pages/Settings.tsx:1` | profile_private_settings.show_comuna existe pero lectura pública no certificada | Preferencias efectivas/grants; no push/email falso. |
| I131 Ajustes privacidad | Recibir comentarios privados | `M:src/pages/Settings.tsx:1` | Sin schema de profile comments; no toggle efectivo | Preferencias efectivas/grants; no push/email falso. |
| I132 Ajustes privacidad | Fotos selectivas revocables Próximamente | `M:src/pages/Settings.tsx:1` | Visual explícitamente deshabilitado: NO_EXISTE end to end | Preferencias efectivas/grants; no push/email falso. |
| I133 Ajustes privacidad | Autosave/error/reintentar | `M:src/pages/Settings.tsx:1` | No texto Guardado hasta confirmación real | Preferencias efectivas/grants; no push/email falso. |
| I134 Ajustes notificaciones | Activar/desactivar push | `M:src/pages/Settings.tsx:1` | Supabase-first deshabilitado; quitar Simular rechazo/Ya activé falso | Preferencias efectivas/grants; no push/email falso. |
| I135 Ajustes notificaciones | Preferencias solicitudes/mensajes/OPIN/match/reportes | `M:src/pages/Settings.tsx:1` | Mapeo a intereses push existentes no es uno a uno | Preferencias efectivas/grants; no push/email falso. |
| I136 Ajustes notificaciones | Resumen semanal por correo | `M:src/pages/Settings.tsx:1` | No job/email semanal encontrado; NO_EXISTE | Preferencias efectivas/grants; no push/email falso. |
| I137 Seguridad | Verificar selfie | `M:src/pages/Settings.tsx:1` | No captura de selfie: backend real verifica conexiones/actividad | Sin selfie/ID paga; actividad distinta; recovery/sessions con contrato. |
| I138 Seguridad | Estado insignia verificado | `M:src/pages/Settings.tsx:1` | No reinterpretar significado real ni permitir cliente set verified | Sin selfie/ID paga; actividad distinta; recovery/sessions con contrato. |
| I139 Seguridad | Cambiar contraseña | `M:src/pages/Settings.tsx:1` | Reusar resetPassword; corregir callback y no falso email | Sin selfie/ID paga; actividad distinta; recovery/sessions con contrato. |
| I140 Seguridad | Listar dispositivos/ubicación/último uso | `M:src/pages/Settings.tsx:1` | Hardcoded; getCurrentSession no devuelve inventario de dispositivos | Sin selfie/ID paga; actividad distinta; recovery/sessions con contrato. |
| I141 Seguridad | Cerrar sesión ajena | `M:src/pages/Settings.tsx:1` | No API de revocación individual existente; no toast éxito | Sin selfie/ID paga; actividad distinta; recovery/sessions con contrato. |
| I142 Bloqueo | Bloquear desde OPIN/chat/perfil | `M:src/components/safety/BlockDialogs.tsx:1` | Reusar blockUser; cancelPendingWith de Magic es sólo memoria | Reports target_*/category; block revoca reveal; resultados separados. |
| I143 Bloqueo | Listar bloqueados | `M:src/components/safety/BlockDialogs.tsx:1` | subscribeToBlockedUsers devuelve IDs → proyección pública segura | Reports target_*/category; block revoca reveal; resultados separados. |
| I144 Bloqueo | Desbloquear/cancelar diálogo | `M:src/components/safety/BlockDialogs.tsx:1` | Confirmar persistencia antes de reactivar interacción | Reports target_*/category; block revoca reveal; resultados separados. |
| I145 Reportes | Elegir motivo/detalles/evidencia | `M:src/components/safety/ReportWizard.tsx:1` | No perder contexto de target ni datos privados | Reports target_*/category; block revoca reveal; resultados separados. |
| I146 Reportes | Adjuntar evidencia | `M:src/components/safety/ReportWizard.tsx:1` | Flag visual sin archivo/upload; contrato storage/evidencia falta | Reports target_*/category; block revoca reveal; resultados separados. |
| I147 Reportes | Enviar caso/ver estado/dedup | `M:src/components/safety/ReportWizard.tsx:1` | Persistir reason/details y usar id real, no número aleatorio ni reports map | Reports target_*/category; block revoca reveal; resultados separados. |
| I148 Reportes | Reportar usuario/mensaje público/privado | `M:src/components/safety/ReportWizard.tsx:1` | reportService soporta FK usuario/message/private_message; mapear IDs tipados | Reports target_*/category; block revoca reveal; resultados separados. |
| I149 Reportes | Reportar OPIN/comentario/foto/media/Esencia | `M:src/components/safety/ReportWizard.tsx:1` | Sin FK tipada en reports; no targetId genérico como reported_user_id | Reports target_*/category; block revoca reveal; resultados separados. |
| I150 Reportes | Reportar y bloquear | `M:src/components/safety/ReportWizard.tsx:1` | Dos resultados independientes; no confirmar ambos si sólo uno funciona | Reports target_*/category; block revoca reveal; resultados separados. |
| I151 Cuenta | Advertencia/consecuencias/consentir | `M:src/components/settings/DeleteAccountFlow.tsx:1` | Presentación reutilizable pero reglas de retención no certificadas | Baja sin backend deshabilitada; quitar simulación. |
| I152 Cuenta | Reautenticar contraseña | `M:src/components/settings/DeleteAccountFlow.tsx:1` | Magic acepta cualquier 8+ excepto error1234 | Baja sin backend deshabilitada; quitar simulación. |
| I153 Cuenta | Programar eliminación 30 días | `M:src/components/settings/DeleteAccountFlow.tsx:1` | Sólo fecha en estado React | Baja sin backend deshabilitada; quitar simulación. |
| I154 Cuenta | Cancelar eliminación | `M:src/components/settings/DeleteAccountFlow.tsx:1` | Sin API persistente | Baja sin backend deshabilitada; quitar simulación. |
| I155 Cuenta | Simular fin periodo/cuenta eliminada | `M:src/components/settings/DeleteAccountFlow.tsx:1` | Eliminar control demo; logout no borra ni anonimiza | Baja sin backend deshabilitada; quitar simulación. |
| I156 Media transversal | Elegir/validar imagen | `M:src/components/media/MediaUploader.tsx:1` | Magic image/* y texto HEIC, real acepta sólo JPEG/PNG/WebP | Media real, original+blur servidor, sin progreso ficticio. |
| I157 Media transversal | Comprimir/preview | `M:src/components/media/MediaUploader.tsx:1` | Número se limita sin compresión real; usar compressSupabaseImage | Media real, original+blur servidor, sin progreso ficticio. |
| I158 Media transversal | Upload/progreso/reintentar/cancelar/quitar | `M:src/components/media/MediaUploader.tsx:1` | Archivo real; SDK no ofrece progreso fino en fachada actual: usar indeterminado | Media real, original+blur servidor, sin progreso ficticio. |
| I159 Media transversal | Refrescar URL/error imagen | `M:src/components/media/MediaUploader.tsx:1` | Persistir bucket/path; refreshSignedMediaUrl y fallback; revocar objectURL | Media real, original+blur servidor, sin progreso ficticio. |
| I160 PWA | Mostrar/cerrar banner | `M:src/components/pwa/InstallPrompt.tsx:1` | Preferencia de sesión válida; no producto backend falso | PWA real sin FCM; accepted no instalada. |
| I161 PWA | Instalar Android | `M:src/components/pwa/InstallPrompt.tsx:1` | Usar deferredPrompt y userChoice; no éxito después de 1100ms | PWA real sin FCM; accepted no instalada. |
| I162 PWA | Guía iOS | `M:src/components/pwa/InstallPrompt.tsx:1` | Conservar instrucciones, detectar instalado real | PWA real sin FCM; accepted no instalada. |
| I163 Admin | Abrir moderación según rol | `M:src/pages/Admin.tsx:1` | Prop role no autoriza; actual sólo admin/administrator | Roles/RPC admin reales; no handlers demo. |
| I164 Admin | Reportes filtrar/seleccionar/marcar revisión | `M:src/pages/Admin.tsx:1` | getAllReports/updateReportStatus; estados nuevo/en-revision/resuelto mapeados | Roles/RPC admin reales; no handlers demo. |
| I165 Admin | Aplicar decisión/sanción/retirar contenido | `M:src/pages/Admin.tsx:1` | setReports no sanciona; orquestación backend atómica no demostrada | Roles/RPC admin reales; no handlers demo. |
| I166 Admin | Tickets listar/seleccionar/responder/cerrar | `M:src/pages/Admin.tsx:1` | ticketService.getAllTickets/getTicketMessages/sendTicketMessage/updateTicketStatus | Roles/RPC admin reales; no handlers demo. |
| I167 Admin | Adjuntos de tickets | `M:src/pages/Admin.tsx:1` | Sólo representación; no upload evidencia certificado | Roles/RPC admin reales; no handlers demo. |
| I168 Admin | Pausar sala/modo lento | `M:src/pages/Admin.tsx:1` | Sin API equivalente verificada: gap de ingeniería | Roles/RPC admin reales; no handlers demo. |
| I169 Admin | Enviar aviso general | `M:src/pages/Admin.tsx:1` | Usar admin_broadcast_system_notification; Magic sólo notifica usuario local | Roles/RPC admin reales; no handlers demo. |
| I170 Shell/sistema | Navegar cinco áreas desktop/móvil/menú cuenta | `M:src/components/layout/AppShell.tsx:1` | Ahora, OPIN, Chat, Personas, Perfil; ocultar bottomnav sólo en hilo | Router nuevo auth+onboarding/estados reales/galería dev-only. |
| I171 Shell/sistema | Back seguro/404/sección inválida | `M:src/components/layout/AppShell.tsx:1` | No redirigir destino arbitrario; conservar alias | Router nuevo auth+onboarding/estados reales/galería dev-only. |
| I172 Shell/sistema | Offline/reconectando/eliminación pendiente | `M:src/components/layout/AppShell.tsx:1` | network/deletionDate de props en Magic, usar estados reales soportados | Router nuevo auth+onboarding/estados reales/galería dev-only. |
| I173 Shell/sistema | Skeleton/error/vacío/reintento transversal | `M:src/components/layout/AppShell.tsx:1` | No exportar controles prototype ni retry timer | Router nuevo auth+onboarding/estados reales/galería dev-only. |
| I174 Shell/sistema | Abrir galería de sistema | `M:src/components/layout/AppShell.tsx:1` | Dev-only sin ruta productiva | Router nuevo auth+onboarding/estados reales/galería dev-only. |

</details>

Nuevas interacciones fuera de 174: foto obligatoria/processing/retry; reveal enviada/recibida/grant/revoke; block con retiro; foto nueva y versión; archivo y reclaim. Añadir IDs/aceptación propios;174 no las resuelve.

## 11. Existing CHAT2 engineering assets

Conservar contrato 1.0.0/101 callbacks/20 VM/19 adapters, Result, resources/bindings/bridges útiles. Histórico146 contratos+133 integración+16 runtime=295 PASS: URL sintética/red bloqueada/snapshots controlados. No repetido aquí ni prueba de navegador/remoto.

D01: readiness=!loading si loading booleano. INITIAL_SESSION(null) termina signed-out; cargar no crea identidad. Mantener regla/pruebas.

Grafo transitivo: adapters/chat2/index alcanza7 módulos/0 importadores Firebase; integration/chat2/index alcanza26/6(config, blockService, esenciasService, systemNotificationsService, userNotificationDispatchService, verificationService). SupabaseAuthProvider alcanza30/12 por AuthContext/servicios. No importarlos intactos. Firebase sin configurar en test no demuestra ausencia del SDK del bundle.

Supabase privados/OPIN tienen clausuras sin Firebase revisadas, pero fallos de contrato.23capabilities históricas no son true actuales: Baúl/favoritos/Esencias/verify ausentes en API; avatar bucket falta; reports mal shape; Auth local Firebase.76bloqueadas siguen hasta contrato, PWA2 parciales requiere evento real.

| Asset | Decisión | Condición |
| --- | --- | --- |
| Result | REUSE_AS_IS | Éxito explícito sin PII |
| catalog/models | ADAPT | Onboarding/photo/reveal/atribución; no guest miembro |
| ports | ADAPT | Versionar breaking changes |
| resources | ADAPT | Scope/late results/cleanup probado |
| realServices loader | REBUILD | Sin Firebase transitivo |
| host bindings | ADAPT | Getter sesión V2 y contrato real |
| authBridge | ADAPT | D01 sí; guest/mixto no |
| Theme/PWA | ADAPT | Una instancia/eventos/persistencia reales |
| 295 tests | REUSE pertinente | Nuevos grafo y runtime remoto, no debilitar |
| Docs callback/VM/handoff | REBASELINE | Matriz remota actual; versión mayor si rompe1.0.0 |

<details>
<summary>Archivos CHAT2 disponibles y hashes</summary>

| Archivo | SHA256 |
| --- | --- |
| CHAT2_A01_A19_IMPLEMENTATION_STATUS.md | ccf2e72e1a35fc533375c05e314d6b8f5e13ddabfc911d95fdd231128140f1f6 |
| CHAT2_BLOCKED_FUNCTIONS.md | 8744bc7de1b21ea94f90ef48427ca5e847e0f4ed2aebffda9dc68520c4a5cb8d |
| CHAT2_CAPABILITY_MATRIX.md | eb805a2c49e5cb97f020803be3a33fc680f5d0da2615cf71a5bd7fcc9fef9ca0 |
| CHAT2_D01_AUTH_READY_FIX_AND_RUNTIME_RECERTIFICATION.md | a65570e42829ea4c98deeb49853ffb9f97fa367c73ca0aa35e2fe7a14e46afe0 |
| CHAT2_FRONTEND_PORTS_REFERENCE.md | 8d63a86e49d57ef7aba786096ab856e4f43d85c9f1128452c19862f8641ff6f2 |
| CHAT2_HOST_BINDING_MATRIX.md | e14f5d2f7926fcf75c3a20b1c565ccb4af20430c1f085267bc007089a28901d9 |
| CHAT2_HOST_BINDING_REPORT.md | 05c7ed9c8c4340f375824665e7315e55e781d2bcb1fbdd360ad37f52e0fd8307 |
| CHAT2_HOST_COMPOSITION_REFERENCE.md | 71a0db4f7980a39c48386d2ee997bfe45d142e525ec8c35fc3dc59934e8b3c3a |
| CHAT2_INTEGRATION_LAYER_REPORT.md | b857513c4bfe4903ca4d7fe4d3f8a4022861eec7e7e7fc87638dfe2d97e8cdb2 |
| CHAT2_LOVABLE_BINDING_HANDOFF.md | a3b3bcaf3dcb2a76bbcdc5954d257d4b1a0321221d724859b7bf2a575007c059 |
| CHAT2_LOVABLE_CALLBACK_CONTRACT.md | 1436dc7027c5677dcc737ca8c2d445c13696afdbe7eff86163f798421afd675a |
| CHAT2_REAL_BINDING_CAPABILITY_MATRIX.md | 84f129491085bcb617380f06a74f600a7afb2ee034029489fc20e63a9adcf920 |
| CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERTIFICATION.md | e6a9b744e21579bee9f1e52d79b650e17390b5e14abbad635a9727add993f601 |
| CHAT2_VIEW_MODEL_REFERENCE.md | c0d249afdafaf4ebfbcb382ac099010d0dbd718c7e130a70c416312cff292890 |
| scripts/chat2-runtime-cert/providerProbe.mjs | 79e5efa86a717c4b220f5547567688b5b69a51da28f5610be1181e5574923462 |
| scripts/chat2-runtime-cert/runtimeHarness.mjs | 6cd234e0542e84ca25bbb527f235c86a40e067f2c5f0a379d2c22fc2e3acb18f |
| src/adapters/chat2/index.js | 438743308557eeb4e6ab9a77ac8d1b221671693a301e194f2e785311a92f8f8b |
| src/adapters/chat2/ports.js | 3c878ce3b298a71bd57928e7a22a0a6e9530979b90808aad18286ffed87069c8 |
| src/bridges/chat2/authBridge.js | 84080391fb842fd87e8d656c2f13c6ea971032ddcec7433598398ee85aa8db40 |
| src/bridges/chat2/pwaBridge.js | cc1d86218adf912e98d510f5f6669f53d935bc36a84cd1e266580729b551d1e4 |
| src/bridges/chat2/themeBridge.js | 478509cfebe0096de701b8119450a6de0dd6aab68411f4d320673395b35d51da |
| src/contracts/chat2/catalog.js | 96edb14e4202cbebb4bad4d0b63dddcac75144299df8335933d7f3a147c6551b |
| src/contracts/chat2/result.js | 592e665aeae4a2ad67ad5a34add2a440c27aac638ce0193229461d6a985aad6f |
| src/controllers/chat2/resources.js | 28e35272eefaf07f759ec01984b851cdbc766fcc84df8ba4b35b43a5e9cad713 |
| src/integration/chat2/createHostBindings.js | 28c311d9593cd6f9c1993c27726f2eaf0241736320efc256910ead43c9b15682 |
| src/integration/chat2/index.js | 0d5eec4b88788eae8ed084694435d9e1b688a1e0f89cb63625387a36eefe4c93 |
| src/integration/chat2/realServices.js | f59a122bb9631dc6cf03a4f3ea95bfd2de26fb0b7ef03813fdfbc22c8e2709ff |
| tests/chat2/contracts/architecture.test.js | 061a4030ca46339fe0bd3f36b7678de5ca32afdd5d3b93590efa875c6135fc63 |
| tests/chat2/contracts/fixtures.js | c8c97f6cf6e320f6bd5db2bee91121c72aeab23fd9b74c6cb1a698e300832be4 |
| tests/chat2/contracts/models.test.js | 2b32ab4e096177463e187fecb3728649e86872788cd2e647db11c36614aeab30 |
| tests/chat2/contracts/ports.test.js | 9e713edafc5ca52e3aef3bebae2a0382c9f2eec2ab06ca6411dc02c2406af398 |
| tests/chat2/contracts/resources.test.js | a0d3fa39e89eefe3e62e9d865e45adcf06f9d3881451250ea3df92a842d6b029 |
| tests/chat2/integration/architecture.test.js | c6ac224bd4055ff8a116d4b92ac04d8a95022911b21b2506cc88b639ee6dd9ff |
| tests/chat2/integration/authReady.test.js | 2cd76a4cecbab7b799658f0873feb4faf87ce9439b877b25571360d8353c30e1 |
| tests/chat2/integration/bindings.test.js | d0e36f48434a2a245ea8203c9df88ede07783e283b0dbdb7998d95e57007f7c0 |
| tests/chat2/integration/bridges.test.js | 93188acc33e878149989a3492f80829c5321d9513e25818ff739c23cdd4508d0 |
| tests/chat2/integration/fixtures.js | ad2747863027b9c26b8e9519f1cbeeaf01d327cc520cb33f22cadd68eb7b258d |
| tests/chat2/integration/lifecycle.test.js | 6aa65ad15163e98b13b2c39e446fb58e9c2444b5b8ee5b5bd42f5085b5f00d7e |
| tests/chat2/integration/realServices.test.js | 7cd250f715185a535fb6102a3071667c102270215b4d4134430f27d1685012df |
| tests/chat2/runtime/realGraph.test.mjs | 6178f92e8f642b091377783d9a472ee08bd3bd31036202c3c8ed0b7a3c21c003 |

</details>

## 12. V2 functional gap matrix

Firebase sí = código/estructura, no inventario remoto completo salvo OPIN. CHAT2 diseño no significa backend. Cada dominio habilitado exige contrato/aceptación.

| Dominio | V2 | Supabase | Firebase | CHAT2 | Decisión | Owner backend | Lovable | Backend tarea | Migración | Riesgo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Identity/auth | No anonymous | Auth4/profiles4/links2 | Sí, totalUNKNOWN | Forms/bridge | REBUILD/FIX | Backend Auth | Forms/provider | Mapping/reclaim/gate | Export correcto | Crítico |
| Perfil | Own/público miembro | profiles/private_settings | Sí | Diseño | FIX | Backend+Lovable | Editor seguro | Fields/allowlist/RLS | Elegibles | Alto |
| Foto obligatoria | photo_ready | media_objects0 sin gate | Opcional | No | EXTEND | Backend media | Upload/status/retry | Pipeline/gate | No public originals | Crítico |
| Blur | Derivado servidor | user-media sin pipeline | No equivalente | No | REBUILD | Backend media | Presentación | Recipe/version/cache | Foto elegible | Crítico |
| Reveal | Owner/viewer/version | No dominio certificado | No equivalente | No | EXTEND | Backend seguridad | Request/grant/revoke | Lookup/races/block | Sin grants implícitos | Crítico |
| OPIN | Actual+archivo | 7tablas0/RPC metrics | 265/470 | Mock | FIX/EXTEND | Migración | Feed/detail/archivo | body/status/ledger | Prioridad máxima | Crítico |
| Esencias | Efímero separado | No expuesta SQL021 | Sí | Rail | EXTEND | Backend | Rail/create | Schema/expiry/permisos | Sólo útil | Alto |
| Favoritos | Perfil privado dueño | saved_profiles no expuesta | Sí | Contrato condicional | EXTEND | Backend | Toggle/lista | Persist/block | IDs mapeados | Alto |
| Personas/interés | Visible+foto | profiles; Baúl no expuesto | Tarjetas/likes/match | Diseño | EXTEND | Backend producto | Filtros/interés | Persona=Baúl/paging | Relaciones útiles | Alto |
| Requests | Consentimiento | Tabla+send/respond | Sí | Mock | EXTEND | Backend privado | Ambos sentidos | Lista/cancel/expiry/races | Válidas | Crítico |
| Conversación | Membresía autorizada | conversations/members | Sí | Inbox/thread | FIX | Backend privado | Hilo/lista | RLS/consent/block | Retención | Crítico |
| Mensajes | Reply/media/dedup | messages/private_messages | Sí | Diseño | FIX | Backend chat | Send/retry/page | Actor/clientId/moderación | Útiles | Crítico |
| Receipts | Read/delivered reales | Tablas/RPC | Sí | Timers | FIX | Backend chat | Render receipt | Permisos/timestamps | No fabricar | Alto |
| Typing | Efímero autorizado | private_typing no expuesta | Parcial | Mock | EXTEND o diferir | Backend realtime | Sólo soportado | Canal/TTL/cleanup | No migrar | Medio |
| Presencia | Actual Supabase | room_presence/publicación | Sí | Fixture | EXTEND | Backend realtime | Online/count | Heartbeat/expiry/privacy | No legacy online | Alto |
| Blocks | Bilateral/cascada | blocks0 | Sí | Dialogs | EXTEND | Backend seguridad | Block/unblock | Chat/discovery/reveal | Seguridad vigente | Crítico |
| Reports | Targets/caso real | reports/moderation_actions | Sí | Wizard | FIX | Backend moderación | Form/estado | target_*/category/admin | Casos relevantes | Alto |
| Notificaciones | Inbox único | notifications/publicación | Sí | Campana/page | FIX | Backend notifs | Lista/mark/link | Mapper/delete/dedup | Pendientes útiles | Alto |
| Privacy/settings | Enforcement | preferences/private_settings | Sí | Mock | FIX/EXTEND | Backend privacy | Claves/grants | RLS real | Equivalentes | Alto |

No mínimos actuales: álbum/likes foto, follow persona, comentarios privados perfil, baja30d/sesiones/selfie, resumen semanal/AI libre/push nuevo/slowmode admin. Ausentes o deshabilitados hasta aprobación+contrato. No implementar toggle parecido como atajo.

## 13. Lovable vs backend responsibility matrix

Pedido actual amplía margen: nuevo frontend permite router/provider exclusivo/wrappers Supabase. No aplicar prohibición antigua de editar router/servicios V1 al proyecto aislado; seguridad sigue ingeniería.

| Área | Ingeniería | Lovable | Evidencia |
| --- | --- | --- | --- |
| Schema/RLS/grants/triggers | Diseña/reconcilia/certifica | No inventa/relaja | Versiones A/B/C/anon |
| Auth/identity | Canon/mapping/claims | Forms/provider contrato | Sin guest/anonymous/fallback |
| Router | Política/guards/URLs | Implementa nuevo aprobado | Refresh/deep link/gatefoto |
| Visual | Datos/callbacks | UI/responsive/a11y | Capturas/aceptación |
| Adapters/RPC/realtime | Firmas/permisos/idempotencia | Implementa tras contrato | Sin Firebase transitivo |
| Fotos | Pipeline/grants/revoke | Upload/render/request UI | Cno recibe original |
| Histórico | Export/ledger/import | Archivo/authorstate | Sin browser import/fixtures |
| Tema/PWA | Scope/SW | Provider/eventos | Sin FCM/timer instalada |
| Admin | Permisos/operaciones | UI autorizada | RLS manda |
| Deploy/domain | Proceso posterior | No publicar por borrador | Beta/checklist/decisión |

Vistas VM/callbacks sin SDK/tablas; adapter aprobado sí conoce RPC/table, frontera de ingeniería. Secretos sólo servidor. Public key no es autorización; service_role jamás browser/VITE/prompt.

## 14. V2 target architecture

```mermaid
flowchart TD
 UI[Frontend V2 Magic] --> G[Supabase session + onboarding]
 G --> V[Vistas VM y callbacks]
 V --> P[Contratos Result resources por actor]
 P --> A[Adapters sólo Supabase]
 A --> AU[Supabase Auth]
 A --> DB[Tablas canónicas RPC RLS]
 A --> RT[Realtime autorizado]
 A --> E[Foto y autorización servidor]
 E --> ST[Storage privado original y derivado]
 F[Firebase V1 temporal] --> EX[Extractor servidor + ledger]
 EX --> DB
```

Única flecha Firebase extracción temporal, no click normal V2. Una sesión/host/store por scope y lifecycle presencia; cleanup logout/cambio actor/resultados tardíos; retry conserva clientId. JWT no prueba foto, readiness no crea permisos y capability no reemplaza RLS.

Live/import usan mismas tablas, no v2_users/profiles/opin/messages. Ledger/grants/processing son extensiones justificadas tras catálogo. No importar App/ChatPage legacy ni SessionProvider Magic como raíz. Primer producto útil: auth+foto/blur/reveal+perfil, OPIN actual/histórico, discovery y solicitud→chat→notificación. Opcionales sólo con contrato.

## 15. Parallel V1/V2 migration strategy

| Fase | Trabajo | Salida/retorno |
| --- | --- | --- |
| 1 Architecture freeze | Catálogo completo, MVP, atribución, foto/reveal y permisos | Contratos aprobados; no integrar contra schema inventado |
| 2 Nuevo frontend | Aislado de V1, Magic y adapters aprobados | Sin Firebase, guards auth+foto; no cambiar V1 |
| 3 Histórico | Export base/ledger/dry run/import autorizado/reconciliación | Cada registro contado; cuerpo/autor/FK/estado/hash verificables |
| 4 Beta privada | Host controlado no indexable, Supabase real | A/B/C/anon, chat real, receipts, foto/reveal y abuso/carga |
| 5 Corte dominio | Freeze acotado V1, delta, URLs/SW/callbacks/deployment | Smoke checks/métricas/retorno compatibles; detener writers legacy |
| 6 Retiro | Export final, consumidores, retención, apagado escalonado | Sin runtime Firebase; ventana retorno cerrada y recuperación probada |

No se creó un nuevo proyecto/carpeta de frontend en esta auditoría. Directorio/deployment aislados son una propuesta para tarea posterior, no algo ya entregado.

Durante beta ambos sistemas pueden generar datos nuevos: definir autoridad y corte por dominio, no dual write permanente. V2 escribe Supabase; V1 sus dominios legacy hasta freeze. Import sólo actualiza registros de procedencia que controla, sin pisar ediciones V2. Bloqueos/sanciones requieren frescura antes de admitir usuarios beta.

GET Firestore paginado no es snapshot transaccional entre colecciones. Migración real necesita export/corte consistente, watermark/updateTime/delta y conciliación de borrados. Identificar writers de clientes antiguos/Functions/schedules y cerrarlos al corte; cambiar DNS no los detiene.

Volver a deployment V1 no revierte schema ni sincroniza los mensajes nuevos Supabase a Firebase. Retorno debe preservar esas escrituras; ante incidente puede convenir mantenimiento/read-only en vez de V1 desactualizada. Expand-contract y restore ensayado. No rollback/reapply Step2 como retorno frontend.

## 16. SEO/domain cutover

Dominio canónico en archivos https://chactivo.com; vercel.json tiene www→apex y alias permanentes más SPA rewrites. También firebase.json: no se deduce proveedor/DNS efectivo sólo de archivos. No se inspeccionaron panel/DNS/URLs productivas ni Search Console. Antes del corte, inventario HTTP y autoridad de deployment.

robots.txt permite landings internacionales, /opin y /chat/principal para descubrir noindex dinámico; excluye privadas/admin/pausadas. sitemap-index.xml apunta sólo sitemap.xml; sitemap-gay.xml y sitemap-hetero.xml existen pero no se suman como si el índice los publicara. Canonicals/metadatos de landings no prueban indexación actual.

**Decisión explícita para Daniel:** público sólo auth/legal implica cerrar o cambiar landings de marketing y posible pérdida de tráfico SEO. Misma marca/dominio no conserva indexación de contenido detrás de login. Este informe respeta cierre; conservar landings indexables requiere excepción expresa del owner. No abrir OPIN/perfiles para salvar SEO.

301 sólo hacia equivalente permanente pertinente; no redirigir todo a login/home como solución SEO. Google advierte soft404 por destinos irrelevantes. Privados conservan deep link y retorno autenticado; retirados404/410 o equivalente apropiado. Sitemaps sin perfiles/UUID privados. [Migraciones de URLs Google](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).

| Origen V1 | Destino recomendado | Regla |
| --- | --- | --- |
| /auth | /entrar o /crear-cuenta | Alias y retorno local allowlist |
| /home /inicio /lobby | /ahora | Auth+onboarding, sin datos antes |
| /profile | /perfil | Actor desde sesión |
| /profile/:userId | /u/:personId | Mapping real; histórico no obliga perfil fake |
| /opin | /opin y detalle UUID mapeado | Reservar new; autenticado |
| /chat/principal + alias | /chat/salas/:roomId | Catálogo permitido; no abrir seeds |
| Privados/window/notifs | /chat/privados/:conversationId | Sólo miembros; legacyID no cast UUID |
| /reset-password | /restablecer alias seguro | Recovery session/callback allowlist beta y producción |
| Landings SEO internacionales | Excepción owner pendiente; default cierre público | No prometer continuidad automática |
| /sistema | No producción | Galería sólo desarrollo |

SW/PWA: inventariar registros/scopes/cache/FCM V1 y estrategia versionada de retiro para que no sirva JS viejo ni cache originales. No cache Auth/privados/originales; probar offline, sesión expirada y cambio usuario. No borrar localStorage indiscriminadamente. Manifest/iconos marca revisados y beforeinstallprompt/appinstalled reales; accepted no instalada.

Beta privada/noindex y callbacks propios, sin contenido duplicado indexable. Antes del corte: TLS/headers/deep-link refresh, canonicals, consent/analytics, favicon/manifest/share cards sin metadata privada. Ningún cambio DNS/hosting realizado.

## 17. Firebase retirement plan

No apagar Firebase antes de rescatar OPIN y evaluar seguridad/retención. Export correcto Auth/perfiles/blocks/reportes/sanciones/contenido/media, con hashes y protección. Chats/tarjetas/favoritos/notificaciones necesitan decisión por dominio, no copia universal ni descarte por desconocimiento.

1. Inventario remoto completo y export recuperable de proyecto correcto, objetos referenciados y ownership. Usuarios Auth distintos de docs users.
2. Mapping/atribución/ledger y conciliación por fila, incluidas cuarentenas; cero descartes silenciosos.
3. Bundle/red V2 sin SDK/imports/config Firebase ni tráfico normal a Firestore/identitytoolkit/securetoken/FirebaseStorage/FCM/CloudFunctions legacy. rg sin resultados no basta.
4. Cerrar writers V1/clientes/cron/Functions, delta final y retorno acotado. V1 deja ruta normal de producto.
5. Retirar token registration/FCM/SW legacy y credenciales temporales al terminar uso.
6. Apagado escalonado según retención/retorno, supervisar consumidores y costes. No borrar datos por existir V2.

Prioridad de migración: OPIN auténtico elegible con comentarios/fechas/estados/autoría atribuida/media referenciada; identidad para reclaim; bloqueos/sanciones/reportes vigentes para no perder seguridad. Chats históricos según retención aprobada. No migrar presencia efímera como online.

Código abandonable: providers/selectors mixtos/guest, servicios Firestore, UI V1 reemplazada, depuradores/backups, stores/seeds Magic y simuladores. Sus invariantes útiles de antispam/retención/dedup/consentimiento/privilegio sí se reconstruyen y prueban.

## 18. Risks and blockers

| ID | Nivel | Riesgo | Cierre | Owner |
| --- | --- | --- | --- | --- |
| V2-R01 | P0 | Catálogo SQL parcial | Captura30 tablas+schemas privados+FK/CHECK/index/policies/triggers/ACL/storage | Backend; no duplicar por OpenAPI incompleta |
| V2-R02 | P0 | Firebase users/Auth/resto UNKNOWN | Export producción correcto con procedencia, no credencial QA | Migración |
| V2-R03 | P0 | OPIN mapping insuficiente | Atribución/reclaim/ledger/18 comments/8 seeds/expirados | Backend migración+owner |
| V2-R04 | P0 | Recursión RLS/mínimo privilegio | Proceso hotfix propio y verificación; A/B/C/anon | CH-01; no ejecutar aquí |
| V2-R05 | P0 | Original filtrado por avatar/snapshot | Pipeline privado+derivado y todas proyecciones/cache | Backend media+frontend |
| V2-R06 | P0 | Privado antes de aceptar | RPC y writes directos/races accept/block/cancel | Backend privado |
| V2-R07 | P0 | Contracts cliente/schema incompatibles | Perfiles/preferences/OPIN/comments/reports/follows/rooms | Backend y nuevos wrappers |
| V2-R08 | P0 | Gatefoto sólo React/anonymous aceptado | Gate servidor y exclusión anonymous | Backend Auth |
| V2-R09 | P0 | SignedURL sigue tras revoke | Proxy lookup o TTL explícito aprobado | Backend seguridad/owner |
| V2-R10 | P1 | Imports Firebase en kit/provider | Nuevo grafo y CI bundle/network | Ingeniería V2 |
| V2-R11 | P1 | Capabilities sobre objetos ausentes | Rebaseline Baúl/favoritos/Esencias/typing/admin/verify | Backend/producto |
| V2-R12 | P1 | SEO vs cierre landings | Excepción expresa o aceptar pérdida indexable | Daniel |
| V2-R13 | P1 | Retorno después de writes V2 | Plan compatible preservando escrituras | Operación |
| V2-R14 | P1 | Blur no prueba anonimato/autenticidad | Calibración representativa y promesa honesta | Producto/media |
| V2-R15 | P1 | Baseline móvil/corte inconsistente | Hashes/capturas/delta/freeze/reconcile | Migración/operación |

B01–B12 previos se reinterpretan por objeto. B04 ya tiene decisión producto (V2 privada sin guest), falta implementación. B01 Step2 aplicado pero seguridad pendiente; B02 OPIN yB03consentimiento abiertos. Registro/recovery B05/B09 necesitan contrato; B06requests/B07social/B08privacy-baja/B10reports-media/B11roles-verify/B12tema se recalifican con remoto y scope. No conservar promesas opcionales automáticamente.

## 19. Recommended execution order

1. Daniel ratifica alcance MVP, excepción SEO si la desea y promesa real blur/revoke. No volver por defecto a copiar V1 con nueva piel.
2. Obtener catálogo completo Supabase y export Firebase correcto sólo lectura; snapshot/redacción/procedencia. Aclarar FKs users/profiles/Auth y Storage/config real.
3. CH-01 cierra recursión/grants por proceso propio; no reapply Step2. Certificar consentimiento y auth-only backend, contrastando uso de V1 antes de cambiar policies compartidas.
4. Congelar campos/semánticas identity/profiles/private_settings/preferences/OPIN/comments/reports y atribución/ledger. No decidir tablas desde UI.
5. En tarea posterior implementar pipeline foto privado/gate/receta/grants/revoke y probar API directa.
6. Preparar frontend aislado Supabase-only; trasladar núcleo CHAT2 puro y reconstruir provider/loader, versión/capabilities. V1 intacta.
7. Entregar contratos+ZIP a Lovable: Auth→foto→shell/perfil→OPIN→Personas→requests/chat→notifs→ajustes soportados. Diseño puede prepararse antes, éxito funcional no.
8. Import histórico controlado/dry run/cuarentena/reconcile; UI e import comparten contrato. Claim sólo dueño probado.
9. Beta privada A/B/C/anon reales; red/storage/RLS/receipts/retry/reveal/scope/móvil/abuso.
10. Cutover/delta/SW/SEO/callbacks/retorno por encargo posterior; Firebase se retira tras verificación/retención.

Después de contratos, UI y backend pueden avanzar por vertical en paralelo. Es recomendación de organización, no trabajo delegado/ejecutado aquí. Frontend no inventa endpoint faltante.

## 20. Exact readiness checklist before sending to Lovable

Puede compartirse este informe para contexto; la entrega funcional completa necesita cerrar requisitos de sus flujos habilitados. Checklist no es autorización de ejecución.

| Estado | Ítem | Criterio |
| --- | --- | --- |
| HECHO | Dirección | V2 limpia, Supabase only, misma marca, auth/foto obligatorios |
| HECHO | Fuente visual | ZIP133/hash y mapa174 |
| HECHO | Lectura OPIN | 265/470,4 exports,8 seeds/18 huérfanos/241 expirados |
| PARCIAL | Backend inventory | 30 tablas/9 RPC OpenAPI; falta SQL completo/storage policies |
| PENDIENTE | Firebase visibility | Auth/users/otras colecciones/media/Functions producción |
| PENDIENTE | Identity | No anonymous; prueba claim/link/conflictos/atribución histórica |
| PENDIENTE | Field contracts | Profiles/policy/preferences/body/visible/reports targets/follows/rooms |
| PENDIENTE | RLS | Hotfix proceso propio, mínimo privilegio, auth-only, consentimiento A/B/C/anon |
| PENDIENTE | Foto/onboarding | Storage privado/pipeline/versiones/gate servidor |
| PARCIAL | Blur calibration | 48variantes8 fixtures/candidato22; muestra y Edge finales pendientes |
| PENDIENTE | Reveal | Grant/revoke/block/version/races, entrega/cache/TTL documentados |
| PENDIENTE | Histórico | 264 posts mapping/470 comments attribution,7 parents, ledger/idempotencia/seed policy |
| PARCIAL | CHAT2 | 295históricos útiles; falta capabilities/grafo puro/contrato V2 |
| PENDIENTE | Interfaces | Firmas/codes/paging/events/capabilities versionados por vertical |
| PENDIENTE | No mocks productivos | Sin people/posts/messages/online sembrados; gallery dev-only |
| PENDIENTE | Alcance/responsables | Backend previo y wrappers Lovable permitidos; opcionales fuera |
| PENDIENTE | Aceptación | Persistencia/RLS/Storage/red/móvil/a11y con usuarios reales |
| PENDIENTE | Operación | Beta/delta/SW/URLs/callbacks/retorno/retiro y credenciales fuera prompt |
| PENDIENTE | Siguiente tarea | Resolver gates/revisar borrador; no se envió a Lovable |

### Procedencia e integridad

Evidencia nueva: GET19:29Z, AST y calibración local. Suites295/45postverify/26hotfix son heredadas y atribuidas a sus informes, no reejecutadas. Sin tests de producto/build ni sesión fake para probar permisos. Imágenes sintéticas sólo temporal/hoja embebida; no assets producto.

Sólo este MD como entrega repo, auxiliares en temporal. Sin cambios de código/SQL/config/deps, backend/DNS/proyecto/hosting; sin hotfix/migración/login/upload real/commit/push/deploy/envío a Lovable.

| Fuente | SHA256 leído |
| --- | --- |
| CH01_A5_2_WINDOW_A_FINAL_CLOSURE_REPORT.md | 5321a9b99dfcce7a12cad41f92c1e1b84b63de6c22209ae9b4b217d54553ffd0 |
| CH01_B01_FINAL_END_TO_END_CERTIFICATION_REPORT.md | f03f5b5938896cb300fd8f4cc705f835f9996a17820823a79ada85df8b7b91ca |
| CH01_B01_RLS_RECURSION_HOTFIX_PREP_REPORT.md | 8ae185ca66a57598bdd29b62936ce6243e110c42e5526f2cd6beecc34b8f72bf |
| CH01_B01_RLS_HOTFIX_EXECUTION_BLOCKED.md | a016436647adf66a5f9c678d4e64e945eb6fe10549a7f9b8aebebdd0021cacb0 |
| _post_close2.json | 60e4e5e3e3764357c113386d0339009d2524257ea64f5da80359e5361aef6512 |
| CHAT2_D01_AUTH_READY_FIX_AND_RUNTIME_RECERTIFICATION.md | a65570e42829ea4c98deeb49853ffb9f97fa367c73ca0aa35e2fe7a14e46afe0 |
| CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERTIFICATION.md | e6a9b744e21579bee9f1e52d79b650e17390b5e14abbad635a9727add993f601 |
| CHAT2_LOVABLE_CALLBACK_CONTRACT.md | 1436dc7027c5677dcc737ca8c2d445c13696afdbe7eff86163f798421afd675a |
| CHAT2_LOVABLE_BINDING_HANDOFF.md | a3b3bcaf3dcb2a76bbcdc5954d257d4b1a0321221d724859b7bf2a575007c059 |
| CHAT2_VIEW_MODEL_REFERENCE.md | c0d249afdafaf4ebfbcb382ac099010d0dbd718c7e130a70c416312cff292890 |
| C:\Users\Lenovo\Downloads\be1118dd-77c1-4bbd-8240-4543aa5a6bc2.zip | a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730 |
| C:\Users\Lenovo\.codex\attachments\edfaed56-64de-42b0-b6b8-64842c6e7caa\Texto pegado.txt | d7b80f25f58064872e94fe5482bb885bd2c219b77dced115cb4bbe8302093c8f |

| Captura auxiliar temporal (datos privados no copiados aquí) | SHA256 |
| --- | --- |
| static.json | 1dcee731f71f8582f1f8d1ab2d97d5d31c2f612b3895094ece2af070d6d2fedf |
| remote.json | d3c9c134cad0b5f40d111f386e489aa1560c427cba0fe5cee271a0fa2617d8fe |
| openapi.json | e32bca569d7ae8e715e6eddde3fec9c7d836557e3249e8222a3d80851f31923b |
| firestore_opin_posts.json | f8539705b34edad352b26604845d5cddc54c1c0bb33feb01434a65b23154f72c |
| firestore_opin_comments.json | ffdf78074f88e1abf0997b5b80d27a4e6bd276b784f372534b9ca1f7e7b51949 |
| opin-summary.json | c79c88b59d6af8da8ba892964e45fd82e4fb7e8cffc6d0b9bdc94a4c00258a35 |
| crosscheck.json | 7fa9379a99aa2c184fc9d08f18912b54e6d4918264a9f14a3d6ee2940c25db77 |
| blur.json | 5d1a9fbb90eb0a65dd0de5dda4275b8c92d9e57a89ac5db69f26878953132109 |
| blur-calibration.png | 780a123c2eef065b1d38054ee0fde8415005ab4820980a7f474ebe7f7276bc9a |

Baseline previa 2026-10-20T19:27:03.694722+00:00: 614 archivos. Al generar: 0 cambios de hash y 0 ausentes. No se intervino/restauró trabajo concurrente.

## 21. Draft Lovable handoff specification

**BORRADOR AUTOCONTENIDO — NO ENVIADO.** No listo para implementación funcional completa hasta contratos/backend. Sin credenciales, no autoriza ejecutar SQL/deploy/import.

### Producto y fuente visual

Construye CHACTIVO V2 como frontend nuevo limpio con ZIP be1118dd-77c1-4bbd-8240-4543aa5a6bc2.zip, SHA256 a 7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730. Misma marca Chactivo/dominio chactivo.com y cinco áreas Ahora/OPIN/Chat/Personas/Perfil. V1 paralelo temporal, no dependencia V2. No importar App/providers mixtos/config Firebase/servicios Firestore de V1.

Supabase canónico uvggszuvxdrdbaaedqyr; sólo Auth/Database/Storage/Realtime Supabase durante uso normal. No runtime/fallback Firebase ni dual write permanente. Migración servidor separada.

### Rutas y gates

Públicas /entrar, /crear-cuenta, /recuperar, /restablecer, /legal/:slug con textos aprobados. / entrada/login o /ahora según sesión/onboarding. No landing pública adicional sin excepción expresa. Sin guest ni Auth anonymous como miembro.

Privadas con onboarding completo: /ahora, /opin, /opin/new reservada, /opin/:postId, /chat/salas, /chat/salas/:roomId, /chat/privados, /chat/privados/:conversationId, /chat/solicitudes, /personas, /u/:personId, /perfil, /notificaciones y ajustes soportados. /u/me desde sesión, no SQL literal me. /onboarding/foto sólo cuenta autenticada incompleta hasta photo_ready servidor. /admin permiso servidor, no prop moderator. Galería dev-only; URL no confirma eliminación.

Hydrating distinto signed-out; INITIAL_SESSION(null) finaliza carga, no crea identidad. Gates en refresh/deep links y queries/writes; JWT no prueba onboarding/edad/foto. Return path interno allowlist. Conciliar /reset-password con /restablecer y callback beta/producción. UID legacy se mapea, no cast a UUID ni Auth ficticio.

### Foto obligatoria, blur y reveal

Sin skip ni avatar vacío de cumplimiento. Estados pending_upload/processing/ready/failed desde servidor; preview/upload parcial no complete. Backend valida bytes/MIME/píxeles/orientación/EXIF/ownership/rate; cliente sólo UX.

Owner puede ver original autorizado. Terceros sólo reciben derivado blurred privado autorizado: no original para CSS blur, preload/srcset ni filtración por snapshot OPIN/chat/notif. Servidor genera blur; no confiar en supuesto blur cliente. Receta final ingeniería, candidato provisional sigma 22 sobre 256 px, no CSS ni parámetro portable sin comparar.

Request/pending/granted/revoked/blocked según servidor, por viewer+versión. Match/chat/phone-share no conceden foto. Sin puerto, control ausente/deshabilitado. Original privado; ID media durable, no signedURL persistida. Preferir bytes autenticados con lookup cada petición/no-store; si TTL firmado, documentar ventana revoke y no prometer inmediata. Limpiar blobs/VM/cache al revoke/logout/switch.

No se retiran screenshots ya descargadas ni se garantiza anonimato por blur. Foto aceptada no verifica selfie/liveness/ID/humanidad; sin proveedor pago ahora.

### Contratos, assets y objetos

Reusar Result {ok:true,data}/{ok:false,code,message}, resources idle/loading/populated/empty/error, scope/late-result protection y D01 readiness=!loading. Contrato histórico1.0.0/101 callbacks/20 VM/19 adapters y 295 PASS aislados requieren versión V2/capabilities revalidadas; export existente no habilita operación.

Ingeniería entregará firmas/codes/paging/events/capabilities para auth/recovery/onboarding; perfil seguro; photo upload/status/presentation/reveal; OPIN CRUD/status/comments/like/reaction/save/follow_post; discovery/interés/favorito; salas/presencia/messages; requests/privados/receipts; blocks/reports/notifs/preferences. No afirmar que ya están completos.

photo.requestReveal/grantReveal/revokeReveal/getPresentation/authorizeOriginal y profile.completeOnboarding son intenciones propuestas NO RPC desplegadas. No inventar endpoint/campo hasta firma aprobada.

Vistas sólo VM/callbacks, sin SDK/tablas. Puedes implementar wrappers/adapters cliente Supabase/RPC/upload/realtime DESPUÉS de contratos. Backend decide schema/RLS/identity/functions/storage/reveal. No service_role/admin Firebase/signing keys/SQL privilegiado en browser/VITE/prompt.

Respetar tablas canónicas: profiles/profile_private_settings/user_preferences, auth_identity_links/user_migration_map, rooms/messages/message_reactions/message_receipts/room_presence, conversations/conversation_members/private_messages/private_message_receipts/private_requests, notifications/blocks/reports/moderation_actions/audit_events/media_objects, opin_posts/opin_comments/opin_likes/opin_reactions/opin_follows/opin_saves/opin_actions. No gemelas v2_*. Ledger/grants/processing backend tras catálogo.

9 RPC expuestas: get_or_create_direct_conversation, is_conversation_member, mark_private_conversation_read, mark_private_message_receipts, record_opin_profile_click, record_opin_view, respond_private_request, send_private_message, send_private_request. No conectar sólo por existir: recursión y consentimiento bloquean; exigir contrato corregido/pruebas.

Wrappers viejos incompatibles: profiles no age/email/policy esperados; preferences columnas no JSON; comments body/visible sin content/deleted_at; reports target_*/category y OPIN targets; follows post_id no persona; rooms sin min_age/is_public. Storage sólo user-media privado observado; avatar público viejo incompatible. Baúl/favoritos/Esencias/typing no certificados API: no suplir con state/queries inventadas.

### OPIN y actividad

Histórico real importado por ingeniería, nunca seed para llenar feed. Captura265posts470 comments, destino0/0, mapping1 post,8 seeds,18 comments huérfanos,241 expirados. Corte, no dataset listo/cuota. Sin Firestore runtime ni browser import.

Conservar texto/autor atribuido/fechas/rawStatus. Archivo separado de vigente, no reabrir expirados/retirados. Histórico no reclamado con estado aprobado, sin perfil/Auth/online fake. Fuente comment.comment→body. Avatars siempre seguros.

Like/emoji/interés Baúl/favorito persona/follow post/follow persona/save son distintos; Esencias otro dominio. No álbum/likes foto/comments privados/follow persona sin backend. Presencia Supabase actual, no actividad histórica online ni métricas falsas.

Chat clientId estable retry/dedup, receipt servidor, paging/reply/cleanup. Privado sólo aceptación garantizada servidor; match no concede conversación/reveal. Sin autorrespuestas/typing/delivered/read por timer o upload progress fabricado.

### Diseño, móviles y accesibilidad

Adaptar18 páginas/60 componentes Magic, Inter/brand#1762F0/navy#18202F/accent#FF2D95 light/dark. Nuevo toolchain fijado, no instalar sobre V1. Una sesión/Auth/Theme/private/notifs/presencia por app.

360/390/768/1024/1440 px, safe-area/teclado/zoom200%/landscape/reduced-motion/lector pantalla. Hilo con volver/composer visible, bottomnav sin tapar CTA. Dialog focus trap/inert/Escape/retorno/scroll. Errores/forbidden/notfound no se ocultan como vacío.

PWA beforeinstallprompt/userChoice/appinstalled reales, accepted no instalada; sin Firebase SW/FCM ni caché originales/privados. Tema una fuente persistente probada; red no prop prototipo.

### Mocks y límites

No Session/Social/PrototypeProvider, stores useChatStore/useOpinStore/useRelations/useInboxStore/useSafetyStore, fixtures people/opins/rooms/inbox/profile/admin, simulateRequest/usePageData/useMediaUpload simulados en producción. Retratos sintéticos sólo pruebas aisladas. Local draft/modal/selection/pending válido, nunca autoridad de negocio.

False/undefined/{error} no Guardado/Enviado. Report/block y upload/confirmar foto son resultados independientes; error conserva draft/retry; success sólo confirmación real.

No baja30d/sessions/selfie/AI libre/resumen semanal/push nuevo/slowmode/sanción demo sin backend. No relajar RLS, reintroducir Firebase, fabricar actividad o duplicar schema para ocultar fallos. No SQL/import/hotfix/deploy/DNS por este borrador.

### Aceptación

1. Signed-out/anonymous sin lecturas/acciones principales; incompleto sólo onboarding/legal/recovery/logout. API directa denegada.
2. Auth/registro/recovery reales; no falso envío/confirmación; INITIAL_SESSION(null) signed-out funcional.
3. Upload servidor/processing/retry; sin foto+derivado ready no complete; EXIF/píxeles/ownership seguros.
4. A (dueño)/B (con permiso)/C (sin permiso) permiso/anon: requests/grant/revoke/block/version/races/idempotencia; C no recibe original DOM/network/Storage; TTL o proxy cumple promesa.
5. Import OPIN reconciliado cuerpo/autor/fechas/status/comments/métricas; seeds/huérfanos tratados, cero duplicados/presencia fabricada.
6. Chat A→B/C denegado; antes de aceptar sin create/send; un INSERT y burbuja por clientId; receipts reales.
7. Campana+página+hilo comparten store/canal actor; mark/delete persistente si contrato; deep link autorizado; switch/logout limpia recursos/resultados tardíos.
8. Perfil allowlist sin role/premium/verified; privacidad efectiva; report target_*/category/caso servidor; éxito parcial honesto.
9. Bundle/red Supabase only incluso transitivos/offline/error; sin fixtures/SDK Firebase/FCM/service_role; fallo cerrado.
10. Capturas light/dark/móvil y evidencia persistencia/permisos por vertical; conservar tests pertinentes y añadir V2, no producción PASS por 295aislados.

Entrega revisable por vertical con contratos/capabilities/validación. Ingeniería certifica backend/import/security y Daniel decide beta/cutover después. No declarar listas las dependencias pendientes.

### Mensaje de continuidad para Daniel y el siguiente agente

Daniel: entendí que reemplazamos V1 por V2 limpia Magic, rescatando datos y Supabase útil, sin Firebase runtime. Login/foto obligatorios, blur default, reveal owner y sin falsa verificación identidad. OPIN se protege sin inventar presencia. Step2 aplicado; B01 y contratos pendientes. Macrocontexto anterior no gobierna esta dirección.

Siguiente agente: primero reporta a Daniel tu comprensión; fuentes leídas/fechas; aplicado vs preparado/pendiente; qué reutilizas/abandonas; cantidades OPIN/mapping y límites; foto/reveal y división Lovable/backend; siguiente tarea concreta compatible con gates. Lista UNKNOWN. No afirmes contexto completo si no leíste fuentes o faltan capturas. No indiques reapply Step2/Firebase runtime/backend inventado para acelerar.

Este informe permite formular próximo encargo, no recupera conversaciones no aportadas ni convierte desconocidos en hechos. Implementación necesita alcance y contratos propios.
