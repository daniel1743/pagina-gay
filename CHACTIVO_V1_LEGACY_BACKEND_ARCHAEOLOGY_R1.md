# CHACTIVO — Arqueología del backend V1 (DESIGN ONLY)

**Gate:** `CHACTIVO_V1_LEGACY_BACKEND_ARCHAEOLOGY_R1`
**Fecha:** 2026-10-27
**Modo:** sólo lectura. No se ejecutó SQL, no se tocó Firebase, Supabase, QA
(`lbabocnkvdxjuddbaarn`), Production (`uvggszuvxdrdbaaedqyr`), ni `src/contracts/**`.
**No duplica** la auditoría funcional de Agent 3: esto es inventario de
*infraestructura heredada*, no de producto olvidado.

---

## 0. Método

Se recorrió el repositorio en cuatro capas, de fuera hacia dentro:

1. configuración de despliegue (`firebase.json`, `.firebaserc`, `supabase/`);
2. reglas y funciones (`firestore.rules`, `storage.rules`, `functions/index.js`);
3. esquema SQL heredado (`supabase/migrations/001…040`);
4. cliente heredado (`src/**` con import de Firebase) y el conmutador de backend.

Cada hallazgo se contrastó contra el estado V2 (`v2-integration/approved` + R4)
para decidir si está reemplazado, pendiente o fuera de alcance.

### Superficie medida

| Capa | Artefacto | Magnitud |
|---|---|---|
| Firebase | `firestore.rules` | 1.421 líneas · 52 rutas de colección |
| Firebase | `functions/index.js` | 3.381 líneas · **15 exports** |
| Firebase | `storage.rules` | 79 líneas · 4 rutas de bucket |
| Firebase | `firestore.indexes.json` | 167 líneas |
| Firebase | hosting | `dist`, rewrites a `index.html`, 27 redirects |
| Supabase V1 | `supabase/migrations/` | **39 migraciones** · 59 `create table` (58 tablas únicas) · 63 funciones únicas |
| Supabase V1 | triggers | 29 disparadores |
| Supabase V1 | Storage | 4 buckets (`avatars`, `card-media`, `chat-public`, `chat-private`) |
| V1 Edge | `supabase/functions/ai-moderate` | 1 función + `rate_limit.sql` (borrador, no aplicado) |
| Cliente V1 | `src/**` | **53 archivos** importan `firebase/*` |

---

## 1. Mapa de proyectos: hay tres identidades y no coinciden

| Identidad | Dónde se declara | Qué es |
|---|---|---|
| `chat-gay-3016f` | `.firebaserc` (`projects.default`) | destino de `firebase deploy` |
| `qa-gay-page` | `qa-gay-page-firebase-adminsdk.json` | proyecto del service account en disco |
| `uvggszuvxdrdbaaedqyr` | migración 040 | Supabase de Producción |
| `lbabocnkvdxjuddbaarn` | R4 | Supabase de QA |

> **Hallazgo A0 — `UNKNOWN_LEGACY_DEPENDENCY`.** El proyecto de Firebase que se
> despliega y el proyecto del service account **no son el mismo**. Ningún archivo
> propio referencia la clave: el único consumidor teórico sería
> `firebase-admin`, y `functions/` no la carga (usa `initializeApp()` implícito,
> `functions/index.js:16`). La clave existe pero no tiene consumidor identificado.

---

## 2. El conmutador: V1 sigue siendo el backend por defecto

`docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md` es la fuente de verdad, y
`.env.example:22–58` la reproduce:

```
SOLO DOS variables gobiernan el backend:
  VITE_AUTH_PROVIDER   = firebase | supabase
  VITE_ENABLE_SUPABASE = true | false

Default si VITE_AUTH_PROVIDER falta: firebase.
```

Y explícitamente:

```
⚠️ DEPRECATED — NO LEÍDAS POR EL CÓDIGO (0 consumidores en src/).
VITE_USE_SUPABASE_AUTH / VITE_USE_SUPABASE_CHAT / VITE_USE_SUPABASE_OPIN
VITE_SUPABASE_AUTH_BRIDGE_ENABLED / VITE_DATA_BACKEND / …
```

> **Hallazgo A1 — `MIGRATION_RELEVANT`.** El backend heredado **no es dead code**:
> es el valor por defecto de identidad. Cualquier razonamiento sobre «lo que está
> en producción» sin verificar `VITE_AUTH_PROVIDER` en Vercel parte de un supuesto
> no comprobado. Las variables de «modo Supabase» que circulan en notas antiguas
> **no las lee nadie**: usarlas para razonar produce conclusiones falsas.

---

## 3. Capa Firebase

### 3.1 Firestore — 52 rutas, 15 lecturas públicas

Colecciones declaradas en `firestore.rules`:

```
actividad · admin_logs · analytics_events · analytics_stats · asistentes ·
blockedUsers (subcolección) · blocks · chat_photo_privileges · discoverable_user_locations ·
esencias · eventos · featured_ads · featured_participants · forum_replies ·
forum_threads · globalActivity · guests · logs · matches · messages · moderationLogs ·
moderation_alerts · muted_users · notifications · opin_actions · opin_comments ·
opin_posts · private_chat_group_invites · private_chat_request_logs · private_chats ·
private_inbox · private_match_state · public_user_profiles · reactions · reports ·
rewards · roomPresence · rooms · sanctions · sent_messages · spam_warnings ·
systemNotifications · tarjetas · tickets · typing · userHuellas · userModerationState ·
user_activity_state · user_connections · usernames · users
```

**Las 15 lecturas `if true`** (`firestore.rules:259,440,450,499,515,886,917,946,962,1015,1260,1268,1314,1348,1405`):

| Colección | Qué expone sin autenticación |
|---|---|
| `public_user_profiles` | espejo público de perfiles (espejo del `public_users`) |
| `rooms` (×3) | salas, estado y reacciones de sala |
| `reactions` | reacciones del chat público |
| `forum_threads`, `forum_replies` | foro completo |
| `globalActivity` | actividad agregada |
| `opin_posts`, `opin_comments` | foro OPIN completo |
| `eventos`, `asistentes` | eventos y lista de asistentes |
| `esencias` | catálogo de esencias |
| `featured_ads`, `featured_participants` | publicidad y destacados |

> **Hallazgo A2 — `SECURITY_RISK`.** `asistentes` y `featured_participants` son
> listas de **personas** legibles por anónimos: quién va a qué evento y quién está
> destacado. No es PII de contacto, pero es exposición de presencia sin sesión.
> Riesgo medio. V2 no tiene equivalente público (no hay tabla de eventos en el
> contrato P0). **No migrar**: si el producto quiere eventos, se diseña con
> `PersonVM` y política explícita.

### 3.2 `/users/{uid}` — el modelo de rol

```
allow read:   if isOwner(userId) || isAdminOrSupport() || isSuperAdmin();
allow create: if isOwner(userId) && … !keys().hasAny(['role']) …
allow update: if (isOwner && email/id/isPremium/role sin cambios) || (isAdmin && diff.hasOnly([...premium/featured flags...]))
```

Los ayudantes (`firestore.rules:41–60`) leen `role` del propio documento:
`admin | administrator | superadmin | support`. Y:

```
function isSuperAdmin() {
  return isAuthenticated() && request.auth.token.email == 'caribenosvenezolanos@gmail.com';
}
```

| # | Clasificación | Detalle |
|---|---|---|
| A3 | `SECURITY_RISK` | **Email del super-admin codificado en las reglas** (`:62`). No es un secreto, pero es identidad de persona en un archivo versionado y `deployable`; no se rota ni se audita. |
| A4 | `SECURITY_RISK` | La rama del dueño **no restringe qué campos cambian**: sólo fija `email`, `id`, `isPremium` y `role`. Un usuario puede escribir en su propio documento `verified`, `isFeatured`, `isModerator`, `hasProBadge`, `proUntil`, `canUploadSecondPhoto`… **No hay escalada de rol** (`role` está bloqueado y los ayudantes leen `role`), pero **sí hay auto-concesión de insignias y privilegios de producto**. V2 lo resuelve por diseño: `profiles` no tiene columnas de insignia y `verified`/`is_premium` desaparecen de R4. |
| A5 | `USEFUL_PATTERN` | El patrón `keys().hasOnly([...])` para acotar campos por rol admin es correcto y debería inspirar cualquier RPC de perfil futuro. |
| A6 | `DO_NOT_REUSE` | Guardar `role` en el documento del usuario que el propio usuario puede escribir. En V2 el rol no vive en `profiles`; la decisión correcta es mantenerlo fuera del alcance del cliente. |

### 3.3 Identidades anónimas

```
match /guests/{guestId} {
  allow read, write: if isAuthenticated() && request.auth.uid == guestId
                       && request.auth.token.firebase.sign_in_provider == 'anonymous';
}
match /userHuellas/{userId} {
  allow read: if isAuthenticated() && (request.auth.uid == userId || isAdmin());
  allow create, update, delete: if false;   // servidor únicamente
}
```

| # | Clasificación | Detalle |
|---|---|---|
| A7 | `MIGRATION_RELEVANT` | «Invitado» en V1 = **usuario anónimo de Firebase Auth** (`sign_in_provider == 'anonymous'`), no un flag. En V2 es `profiles.is_guest boolean`. No hay puente: un `auth.users` anónimo de Supabase no existe como figura en el contrato. Si se quiere conservar la entrada sin cuenta, hay que decidirlo explícitamente. |
| A8 | `USEFUL_PATTERN` | `userHuellas` (huella de dispositivo) es **write-prohibido al cliente** y sólo lo escribe el servidor. Es el patrón correcto de anti-abuso; hoy no tiene equivalente en V2. |
| A9 | `SECURITY_RISK` | `guests/{uid}` y `blockedUsers` son escribibles por el cliente (`allow read, write`); `discoverable_user_locations` existe como colección. Cualquier dato de localización debe quedar fuera de V2. |

### 3.4 Bloques

`isBlockedPair(a,b)` se resuelve leyendo **dos documentos** en
`blocks/{uid}/blockedUsers/{other}` (`firestore.rules:21–24`), y el bloqueo se
consulta en 6+ reglas.

> **Hallazgo A10 — `MIGRATION_RELEVANT` / `DO_NOT_REUSE`.** El bloqueo en V1 es una
> subcolección simétrica escrita por el cliente. V2 ya tiene diseño propio
> (`Gates 8/12`: tabla `blocks` + RPC + `direct_key`), y **no debe heredar** la
> escritura cliente ni la simetría implícita por dos documentos. La lección útil es
> otra: **el bloqueo se consulta en todas las superficies** (chat, OPIN, tarjetas,
> solicitudes), no sólo en el chat.

### 3.5 `private_inbox` — contadores de no leídos

`private_inbox/{conversationId}` (bajo `/users/{uid}`) guarda un documento **por
usuario y conversación** con `unreadCount`, `lastMessagePreview ≤140`,
`lastMessageAt`, `isPinned`, `isMinimized`, `isOpen`, `isTyping`, `presence`,
`conversationState` (`firestore.rules:373–410`).

> **Hallazgo A11 — `MIGRATION_RELEVANT`.** Es la única implementación real de
> «no leídos» que existe en el repositorio, y el contrato V2 **la promete**
> (`models.ts:99` `unreadCount`; `:95` `receipt: sent|delivered|read`). R4 **no
> tiene sustrato** para ninguna de las dos cosas.
> **`DO_NOT_REUSE`**: el documento desnormalizado por usuario obliga a fan-out en
> cada mensaje y no tiene autoridad de servidor. **`USEFUL_PATTERN`**: la forma del
> dato (contador + preview + timestamp por par usuario-conversación) es la correcta.

### 3.6 Presencia y typing

`roomPresence`, `typing`, `user_activity_state`, `discoverable_user_locations`,
`updateTarjetaPresence` (Cloud Function), `presenceService.js` (9 escrituras).

> **Hallazgo A12 — `SECURITY_RISK`.** La presencia se escribe **desde el cliente**.
> Un cliente puede declararse `online` indefinidamente o `hidden` y seguir leyendo.
> El contrato V2 expone `presence: 'online'|'offline'|'hidden'|'unknown'`
> (`models.ts:54`) y R4 no lo implementa. Antes de implementarlo hay que decidir
> quién es la autoridad: `presence_state` **no** puede ser un campo escribible por
> el dueño de la fila (ver memoria `chactivo-presencia-no-es-participacion`).

---

## 4. Cloud Functions (15)

| Export | Tipo | Propósito | Authz |
|---|---|---|---|
| `enforceCriticalRoomSafety` | onDocumentCreated | bloquea mensaje público crítico | servidor |
| `enforceCriticalPrivateChatSafety` | onDocumentCreated | ídem, chat privado | servidor |
| `enforceRoomRetention` | onDocumentCreated | retención al crear sala | servidor |
| `enforceRoomRetentionScheduled` | **onSchedule `every 60 minutes`** | barrido horario: borra mensajes y assets vencidos de todas las salas | servidor |
| `cleanupRoomMessageMedia` / `cleanupPrivateChatMessageMedia` | onDocumentDeleted | GC de media al borrar mensaje | servidor |
| `syncPublicUserProfileMirror` | onDocumentWritten | escribe `public_user_profiles` desde `users` | servidor |
| `backfillPublicUserProfiles` | onCall | relleno del espejo | **onCall** |
| `dispatchUserNotification` | onCall | sustituye escrituras cliente en `users/{uid}/notifications` | `request.auth.uid` + acciones acotadas |
| `recordTarjetaInteraction` / `updateTarjetaPresence` | onCall | BAÚL | `assertRegisteredCallableRequest` |
| `getPrivateChatSharedContacts` | onCall | contactos compartidos de chat privado | participante |
| `getFavoriteAudienceCount` | onCall | métrica de audiencia | registrado |
| `createModerationIncidentAlert` | onCall | alerta a moderación | `assertAdminOrSupportActor` |
| `generateAdminRoomHistoryReport` | onCall | informe de historial de sala | `assertAdminCallableRequest` |

| # | Clasificación | Detalle |
|---|---|---|
| F1 | `MIGRATION_RELEVANT` | **`enforceRoomRetentionScheduled` es el único job programado del sistema** (`functions/index.js:2143`, cada 60 min, `us-central1`, TZ Chile). No hay `pg_cron` en ninguna migración. Define una **política de retención de mensajes por sala** que hoy no está escrita en ningún documento de producto: si V2 no la reproduce, los mensajes serán infinitos. |
| F2 | `USEFUL_PATTERN` | La autorización está **centralizada** en `assertAdminCallableRequest` / `assertRegisteredCallableRequest` / `assertAdminOrSupportActor` (`:412,433,526`), no repetida por endpoint. Es el patrón que V2 debería tener en RPC. |
| F3 | `USEFUL_PATTERN` | `dispatchUserNotification` existe **porque se cerró la escritura directa del cliente** sobre `notifications` (`S2`, `firestore.rules:317–319`: `allow create: if false`). Es el antecedente exacto de «notificaciones sólo por servidor». |
| F4 | `SECURITY_RISK` | `backfillPublicUserProfiles` es `onCall` (público para cualquier autenticado). No se pudo confirmar en la lectura si valida rol admin: **verificar antes de reutilizar nada**. |
| F5 | `DO_NOT_REUSE` | `generateAdminRoomHistoryReport` produce informes de historial de sala desde el servidor: correcto como idea, pero **el historial de chat es contenido íntimo**; cualquier export debe tener finalidad, retención y auditoría explícitas. No portar. |
| F6 | `USEFUL_PATTERN` | GC de media en `onDocumentDeleted` (mensaje borrado → asset borrado) evita huérfanos. V2 no lo tiene; su ausencia es deuda. |
| F7 | `UNKNOWN_LEGACY_DEPENDENCY` | `syncPublicUserProfileMirror` mantiene un espejo público que **ya no se sabe quién lee**: el cliente V2 no lo consume, y el legacy podría. Cualquier cambio en `users` se propaga a un documento público. |
| F8 | `DO_NOT_REUSE` | El modelo de moderación es «trigger de Firestore + escritura en el mismo documento». En V2 el equivalente es RPC/Edge con `SECURITY DEFINER`; replicar triggers de Firestore no tiene sentido y crearía dos autoridades. |

---

## 5. Storage

`storage.rules` declara **sólo cuatro rutas** y lo dice de sí mismo:

```
⚠️ IMPORTANTE: Este archivo contiene SOLO las reglas para profile_photos
```

| Ruta | Lectura | Escritura | Límite |
|---|---|---|---|
| `profile_photos/{uid}/**` | **pública** | dueño | 100 KB |
| `tarjeta_photos/{uid}/**` | **pública** | dueño | 150 KB |
| `chat_media/rooms/{uid}/{roomId}/{msgId}/{asset}` | **pública** | dueño | 140 KB |
| `chat_media/private/{uid}/{chatId}/{msgId}/{asset}` | participante (vía `firestore.get`) | dueño | 140 KB, jpeg/png/webp |

| # | Clasificación | Detalle |
|---|---|---|
| S1 | `MIGRATION_RELEVANT` | **Las fotos de perfil de V1 son públicas por URL** (`allow read: if true`) y viven en `profile_photos`. En V2 el original vive en `profile-original` **privado** y sólo se sirve una versión difuminada por URL firmada (TTL 60/300 s). Es un cambio de modelo de privacidad, no un cambio de bucket. |
| S2 | `SECURITY_RISK` | `profile_photos` público + límite de 100 KB ⇒ cualquiera que conozca/derive la ruta lee la foto original sin sesión. Toda foto subida por V1 debe considerarse **públicamente expuesta de forma permanente**. |
| S3 | `MIGRATION_RELEVANT` | El bucket Supabase V1 `avatars` es **`public = true`** (`202608270004:438`). R4 no crea `avatars`: crea `profile-original` y `profile-blurred`, ambos privados. La tabla `media_objects` de V1 **exige** `bucket_id in ('avatars','card-media','chat-public','chat-private')` (`202608270003:8`): esa restricción es incompatible con R4. |
| S4 | `DO_NOT_REUSE` | Autorizar Storage leyendo Firestore (`firestore.get(...private_chats/$(chatId))`) acopla dos servicios y hace que un fallo del documento rompa el acceso al archivo. V2 lo resuelve con política de Storage sobre `conversation_members`. |
| S5 | `USEFUL_PATTERN` | Los límites por tipo (140 KB chat, 5 MB tarjeta) y `contentType.matches('image/...')` son correctos y **coinciden** con R4 en chat (143360 B) y tarjeta (5 MB). |

---

## 6. Capa Supabase V1 (39 migraciones, 58 tablas, 63 funciones)

### 6.1 `profiles` de V1 vs R4 — lo que se pierde y lo que sobra

| Columna V1 (`202608270001:7–26`) | En R4 | Comentario |
|---|---|---|
| `email text` | **sí** (heredada) | PII en la tabla de perfil; en V1 se proyectaba al espejo público |
| `age smallint` | **sí** | muerta bajo D1 = A |
| `role text check (user/moderator/admin)` | no | el rol sale de `profiles` en V2 |
| `is_premium`, `verified`, `profile_role`, `comuna`, `bio`, `avatar_url` | no | producto V1 |
| `is_guest` | sí | |
| — | `access_restricted`, **`age_rule_version`** | nuevos en R4 |

| # | Clasificación | Detalle |
|---|---|---|
| D1 | `SECURITY_RISK` | Grants V1 sobre `profiles`: `grant select to anon, authenticated` **y** `grant insert, update, delete to authenticated` (`202608270035:133–135`). Cualquier usuario autenticado tiene DML sobre la tabla entera; la única barrera es RLS. R4 lo corrige (sin `insert/update` de cliente). **No reutilizar los grants de 035 como plantilla.** |
| D2 | `MIGRATION_RELEVANT` | **R4 conserva `profiles.age_rule_version`** (`P0_MINIMAL_SCHEMA_R4:…`) y **nadie la lee**: `is_eligible` no la usa y el diseño del Gate 16 la ignora (usa `age_attestations.requirement_version`). Es una columna con el mismo nombre conceptual que la fuente de verdad nueva ⇒ riesgo de que alguien escriba ahí creyendo que cuenta. Recomendación: marcarla muerta explícitamente o eliminarla en un gate propio. |
| D3 | `USEFUL_PATTERN` | `handle_new_user_profile()` (trigger `on_auth_user_created_profile`) es el antecedente exacto del `handle_new_user` del Gate 5. |
| D4 | `MIGRATION_RELEVANT` | `public.rooms` viene **sembrada** con 10 salas (`principal`, `gaming`, `mas-30`, `amistad`, `osos-activos`, `pasivos-buscando`, `versatiles`, `quedar-ya`, `hablar-primero`, `morbosear`) y `min_age between 18 and 120`. R4 no siembra salas. Si V2 usa catálogo estático, decidir si estas 10 son el catálogo. |

### 6.2 `user_migration_map` — el puente Firebase→Supabase

```sql
create table public.user_migration_map (
  firebase_uid text primary key,
  supabase_user_id uuid unique references public.profiles(id) on delete set null,
  migration_status text check (migration_status in
    ('pending','imported','linked','recovery_required','skipped','error')),
  migration_method text, imported_at timestamptz, last_error_code text, …
);
-- sin política de cliente (202608270004:194); revocado a anon/authenticated (035:12)
```

| # | Clasificación | Detalle |
|---|---|---|
| D5 | `MIGRATION_RELEVANT` | Es **la única evidencia** de que se pensó una migración de identidades Firebase→Supabase, con estados de fallo explícitos (`recovery_required`, `error`). No se sabe cuántas filas tiene ni si el proceso se llegó a ejecutar: **requiere lectura en el proyecto real** para saberlo (no autorizada en este gate). |

### 6.3 Dominios heredados (tablas)

| Dominio | Tablas V1 | Estado en V2 |
|---|---|---|
| Chat público | `rooms`, `messages`, `message_reactions`, `message_receipts`, `room_presence`, `room_states`, `room_state_reactions` | R4: `rooms`, `messages` (sin receipts/estados/presencia) |
| Chat privado | `conversations`, `conversation_members`, `private_messages`, `private_message_receipts`, `private_typing`, `private_requests`, `contacts`, `saved_profiles` | R4: 3 de 8 |
| OPIN | `opin_posts`, `opin_comments`, `opin_likes`, `opin_reactions`, `opin_actions`, `opin_follows`, `opin_saves` | R4: `opin_posts` sólo |
| BAÚL | `baul_cards`, `baul_likes`, `baul_matches`, `baul_notes`, `baul_visits`, `baul_footprints`, `baul_impressions`, `baul_match_reads` | R4: `baul_cards` (8 → 1) |
| Moderación | `reports`, `moderation_actions`, `contact_safety_profiles`, `contact_safety_events`, `daily_user_limits`, `audit_events` | R4: ninguna |
| Notificaciones | `notifications`, `ticket_logs`, `ticket_messages`, `tickets` | R4: ninguna |
| Gamificación | `esencias`, `user_rewards`, `user_verification` | R4: ninguna |
| Eventos / foro / ads | `events`, `event_attendees`, `forum_threads`, `forum_replies`, `forum_votes`, `featured_ads` | R4: ninguna |
| Analítica | `analytics_events` | R4: ninguna |

| # | Clasificación | Detalle |
|---|---|---|
| D6 | `MIGRATION_RELEVANT` | **`daily_user_limits` + `increment_my_daily_limit`** es el rate-limit de producto (no de infraestructura) y **no existe en V2**. El contrato V2 tiene `ProductRules.rates` (`models.ts`), es decir **promete** límites que no tienen tabla. |
| D7 | `MIGRATION_RELEVANT` | **`contact_safety_profiles` / `contact_safety_events` / `private_contact_shares`** implementan consentimiento para compartir contacto. Es la parte más sensible del producto y **no tiene equivalente en V2**. Antes de portar nada, decidir si el producto V2 permite compartir contacto fuera de la plataforma. |
| D8 | `SECURITY_RISK` | `media_objects` restringe `bucket_id` a `('avatars','card-media','chat-public','chat-private')`: **incompatible con R4**. Si se migrara tal cual, `profile-original`/`profile-blurred` no podrían registrarse. |
| D9 | `USEFUL_PATTERN` | `protect_profile_system_fields`, `protect_message_ownership`, `protect_opin_server_metrics` (triggers `protect_*`): la idea de **proteger columnas de sistema en un trigger** es buena; en V2 se prefiere no conceder el privilegio antes que corregirlo después. |
| D10 | `DO_NOT_REUSE` | 7 tablas OPIN y 8 tablas BAÚL para lo que el contrato V2 modela en una: la herencia invita a «reconstruir todo» en lugar de implementar lo que el contrato pide. |
| D11 | `DO_NOT_REUSE` | Los `create table if not exists` masivos con `grant` genéricos al final son la causa de la mayor parte del trabajo de endurecimiento posterior (R2.x). V2 debe seguir con grants explícitos por tabla (como R4). |
| D12 | `UNKNOWN_LEGACY_DEPENDENCY` | `202608270040` (reconciliación legacy→CH-01) apunta a **Producción** y es *additive only*: confirma que el esquema V1 **vive en Producción** y que R4 **no puede ejecutarse allí** (su guarda aborta si `profiles` existe). El paso de V1 a V2 en Producción es una migración de esquema, no un despliegue limpio. |

---

## 7. Dominios transversales

| # | Dominio | Evidencia | Clasificación | Nota |
|---|---|---|---|---|
| M1 | Moderación IA | `supabase/functions/ai-moderate` (Edge), `AI_MODERATION_CONTRACT.json`, `ai_moderate` en cliente | `USEFUL_PATTERN` | El endpoint ya es **fail-closed** sin secretos (`review_required`) y rechaza campos extra; es el patrón que el Asistente V2 ya adoptó. `rate_limit.sql` sigue en **borrador no aplicado**. |
| M2 | Notificaciones | `dispatchUserNotification` (callable) + `notifications` (V1) + `systemNotifications`/`systemNotificationsService` | `DO_NOT_REUSE` | Dos canales de notificación (usuario y sistema) y un `action` switch con 8 acciones dentro de una sola callable: acoplamiento que en V2 debe partirse en RPC por operación. |
| M3 | Presencia | `roomPresence`, `typing`, `user_activity_state` (Firestore) + `room_presence` (SQL) | `DO_NOT_REUSE` | Tres implementaciones de lo mismo. Ninguna con autoridad de servidor. |
| M4 | No leídos | `private_inbox.unreadCount` (Firestore) + `message_receipts` / `private_message_receipts` (SQL) | `MIGRATION_RELEVANT` | Contrato V2 promete `unreadCount` y `receipt`; R4 no tiene sustrato. |
| M5 | Bloques | `blocks/{uid}/blockedUsers` (Firestore) + `public.blocks` (SQL, 011/023) | `MIGRATION_RELEVANT` | El contrato V2 **no** tiene operación de bloqueo; Gate 12 diseño propio. |
| M6 | Reportes | `reports` (Firestore) + `public.reports` + `admin_update_report_status` | `MIGRATION_RELEVANT` | `ReportReceipt` existe en `models.ts:188` sin sustrato en R4. |
| M7 | Admin tooling | 9 RPC `admin_*`, `admin_logs`, `moderationLogs`, `sanctions`, `userModerationState`, `scripts/ch01-a52-prod-*.mjs` | `SECURITY_RISK` | Los `admin_*` viven en el mismo esquema que los datos y se autorizan por una función (`is_admin_user`). En V2 el panel admin debe ser superficie separada, no RPC más en `public`. Los `scripts/*-prod-*.mjs` abren conexión a Producción con credenciales del entorno: **no reutilizar ni documentar su uso**. |
| M8 | Analítica | `analytics_events`, `audit_events`, `get_analytics_day`, `get_top_20_active_users`, `activity_ranking` | `DO_NOT_REUSE` | Métricas de actividad por usuario calculadas en el esquema del producto. V2 no debe mezclar analítica con datos de usuario; si se necesita, almacén aparte. |
| M9 | Historial / archivo | `generateAdminRoomHistoryReport`, `enforceRoomRetention*`, `retired`/`archived` | `MIGRATION_RELEVANT` | El contrato V2 tiene `canReadArchive` (`models.ts:99`) **y nadie ha decidido qué es** (D8 de la cola contractual). V1 sí tenía historial y retención: es la referencia para decidir. |
| M10 | Puente histórico | `user_migration_map`, `VITE_AUTH_PROVIDER`, `firestore.get` desde Storage | `MIGRATION_RELEVANT` | Un único puente declarado y sin evidencia de ejecución. |

---

## 8. Riesgos ordenados por gravedad

| Severidad | Hallazgo | Por qué |
|---|---|---|
| **Alta** | S2 — fotos de perfil V1 públicas | Exposición permanente e irreversible por URL; no se puede «despublicar» retroactivamente. |
| **Alta** | D1 — `grant insert/update/delete` sobre `profiles` | Toda la seguridad de la tabla depende de RLS; un error de política = escritura total. |
| **Alta** | M7 — `admin_*` en `public` y scripts `-prod-*` | Superficie de administración y credenciales operativas mezcladas con el producto. |
| **Media** | A4 — auto-concesión de insignias por el dueño | Integridad de producto, no escalada de rol. |
| **Media** | A3 — email de super-admin en reglas | Identidad de persona versionada; no rotable. |
| **Media** | A9 / A12 — cliente escribe presencia y ubicación | Datos de terceros confiados al cliente. |
| **Media** | D8 — `media_objects` incompatible con R4 | Bloquea cualquier migración ingenua de media. |
| **Baja** | A2 — listas de asistentes públicas | Exposición de presencia sin sesión. |
| **Baja** | F4 — `backfillPublicUserProfiles` sin authz confirmada | Requiere verificación antes de cualquier reutilización. |
| **Baja** | A0 — clave de servicio de `qa-gay-page` en disco | Está en `.gitignore:87` y no la usa ningún código propio, pero es una credencial viva en el árbol de trabajo. |

---

### MIGRATION RISKS

1. **El esquema V1 vive en Producción.** La migración 040 lo dice y R4 aborta allí
   por diseño. Cualquier paso a V2 en Producción es una **migración de esquema
   sobre datos reales**, no un despliegue limpio.
2. **`profiles` de V1 y de R4 no son la misma tabla.** R4 conserva `email`, `age`
   y añade `age_rule_version`; elimina `role`, `is_premium`, `verified`,
   `comuna`, `bio`, `avatar_url`, `profile_role`. Migrar exige decidir el destino
   de esas columnas **antes** de crear la nueva.
3. **Buckets incompatibles.** `avatars` (público) no existe en R4;
   `media_objects.bucket_id` codifica el conjunto antiguo y rechazaría
   `profile-original`/`profile-blurred`.
4. **Contadores sin sustrato.** `unreadCount` y `receipt` están prometidos en el
   contrato V2; sólo V1 los implementó. Sin diseño nuevo, la UI quedará vacía.
5. **Retención de mensajes.** El único job programado del sistema es de V1
   (cada 60 min). Sin él, V2 crece sin límite.
6. **`user_migration_map` sin datos conocidos.** No se sabe si se ejecutó; sin
   leerla no se puede afirmar que no haya usuarios V1 pendientes de enlazar.
7. **Límites de producto.** `daily_user_limits`/`ProductRules.rates`: el contrato
   promete límites que no existen en R4.

### LEGACY DATA WORTH PRESERVING

| Dato | Dónde | Por qué conservar |
|---|---|---|
| Identidad enlazada Firebase↔Supabase | `user_migration_map` | Es el único mapa que evita duplicar cuentas. |
| Bloqueos declarados por usuarios | `blocks` + `blockedUsers` | Seguridad interpersonal; perderlos reabre contacto no deseado. |
| Reportes y sanciones | `reports`, `moderation_actions`, `sanctions` | Historial de abuso: informa decisiones de admisión. |
| Consentimiento de contacto | `contact_safety_profiles`, `private_contact_shares` | Es una base legal/de confianza; no debe recrearse por defecto. |
| Catálogo de salas | `rooms` (10 filas sembradas) | Decide el catálogo público de V2. |
| Política de retención | `enforceRoomRetentionScheduled` (código) | La regla, no los datos: cuánto se conserva y qué se borra. |
| Badges/verificación emitidos | `user_verification`, `verification_type`, `verifiedUntil` | Son actos administrativos: caducan, no se recalculan. |

### LEGACY SECURITY PATTERNS TO DISCARD

1. **Escritura cliente sobre el documento de identidad** (`users/{uid}` con
   `role`, `isPremium`, `verified`) — aunque `role` esté bloqueado, el resto no.
2. **Email de super-admin en las reglas** (`isSuperAdmin`).
3. **Presencia y ubicación escritas por el cliente** (`roomPresence`,
   `typing`, `discoverable_user_locations`).
4. **Bloqueo como subcolección escribible por el cliente.**
5. **Autorización de Storage por lectura cruzada a Firestore**
   (`firestore.get` sobre `private_chats`).
6. **Buckets públicos para fotos de perfil** (`profile_photos`,
   `tarjeta_photos`, `avatars`).
7. **`grant insert/update/delete` genérico** sobre tablas de identidad.
8. **RPC `admin_*` en el esquema `public`** junto a los datos de usuario.
9. **Un solo callable con `action` switch** para ocho operaciones de
   notificación (`dispatchUserNotification`).
10. **`create table if not exists` masivo + sweep de grants al final**: produce
    esquemas cuyo privilegio real nadie conoce sin auditar.

### POSSIBLE HIDDEN DEPENDENCIES

| # | Dependencia | Riesgo |
|---|---|---|
| H1 | `VITE_AUTH_PROVIDER` sin verificar en Vercel | El default es `firebase`; si no se comprobó, «producción» corre V1. |
| H2 | `qa-gay-page-firebase-adminsdk.json` sin consumidor | Credencial viva en disco; proyecto distinto al de `.firebaserc`. |
| H3 | `syncPublicUserProfileMirror` → `public_user_profiles` | Un espejo público que alguien puede seguir leyendo; ningún consumidor V2 declarado. |
| H4 | `users/{uid}/notifications` con `create: if false` | Si alguna pantalla legacy aún escribe directo, falla en silencio. |
| H5 | `enforceRoomRetentionScheduled` | Si el proyecto Firebase se apaga, el barrido se detiene y nadie lo notará. |
| H6 | `supabase/functions/ai-moderate` + `rate_limit.sql` no aplicado | El rate-limit por instancia no es estrictamente global hasta aplicar el borrador. |
| H7 | `scripts/ch01-a52-prod-*.mjs` | Vía de escritura a Producción fuera del procedimiento manual del owner. |
| H8 | `media_objects.bucket_id` y `avatars` | Cualquier migración de media tropieza con el `check` antiguo. |
| H9 | `profiles.age_rule_version` en R4 | Columna con el nombre del concepto nuevo, sin consumidor: invita a escribir la versión equivocada. |
| H10 | `user_migration_map` | Estado desconocido de una migración de identidad ya iniciada. |

### NO ACTION NEEDED

- `firestore.rules.backup` (2 líneas) y `firestore.rules.bak` (1.300 líneas):
  copias. Sólo deben **no** desplegarse; la fuente es `firestore.rules`
  (`firebase.json`).
- `FIRESTORE_RULES*.txt`, `FIRESTORE-RULES-ACTUALIZADAS.txt`: notas históricas.
- `storage.rules.to-add.txt`: **se autodeclara** «LEGACY / NO CANÓNICO» y remite a
  `storage.rules`. Correcto: no tocar.
- Emuladores de `firebase.json` (auth 9099, firestore 8080, storage 9199, ui 4000):
  inofensivos, útiles si alguna vez se prueba V1.
- Headers de hosting (`X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy`): correctos; si V3 pasa por Vercel, `vercel.json` ya los
  cubre. No migrar.
- 27 redirects 301 de hosting: SEO histórico; ya replicados por el frontend
  (`src/pages/*LandingPage`) y por la corrección `f2d9d7d1`.
- `nul`, `_*.cjs`, `_*.log`, `dist/`: residuos de ejecuciones. Fuera del alcance.
- OPIN / BAÚL / gamificación de V1: producto no contratado en P0. No migrar; si
  vuelve, se diseña desde el contrato V2, no desde V1.

---

## 9. Lo que este gate NO hace

- No ejecuta SQL, ni lee la base de datos real. Todos los recuentos son del
  **repositorio**, no del estado desplegado.
- No toca Firebase (ni reglas, ni funciones, ni Storage, ni Auth).
- No toca Supabase (ni QA ni Production).
- No modifica `src/**`, `src/contracts/**`, `v2-integration/approved/**`.
- No implementa nada, no propone parches ejecutables y **no copia** ningún patrón
  marcado `DO_NOT_REUSE`.
- No duplica la auditoría funcional de Agent 3.

## 10. Veredicto

```
CHACTIVO_V1_LEGACY_BACKEND_ARCHAEOLOGY_READY
```
