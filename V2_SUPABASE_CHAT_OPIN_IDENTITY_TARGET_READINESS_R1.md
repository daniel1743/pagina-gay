# V2 · SUPABASE — READINESS DE DESTINO PARA CHAT PÚBLICO, OPIN HISTÓRICO E IDENTIDAD LEGACY

```
GATE_ID      = V2_SUPABASE_CHAT_OPIN_IDENTITY_TARGET_READINESS_R1
AGENTE       = AGENTE 2
MODO         = STRICT READ ONLY
PRIORIDAD    = P0_CRITICAL
FECHA        = 2026-10-31 (America/Santiago)
TARGET       = Supabase Production `uvggszuvxdrdbaaedqyr` · QA `lbabocnkvdxjuddbaarn`
ENTREGABLE   = este informe
RESULTADO    = V2_SUPABASE_CHAT_OPIN_IDENTITY_TARGET_READINESS_R1_COMPLETE
```

> **En una frase:** Production está **vacía de contenido** (0 mensajes, 0 OPIN, 0
> conversaciones) y tiene las **10 salas** del catálogo V1, pero su esquema es de
> **generación legacy**, su contrato de escritura **no coincide con el cliente
> actual**, no existe **ledger de importación ni procedencia histórica**, la
> atribución de OPIN exigiría **307 identidades** y sólo existe **un bucket**
> (`user-media`) frente a los cinco que el código espera. El destino puede
> recibir datos, pero **no puede recibirlos de forma fiel, idempotente ni
> reversible** sin un delta de esquema y contrato previo. QA tampoco sirve como
> ensayo: es un esquema canónico P0 distinto, con fixtures, sin tablas de mapa de
> identidad ni `opin_comments`.

---

## 1. Prueba de modo read-only

| Propiedad | Valor |
|---|---|
| Escrituras SQL remotas | **0** |
| DDL / DML | **0 / 0** |
| RPC invocados | **0** |
| `POST` / `PATCH` / `PUT` / `DELETE` | **0 / 0 / 0 / 0** |
| Operaciones Storage | **0** (sólo `GET /storage/v1/bucket`) |
| Cambios Auth | **0** |
| Migraciones / `db push` / deploy | **0** |
| Producción modificada | **NO** |
| QA modificado | **NO** |
| Backend modificado | **NO** |
| Archivos de código modificados | **NO** |

Canales usados, todos de lectura:

1. `GET /rest/v1/` (OpenAPI PostgREST) con `service_role` — Production y QA.
2. `HEAD` + `Prefer: count=exact` para conteos agregados, sin leer filas.
3. `GET /storage/v1/bucket` con `service_role` — Production y QA.
4. Evidencia ya capturada en el repo (catálogo físico, probes, dumps de origen).

No se abrió canal SQL: esta sesión no tiene contraseña de base ni PAT de
Management API, igual que en `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3`.
Por eso **policies, constraints e índices se leen de capturas fechadas**, no de
una consulta de hoy; las columnas y funciones sí son de hoy vía OpenAPI.

### 1.1 Procedencia de la evidencia

| Evidencia | Fecha | Qué aporta | Límite |
|---|---|---|---|
| OpenAPI Production | **2026-10-31** | 31 tablas, 25 RPC, columnas y `required[]` | no expone RLS, constraints ni índices |
| Conteos REST Production | **2026-10-31** | filas por tabla | no certifica contenido semántico |
| Buckets Production/QA | **2026-10-31** | inventario real de buckets | no expone policies de Storage |
| `CHACTIVO_R2_5_STAGE_B2A_FULL_CATALOG_CAPTURE_OUTPUT.json` | 2026-10-24 | 26 tablas con policies, 10 con columnas/índices/constraints, triggers, ACL | ventana de 7 días |
| `CHACTIVO_V2_PRODUCTION_STATE_PROBE_20261025.json` | 2026-10-25 | confirma policies permisivas y funciones | sin columnas |
| `R2_EVIDENCE/10_catalog.out.json` | 2026-10-22 | FKs a identidad, publicación Realtime | previo a B2A |
| `CHACTIVO_V2_AF2_FINAL_PHYSICAL_RECONCILIATION_REPORT.md` | 2026-10-20 | delta físico OPIN/foto/auth, checks | previo a migraciones 037–040 |
| Dumps `dump_opin_posts.json` / `dump_opin_comments.json` | 2026-10-08 | 262 posts / 455 comentarios, estructura y campos | origen, no destino |
| `CHACTIVO_V1_TO_V2_MIGRATION_MATRIX_R1.md` | 2026-10-27 | estrategia por dominio y decisiones pendientes | `DESIGN_ONLY` |

### 1.2 Hallazgo colateral que condiciona toda certificación

La `VITE_SUPABASE_ANON_KEY` del repo **es rechazada con 401** por Production y
por QA (`GET /rest/v1/rooms`). La clave no está vencida por `exp`; es un JWT
`anon` no aceptado por el proyecto. La `service_role` sí funciona.

Consecuencia: **no se puede medir hoy la capacidad real de lectura/escritura de
`anon` ni de `authenticated`**. Las policies se evalúan sobre su definición
capturada, no sobre una sesión de cliente. Esto es `NECESITA CERTIFICACIÓN` y,
si la clave desplegada en Vercel tampoco fuera válida, sería un bloqueante de
runtime independiente del import.

---

## 2. Estado medido del destino (Production, 2026-10-31)

| Tabla | Filas | Lectura |
|---|---:|---|
| `rooms` | **10** | catálogo V1 exacto |
| `messages` | **0** | destino vacío |
| `message_reactions` | 0 | — |
| `message_receipts` | 0 | — |
| `conversations` | **0** | — |
| `conversation_members` | 0 | — |
| `private_messages` | **0** | — |
| `private_message_receipts` | 0 | — |
| `private_requests` | **0** | — |
| `profiles` | **4** | cuentas nuevas, no históricas |
| `auth_identity_links` | **2** | ambas `mapping_type = new_supabase` |
| `user_migration_map` | **0** | mapa legacy **sin poblar** |
| `opin_posts` | **0** | — |
| `opin_comments` | **0** | — |
| `opin_likes` / `opin_reactions` / `opin_saves` | 0 | — |
| `media_objects` | **0** | — |
| `profile_private_settings` | **0** | sin recibos de normas/edad |
| `users` (espejo legacy) | 0 | — |
| `room_presence` | 0 | — |

Salas existentes, con los mismos `id` que el catálogo V1:

```
principal · gaming · mas-30 · amistad · osos-activos ·
pasivos-buscando · versatiles · quedar-ya · hablar-primero · morbosear
```

Superficie de Production: **31 tablas**, **25 RPC** (`get_or_create_direct_conversation`,
`send_private_message`, `send_private_request`, `respond_private_request`,
`mark_private_*`, `is_conversation_member`, `r25_safe_*`, `notification_*`,
`record_opin_*`, `advisor_*`). **No** existen `app_get_rules`, `person_card`,
`onboarding_*`, `requests_*`, `private_chat_*`, `safety_*` ni `presence_*`.

### 2.1 Dos generaciones de esquema, no un solo destino

| Dominio | Production | QA (`lbabocnkvdxjuddbaarn`) |
|---|---|---|
| Generación | legacy + Step2 (CH-01) | canónica P0 / R4 |
| `messages` | 27 columnas, incluye `username`, `sender_uid`, `media jsonb`, `reply_to_id` | 11 columnas, sin `username` ni `client_id` |
| `profiles` | 23 columnas, `is_premium`, `role`, `verified` | 15 columnas, `age`, `access_restricted`, `community_policy_*` |
| `opin_posts` | 33 columnas, `body` **y** `content` | 8 columnas |
| `opin_comments` | existe (9 columnas, `body`) | **no existe** |
| `onboarding_completions` | **no existe** | existe |
| `profile_photo_versions` | **no existe** | existe |
| `auth_identity_links` / `user_migration_map` | existen | **no existen** |
| Buckets | **1** (`user-media`) | **5** (sin `avatars`) |
| Datos | 4 perfiles, 10 salas, resto 0 | fixtures: 36 perfiles, 6 salas QA, 30 onboarding, 66 versiones de foto |

**No hay un espejo producción↔QA.** Importar a QA no ensaya el esquema de
Production; importar a Production no valida el contrato P0. Cualquier plan de
cutover debe declarar a cuál de las dos generaciones apunta.

---

## 3. Chat público

### 3.1 Inventario

| Objeto | Estado | Clasificación |
|---|---|---|
| `rooms` (10, ids V1) | existe y coincide | **YA EXISTE** |
| `messages` con `id uuid`, `room_id text`, `created_at`, `timestamp`, `author_id`, `sender_uid`, `client_id`, `username_snapshot`, `media_*`, `reply_to_id` | existe | **YA EXISTE** (como contenedor) |
| FK `messages.author_id → profiles(id)` | existe | **YA EXISTE** |
| FK `messages.room_id → rooms(id)` | existe | **YA EXISTE** |
| Índices de orden `(room_id, created_at DESC)` y `(room_id, timestamp DESC)` | existen | **YA EXISTE** |
| Realtime: `messages`, `message_reactions`, `message_receipts`, `room_presence` en `supabase_realtime` | publicado (captura 2026-10-22) | **YA EXISTE** |
| Lectura cliente | `messages_select_public` (`deleted_at is null`) + `messages_public_read` | **PARCIAL** |
| Escritura cliente | policies `messages_insert_self` con `author_id = auth.uid()` | **PARCIAL** |
| Contrato de escritura del cliente actual | inserta `reply_to` y **no** envía `username` | **BLOQUEADO** |
| Idempotencia de import | índice único exige `author_id` no nulo | **FALTA** |
| Ledger / id de origen | no existe | **FALTA** |
| Media de chat | `media_path`/`media_bucket` existen; bucket `chat-public` **no existe** | **FALTA** |
| Respuestas | `reply_to_id uuid` existe, sin FK ni CHECK de misma sala; el cliente escribe `reply_to` (columna inexistente) | **NEEDS_MIGRACIÓN** |

### 3.2 RLS: policies permisivas que anulan las estrictas

La captura del 2026-10-24 y el probe del 2026-10-25 coinciden en que `messages`
tiene **12 policies**, y entre ellas dos legacy sobre rol `PUBLIC`:

```sql
-- "Anyone can read messages"  SELECT, roles {public}, USING (true)
-- "Authenticated and anonymous can create messages" INSERT, roles {public}, CHECK (true)
```

Como las policies son `PERMISSIVE`, `USING (true)` **se suma** a las demás: el
filtro de `deleted_at`, de sala activa y de autor queda neutralizado. En la
práctica:

- lectura de mensajes borrados o de salas inactivas: **permitida**;
- inserción con `author_id` arbitrario (o nulo): **permitida** a cualquier rol
  que llegue con una clave válida.

Esto **no es un problema del import** —el import usará `service_role`— pero sí
impide certificar «read capability» y «send capability» tal como las pide el
gate, y expone el contenido histórico que se importe.

### 3.3 Import de los últimos 200 mensajes por sala

**Veredicto: `PARTIAL`.** El contenedor acepta la forma; el contrato y la
identidad no.

Lo que **sí** se puede hacer sin tocar esquema:

| Dato legacy (Firestore `rooms/{room}/messages/{doc}`) | Destino | Regla |
|---|---|---|
| `timestamp` del servidor | `created_at` **y** `timestamp` | copiar el original; el trigger sólo toca `updated_at` |
| `userId` (Firebase UID) | `sender_uid` (text) | preserva el UID aunque no haya UUID canónico |
| `username`, `avatar` | `username`, `username_snapshot`, `avatar_url_snapshot` | `username` es NOT NULL y **hay que enviarlo** |
| `content`, `type`, `status`, `isGuest`, `_unauthenticated` | `content`, `type`/`message_type`, `status`, `is_guest`, `_unauthenticated` | — |
| `media` | `media jsonb` | se conserva la referencia; **no** se resuelve sin bucket |
| `replyTo` (doc id) | `reply_to_id` (uuid) | sólo tras mapear el padre |
| id del documento | `client_id` (text) **namespaced** | `roomId + ':' + docId` |

Lo que **falta**:

1. **`id`**: los doc ids de Firestore son cadenas de 20 caracteres; la PK es
   `uuid`. Sin ledger, la única forma de conservar el id legacy es
   `client_id` + UUID determinista (UUIDv5 del namespace + ruta del documento).
2. **Deduplicación con autor nulo**: los índices únicos son
   `(room_id, author_id, client_id)` y `(author_id, client_id)` con
   `client_id IS NOT NULL`. Si `author_id` es `NULL`, PostgreSQL considera los
   `NULL` distintos y **no deduplica**. El UUID determinista cubre ese hueco,
   pero es una decisión de importador, no una garantía del esquema.
3. **Nombre mostrado**: `normalizeMessage` usa **sólo** el perfil resuelto por
   `r25_safe_profile_read`; **no** cae a `username_snapshot`. Un mensaje
   importado con `author_id = NULL` se pinta como «Usuario no disponible» aunque
   el nombre histórico esté guardado. Importar sin identidad = perder el nombre
   en pantalla.
4. **Media**: `hydrateMessageMediaUrl` sólo firma si `message_type = 'image'` y
   hay `media_path` + `media_bucket`. Un `media jsonb` de Firebase no se pinta.
5. **`username` NOT NULL**: el `sendMessage` actual no envía `username`; contra
   este esquema fallaría con `23502`. La escritura viva y la de import no
   comparten payload.
6. **Columna `reply_to`**: el cliente escribe `reply_to` (jsonb, migración 027),
   pero en Production **no existe** (`42703`; sólo `reply_to_id`). Las respuestas
   del cliente actual están rotas contra el destino.

**Clasificación global:** `CHAT_PUBLIC_TARGET_READY = PARTIAL`.
`LAST_200_MESSAGES_IMPORT_READY = PARTIAL`.

---

## 4. Chat privado

| Objeto | Estado | Clasificación |
|---|---|---|
| `conversations`, `conversation_members`, `private_messages`, `private_message_receipts`, `private_requests` | existen, **0 filas** | **YA EXISTE** |
| RPC `get_or_create_direct_conversation`, `send_private_message`, `send_private_request`, `respond_private_request`, `mark_private_message_receipts`, `mark_private_conversation_read`, `is_conversation_member` | existen | **YA EXISTE** |
| Realtime `private_messages` y receipts | publicados | **YA EXISTE** |
| Members-only lectura/escritura | policies por membresía | **PARCIAL** |
| Recursión RLS (`is_conversation_member` consulta `conversation_members`, cuya policy vuelve a llamarla) | B01 **no aplicado** | **BLOQUEADO (certificación)** |
| Consentimiento en `get_or_create_direct_conversation` | crea conversación directa sin solicitud aceptada | **BLOQUEADO (contrato)** |
| `private_messages.client_id` único por `(conversation, sender, client_id)` | existe | **YA EXISTE** |
| Block interaction dentro del RPC | el cuerpo capturado consulta `blocks` | **PARCIAL** (sólo en el RPC, no en policies) |
| Receipts | tabla + RPC | **YA EXISTE** |
| Aceptar/rechazar solicitud | `respond_private_request` existe; CHECK de estados incompatible según AF2 | **NEEDS_CERTIFICACIÓN** |

Dos policies conviven por tabla (`*_member_read` y `*_member_select`), ambas
permissivas; no hay fuga cruzada conocida, pero la superficie no está
normalizada. La recursión de `conversation_members` → `is_conversation_member`
es estructural y sigue sin hotfix aplicado (confirmado por la captura del
2026-10-24 y por AF2).

**Veredicto:** `CHAT_PRIVATE_TARGET_READY = PARTIAL`. Sirve como contenedor;
no está certificado para producción ni para importar conversaciones privadas
(el gate no lo pide, pero conviene registrarlo).

---

## 5. OPIN histórico

### 5.1 Inventario del destino

`opin_posts` (33 columnas), `opin_comments` (9), `opin_likes`, `opin_reactions`,
`opin_saves`, `opin_follows`, `opin_actions`: **existen y están vacías**.

Lo que **falta** respecto de la importación histórica:

| Requisito | Estado | Clasificación |
|---|---|---|
| `opin_posts.origin` / `attribution_mode` / `historical_author_snapshot` | **no existen** | **FALTA** |
| `opin_comments.reply_to_comment_id` | **no existe** | **FALTA** |
| Estado de archivo/discusión (`display_state`, `visibility_state`, `discussion_state`) | **no existe** | **FALTA** |
| Ledger `(source_system, source_project, source_collection, source_id)` | **no existe** | **FALTA** |
| `edited_at` en posts/comments | sólo `opin_posts` tiene `updated_at`; no `edited_at` | **FALTA** |
| Autor histórico sin cuenta | `author_id uuid NOT NULL` + FK a `auth.users` | **BLOQUEADO** |
| Lectura de expirados | policy exige `is_active = true` y `expires_at > now()` | **BLOQUEADO** (archivo) |
| Comentarios legibles por el cliente | policy exige `status = 'visible'`; el cliente filtra `status = 'active'` y escribe `content` | **BLOQUEADO (contrato)** |
| Likes/reacciones históricas | `user_id` FK a `auth.users`; 0 identidades legacy | **BLOQUEADO** |

### 5.2 Delta medido contra el origen (dumps 2026-10-08)

| Métrica | Valor | Consecuencia |
|---|---:|---|
| Posts | **262** | — |
| Comentarios | **455** | — |
| Autores distintos (posts ∪ comentarios) | **307** | 307 cuentas/mapping o atribución degradada |
| Posts con `text` entre 10 y 500 | 262/262 | pasan el CHECK de `body` |
| Posts con `title` ≤ 80 | 262/262 | pasan |
| Posts con `username` ≤ 40 | 262/262 | pasan |
| Posts **expirados** a 2026-10-31 | **241/251** | invisibles con la policy actual |
| Posts sin `expiresAt` | 11 | — |
| Posts sin `intention` | **262/262** | columna NOT NULL con enum de 5 valores |
| Posts sin `contactMethod` | **252/262** | columna NOT NULL |
| Posts sin `type` | **252/262** | columna NOT NULL (default `crush`) |
| Posts sin `lastInteractionAt` | **94/262** | columna NOT NULL |
| Posts con `imageUrl` no vacío | **0/262** | media OPIN histórica: `DO_NOT_MIGRATE` correcto |
| Posts con patrón de teléfono en `text` | **26** | redacción previa obligatoria |
| Comentarios con `postId` huérfano | **18** | cuarentena o descarte decidido |
| Comentarios con campo `status` | **0/455** | el default decidirá visibilidad |
| Entradas `likedBy` | 77 | requiere identidad para explotar |
| `isSeeded` | 11 | no son contenido orgánico |
| `isAdminReply` en comentarios | 4 | autoría administrativa |

Los doc ids y los `userId` de origen **no son UUID**: 0/262 ids con forma UUID.
`postId` de comentarios referencia doc ids de Firestore, no la PK destino.

### 5.3 ¿Se puede importar sin cambiar el frontend?

**No.** Tres bloqueos independientes:

1. **Autoría** — `author_id NOT NULL` + FK a `auth.users`. Con 307 autores y 4
   perfiles, hay que decidir entre crear cuentas (mutación Auth, decisión de
   owner M3), atribuir a una cuenta de archivo (pierde autoría y enlaza mal
   perfil/request/chat) o cambiar el esquema para admitir autor histórico
   nullable + snapshot (delta AF2 §11).
2. **Archivo** — 241 posts expirados. La policy y el feed (`is_active = true`,
   `deleted_at is null`) los ocultan. Para que sean «archivo histórico» hace
   falta semántica de archivo y una superficie de lectura; hoy no existe.
3. **Comentarios** — el cliente escribe `content` y filtra `status='active'` y
   `deleted_at`; la tabla viva sólo tiene `body`, `status='visible'` y no tiene
   `deleted_at`. El cliente actual **no puede leer ni escribir** comentarios
   contra Production, importados o no.

Además, campos NOT NULL sin origen (`intention`, `contact_method`, `type`,
`last_interaction_at`) obligarían a **inventar** datos, exactamente lo que AF2
prohíbe. La alternativa correcta es un CHECK condicional por origen histórico.

**Veredicto:** `OPIN_TARGET_READY = NO` (sustrato reutilizable; import fiel no
posible sin delta de esquema y decisión de identidad).

---

## 6. Identidad

### 6.1 Lo que existe

| Objeto | Estado live (OpenAPI 2026-10-31) | Clasificación |
|---|---|---|
| `profiles` | 23 columnas, 4 filas | **YA EXISTE** |
| `profiles.id → auth.users(id)` | FK CASCADE | **YA EXISTE** |
| `auth_identity_links` | 6 columnas, 2 filas, todas `new_supabase` | **PARCIAL** |
| `auth_identity_links` acceso cliente | policy `false` para `anon`/`authenticated` | **YA EXISTE (correcto)** |
| `user_migration_map` | 10 columnas, **0 filas** | **PARCIAL** |
| `user_migration_map` policies | **0** | **YA EXISTE (service-only)** |
| Trigger de alta de perfil | no observable por OpenAPI | **NECESITA CERTIFICACIÓN** |
| Onboarding completado | **no existe** en Production | **FALTA** |
| Recibo de normas/edad | `profile_private_settings` (0 filas) | **PARCIAL** |
| Mapa legacy poblado | 0 filas | **FALTA** |

### 6.2 Divergencia repo ↔ live

Las migraciones del repo **no describen** las tablas de identidad vivas:

| Migración repo | Live |
|---|---|
| `user_migration_map(firebase_uid PK, supabase_user_id, migration_status, migration_method, imported_at, last_error_code, …)` | `(legacy_provider, legacy_uid, supabase_user_id, migration_status, source_collection, last_error, imported_at, verified_at, created_at, updated_at)` |
| `auth_identity_links` no está en ninguna migración | tabla viva con policy propia |
| `handle_new_user_profile` escribe `profiles.email` y `community_policy_accepted_at` | esas columnas **no existen** en `profiles` live |
| `user_migration_map.supabase_user_id → profiles(id)` | FK viva → `auth.users(id) ON DELETE CASCADE` |

Conclusión: **no se puede gobernar el import con las migraciones del repo**. El
shape de `user_migration_map` live es razonable para un ledger de identidad
(`legacy_provider`, `legacy_uid`, `source_collection`, `migration_status`,
`verified_at`), pero su DDL, PK/UNIQUE y grants **no están documentados** en el
repo ni medidos hoy.

### 6.3 Dos mapas, ninguna autoridad declarada

- `auth_identity_links`: `firebase_uid → supabase_user_id`, con
  `email_normalized` y `mapping_type`. 2 filas, ambas de cuentas nuevas.
- `user_migration_map`: `legacy_provider + legacy_uid → supabase_user_id`, con
  estado y colección de origen. 0 filas.

Solapamiento sin regla de precedencia. Antes de importar hay que decidir cuál es
la fuente canónica y si se escribe en ambos. `auth_identity_links` guarda un
correo normalizado: es PII y no debe exponerse ni usarse como clave de matching
sin decisión de owner.

### 6.4 Bloqueo de atribución

- Mensajes públicos: `author_id` es **nullable** → se puede importar sin
  identidad, pero el nombre se pierde en pantalla (§3.3).
- OPIN/comentarios/likes: `author_id`/`user_id` NOT NULL con FK a `auth.users`
  → **sin cuenta no hay import**.
- `profiles` no tiene `onboarding_completed` ni recibo de normas en Production;
  esos recibos viven sólo en QA (`onboarding_completions`,
  `onboarding_policy_receipts`) y en el artefacto P0 `ART05`, **no aplicado**.

**Veredicto:** `IDENTITY_TARGET_READY = PARTIAL`.
`USER_MIGRATION_MAP_STATUS = PARTIAL` (tabla existe y está vacía; sin filas, sin
DDL documentado, sin autoridad única frente a `auth_identity_links`).

---

## 7. Storage

| Bucket | Production | QA | Lo espera el código |
|---|---:|---:|---|
| `user-media` | **sí** | no | — |
| `profile-original` | **no** | sí | pipeline de foto V2 |
| `profile-blurred` | **no** | sí | pipeline de foto V2 |
| `card-media` | **no** | sí | OPIN / Baúl (`SUPABASE_MEDIA_BUCKETS.card`) |
| `chat-public` | **no** | sí | media de chat público |
| `chat-private` | **no** | sí | media de chat privado |
| `avatars` | **no** | no | `uploadProfilePhotoToSupabase` |

Además:

- La **única** policy de Storage observada es
  `storage.objects.opin_media_visible_read`, y referencia el bucket
  **`card-media`, que no existe en Production**.
- No se observan policies de `INSERT`/`UPDATE`/`DELETE` para `user-media`; sus
  grants SQL amplios no equivalen a permiso RLS de bytes.
- `media_objects` existe (11 columnas, `UNIQUE(bucket_id, object_path)`) pero no
  tiene `purpose`, hash, versión ni procedencia de import.
- El origen Firebase usaba un bucket público `chat_media`; copiar bytes al
  destino es una operación aparte, autorizada y posterior.

**Veredicto:** `STORAGE_TARGET_READY = NO`. Sin buckets ni políticas de escritura,
cualquier import que resuelva media falla; la media OPIN histórica debe seguir
`DO_NOT_MIGRATE` (0/262 con `imageUrl`).

---

## 8. Diseño de cutover (sólo lectura, no ejecutado)

> Nada de esta sección se ejecutó. El diseño asume un destino **vacío** como el
> actual: eso hace el rollback simple hoy y lo vuelve imposible en cuanto entre
> tráfico real sin ledger.

### 8.1 Precondiciones de esquema (antes de cualquier escritura)

| # | Delta | Por qué |
|---|---|---|
| P1 | Ledger privado `chactivo_private.import_ledger` con `UNIQUE(source_system, source_project, source_collection, source_id)` | sin él no hay idempotencia, delta ni rollback selectivo |
| P2 | `opin_posts`/`opin_comments`: `origin`, `attribution_mode`, `historical_author_snapshot`, `edited_at`; `author_id` nullable condicionado | autoría histórica sin cuentas |
| P3 | Semántica de archivo: `display_state`, `visibility_state`, `discussion_state`, `discussion_activity_at` + lectura de archivo | 241/251 posts expirados |
| P4 | `opin_comments.reply_to_comment_id` + índice por post/padre | discusión histórica |
| P5 | Índice de idempotencia de mensajes independiente del autor (o UUID determinista como contrato) | dedup con `author_id NULL` |
| P6 | Contrato de escritura del cliente: `username` en `messages`; `reply_to` → `reply_to_id`; comentarios `content` ↔ `body` | sin esto ni el cliente ni el import comparten forma |
| P7 | Autoridad única de mapa (`user_migration_map` vs `auth_identity_links`) y UNIQUE de `(legacy_provider, legacy_uid)` | evitar doble identidad |
| P8 | Buckets/policies de media resueltos según decisión de Storage | media de chat |

### 8.2 Orden de import

1. **Identity mapping** — export de UIDs; escribir `user_migration_map` y/o
   `auth_identity_links` con estado `pending`/`imported`. No crear cuentas sin
   decisión M3.
2. **Profiles** — sólo identidades con UUID canónico. No inventar perfiles.
3. **Rooms** — ya existen las 10; verificar `id`/`is_active` y no re-sembrar.
4. **Public messages** — por sala, últimos 200 por `timestamp` DESC y luego
   import ascendente; `client_id = roomId + ':' + docId`; `id = UUIDv5(ruta)`;
   `created_at = timestamp = origen`; `username` obligatorio; `reply_to_id` en
   segunda pasada (padres primero, misma sala).
5. **OPIN historical** — primero posts, luego comentarios, luego interacciones.
   Sólo si P2/P3 existen. Campos sin origen quedan `NULL` histórico, nunca
   defaults de producto. Filas fuera de CHECK → cuarentena con evidencia.
6. **Media mapping** — sólo si hay bucket/policy; `media_objects` por objeto con
   hash y procedencia; OPIN histórica no migra.
7. **Verification** — §8.5.
8. **Delta cutover** — §8.3, después de que el bulk cuadre.

### 8.3 Delta, duplicados e idempotencia

- **Clave de origen**: ruta completa del documento (`rooms/{room}/messages/{doc}`,
  `opin_posts/{doc}`, etc.), guardada en el ledger. El `source_id` es el doc id,
  no el UID del autor.
- **Idempotencia**: `INSERT … ON CONFLICT (id) DO NOTHING` con PK determinista;
  el ledger devuelve `already_present` si el hash no cambió y no reescribe
  interacciones nuevas ni moderación.
- **Duplicado con autor nulo**: no confiar en
  `(room_id, author_id, client_id)`; el UUID determinista es la única garantía.
- **Delta**: cursor por `(source_updated_at, doc_id)`; tombstones sólo se aplican
  si el ledger acredita que el objeto vino del origen. Una ausencia en una
  lectura parcial **no** autoriza borrar.
- **Nunca** reasignar `created_at` a `now()` ni usar `updated_at` del trigger como
  fecha de origen.

### 8.4 Frontera de rollback

| Escenario | Rollback |
|---|---|
| Antes de importar (hoy) | destino vacío; no hay nada que deshacer |
| Bulk con ledger | borrar por `import_batch` en orden inverso de FK, dentro de una transacción |
| Sin ledger | **no hay rollback selectivo**; sólo queda el vaciado total, inviable tras tráfico real |
| Delta posterior | restaurar por `destination_id` del ledger; nunca por rango de fechas |

La frontera de no retorno es la primera escritura **sin** ledger. Por eso P1 es
precondición, no mejora.

### 8.5 Verificación (SELECT read-only)

- Conteo por tabla vs origen; conteo por sala (10 salas, ≤200).
- `min(created_at)` / `max(created_at)` por sala vs export.
- Duplicados: `GROUP BY client_id HAVING count(*) > 1`; `GROUP BY id`.
- Huérfanos: `author_id` sin `profiles`; `reply_to_id` inexistente o de otra sala;
  `opin_comments.post_id` sin post; comentarios con `postId` huérfano (18 origen).
- Cobertura del ledger: filas destino = filas ledger `state='imported'`.
- Hashes: SHA-256 del export por colección vs ledger `source_hash`.
- PII: 0 teléfonos/emails en textos importados; 26 posts requieren redacción
  previa.
- Atribución: % de filas con autor canónico vs snapshot histórico.

### 8.6 Stop conditions

- Un autor de OPIN/comentario sin UUID canónico → **no se importa esa fila**.
- Un post fuera de CHECK → cuarentena, no truncar ni rellenar.
- Un comentario con `postId` huérfano → cuarentena.
- Un duplicado de `client_id`/doc id → abortar lote.
- Cualquier intento de escribir Auth/Storage sin autorización explícita → STOP.

---

## 9. Clasificación consolidada

| Dominio | Clasificación | Bloqueo principal |
|---|---|---|
| `rooms` | **YA EXISTE** | — |
| `messages` (contenedor) | **YA EXISTE** | — |
| Chat público (lectura/escritura) | **PARCIAL / BLOQUEADO** | policies `USING true`; payload sin `username`; `reply_to` inexistente |
| Chat privado | **PARCIAL** | recursión RLS B01; consentimiento |
| OPIN (contenedor) | **PARCIAL** | sin procedencia ni archivo |
| OPIN histórico fiel | **BLOQUEADO / NECESITA MIGRACIÓN** | `author_id NOT NULL`; 241 expirados; comentarios incompatibles |
| Identidad (tablas) | **PARCIAL** | mapa vacío y duplicado; DDL no documentado |
| Onboarding / normas | **FALTA** | sólo en QA/P0 design-only |
| Storage | **FALTA / BLOQUEADO** | 1 bucket; policy sobre bucket inexistente |
| Certificación RLS/constraints | **NECESITA CERTIFICACIÓN** | sin canal SQL; capturas de 2026-10-24 |
| Clave anon del cliente | **NECESITA CERTIFICACIÓN** | 401 en Production y QA |

---

## 10. SALIDA REQUERIDA

```text
CHAT_PUBLIC_TARGET_READY: "PARTIAL"
CHAT_PRIVATE_TARGET_READY: "PARTIAL"
OPIN_TARGET_READY: "NO"
IDENTITY_TARGET_READY: "PARTIAL"
STORAGE_TARGET_READY: "NO"

LAST_200_MESSAGES_IMPORT_READY: "PARTIAL"
DELTA_CUTOVER_READY: "NO"

USER_MIGRATION_MAP_STATUS: "PARTIAL"

REQUIRED_SCHEMA_GAPS:
  - "No existe ledger de importación (source_system/project/collection/source_id) ni columna de id legacy en messages/opin_posts/opin_comments"
  - "opin_posts/opin_comments sin origin, attribution_mode, historical_author_snapshot ni edited_at; author_id NOT NULL FK auth.users"
  - "Sin estado de archivo/discusión para 241/251 posts expirados; la policy los oculta"
  - "opin_comments sin reply_to_comment_id y con body/status='visible', mientras el cliente usa content/status='active'/deleted_at"
  - "messages.username NOT NULL sin default y el cliente no lo envía; messages.reply_to no existe (sólo reply_to_id)"
  - "Deduplicación de mensajes depende de author_id no nulo; con autor nulo los índices únicos no aplican"
  - "Production no tiene onboarding_completions ni onboarding_policy_receipts; profile_private_settings está vacío"
  - "user_migration_map y auth_identity_links no están definidos en las migraciones del repo y se solapan sin autoridad única"
  - "Faltan campos NOT NULL con origen real en OPIN: intention (0/262), contact_method (10/262), type (10/262), last_interaction_at (168/262)"

REQUIRED_RLS_GAPS:
  - "messages: policies legacy permisivas 'Anyone can read messages' USING(true) y 'Authenticated and anonymous can create messages' CHECK(true) anulan deleted_at, sala activa y autoría"
  - "messages: policies duplicadas (insert/update/delete por author_id, sender_uid y user_id) sin una superficie única"
  - "opin_posts_public_read exige is_active y expires_at futuro; impide leer archivo histórico"
  - "opin_comments_public_read exige status='visible'; el cliente espera 'active'"
  - "opin_likes/opin_reactions/opin_saves tienen lectura pública USING(true); importar 77+ interacciones expande UIDs visibles"
  - "profiles_public_read USING(is_active=true) expone todos los perfiles activos sin bloqueo ni elegibilidad"
  - "Storage: única policy sobre bucket card-media inexistente; sin policies de escritura para user-media"
  - "No certificable hoy: anon/authenticated reciben 401 con la clave del repo; policies leídas de captura 2026-10-24"

REQUIRED_RPC_GAPS:
  - "No hay RPC de import/backfill ni de lectura de archivo histórico OPIN"
  - "No hay RPC de mapeo/claim de identidad legacy; user_migration_map y auth_identity_links son sólo tablas"
  - "No hay send_public_message con contrato de username/reply_to_id; la escritura es INSERT directo incompatible"
  - "Production carece de requests_*, private_chat_*, safety_*, onboarding_*, person_card, app_get_rules y presence_* (sí están en QA)"
  - "opin_comments no tiene RPC ni contrato de escritura compatible (content/body)"

REQUIRED_CONTRACT_GAPS:
  - "Doc ids Firestore (20 chars) y UIDs no son UUID; no hay contrato de mapeo ni ledger"
  - "Mensajes: author_id nulo se pinta 'Usuario no disponible' aunque exista username_snapshot"
  - "Mensajes: cliente escribe reply_to (jsonb) inexistente; destino sólo tiene reply_to_id uuid sin FK"
  - "Mensajes: cliente no envía username NOT NULL; la escritura actual fallaría con 23502"
  - "OPIN: cliente lee content, la tabla viva exige body NOT NULL; comentarios usan content vs body"
  - "OPIN: expiración/archivo sin contrato de lectura; 241/251 posts quedarían invisibles"
  - "OPIN: autoría histórica sin contrato (cuenta real, autor nulo o snapshot) y 307 autores distintos"
  - "Media: referencia Firebase en media jsonb no se resuelve; el render exige media_path+media_bucket"
  - "Delta/cutover sin cursor, hash de origen ni marcador de lote"

REQUIRED_STORAGE_GAPS:
  - "Production sólo tiene el bucket user-media; faltan chat-public, chat-private, card-media, profile-original, profile-blurred y avatars"
  - "La única policy Storage referencia card-media, que no existe en Production"
  - "Sin policies INSERT/UPDATE/DELETE para user-media; grants SQL no equivalen a permiso RLS"
  - "media_objects sin purpose/hash/versión/procedencia de import"
  - "Media OPIN histórica no migrable: imageUrl vacío en 262/262"

PROPOSED_IMPORT_ORDER:
  - "0. aplicar precondiciones P1–P8 (ledger, procedencia, archivo, contrato de escritura)"
  - "1. identity mapping"
  - "2. profiles"
  - "3. rooms (ya existen: verificar, no re-sembrar)"
  - "4. public messages"
  - "5. OPIN historical"
  - "6. media mapping"
  - "7. verification"
  - "8. delta cutover"

QA_CHANGED: "NO"
PRODUCTION_CHANGED: "NO"
SQL_REMOTE_EXECUTED: "NO"
BACKEND_CHANGED: "NO"
DEPLOY: "NO"
```

---

## 11. Límites de este informe

1. **No hay canal SQL.** Constraints, índices, triggers y policies de Production
   se citan de capturas del 2026-10-22/24/25; OpenAPI de hoy confirma columnas y
   RPC, no esas propiedades. Un cambio de RLS entre el 25 y el 31 no sería
   visible aquí.
2. **No se midió Auth.** No se sabe cuántas cuentas hay en `auth.users`, ni si el
   trigger de alta vivo es el del repo (que referencia columnas inexistentes).
   Con 4 perfiles y 2 enlaces, la conclusión operativa no cambia: **no hay mapa
   legacy poblado**.
3. **No se midió runtime de chat.** No se invocó ningún RPC ni se envió ningún
   mensaje. Las afirmaciones sobre escritura son análisis estático de contrato
   (columnas NOT NULL y policies), no una prueba de extremo a extremo.
4. **La clave anon del repo no autentica** (401 en ambos proyectos). La
   capacidad real del cliente desplegado requiere que el owner confirme la clave
   vigente en Vercel.
5. **El origen de mensajes no está exportado en el repo.** Los conteos por sala
   (últimos 200) no pueden verificarse hasta que exista un export con doc ids y
   timestamps.
6. Este informe **no autoriza** ninguna escritura, migración, creación de
   cuentas, bucket o deploy. Cualquier paso de §8 requiere gate y autorización
   separados.

---

## OUTPUT

```
VEREDICTO = V2_SUPABASE_CHAT_OPIN_IDENTITY_TARGET_READINESS_R1_COMPLETE
READING   = Production es contenedor vacío con catálogo de salas correcto;
            no es destino fiel para OPIN histórico y no tiene storage de chat.
WRITES_EXECUTED = 0
DDL_EXECUTED    = 0
DML_EXECUTED    = 0
RPC_EXECUTED    = 0
AUTH_WRITES     = 0
STORAGE_WRITES  = 0
DEPLOY          = NO
```

**STOP.** No se implementan gaps, no se migra y no se ejecuta SQL de escritura.
Se espera decisión del supervisor.
