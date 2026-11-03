# CHACTIVO · CH-01 · FASE A2 — AUDITORÍA DE AISLAMIENTO LEGACY DE FIREBASE

```
id:      CHACTIVO_CH01_A2_FIREBASE_LEGACY_ISOLATION_AUDIT
version: 1.0
front:   CH-01 (Firebase / Supabase coexistence decision)
phase:   A2 — FIREBASE LEGACY ISOLATION AUDIT
mode:    READ_ONLY  ·  implementation_authorized: false
fecha:   2026-10-16
commit:  4634076a (HEAD) — árbol de trabajo con 178 archivos modificados sin commitear
```

## 0. Restricciones cumplidas (absolute_safety)

| Restricción | Estado |
|---|---|
| READ ONLY | ✔ sólo lectura de archivos locales |
| NO writes Firebase | ✔ ninguna llamada de escritura; no se ejecutó SDK ni CLI de Firebase |
| NO writes Supabase | ✔ ninguna llamada de escritura; no se ejecutó SDK ni CLI de Supabase |
| NO migrations | ✔ no se ejecutó ni creó SQL |
| NO Firebase rules deploy | ✔ |
| NO Vercel deploy | ✔ |
| NO commit / NO push | ✔ `git status` sólo en modo lectura |
| NO Blaze / NO billing | ✔ no se tocó consola ni plan |
| Artefacto producido | 1 sólo archivo: este informe `.md` |

No se ejecutó `firebase`, `supabase`, `npm run build`, `npm test` ni ningún comando que toque red, base de datos o despliegue. El análisis es estático + lectura de artefactos ya presentes en el repo (`dist/`, dumps locales, migraciones SQL).

## 1. Método, evidencia y límites

**Inspeccionado**

- Barrido recursivo de `src/` (345 archivos `.js`/`.jsx`): imports de `@/config/firebase`, `firebase/*`, `@/config/supabase`, `@/services/supabase*`; selectores `isSupabaseAuthEnabled`, `isFirebaseConfigured`, `isSupabaseOpinEnabled`, `useSupabase*`.
- Conteo de referencias a colecciones Firestore (`collection(db,'…')`) y tablas Supabase (`.from('…')`).
- Lectura de los puntos de decisión: `src/config/firebase.js`, `src/config/supabase.js`, `src/contexts/AuthContext.jsx`, `src/contexts/SupabaseAuthProvider.jsx`, `functions/index.js`, `firestore.rules`, las 38 migraciones de `supabase/migrations/`, los 7 archivos de `tests/`.
- Dumps locales `_auditoria_opin_firebase_supabase/dump_opin_posts.json` (262 docs) y `dump_opin_comments.json` (455 docs): autosuficiencia del histórico OPIN (avatares, media, identidad).
- Artefacto de build `dist/assets/App-9cce719c.js` (build `2026-10-08T21:29:54Z`, git `4634076a`).

**NO inspeccionado (límites explícitos)**

1. **Variables de entorno reales de Vercel/producción**: no son legibles desde el repo. `.env`, `.env.local`, `.env.qa.local` son locales y pueden no coincidir con lo desplegado.
2. **Estado real de las bases**: no se consultó Firestore ni Supabase. No se puede afirmar cuántas filas hay hoy en `opin_posts` de Supabase; sólo se cita la evidencia local previa (`AUDITORIA_OPIN.md`: 0 filas al 2026-10-08).
3. **`dist/` puede estar desactualizado** respecto al último deploy real; se usa como evidencia del último build conocido, no como prueba del runtime actual.

Estos límites son la única razón por la que este informe no declara certeza absoluta sobre una pregunta concreta (ver §11, *Evidence risk*).

## 2. Hallazgo estructural previo (condiciona todo el resto)

### 2.1 Existe UN solo interruptor global de proveedor

`src/config/supabase.js`:

```js
export const isSupabaseAuthEnabled = () => supabaseAuthEnabledByProvider && isSupabaseConfigured();
// supabaseAuthEnabledByProvider = VITE_AUTH_PROVIDER === 'supabase'
// isSupabaseConfigured()       = VITE_ENABLE_SUPABASE === 'true' && URL && ANON_KEY
```

`src/contexts/AuthContext.jsx` (final del archivo) elige **un** proveedor, nunca los dos:

```jsx
export const AuthProvider = ({ children }) => {
  if (isSupabaseAuthEnabled()) return <SupabaseAuthProvider>{children}</SupabaseAuthProvider>;
  if (!isFirebaseConfigured)    return <FirebaseDisabledProvider>{children}</FirebaseDisabledProvider>;
  return <FirebaseAuthProvider>{children}</FirebaseAuthProvider>;
};
```

**Consecuencia:** no hay sesión Firebase *y* Supabase simultáneas. Hoy no existe (ni puede existir con este diseño) un usuario con dos identidades activas a la vez.

### 2.2 El último build compiló en modo **FIREBASE**

Evidencia en `dist/assets/App-9cce719c.js`:

```
Hc={VITE_ENABLE_SUPABASE:"true", VITE_SUPABASE_URL:"https://uvgg…supabase.co", VITE_SUPABASE_ANON_KEY:"eyJ…"}
Gc = "true" === String(Hc.VITE_ENABLE_SUPABASE).toLowerCase()
Jc = "supabase" === String({}.VITE_AUTH_PROVIDER || "firebase").trim().toLowerCase()
getAuthProvider: () => ad() ? "supabase" : "firebase"
```

- `VITE_AUTH_PROVIDER` **no está definido** en ningún `.env` del repo y en el bundle quedó resuelto a `"firebase"`.
- `VITE_ENABLE_SUPABASE=true` + URL + anon key **sí** están inlined → **el cliente Supabase se inicializa**, pero el selector de identidad devuelve `firebase`.
- Por tanto: el último artefacto desplegable corre **Firebase-first**, con todo el código Supabase presente y **durmiente**.

### 2.3 Banderas declaradas pero NO leídas por el código (riesgo de confusión)

| Bandera | Dónde se declara | ¿La lee `src/`? |
|---|---|---|
| `VITE_AUTH_PROVIDER` | ausente en todos los `.env` | ✔ única bandera real (default `firebase`) |
| `VITE_ENABLE_SUPABASE` | `.env`, `.env.qa.local` | ✔ |
| `VITE_USE_SUPABASE_AUTH` | `.env` (`true`) | ✘ 0 referencias |
| `VITE_DATA_BACKEND` | `.env` (=`supabase`) | ✘ 0 referencias |
| `VITE_USE_SUPABASE_CHAT` | `.env` (`true`) | ✘ 0 referencias |
| `VITE_USE_SUPABASE_OPIN` | `.env` (`false`) | ✘ 0 referencias (el gate real es `isSupabaseOpinEnabled()`, hardcodeado `false`) |
| `VITE_CHACTIVO_IDENTITY_SOURCE` | `.env.local` (`firebase`), `.env.qa.local` (`supabase`) | ✘ 0 referencias |
| `VITE_CHACTIVO_PUBLIC_CHAT_SOURCE` / `..._WRITE_SOURCE` | `.env.qa.local` (`supabase`) | ✘ 0 referencias |
| `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` | `.env` (`true`) y `.env.local` (`false`) | ✘ 0 referencias |

**Impacto directo en el problema del propietario:** un agente que lee `.env.qa.local` concluiría “identity source = supabase, public chat = supabase, bridge off”; uno que lee `.env` concluiría “auth supabase, chat supabase, opin off”. **Ninguna de esas banderas hace nada.** El único control efectivo es `VITE_AUTH_PROVIDER`, que no está escrito en ningún archivo del repo. Esto es, por sí solo, una fuente activa de confusión multi-backend.

### 2.4 No existe puente de identidad implementado

- `functions/index.js` exporta 16 funciones: `cleanupPrivateChatMessageMedia`, `enforceCriticalRoomSafety`, `enforceCriticalPrivateChatSafety`, `enforceRoomRetention`, `enforceRoomRetentionScheduled`, `dispatchUserNotification`, `recordTarjetaInteraction`, `updateTarjetaPresence`, `cleanupRoomMessageMedia`, `syncPublicUserProfileMirror`, `backfillPublicUserProfiles`, `getPrivateChatSharedContacts`, `getFavoriteAudienceCount`, `createModerationIncidentAlert`, `generateAdminRoomHistoryReport`. **No existe** `exchangeSupabaseToken` ni equivalente: el comentario de `.env` referencia un endpoint que el repo no define.
- `supabase/migrations/202608270001_identity_profiles.sql` **sí define** el mapa de identidad:

```sql
create table if not exists public.user_migration_map (
  firebase_uid text primary key,
  supabase_user_id uuid unique references public.profiles(id) on delete set null,
  migration_status text not null default 'pending'
    check (migration_status in ('pending','imported','linked','recovery_required','skipped','error')),
  ...
);
comment on table public.user_migration_map is
  'Private mapping from historical Firebase UID to Supabase Auth UUID; never expose through public views or client policies.';
```

- `202608270004_rls_storage_realtime.sql`: RLS activado, **sin ninguna policy de cliente**.
- `202608270035_explicit_table_grants.sql`: `revoke all on table public.user_migration_map from anon, authenticated`.
- **Cero referencias a `user_migration_map` en todo `src/`.**

→ La tabla de traducción de identidad **existe pero no tiene escritor ni lector en la aplicación**. La traducción de identidad **no está implementada**: está diseñada sólo a nivel de esquema.

## 3. AUDIT 1 — FIREBASE_DEPENDENCY_MATRIX

### 3.1 Cifras base (barrido recursivo de `src/`)

| Métrica | Valor |
|---|---|
| Archivos `.js`/`.jsx` en `src/` | 345 |
| Archivos que importan `@/config/firebase` | **53** (15,4 %) |
| Archivos que importan `firebase/*` (SDK) | 52 (el único importador de `firebase/messaging` es `config/firebase.js`) |
| Archivos que mencionan Supabase | 62 |
| **Módulos duales** (importan `@/config/firebase` **y** `@/config/supabase`) | **42** |
| Módulos sólo-Firebase (sin rama Supabase) | **11** |
| Referencias a colecciones Firestore | 147 en **22 colecciones** |
| Referencias a tablas Supabase | 197 en **43 tablas** |
| Ocurrencias `isSupabaseAuthEnabled()` | 235 |
| Ramas `if (isSupabaseAuthEnabled())` | 200 |
| Ocurrencias `isFirebaseConfigured` | 33 |
| Helpers de dominio `useSupabase*` | 3 (`useSupabaseOpin`, `useSupabasePrivateChat`, `useSupabaseBaul`) |
| Módulos `supabase*` puros (0 referencias a Firebase) | 8 de 8 |
| Migraciones SQL versionadas | 38 |

**Colecciones Firestore referenciadas (22):** `admin_logs`, `adminChats`, `analytics_events`, `blocks`, `eventos`, `guests`, `matches`, `moderation_alerts`, `moderationLogs`, `opin_actions`, `opin_comments`, `opin_posts`, `private_chats`, `reports`, `rewards`, `roomPresence`, `rooms`, `sanctions`, `systemNotifications`, `tarjetas`, `tickets`, `users`.

**Tablas Supabase referenciadas (43):** `analytics_events`, `baul_cards`, `baul_footprints`, `baul_impressions`, `baul_likes`, `baul_match_reads`, `baul_matches`, `baul_visits`, `blocks`, `conversation_members`, `conversations`, `esencias`, `event_attendees`, `events`, `featured_ads`, `forum_replies`, `forum_threads`, `message_reactions`, `message_receipts`, `messages`, `moderation_actions`, `notifications`, `opin_comments`, `opin_likes`, `opin_posts`, `opin_reactions`, `private_message_receipts`, `private_messages`, `private_requests`, `private_typing`, `profile_private_contacts`, `profiles`, `reports`, `room_presence`, `room_state_reactions`, `room_states`, `saved_profiles`, `ticket_logs`, `ticket_messages`, `tickets`, `user_preferences`, `user_rewards`.

### 3.2 Matriz por dependencia

`S1` = ¿existe equivalente Supabase ya escrito? · `S2` = ¿puede aislarse? · `T` = tipo (`AUTH`, `FIRESTORE`, `RTDB`, `STORAGE`, `FUNCTIONS`, `HOSTING`, `OTHER`)

| Archivo | Función / componente | Lee | Escribe | Runtime / muerto | Legacy / feature | S1 | S2 | T |
|---|---|---|---|---|---|---|---|---|
| `src/config/firebase.js` | init app+auth+firestore+storage+functions+messaging | env | — | Runtime (único punto de init) | infraestructura | n/a | ✔ punto natural del adapter | AUTH+FIRESTORE+STORAGE+FUNCTIONS |
| `src/contexts/AuthContext.jsx` | `FirebaseAuthProvider`: login, registro, guest, logout, perfil, premium | `auth`, `users/{uid}`, `guests/{uid}` | `users`, `guests` | Runtime **sólo si** el flag Supabase está apagado | legacy y activo según build | ✔ `SupabaseAuthProvider` | ✔ ya es provider alternativo | AUTH+FIRESTORE |
| `src/services/opinService.js` (1.662 L) | feed, crear/editar/borrar post, likes, reacciones, comentarios, previews | `opin_posts`, `opin_comments`, `opin_actions`, `users` | idem | Runtime (ruta viva) | **feature activa pineada a Firebase** | ✔ `supabaseOpinService.js` (424 L) | ✔ con Option B/C (§8) | FIRESTORE+AUTH |
| `src/pages/OpinFeedPage.jsx`, `OpinComposerPage.jsx`, `components/opin/*`, `AdminOpinRepliesPanel.jsx` | UI OPIN | vía `opinService` | vía `opinService` | Runtime | feature activa | ✔ | ✔ | OTHER |
| `src/services/chatService.js` (1.437 L) | envío/edición/borrado de mensajes, reacciones, listeners | `rooms/{id}/messages` | idem + `deleteObject` Storage | Runtime dual | legacy+activo | ✔ `supabaseChatService.js` | ✔ rama por función | FIRESTORE+STORAGE |
| `src/services/socialService.js` (2.652 L) | privados: envío, rich, requests, contactos, notificaciones, inbox, match state | `private_chats`, `matches`, `roomPresence` | idem + `runTransaction` | Runtime dual | legacy+activo | ✔ `supabasePrivateChatService.js` | ✔ rama por función | FIRESTORE |
| `src/services/presenceService.js` | presencia por sala, typing, in-private, counts | `roomPresence` | idem | Runtime dual | legacy+activo | ✔ `supabasePresenceService.js` | ✔ | FIRESTORE |
| `src/services/userService.js` (23 KB) | perfil, búsqueda, perfiles públicos, perfil extendido | `users`, `public_user_profiles` | `users` | Runtime dual | legacy+activo | ✔ `supabaseProfileService.js` | ✔ dual | FIRESTORE |
| `src/components/chat/PrivateChatWindowV2.jsx` | ventana privada activa | Firestore legacy / Supabase activo | idem | Runtime dual | activo | ✔ | ✔ (14 guards) | FIRESTORE+STORAGE |
| `src/components/chat/PrivateChatWindow.jsx` | ventana privada antigua | — | — | **Bloqueada** si Supabase activo | legacy puro | ✔ | ✔ | FIRESTORE+STORAGE |
| `src/pages/AdminPage.jsx` | panel admin histórico + listeners | `admin_logs`, `reports`, `tickets`, `moderation_alerts` | varios | **Bloqueado** en modo Supabase | legacy puro | ✖ sin adapter admin | ✔ pantalla honesta | FIRESTORE |
| `src/pages/AdminCleanup.jsx` | borrado masivo de salas | `rooms` | `deleteDoc` | **Bloqueado** en modo Supabase | legacy peligroso | ✖ | ✔ | FIRESTORE |
| `src/components/admin/AdminChatWindow.jsx` | chat admin | colecciones admin | escritura | **Bloqueado** en modo Supabase | legacy puro | ✖ | ✔ | FIRESTORE |
| `src/services/adminService.js` | `checkUserRole`, `getUserInfo`, acciones admin | `users` | `users`, `admin_logs` | **Runtime en modo Supabase** (`AdminTicketsPage`, `TicketDetailPage`, `UserInfoCard`) | legacy que **contamina feature nueva** | ✖ | ✖ sin migrar (§6, §9) | FIRESTORE |
| `src/services/adminFeaturePulseService.js` | métricas admin | colecciones | — | Sólo en AdminPage (bloqueado) | legacy | ✖ | ✔ | FIRESTORE |
| `src/services/adminRoomHistoryService.js` | callable de reporte histórico | Functions | — | Sólo en paneles admin | legacy | ✖ | ✔ | FUNCTIONS |
| `src/services/secureUserDataService.js` | `getPrivateChatSharedContacts`, `getFavoriteAudienceCount` | Functions | — | Rama Supabase → servicio Supabase; rama Firebase → callable / `0` | legacy | ✔ | ✔ mini-adapter ya existente | FUNCTIONS |
| `src/services/userNotificationDispatchService.js` | `dispatchUserNotification` | Functions | — | No-op en modo Supabase | legacy | ✔ | ✔ | FUNCTIONS |
| `src/services/messageDeliveryService.js` | receipts de entrega/lectura | `rooms/…/messages` | `message_receipts` / `deliveredTo`+`readBy` | Runtime dual (early return) | activo | ✔ | ✔ | FIRESTORE |
| `src/services/tarjetaService.js` (1.693 L) | Baúl/tarjetas + callables | `tarjetas`, `matches` | idem | Runtime **dormido** (`ENABLE_BAUL=false`) | legacy/futuro | ✔ `supabaseBaulService.js` | ✔ | FIRESTORE+FUNCTIONS |
| `src/services/ticketService.js` (1.121 L) | tickets + logs + RPC | `tickets` | idem + `runTransaction`, `writeBatch` | Runtime dual | activo | ✔ | ✔ | FIRESTORE |
| `src/services/systemNotificationsService.js` | notificaciones de sistema | `systemNotifications` | idem | Runtime dual | activo | ✔ (`notifications`) | ✔ | FIRESTORE |
| `rewardsService`, `verificationService`, `badgeService`, `eventosService`, `forumService`, `esenciasService`, `featuredAdsService`, `topParticipantsService`, `analyticsService`, `limitService`, `sanctionsService`, `moderationService`, `moderationAIService`, `antiSpamService`, `blockService`, `reportService`, `eventTrackingService`, `chatStatesService`, `contactSafetyTelemetryService`, `pushNotificationService` | lógica de dominio completa | colecciones Firestore del dominio | idem | Runtime dual (20 archivos, branch Supabase por función) | activo | ✔ | ✔ | FIRESTORE / FUNCTIONS |
| `src/services/activityService.js` | `getUserActivityStats` | `users` | — | **Runtime sólo-Firebase** (`ActivityDashboardModal`) | feature en uso **sin equivalente** | **✖** | ✖ hasta migrar | FIRESTORE |
| `src/utils/adminDebugger.js`, `src/utils/ticketPermissionDebugger.js` | diagnóstico admin | `users`, `tickets` | — | Sólo en `AdminPage` (bloqueado) | depuración | ✖ | ✔ | FIRESTORE |
| `src/utils/chatDiagnostics.js`, `src/utils/cleanupSpamMessages.js`, `src/lib/avatars/avatarStorage.js` | diagnóstico / limpieza / avatares | colecciones | borrado | **Muerto** (0 importadores) | legacy | n/a | ✔ | FIRESTORE |
| `photoUploadService.BACKUP/.OPTIMIZADO.js`, `presenceService.js.backup/.disabled`, `botCoordinator.js.backup`, `multiProviderAIConversation.js.backup`, `ChatPage.backup.jsx`, `LobbyPage.jsx.backup`, `LobbyPage.new.jsx`, `AuthContext.backup.jsx` | — | — | — | **Muerto** (0 importadores) | legacy | n/a | ✔ | OTHER |
| `src/components/baul/BaulPromoCard.jsx`, `TarjetaEditor.jsx` | promo/edición del Baúl | `room_presence`, `baul_cards` / Firestore legacy | media Supabase | Runtime dual | activo (Baúl dormido) | ✔ | ✔ | FIRESTORE |
| `src/components/layout/Header.jsx`, `AvatarMenu.jsx` | no leídas, avatar, menú | Firestore legacy + Supabase | — | Runtime dual | activo | ✔ | ✔ | FIRESTORE |
| `src/App.jsx` | `RewardInboxListener` | `rewards` sólo si `!isSupabaseAuthEnabled()` | — | Runtime dual | activo | ✔ | ✔ | FIRESTORE |
| `firestore.rules` (67 KB) | seguridad de escritura Firestore | — | — | Sólo en modo Firebase | legacy | ✖ | ✔ (no se toca) | OTHER |
| `functions/index.js` (16 exports) | triggers + callables | Firestore/Storage | Firestore | Sólo en modo Firebase | legacy | parcial | ✔ | FUNCTIONS |
| **Realtime Database** | — | — | — | **NO SE USA** (0 imports de `firebase/database` en `src/`) | — | n/a | n/a | RTDB |
| **Hosting** | — | — | — | `firebase.json` existe, pero el deploy activo es **Vercel** (`vercel.json`, `.vercel/project.json` → `pagina-gay.`) | legacy | n/a | ✔ | HOSTING |

**Clasificación por tipo (audit_1):**

| Tipo | Módulos afectados | Comentario |
|---|---|---|
| `AUTH` | `config/firebase.js`, `AuthContext.jsx`, `opinService.js`, y 4 usos en `ChatPage.jsx` (todos guardados por `!isSupabaseAuthEnabled()`) | Firebase Auth es **el único** requisito real de escritura Firestore: las rules exigen `request.auth.uid` |
| `FIRESTORE` | 40 de los 53 módulos | núcleo del legacy |
| `REALTIME DATABASE` | 0 | no usado |
| `STORAGE` | `config/firebase.js`, `chatService.js` (`deleteObject`), `PrivateChatWindow.jsx`, `PrivateChatWindowV2.jsx`, `photoUploadService.BACKUP/OPTIMIZADO` | **no** se detectó media histórica dependiente de Firebase Storage (ver §8) |
| `FUNCTIONS` | `secureUserDataService.js`, `userNotificationDispatchService.js`, `adminRoomHistoryService.js`, `tarjetaService.js` + `functions/index.js` | 4 puntos; 3 ya neutralizados en modo Supabase |
| `HOSTING` | `firebase.json` | irrelevante: el hosting activo es Vercel |

### 3.3 Topología de escritura (respuesta explícita a “¿hay dual-write?”)

Se revisaron todos los caminos de escritura de los módulos duales (`chatService.sendMessage`, `messageDeliveryService.markDelivered/markRead`, `userService`, `socialService`, `opinService`, `ticketService`, `rewardsService`, etc.). El patrón es **exclusivo con salida temprana**:

```js
// src/services/chatService.js:527
export const sendMessage = async (roomId, messageData, …) => {
  if (!isSupabaseAuthEnabled() && (!isFirebaseConfigured || !db)) throw new Error('CHAT_BACKEND_UNAVAILABLE');
  if (isSupabaseAuthEnabled()) {
    const result = await supabaseChatService.sendMessage(roomId, { ... });
    if (result?.error) throw result.error;
    return result?.message || null;            // ← return: nunca sigue a Firestore
  }
  /* rama Firebase legacy */
};
```

```js
// src/services/messageDeliveryService.js:84
if (isSupabaseAuthEnabled()) { … upsert en message_receipts …; return; }
/* rama Firestore legacy: updateDoc(deliveredTo/readBy) */
```

**Resultado:** ningún módulo escribe simultáneamente en Firestore y Postgres; no hay reconciliación, ni compensación, ni cola de sincronización. Tampoco existe `mergeFeed` ni traducción de identidad en runtime. **Esto es la evidencia más fuerte a favor de que la frontera sí puede quedar limpia.**

## 4. AUDIT 2 — SUPABASE_DEPENDENCY_MATRIX

Estado por dominio. `M` = migración SQL · `S` = servicio cliente · `C` = consumidores reales · `G` = gate.

| Dominio | M | S | C (consumidores) | G | Estado real |
|---|---|---|---|---|---|
| **Auth** | `001` (`profiles` + trigger `handle_new_user_profile`) | `supabaseAuthService.js` (email, password, anónimo, reset, refresh) | `SupabaseAuthProvider.jsx` → `AuthContext.AuthProvider` | `isSupabaseAuthEnabled()` | **Completo.** `ensureSupabaseAuth()` no depende de ningún UID Firebase |
| **Profiles** | `001` (`profiles`, `profile_private_settings`, `user_preferences`) | `supabaseProfileService.js` | `SupabaseAuthProvider`, `userService`, `EditProfileModal`, `PrivateChatWindowV2` | `isSupabaseAuthEnabled()` | **Completo.** `userService` mapea a un modelo “legacy” (`mapSupabaseProfileToLegacy`) |
| **OPIN posts/likes/reactions** | `003`, `007`, `036`, `037`, `038` | `supabaseOpinService.js` (424 L) | `opinService.js` (import) y `userService.getProfileData()` | `isSupabaseOpinEnabled()` → **`false` hardcodeado** | **Implementado y NO habilitado** |
| **Comments OPIN** | `003` (`opin_comments`) | `supabaseOpinService.addComment/getPostComments` | vía `opinService` (rama dormida) | `isSupabaseOpinEnabled()` | Dormido |
| **Chat rooms (público)** | `002`, `010`, `012`, `027` (`rooms`, `messages`, `message_reactions`, `room_states`) | `supabaseChatService.js` | `chatService.js` → `ChatPage`, `ChatInput`, `LobbyPage` | `isSupabaseAuthEnabled()` | **Completo y consumido** con flag encendido |
| **Private chat** | `002`, `006`, `008`, `028`, `034` (`conversations`, `conversation_members`, `private_messages`, `private_requests`, `private_typing`, `private_message_receipts`) | `supabasePrivateChatService.js` (28 KB) | `socialService.js` (28 guards) → `PrivateChatWindowV2.jsx` | `isSupabaseAuthEnabled()` | **Completo y consumido** |
| **Presence** | `001`/`004` (`room_presence` + Realtime) | `supabasePresenceService.js` | `presenceService.js` (11 guards) → `GlobalPrivateChatWindow` | `isSupabaseAuthEnabled()` | **Completo** |
| **Notifications** | `011`, `013`, `034` (`notifications`, `reports`, `moderation_actions`) | `systemNotificationsService`, `supabasePrivateChatService.subscribeToNotifications` | `Header.jsx`, `NotificationsPanel.jsx` | `isSupabaseAuthEnabled()` | **Completo.** Push FCM **desactivado** (no-op en Supabase) |
| **Media / Uploads** | `003`, `026`, `032`, `036` + `004` (policies Storage) | `supabaseMediaService.js` (buckets `avatars`, `card-media`, `chat-public`, `chat-private`) | `photoUploadService`, `ChatInput`, `TarjetaEditor`, `OpinComposerPage`, `PrivateChatWindowV2` | `isSupabaseAuthEnabled()` | **Completo.** Buckets privados con URLs firmadas de 1 h re-firmadas al leer |
| **Baúl / tarjetas** | `003`, `005`, `026`, `030`, `031`, `032` | `supabaseBaulService.js` (18 KB) | `tarjetaService`, `BaulPromoCard`, `TarjetaEditor`, `userService.getProfileData` | `isBaulRuntimeEnabled() && isSupabaseAuthEnabled()` | **Implementado pero dormido**: `ENABLE_BAUL=false` |
| **Moderación / sanciones / spam** | `009`, `010`, `013`, `023`, `033` (RPC de moderación y `admin_delete_public_message(s)`) | `moderationService`, `moderationAIService`, `antiSpamService`, `sanctionsService` | `ChatPage`, `LobbyPage`, `DenunciaModal` | `isSupabaseAuthEnabled()` | **Completo** (auditoría reducida vs. Functions) |
| **Eventos, verificación, recompensas, badges, foro, esencias, anuncios, ranking, analytics, cuotas, tickets, chat states, contact safety** | `014`–`025`, `033`, `035` | 20 servicios duales | múltiples páginas | `isSupabaseAuthEnabled()` | Rama Supabase escrita y con contrato de test |
| **Application state (tema, frases rápidas, preferencias)** | `001` (`user_preferences`) | `supabaseProfileService.updateSupabasePreferences` | `AuthContext` (rama Supabase), `userService` | `isSupabaseAuthEnabled()` | **Completo** |

**Conclusión audit_2:** el mapa Supabase está **completo a nivel de código** (43 tablas, 38 migraciones, 8 adapters, 200 ramas) y **vacío a nivel de producción** si el flag efectivo es `firebase`. La única pieza Supabase deliberadamente apagada por diseño es **OPIN**, con el motivo escrito en el propio código:

```js
// src/config/supabase.js:109-116
// OPIN está anclado a Firebase de forma deliberada:
//   · su corpus histórico vive en Firestore (chat-gay-3016f/opin_posts, ~261 docs)
//   · su rama de escritura usa Firebase Auth (auth.currentUser.uid) + reglas de Firestore
//   · una sesión de Supabase no emite token válido para esas reglas
// Por eso OPIN NO se enruta a Supabase aunque VITE_USE_SUPABASE_OPIN=true.
// Migrar OPIN a Supabase exige resolver antes la identidad (bridge) y migrar el corpus.
export const isSupabaseOpinEnabled = () => false;
```

## 5. AUDIT 3 — CROSS_DATABASE_COUPLING_MATRIX

Clases: `CLEAN_BOUNDARY` · `LIGHT_ADAPTER` · `COUPLED` · `DANGEROUS`.

| # | Operación de producto | Mecanismo real observado | Clase |
|---|---|---|---|
| C-01 | Leer feed OPIN (Firestore, `allow read: if true`) | Firestore público puro; no toca Supabase | **CLEAN_BOUNDARY** |
| C-02 | Crear/editar/borrar OPIN bajo flags Supabase | `isSupabaseOpinEnabled()` = `false` → va a Firestore; `auth.currentUser` es `null` → las rules rechazan la escritura. La feature queda **rota, no cruzada** | **COUPLED** (por pin de identidad) |
| C-03 | Enriquecer post OPIN con perfil del autor bajo flags Supabase | `opinService` llama `getPublicProfilesByIds` de `userService`; en modo Supabase esa función consulta `profiles.id` con **UIDs de Firebase** → no encuentra nada y se pierde avatar/usuario | **COUPLED** (traducción de identidad implícita y hoy fallida) |
| C-04 | Autorizar panel de tickets (`AdminTicketsPage`, `TicketDetailPage`) | `checkUserRole` y `getUserInfo` viven en `adminService.js`, **sólo-Firebase**, mientras `ticketService` ya es dual | **COUPLED** (bloquea si Firebase cae) |
| C-05 | Tarjeta de usuario en vistas admin (`UserInfoCard`) | `getUserInfo` → Firestore `users` | **COUPLED** (limitado a admin) |
| C-06 | Favoritos / contactos compartidos en privados | `secureUserDataService` ya ramifica: Supabase → `supabasePrivateChatService`; Firebase → callable. Único adapter limpio existente | **LIGHT_ADAPTER** |
| C-07 | Notificaciones de sistema | `dispatchUserNotification` no-op en Supabase; notificaciones reales por tabla `notifications` | **LIGHT_ADAPTER** |
| C-08 | Media de chat privado / público | Subida y lectura 100 % Supabase; Firestore sólo en la rama apagada | **CLEAN_BOUNDARY** |
| C-09 | Presencia y typing | Ramas exclusivas | **CLEAN_BOUNDARY** |
| C-10 | Recompensas (`RewardInboxListener`) | Firestore sólo si `!isSupabaseAuthEnabled()` | **LIGHT_ADAPTER** |
| C-11 | Login / registro / perfil nuevo | Exclusivo del proveedor activo; sin cruce | **CLEAN_BOUNDARY** |
| C-12 | `user_migration_map` (UID Firebase ↔ UUID Supabase) | Esquema existe, RLS sin policy, `revoke all`, **0 usos en runtime** | **CLEAN_BOUNDARY hoy**; riesgo latente si se usa sin diseño |
| C-13 | Historial de chats/privados/tarjetas/notificaciones anteriores | Vive sólo en Firestore; no se lee ni se migra; en modo Supabase simplemente no aparece | **CLEAN_BOUNDARY** (pérdida de continuidad, no deuda técnica) |
| C-14 | Media histórica (avatares OPIN, fotos de tarjetas) | Verificado en los dumps: avatares son `data:` URI, `api.dicebear.com` o **Cloudinary**; `imageUrl` vacío en 262/262. **No requiere Firebase Storage** | **CLEAN_BOUNDARY** |

**Sin hallazgos `DANGEROUS`.** Ningún punto requiere sincronización, compensación, dual-write, `mergeFeed` o identidad bidireccional. Las dos únicas `COUPLED` de producto (**C-02**, **C-03**) provienen de **una sola decisión**: el pin de OPIN a Firebase Auth.

## 6. AUDIT 4 — LEGACY ISLAND DESIGN

### 6.1 TARGET_ARCHITECTURE — boundary objetivo

```
┌──────────────────────────────────────────────────────────────┐
│  CHATACTIVO NUEVO                                            │
│  Supabase Auth · profiles · chat · privados · presencia      │
│  media (Storage) · notificaciones · moderación · tickets     │
│  eventos · rewards · verificación · analytics · OPIN (target)│
└──────────────────────────────────────────────────────────────┘
                    ▲
                    │  (una sola dirección: LECTURA)
        ┌───────────┴────────────┐
        │  FirebaseLegacyAdapter │  ← único punto del repo que toca Firebase
        │  readHistoricalOpin()  │
        │  readHistoricalComments()│
        │  readLegacyProfile()   │  (opcional, sólo si se decide conservarlo)
        └───────────┬────────────┘
                    ▼
        ┌────────────────────────┐
        │  FIRESTORE (read-only  │
        │  histórico, sin writes)│
        └────────────────────────┘
```

Reglas duras del boundary: **una sola importación de `@/config/firebase`** en todo `src/` (dentro del adapter), **cero ramas `if (isSupabaseAuthEnabled())`** fuera de él, **ninguna feature nueva escribe Firebase**, y el adapter **nunca** participa del camino crítico de auth/chat/privados.

### 6.2 Respuestas a las preguntas obligatorias (audit_4)

| Pregunta | Respuesta con evidencia |
|---|---|
| ¿Puede Firebase quedar detrás de UN único adapter/service? | **Sí, es alcanzable.** Es viable porque los 8 servicios `supabase*` ya tienen 0 referencias a Firebase y el punto de entrada ya está centralizado (`config/firebase.js`). Hoy **no** lo está: 53 archivos importan Firebase directamente y 42 lo combinan. |
| ¿Pueden las nuevas features ignorar Firebase? | **Sí, salvo OPIN.** Una feature nueva que use `supabase*` + `isSupabaseAuthEnabled()` no necesita Firebase… **pero sólo funciona si el build se hace en modo Supabase**, y el último build fue Firebase. Bloqueadores actuales: el default `firebase` del selector y el pin de OPIN. |
| ¿Podemos evitar dual-write? | **Sí, y ya está evitado.** Verificación en §3.3: todas las ramas son exclusivas con salida temprana. |
| ¿Podemos evitar cross-database transactions? | **Sí, ya no existen.** Ningún `runTransaction`/`writeBatch` abarca Postgres + Firestore; los existentes son locales a una sola base (`socialService` y `ticketService` los usan sólo en la rama Firebase). |
| ¿Podemos evitar Firebase UID dentro del modelo principal Supabase? | **Sí.** El modelo Supabase (`profiles.id` = UUID de `auth.users`) no contiene UID Firebase; `user_migration_map` es **privada, sin grants** y fuera del modelo principal. El único punto donde un UID Firebase contaminaría Supabase hoy es la lectura de perfiles de autores históricos de OPIN (C-03), resoluble con snapshots (`username_snapshot`, `avatar_url_snapshot`) como ya prevé `opin_comments`. |
| ¿Puede fallar Firebase sin tumbar el Chatactivo nuevo? | **Hoy: no del todo.** Ver §9. Con el adapter y la migración de OPIN: **sí**, salvo contenido/login legacy. |

**Veredicto audit_4:** el diseño de isla es **viable y de bajo riesgo estructural** (no hay dual-write, no hay transacciones cruzadas, no hay fusión de identidad), pero **no está implementado**: hoy Firebase es una dependencia entrelazada, no una isla.

## 7. AUDIT 5 — LEGACY_AUTH_COMPLEXITY

### 7.1 Análisis por eje

| Eje | Situación verificada | Costo de conservar login Firebase |
|---|---|---|
| **Session ownership** | `AuthProvider` elige **un** proveedor; Firebase y Supabase no coexisten en la misma sesión | Conservar login legacy obliga a sesión dual simultánea → rediseño del provider raíz |
| **Routing** | Rutas protegidas usan `useAuth()`; `HomeRoute` / `PremiumAccessRoute` dependen del `user` activo | Duplicar ramas de routing por proveedor de identidad |
| **Profile resolution** | `userService.getUserProfile()` ramifica por `isSupabaseAuthEnabled()`; bajo Supabase lee `profiles` por UUID | El legacy (UID Firebase) no tiene fila en `profiles`; requiere traducción por usuario |
| **Chat permissions** | Escritura Firestore exige `request.auth.uid`; escritura Supabase exige JWT de Supabase | Con login legacy activo hay que mantener **dos** modelos de permiso vivos a la vez |
| **OPIN ownership** | `opin_posts.userId` y `likedBy`/`reactions` contienen UID Firebase (40 UIDs únicos en `likedBy`) | El dueño de un OPIN histórico sólo demuestra propiedad con token Firebase → OPIN obliga a mantener Auth Firebase |
| **Supabase coexistence** | No hay tabla ni código de traducción en uso (`user_migration_map` sin lectores ni escritores) | Habría que construir y operar un bridge (no existe) |
| **Logout** | `logout()` es del proveedor activo (`signOut` Firebase o `supabaseSignOut`) | El logout tendría que cerrar dos sesiones y evitar carreras |
| **Token refresh** | Firebase renueva su ID token; Supabase tiene `autoRefreshToken: true` | Dos refrescos concurrentes → estados inconsistentes |
| **Permissions (roles/admin)** | `resolveProfileRole` lee del perfil activo; `adminService.checkUserRole` es Firestore | Roles repartidos entre dos bases mientras dure la dualidad |

### 7.2 Clasificación

**`HIGH_COMPLEXITY`.**

Motivos verificables:

1. **No existe bridge**: `exchangeSupabaseToken` no existe en `functions/index.js` y `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` no se lee en ninguna parte. Conservar el login legacy implicaría **construirlo y operarlo**.
2. **Las contraseñas de Firebase no son exportables** (hash propietario). El login legacy obliga a mantener el proveedor de identidad Firebase activo indefinidamente, no sólo el corpus.
3. **`AuthProvider` es mono-proveedor**: conservar login legacy fuerza a que gran parte del producto soporte simultáneamente dos identidades, que es exactamente el escenario que la regla del prompt marca como `HIGH_COMPLEXITY`.
4. **OPIN exige `request.auth.uid`** para escribir: si se conserva login Firebase, se conserva también la obligación de mantener Firestore como base de escritura en ese dominio.

### 7.3 Aplicación de la regla

> “Si es HIGH_COMPLEXITY, recomendar no conservar login Firebase.”

**Recomendación: NO conservar el login Firebase.** Sustituto (fuera del alcance de esta fase): corte limpio de identidad a Supabase + re-registro / recuperación de contraseña por email para cuentas antiguas, usando `user_migration_map` **sólo** como bitácora de soporte server-side, nunca como puente de sesión. La decisión de conservar o no el **login** no obliga a conservar el **corpus** (son problemas separables; ver §8).

## 8. AUDIT 6 — OPIN_OPTION_COMPARISON

### 8.1 Hechos verificados sobre el histórico (base de la comparación)

| Hecho | Evidencia |
|---|---|
| Corpus | `opin_posts` **262** + `opin_comments` **455** = **717** documentos, respaldados en `dump_opin_posts.json` (414 KB) y `dump_opin_comments.json` (466 KB) |
| Legible sin login | Sí: `firestore.rules` → `allow read: if true` en `opin_posts` y `opin_comments` |
| Escritura | Exige `request.auth.uid` (Firebase): `allow create/… if request.resource.data.userId == request.auth.uid` |
| `opin_actions` | Sólo leíble por su dueño → **no recuperable** sin la sesión Firebase de cada autor |
| Avatares | `data:` URI, `api.dicebear.com`, **Cloudinary** (`res.cloudinary.com/dw9xypbzs/…`) y vacíos. **Sin dependencia de Firebase Storage** |
| Media de posts | `imageUrl` sin valor en 262/262 → **no hay media histórica que rescatar** |
| Identidad | `userId` == `profileId` en 262/262; 167 autores únicos en comentarios; los UID aparecen además en `likedBy` (77 entradas / 40 UIDs) y `reactions` (85 docs) |
| Privacidad | **3 comentarios con teléfonos chilenos reales** (`+56 9 XXXX XXXX`) legibles públicamente; `contactValue` vacío en los 10 docs que lo declaran |
| Destino Supabase | `opin_posts`, `opin_comments`, `opin_likes`, `opin_reactions`, `opin_saves`, `opin_follows`, `opin_actions` **ya creadas**; `supabaseOpinService.js` **ya escrito** (424 L); 6 migraciones (`003`, `007`, `036`, `037`, `038`) |
| Estado actual | `isSupabaseOpinEnabled() = false` (pin explícito) |

### 8.2 Comparación de opciones

Escala 1 (mejor) – 5 (peor) por criterio.

| Criterio | **A. Firebase sigue siendo fuente histórica** | **B. Snapshot estático (JSON sanitizado, Firebase fuera del runtime OPIN)** | **C. Histórico importado a Supabase (autor snapshot + ownership opcional)** |
|---|---|---|---|
| **Complejidad de desarrollo** | 1 — hoy ya funciona; cero trabajo inicial | 2 — dump + sanitizar + lector estático | 3 — importador + dedupe + RLS + re-firmado de media |
| **Complejidad de runtime** | 5 — el feed depende de Firestore **y** de la ausencia de token Supabase | 2 — archivo estático; sin backend | 1 — una sola base, un solo proveedor |
| **Privacidad** | 5 — siguen expuestos `likedBy`/`reactions` (40 UIDs) y **3 teléfonos reales** | 4 — mejora sólo si se sanitiza a mano; el JSON puede filtrarse igual | 2 — importación redactada + snapshots + RLS, sin lectura anónima cruda |
| **Costo** | 1 — Spark $0 (con cuota de lectura y Blaze opcional) | 1 — $0 (peso estático ~0,9 MB en `/public`) | 2 — $0 de infra; costo único del importador |
| **Mantenimiento futuro** | 5 — obliga a mantener dos sistemas indefinidamente y a recordar por qué `/opin` es distinto | 3 — snapshot congelado: no se actualiza, pero no se rompe | 1 — un solo backend, sin excepciones |
| **Riesgo de confusión de agentes** | 5 — máximo: único dominio con tercer modo y con `isSupabaseOpinEnabled()` fija en `false` | 3 — el snapshot se entiende, pero el histórico queda fuera del modelo | 1 — OPIN se comporta como el resto |
| **Libertad de rediseño** | 5 — el rediseño queda condicionado a no romper la lectura Firestore | 4 — un snapshot no acepta likes/comentarios ni cambios de forma | 1 — modelo relacional completo y editable |
| **Uso de frontend Lovable / Magic Patterns** | 2 — viable (la data se sigue leyendo), pero con dos fuentes conviviendo | 4 — el front tendría que manejar snapshot + Supabase para posts nuevos | **1 — una sola fuente; el front se rediseña libremente** |
| **Esfuerzo (orden de magnitud)** | 0 — pero paga deuda para siempre | 1–2 días | 3–5 días |
| **Reversible** | — | Sí (el dump original queda intacto) | Sí (el dump original queda intacto) |

### 8.3 Recomendación OPIN

**Opción C**, con la Opción B como artefacto intermedio obligatorio:

1. Importar los 717 documentos, **redactando los 3 teléfonos** y **descartando `likedBy`/`reactions`** (o degradándolos a contadores), guardando `username_snapshot` y `avatar_url_snapshot`.
2. Conservar el dump original fuera de git (ya está en el `.gitignore` de `_auditoria_opin_firebase_supabase/`) como seguro, y **no** incluir los 3 comentarios con PII en ningún artefacto compartible.
3. Poner `isSupabaseOpinEnabled()` en `true` **sólo después** de verificar paridad visual del feed Supabase con los 717 documentos.
4. `opin_actions` no se migra: es historial de edición/borrado, no recuperable. Documentar la pérdida.
5. Sólo entonces Firebase deja de participar en el runtime de OPIN.

## 9. AUDIT 7 — FAILURE ISOLATION

Prueba conceptual: **si Firebase queda caído o inaccesible mañana, ¿qué deja de funcionar?**

### 9.1 Escenario 1 — build actual (modo FIREBASE, el del último artefacto)

| Superficie | Resultado |
|---|---|
| Login / registro / invitado | **ROTO** |
| Perfiles y navegación autenticada | **ROTO** |
| Chat público, privados, presencia | **ROTO** |
| OPIN | **ROTO** |
| Subida de media | **ROTO** (rama Firebase) |
| Admin, tickets, recompensas, eventos, foro, verificación, analytics | **ROTO** |
| **Clasificación** | **`FIREBASE_IS_NOT_ISOLATED`** — esperable: hoy el producto **es** Firebase |

### 9.2 Escenario 2 — build en modo SUPABASE (flags encendidos)

| Superficie | Resultado |
|---|---|
| Registro nuevo, login, perfil | **CONTINÚA** |
| Chat público, privados, presencia, receipts | **CONTINÚA** |
| Media / uploads (Storage) | **CONTINÚA** |
| Notificaciones in-app | **CONTINÚA** |
| Reacciones, eventos, tickets, foro, esencias, rewards, verificación, badges, analytics, cuotas, moderación, denuncias, Baúl (si se enciende) | **CONTINÚA** |
| Navegación y landings SEO | **CONTINÚA** |
| **OPIN** (feed, comentarios, likes, reacciones, compositor) | **DEJA DE FUNCIONAR** |
| Perfiles de autor en el feed OPIN | **DEGRADADO** incluso con Firestore vivo (C-03) |
| Rol admin en paneles de tickets | **DEJA DE FUNCIONAR** (`checkUserRole` Firestore) |
| Push real (FCM) | ya desactivado por diseño en modo Supabase |
| Login de usuarios antiguos | **NO EXISTE** en Supabase (ni antes ni después de la caída) |

**Clasificación:** `FIREBASE_IS_NOT_ISOLATED` en ambos escenarios. La distancia al ideal es **acotada y enumerable**: 1 dominio de producto (OPIN) + 1 helper de autorización admin (`adminService`) + 1 servicio de métricas (`activityService`).

### 9.3 Test conceptual objetivo (criterio de aceptación futuro)

> Con `VITE_AUTH_PROVIDER=supabase`, bloquear `*.googleapis.com` y verificar que registro, login, perfil, chat público, privados, presencia, subida de foto, notificaciones, tickets, eventos y navegación funcionan **sin una sola llamada a Firestore**. Sólo `/opin` (y, si se decide conservarlo, contenido legacy) puede degradarse.

Hoy: **no cumplido**. Tras el plan de §12: **cumplible**.

## 10. AUDIT 8 — AGENT DEVELOPMENT IMPACT

### 10.1 Métricas medidas (audit_8)

| Medida solicitada | Valor | Evidencia |
|---|---|---|
| Nº de módulos compartidos (ambas bases) | **42** | Archivos que importan `@/config/firebase` **y** `@/config/supabase` |
| Nº de ramas condicionales Firebase/Supabase | **200** ramas `if (isSupabaseAuthEnabled())` sobre 235 ocurrencias, en 51 archivos | Barrido de `src/` |
| Nº de modelos de datos duales | **2** (Firestore: 22 colecciones / 147 refs · Supabase: 43 tablas / 197 refs) + 1 mapper explícito (`mapSupabaseProfileToLegacy`) y varios implícitos por dominio | Conteo de colecciones/tablas |
| Nº de puntos de traducción de identidad | **1 implícito y roto** (C-03: UID Firebase consultado contra `profiles.id` UUID). **0** implementados correctamente; `user_migration_map` sin uso | §5 |
| Nº de features que exigen ambas bases | **3** (OPIN con perfiles; panel de tickets admin; métricas de actividad por usuario) | §5, §9.2 |
| Nº de adapters | **8** `supabase*` (Auth, Profile, Chat, PrivateChat, Presence, Media, Baul, Opin) + **1** mini-adapter (`secureUserDataService`) + **1** selector de proveedor (`AuthProvider`) | `src/services/supabase*.js` |
| Archivos sólo-Firebase sin equivalente | **11** (incluye 5 muertos) | §3.1 |
| Bandera real de proveedor | **1** (`VITE_AUTH_PROVIDER`), ausente del repo; **8 banderas declaradas sin efecto** | §2.3 |
| Tests que fijan la estructura dual | `supabase-migration-contract` y `public-surface-contract` **exigen** que existan tanto `if (!isSupabaseAuthEnabled())` como ramas Supabase concretas (p. ej. `expect(appSource).toContain('isSupabaseAuthEnabled() || !user?.id || user?.isGuest || user?.isAnonymous')`) | `tests/*.test.js` |

### 10.2 Lectura del impacto operativo

El problema descrito por el propietario (“agentes trabajando constantemente con dos backends”) **está confirmado y cuantificado**, pero su causa es más precisa de lo que parece:

1. **Causa raíz nº 1 — banderas fantasma.** Un agente que lee `.env` / `.env.qa.local` cree controlar el backend con `VITE_DATA_BACKEND`, `VITE_CHACTIVO_IDENTITY_SOURCE`, `VITE_USE_SUPABASE_*`. Ninguna se usa. El único control real no está escrito en ningún lado. Esto genera decisiones equivocadas **antes** de tocar una línea de código.
2. **Causa raíz nº 2 — ramas intercaladas en 42 módulos.** Para tocar chat, privados, tickets, rewards o foro, el agente **debe** entender las dos rutas, aunque sólo se use una.
3. **Causa raíz nº 3 — contratos de test que fijan la dualidad.** Un refactor de aislamiento romperá tests que hoy exigen la estructura dual (`supabase-migration-contract`, `public-surface-contract`, `cards-service-contract` con su mención “Firebase-first”).
4. **Causa raíz nº 4 — OPIN como excepción permanente.** Es el único dominio con un tercer modo y un gate hardcodeado en `false`.
5. **Atenuante real:** el costo de *entender* Firebase es alto, pero el costo de *cambiarlo* es bajo y está contenido (sin dual-write ni transacciones cruzadas). Es deuda de **legibilidad y de decisiones**, no de integridad de datos.

### 10.3 Aplicación de la regla de recomendación

> “Si cada futura feature exige conocer ambas bases, Firebase está obstaculizando la migración aunque técnicamente funcione.”

Hoy una feature nueva **no** exige conocer Firestore si se implementa como Supabase-only… salvo que (a) el build siga en modo Firebase, (b) el agente lea las banderas fantasma, o (c) la feature toque OPIN o los paneles admin de tickets. Es decir: **Firebase obstaculiza hoy de forma parcial y evitable**, no de forma estructural.

**Recomendación audit_8:** cerrar las 4 causas raíz en este orden: (1) una sola bandera documentada → (2) adapter único → (3) tests de contrato reescritos hacia el boundary → (4) OPIN migrado.

## 11. DECISION MATRIX Y ESTADO FINAL

### 11.1 Evaluación de la matriz del prompt

| Condición | ¿Se cumple hoy? | Evidencia |
|---|---|---|
| **KEEP_FIREBASE_LEGACY** | | |
| no dual writes | ✔ | §3.3 (ramas exclusivas con `return`) |
| no cross-db transaction | ✔ | §6.2 (no hay transacción que abarque ambas bases) |
| legacy access behind isolated adapter | **✘** | 53 importadores directos; 42 módulos duales; no existe adapter |
| new features Supabase-only | **✘** | OPIN pineado; admin por Firestore; build por defecto Firebase |
| Firebase failure does not break new system | **✘** | §9.2 (OPIN + admin tickets caen) |
| legacy Auth complexity SIMPLE/MODERATE | **✘** | `HIGH_COMPLEXITY` (§7) |
| **→ Resultado** | **NO CUMPLE** | |
| **REMOVE_FIREBASE_RUNTIME** | | |
| features require both databases | **parcial** | sólo 3 puntos (C-02, C-03, C-04) |
| identity deeply coupled | **✘** | no hay bridge; `user_migration_map` sin uso |
| agents need repeated surgical safeguards | ✔ | 200 ramas + contratos que fijan la dualidad + 8 banderas fantasma |
| dual models contaminate new code | ✔/parcial | 42 módulos; 2 modelos; 1 mapper explícito |
| Firebase outage breaks Supabase-era features | **parcial** | sólo OPIN y admin tickets |
| **→ Resultado** | **NO CUMPLE (aún)**: la mitad de las condiciones dependen de trabajo pendiente, no de un impedimento estructural | |
| **HYBRID_TEMPORARY** | | |
| El boundary puede volverse limpio | ✔ | 8 adapters Supabase sin Firebase + sin dual-write + sin transacciones cruzadas |
| Se requiere un periodo corto de migración | ✔ | 4 causas raíz acotadas y enumerables (§10.2) |
| **→ Resultado** | **CUMPLE** | |

### 11.2 Respuesta a la pregunta central del propietario

> ¿Puede quedar perfectamente encapsulado, de manera que las nuevas funcionalidades puedan desarrollarse como si Firebase prácticamente no existiera?

**Hoy: NO.** **Con un trabajo acotado: SÍ.** No hay ningún impedimento *estructural*: no hay dual-write, no hay transacciones cruzadas, no hay fusión de identidad, no hay media histórica atrapada en Firebase Storage y las 8 piezas de infraestructura Supabase ya están escritas y son puras. Lo que falta es **cerrar la frontera y retirar la excepción de OPIN**, no desenredar datos.

### 11.3 ESTADO FINAL (uno solo)

```
CH01_HYBRID_TEMPORARY
```

**Significado aplicado a este repositorio:** Firebase y Supabase pueden coexistir sin riesgo de integridad de datos, pero **Firebase todavía no es una isla**: falta migrar OPIN, retirar el login Firebase (que es `HIGH_COMPLEXITY` y por regla no debe conservarse), resolver la autorización admin que hoy depende de Firestore, y colapsar las 42 ramas duales detrás de un único adapter, con una sola bandera documentada.

**Sub-veredictos (no son estados finales, son recomendaciones):**

| Tema | Recomendación |
|---|---|
| Login Firebase legacy | **No conservar** (`HIGH_COMPLEXITY`). Corte limpio a Supabase + re-registro/recuperación por email. `user_migration_map` sólo como bitácora server-side |
| Histórico OPIN | **Opción C** (importar a Supabase, ya existe el destino y el servicio), con Opción B como artefacto intermedio y **redacción obligatoria de los 3 teléfonos** |
| Firebase a futuro | **No requiere eliminación inmediata.** Puede quedar como isla **read-only** tras el plan; y si el propietario quiere cero mantenimiento, el exit es barato precisamente porque el corpus es autosuficiente (Opción C) |

### 11.4 Evidence risk (por qué el veredicto no es un estado de bloqueo)

El único dato que este informe **no pudo verificar** es la variable de entorno `VITE_AUTH_PROVIDER` **en Vercel**. Todo lo demás es verificable en el repo. Este dato no cambia la decisión: si el flag estuviera encendido en producción, cambia *qué* está roto (OPIN) pero **no** cambia *qué falta* para aislar Firebase. Por eso el veredicto es `HYBRID_TEMPORARY` y no `BLOCKED`.

**Verificación pendiente sugerida (no ejecutada en esta fase):** confirmar en el panel de Vercel si existe `VITE_AUTH_PROVIDER` y su valor. Es una lectura, no una escritura, y no toca ninguna base de datos.

## 12. REQUIRED FINAL OUTPUTS

### 12.1 Índice de los 10 entregables exigidos

| Entregable | Sección |
|---|---|
| `FIREBASE_DEPENDENCY_MATRIX` | §3 (3.1 cifras · 3.2 matriz por archivo · 3.3 topología de escritura) |
| `SUPABASE_DEPENDENCY_MATRIX` | §4 |
| `CROSS_DATABASE_COUPLING_MATRIX` | §5 (C-01 … C-14) |
| `LEGACY_AUTH_COMPLEXITY` | §7 = **`HIGH_COMPLEXITY`** |
| `OPIN_OPTION_COMPARISON` | §8 (A/B/C × 10 criterios) → recomendación **Opción C** |
| `TARGET_ARCHITECTURE` | §6.1 (diagrama) + §6.2 (reglas duras) |
| `FILES_TO_ISOLATE` | §12.2 |
| `FILES_TO_MIGRATE` | §12.3 |
| `FILES_TO_DELETE_LATER` | §12.4 |
| `RECOMMENDED_SEQUENCE` | §12.5 |

### 12.2 FILES_TO_ISOLATE (deben quedar detrás del adapter único)

| Archivo | Motivo |
|---|---|
| `src/config/firebase.js` | Único punto de inicialización: pasa a ser **privado del adapter** |
| `src/services/legacy/FirebaseLegacyAdapter.js` | **A crear** (no en esta fase): `readHistoricalOpin()`, `readHistoricalComments()`, `readLegacyProfile()` |
| `src/services/opinService.js` | Hoy mezcla Firestore + Supabase + `auth.currentUser`; la parte Firebase debe salir al adapter |
| `src/pages/OpinFeedPage.jsx`, `OpinComposerPage.jsx`, `components/opin/OpinCard.jsx`, `OpinCommentsModal.jsx`, `AdminOpinRepliesPanel.jsx` | Deben consumir el servicio de dominio, nunca Firestore directo |
| `src/services/adminService.js` | `checkUserRole` / `getUserInfo` (sólo-Firebase) → adapter legacy o migración a `profiles.profile_role` |
| `src/utils/adminDebugger.js`, `src/utils/ticketPermissionDebugger.js` | Diagnóstico Firestore dentro de superficies admin |
| `src/pages/AdminPage.jsx`, `AdminCleanup.jsx`, `components/admin/AdminChatWindow.jsx`, `components/admin/UserInfoCard.jsx` | Superficies legacy: mantener el bloqueo actual o mover al adapter |
| `src/services/activityService.js` | Sólo-Firebase; aislar hasta migrar |
| `src/services/secureUserDataService.js`, `src/services/userNotificationDispatchService.js` | Ya son mini-adapters: formalizarlos como frontera |
| `src/contexts/AuthContext.jsx` (`FirebaseAuthProvider`) | Debe salir del camino productivo si se sigue la recomendación de §7.3 |

### 12.3 FILES_TO_MIGRATE (imprescindible antes de declarar la isla limpia)

| Orden | Archivo / activo | Destino | Nota |
|---|---|---|---|
| 1 | `src/config/supabase.js` → `isSupabaseOpinEnabled()` | dejar de devolver `false` | tras importar el corpus (§8.3) |
| 2 | Corpus histórico: `opin_posts` 262 + `opin_comments` 455 | tablas Supabase ya creadas | con redacción de los 3 teléfonos y descarte de `likedBy`/`reactions` |
| 3 | `src/services/opinService.js` | delegar 100 % a `supabaseOpinService` | retirar ramas Firestore de OPIN |
| 4 | `src/services/userService.js::getPublicProfilesByIds` | perfiles Supabase por UUID | elimina el punto C-03 |
| 5 | `src/services/adminService.js::checkUserRole` + `AdminTicketsPage.jsx` + `TicketDetailPage.jsx` + `UserInfoCard.jsx` | `profiles.profile_role` / RLS | elimina C-04 y C-05 |
| 6 | `src/services/activityService.js` | tabla/consulta Supabase | único servicio de dominio sin equivalente |
| 7 | `src/config/firebase.js` como dependencia de build | dejar de importarse fuera del adapter | cierra la frontera |
| 8 | Las 42 ramas `if (isSupabaseAuthEnabled())` | eliminadas por reducción a la rama Supabase | 200 ramas → 0 fuera del adapter |
| 9 | `tests/supabase-migration-contract.test.js`, `public-surface-contract.test.js`, `cards-service-contract.test.js` | contratos reescritos hacia el boundary | hoy **exigen** la dualidad y bloquean el aislamiento |
| 10 | Banderas fantasma en `.env`, `.env.local`, `.env.qa.local` | una sola bandera documentada | `VITE_AUTH_PROVIDER` (+ `VITE_ENABLE_SUPABASE`) |

### 12.4 FILES_TO_DELETE_LATER (código muerto verificado: 0 importadores)

| Archivo | Verificación |
|---|---|
| `src/services/photoUploadService.BACKUP.js` | 0 referencias en `src/` |
| `src/services/photoUploadService.OPTIMIZADO.js` | 0 referencias |
| `src/services/presenceService.js.backup` | 0 referencias |
| `src/services/presenceService.js.disabled` | 0 referencias |
| `src/services/botCoordinator.js.backup` | 0 referencias |
| `src/services/multiProviderAIConversation.js.backup` | 0 referencias |
| `src/pages/ChatPage.backup.jsx` | 0 referencias |
| `src/pages/LobbyPage.jsx.backup`, `src/pages/LobbyPage.new.jsx` | 0 referencias |
| `src/contexts/AuthContext.backup.jsx` | 0 referencias |
| `src/utils/chatDiagnostics.js` | 0 referencias |
| `src/utils/cleanupSpamMessages.js` | 0 referencias |
| `src/lib/avatars/avatarStorage.js` | 0 referencias (utilidad Firebase legacy) |
| `src/components/chat/PrivateChatWindow.jsx` | **sólo tras cerrar la era legacy**: hoy lo referencia `ChatPage.backup.jsx` y está bloqueado en modo Supabase |
| Raíz del repo: `_a.js`, `_b.js`, `_chk.cjs`, `_enc.cjs`, `_eol.cjs`, `_eolset.cjs`, `_find.cjs`, `_g2.cjs`, `_grep.cjs`, `_hash.cjs`, `_patch.cjs`, `_read.cjs`, `_w.cjs`, `_z.txt`, `nul`, `find-issue.cjs`, `find-paren.cjs` | Scripts de scratch de tareas pasadas; no participan del build |

**No se borra nada en esta fase.** La lista existe para la limpieza posterior.

### 12.5 RECOMMENDED_SEQUENCE

Fase A2 **no ejecuta** ninguno de estos pasos; sólo los define.

| # | Paso | Por qué en este orden | Riesgo si se omite |
|---|---|---|---|
| 0 | **Verificar `VITE_AUTH_PROVIDER` en Vercel** (sólo lectura) | determina qué está vivo hoy | Se planifica a ciegas |
| 1 | **Una sola bandera documentada**: `VITE_AUTH_PROVIDER` + `VITE_ENABLE_SUPABASE`; documentar/retirar las 8 banderas fantasma | elimina la causa raíz nº 1 de errores de agentes (§10.2) | Siguen existiendo features que “no aparecen” sin razón |
| 2 | **Migrar histórico OPIN (Opción C)** + redacción de PII + activar `isSupabaseOpinEnabled()` | es el único dominio de producto atrapado | `/opin` sigue siendo la excepción permanente |
| 3 | **Retirar `getPublicProfilesByIds` con UID Firebase del camino OPIN** | cierra C-03, última traducción implícita de identidad | Perfiles rotos en el feed Supabase |
| 4 | **Migrar autorización admin** (`checkUserRole` → `profiles.profile_role`) | cierra C-04/C-05 y libera `adminService.js` | Tickets admin dependen de Firebase |
| 5 | **Decisión de identidad**: NO conservar login Firebase → corte limpio + re-registro/recuperación por email; `user_migration_map` sólo bitácora server-side | `HIGH_COMPLEXITY`: cuanto antes, más barato | Se paga un bridge innecesario |
| 6 | **Crear `FirebaseLegacyAdapter`** y mover allí las dependencias legacy restantes | convierte “dependencia” en “isla” | La frontera sigue difusa |
| 7 | **Colapsar las 42 ramas duales** eliminando la rama Firebase de las features ya migradas | 200 ramas → 0 fuera del adapter | Los agentes siguen leyendo dos backends |
| 8 | **Reescribir los contratos de test** hacia el boundary | hoy los tests **prohíben** el aislamiento | El refactor rompe CI |
| 9 | **Verificar el test conceptual de §9.3** (bloqueo de `*.googleapis.com`) | criterio objetivo de “isla limpia” | Se declara éxito sin prueba |
| 10 | **Decisión final**: `KEEP_FIREBASE_LEGACY` (isla read-only opcional) o `REMOVE_FIREBASE_RUNTIME` (exit) | decisión del propietario, con datos ya limpios | — |
| 11 | **Limpieza**: borrar `FILES_TO_DELETE_LATER` | reduce ruido para agentes | Deuda de lectura permanente |

**Criterio de éxito del plan:** cualquier feature nueva se implementa tocando **sólo** servicios `supabase*` y componentes; ningún agente necesita abrir un archivo que importe `firebase/*`; y la caída de Firebase deja intacto todo el producto salvo, opcionalmente, el histórico legacy.

---

## STOP

Auditoría A2 finalizada en **modo READ_ONLY**. No se modificó Firebase, Supabase, reglas, migraciones, despliegues ni configuración de facturación. No se migró nada, no se eliminó Firebase y no se modificó Supabase. El único archivo escrito es este informe.

Estado emitido (único):

```
CH01_HYBRID_TEMPORARY
```

