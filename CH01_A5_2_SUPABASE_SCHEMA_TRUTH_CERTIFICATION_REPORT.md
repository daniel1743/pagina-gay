# CH-01 · A5.2 — SUPABASE SCHEMA TRUTH + CONTRATO DESPLEGADO (SOLO LECTURA)

```
id:      CHACTIVO_CH01_A5_2_SCHEMA_TRUTH_REMOTE_READONLY_CERTIFICATION
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.2 — SUPABASE SCHEMA TRUTH + DEPLOYED CONTRACT CERTIFICATION
mode:    READ_ONLY_REMOTE_TRUTH_CERTIFICATION
fecha:   2026-10-19 (local -03:00)
previo:  A5.1H -> CH01_A5_1H_PASS (A5 = 7/12)
```

> **Resultado en una frase:** la introspección **read-only** del proyecto desplegado
> (`uvggszuvxdrdbaaedqyr`) demuestra que **el remoto está en una generación previa del esquema**: faltan columnas que el
> producto consulta (`messages.deleted_at`, `profiles.is_premium`, `private_messages.sender_id/client_id/deleted_at`,
> `conversation_members.left_at`, `conversations.last_message_*`), falta la tabla `private_message_receipts`, faltan los
> **RPC de privados** (y casi todo el resto del contrato RPC), y **no existe la FK `messages.author_id → profiles`** que
> el `select` canónico necesita para el embed. Los flujos certificados en navegador (A5.1G/A5.1H) pasaron contra el
> **fixture local**, no contra este proyecto. Veredicto: **`CH01_A5_2_SCHEMA_BLOCKED`** con delta exacto; **no se aplicó
> ningún cambio**.

---

## 1. Environment preflight

| Comprobación | Valor |
|---|---|
| Proyecto | `chactivo` (`package.json.name`) |
| Branch / HEAD | `integrar-cambios` · `4634076a547962c3584cf1a09f1ac8c967cacffd` |
| Supabase URL inspeccionada | `https://uvggszuvxdrdbaaedqyr.supabase.co` (project ref `uvggszuvxdrdbaaedqyr`) |
| Credencial usada | `service_role` **sólo** para `GET /rest/v1/` (OpenAPI) y `GET` con `count=exact`; `anon` para paridad |
| Secreto impreso | **ninguno** (sólo host y project ref) |
| Peticiones ejecutadas | **GET** OpenAPI + **GET** SELECT/count. **0** POST/PUT/PATCH/DELETE, **0** RPC invocados |
| Escrituras remotas | **0** |
| Entorno ambiguo | **no** (`VITE_SUPABASE_URL` de `.env` = host inspeccionado) |

**No se activa `CH01_A5_2_ENV_BLOCKED`.**

---

## 2. Required schema inventory (derivado de servicios + migraciones + flujos certificados)

| Objeto | Requerido por | Migración local |
|---|---|---|
| `profiles` | A5.1G public chat (embed autor), A5.1H miembros privados | `202608270001_identity_profiles.sql` |
| `messages` | A5.1G lectura/envío/realtime/reacciones | `202608270002_chat_private_moderation.sql` |
| `message_reactions` | A5.1G hidratación de reacciones | `202608270002` |
| `conversations` | A5.1H resolución/metadatos | `202608270002` |
| `conversation_members` | A5.1H miembros/lectura | `202608270002` |
| `private_messages` | A5.1H lectura/envío/realtime | `202608270002` |
| `private_message_receipts` | A5.1H receipts/read markers | `202608270006_private_chat_rpc.sql` |
| `room_presence` | presencia de sala (A5.1G/A5.1H) | `202608270002` |
| `notifications` | notificaciones Supabase | `202608270011_system_notifications.sql` |
| RPC `get_or_create_direct_conversation` | A5.1H apertura | `202608270006` |
| RPC `send_private_message` | A5.1H envío | `202608270006` (+`202608270028`) |
| RPC `mark_private_message_receipts` | A5.1H receipts | `202608270006` |
| RPC `mark_private_conversation_read` | A5.1H lectura | `202608270006` |

---

## 3. Column truth (remoto vs contrato)

Fuente remota: OpenAPI PostgREST (`definitions`), tipos y `required[]` (NOT NULL).

| Tabla | Requerido | Remoto | Clasificación |
|---|---|---|---|
| `messages` | `id, room_id, author_id, content, message_type, client_id, created_at, **deleted_at**, **edited_at**, **media_path/bucket/mime/size**` | `id uuid!, room_id text!, author_id uuid, content text!, message_type text, client_id text, created_at timestamptz` (+ legacy `user_id, username, type, timestamp, media, reply_to_id, status, …`) | **MISSING** (`deleted_at`, `edited_at`, `media_*`) · **CONSTRAINT_MISMATCH** (sin FK `author_id → profiles`) |
| `profiles` | `id, username, avatar_url, profile_role, comuna, **is_premium**` | 19 columnas; `is_premium` **ausente** | **MISSING** |
| `message_reactions` | `message_id, user_id, reaction, created_at` | `message_id!, user_id!, reaction!, created_at!` (PK compuesta, sin `id`) | **MATCH** (`id` no es requerido por el producto) |
| `conversations` | `id, created_at, updated_at, **last_message_at**, **last_message_preview**, **last_message_sender_id**` | `id, conversation_type, created_by, title, is_active, created_at, updated_at` | **MISSING** (`last_message_*`, `kind`, `direct_key`) |
| `conversation_members` | `conversation_id, user_id, member_role, joined_at, last_read_at, **left_at**` | 5 columnas sin `left_at`/`muted` | **MISSING** (`left_at`; el producto filtra `.is('left_at', null)`) |
| `private_messages` | `id, conversation_id, **sender_id**, **client_id**, content, message_type, **media_path/bucket/mime/size**, **deleted_at**` | `id, conversation_id, author_id, content, message_type, media jsonb, status, created_at, updated_at` | **MISSING** (`sender_id`, `client_id`, `media_*`, `deleted_at`) · **TYPE_MISMATCH** (`media jsonb` vs columnas media) |
| `private_message_receipts` | tabla completa | **no existe** (`PGRST205`) | **MISSING** |
| `room_presence` | `room_id, user_id, is_online, connection_status, available_for_chat, comuna, last_seen_at` | presentes (+ `id` no requerido) | **MATCH** |
| `notifications` | `id, user_id, type, created_at` | presentes | **MATCH** |

---

## 4. RPC truth

Introspección: `GET /rest/v1/` (OpenAPI, `service_role`). El proyecto expone **3** funciones:

```
is_conversation_member
record_opin_profile_click
record_opin_view
```

| RPC requerido | Remoto | Evidencia |
|---|---|---|
| `get_or_create_direct_conversation` | **MISSING** | no figura en OpenAPI; `POST/GET` devuelve `PGRST202` (función no encontrada en schema cache) |
| `send_private_message` | **MISSING** | ídem `PGRST202` |
| `mark_private_message_receipts` | **MISSING** | ídem `PGRST202` |
| `mark_private_conversation_read` | **MISSING** | `PGRST202` + hint "Perhaps you meant to call the function public.is_c…" |
| `is_conversation_member` | **PRESENT** | listado en OpenAPI |

**Nota de método:** un `GET /rpc/<fn>` sin argumentos devuelve `PGRST202` incluso para funciones existentes (no es un test
de existencia por sí solo). La **ausencia en OpenAPI** (schema cache completo, leído con `service_role`) es la evidencia
que se usa aquí. **No se invocó ningún RPC** (varios mutan datos).

También faltan remotamente el resto de RPC usados por servicios CH-01 (`send_private_request`, `respond_private_request`,
`mark_private_*`, `record_analytics_event`, `get_my_*`, etc.): el código referencia **45** funciones y el remoto expone 3.

---

## 5. RLS / policy truth

| Aspecto | Resultado |
|---|---|
| `pg_policies` / estado RLS por tabla | **NO OBSERVABLE read-only** (PostgREST no expone catálogo; no hay Management API token) |
| Paridad `anon` vs `service_role` en `profiles` | `4 / 4` filas (compatible con política pública de lectura; no distingue "RLS activo" de "RLS desactivado") |
| Tablas de chat (`messages`, `private_messages`, `conversations`, `conversation_members`, receipts) | **0 filas** en ambos roles → probes no concluyentes |
| Políticas definidas localmente | `202608270004_rls_storage_realtime.sql` + `202608270006_private_chat_rpc.sql` |

**Clasificación:** `NOT_CERTIFIABLE_WITHOUT_SQL_ACCESS` (severidad **IMPORTANT**). No es la causa del bloqueo, pero el
contrato RLS requerido **no puede certificarse** contra el remoto en modo read-only y deberá verificarse al aplicar el
delta con acceso SQL/Management API.

---

## 6. Index / constraint truth

| Requisito | Remoto |
|---|---|
| Índice `messages(room_id, created_at desc)` | **NO OBSERVABLE** (el catálogo no se expone por PostgREST) |
| Índice `private_messages(conversation_id, created_at desc)` | **NO OBSERVABLE** |
| Único `messages(room_id, author_id, client_id)` | **NO OBSERVABLE**; además falta `deleted_at` y la FK base |
| Único `private_messages(conversation_id, sender_id, client_id)` | **imposible** (faltan `sender_id`/`client_id`) |
| FK `messages.author_id → profiles(id)` | **ABSENTE** — evidencia directa `PGRST200` en el probe de producto |
| FK `private_messages.conversation_id → conversations(id)` | presente (relación embebible no usada por el producto) |
| PK de `message_reactions` / `conversation_members` / `room_presence` | compuestas (sin `id`); **compatible** con el producto |

**Clasificación:** `CONSTRAINT_MISMATCH` (**BLOCKER**) por la FK ausente; índices `UNVERIFIED` (**IMPORTANT**), no
bloqueantes por sí solos.

---

## 7. Local migrations vs remote (drift)

| Esperado por migraciones locales | Remoto | Delta |
|---|---|---|
| `messages.deleted_at`, `edited_at`, `media_*` | ausentes | **drift** |
| `messages.author_id → profiles` FK | ausente | **drift** |
| `profiles.is_premium` | ausente | **drift** |
| `conversations.kind/direct_key/last_message_*` | ausentes | **drift** |
| `conversation_members.left_at/muted` | ausentes | **drift** |
| `private_messages.sender_id/client_id/deleted_at/media_*` | ausentes (`author_id`, `media jsonb`) | **drift de generación** |
| `private_message_receipts` | tabla ausente | **drift** |
| RPC de privados (4) + resto CH-01 | 3 funciones en total | **drift** |
| Tablas extra remotas (`audit_events`, `tarot_cards`, `users`, `opin_*`, etc.) | presentes | `COMPATIBLE_EXTRA` (fuera del alcance CH-01) |

**Conclusión:** el proyecto desplegado está en una **generación anterior** del esquema (campos legacy `user_id/username/
timestamp/media/status`). Aplicar las migraciones con `create table if not exists` **no añadiría** las columnas faltantes:
se requiere una migración de **reconciliación** (ALTER + backfill), que esta fase **no** está autorizada a crear ni aplicar.

---

## 8. Product contract cross-check

| Flujo certificado | Objetos asumidos | Evidencia remota | Estado |
|---|---|---|---|
| Public chat — read | `messages` + embed `author:profiles` + `deleted_at is null` | **400 PGRST200** (sin FK messages→profiles) y **400 42703** (`deleted_at`) | **FAIL** |
| Public chat — send | RPC `admin_delete_*` no; insert vía PostgREST a `messages` con `author_id`, `client_id`, `message_type`, media_* | faltan `media_*` (el insert de texto funcionaría; media no) | **FAIL (media) / parcial** |
| Public chat — realtime hydration | `messages.id`, `created_at`, `message_type` | presentes | **OK** |
| Public chat — reacciones | `message_reactions` + `messages.deleted_at` en RLS | tabla OK; filtro `deleted_at` falla | **FAIL** |
| Private chat — resolución | RPC `get_or_create_direct_conversation` | ausente | **FAIL** |
| Private chat — lectura | `private_messages.sender_id/client_id/deleted_at` + `conversation_members.left_at` + `profiles.is_premium` | ausentes | **FAIL** |
| Private chat — envío | RPC `send_private_message` | ausente | **FAIL** |
| Private chat — realtime | tabla `private_messages` (existe con otra forma) | sin `sender_id` | **FAIL** |
| Private chat — receipts | RPC `mark_private_message_receipts` + tabla | ausentes | **FAIL** |
| Auth/perfil | `profiles` (id, username, avatar, rol, comuna) | presentes; `is_premium` ausente | **PASS parcial** |


---

## 9. Read-only probes (evidencia)

Todas son `GET` (OpenAPI / SELECT / count). **Ninguna** muta estado.

| Probe | Resultado |
|---|---|
| `GET /rest/v1/` (OpenAPI) | **200** (service_role) · 29 tablas · 3 RPC |
| `messages?select=id,deleted_at&limit=1` | **400** `42703` — `column messages.deleted_at does not exist` |
| `messages?select=id&limit=1` | **200** `[]` |
| `private_messages?select=id,sender_id` | **400** `42703` — `sender_id does not exist` |
| `private_messages?select=id,client_id` | **400** `42703` — `client_id does not exist` |
| `private_message_receipts?select=id` | **404** `PGRST205` — tabla no encontrada (hint: `message_receipts`) |
| `profiles?select=id,is_premium` | **400** `42703` — `is_premium does not exist` |
| `conversation_members?…&left_at=is.null` | **400** `42703` — `left_at does not exist` |
| Producto: read público (`select=*,author:profiles(...)&deleted_at=is.null`) | **400** `PGRST200` — sin relación `messages → profiles` |
| Producto: read privado (`private_messages … deleted_at=is.null`) | **400** `42703` |
| `count=exact` (profiles) | service **4** / anon **4** |
| `count=exact` (resto de tablas del contrato) | **0** en ambos roles |

---

## 10. Truth matrix

| Objeto | Requerido por | Contrato local | Verdad remota | Estado | Severidad | ¿Reparación? |
|---|---|---|---|---|---|---|
| `messages.deleted_at/edited_at/media_*` | Public chat read/send | presentes | ausentes | **MISSING** | **BLOCKER** | **SÍ (SQL)** |
| FK `messages.author_id → profiles` | Public chat embed | presente | ausente (`PGRST200`) | **CONSTRAINT_MISMATCH** | **BLOCKER** | **SÍ (SQL)** |
| `profiles.is_premium` | Private chat miembros / UI premium | presente | ausente | **MISSING** | **BLOCKER** | **SÍ (SQL)** |
| `conversations.last_message_*`, `kind`, `direct_key` | Private chat metadata | presentes | ausentes | **MISSING** | **BLOCKER** | **SÍ (SQL)** |
| `conversation_members.left_at` | Private chat miembros | presente | ausente | **MISSING** | **BLOCKER** | **SÍ (SQL)** |
| `private_messages.sender_id/client_id/deleted_at/media_*` | Private chat read/send/realtime | presentes | ausentes (esquema legacy) | **MISSING / TYPE_MISMATCH** | **BLOCKER** | **SÍ (SQL + backfill)** |
| `private_message_receipts` | Receipts/read | tabla | ausente | **MISSING** | **BLOCKER** | **SÍ (SQL)** |
| 4 RPC privados (+ resto CH-01) | A5.1H | definidos en migraciones | ausentes (3 RPC en total) | **MISSING** | **BLOCKER** | **SÍ (SQL)** |
| `room_presence` / `notifications` / `message_reactions` | Presencia / notificaciones / reacciones | columnas requeridas | presentes | **MATCH** | — | No |
| RLS policies | Todos los flujos | definidas localmente | no observables read-only | **UNVERIFIED** | IMPORTANT | Verificar al aplicar |
| Índices de lectura | Rendimiento | definidos localmente | no observables read-only | **UNVERIFIED** | IMPORTANT | Verificar al aplicar |
| Tablas extra remotas (`audit_events`, `tarot_cards`, `users`, `opin_*`) | — | — | presentes | **COMPATIBLE_EXTRA** | NON_BLOCKING | No |


---

## 11. Local contract tests (paso 10)

Nuevo test **estático** (sin red) que codifica el contrato **requerido** por los flujos certificados:

`tests/supabase-schema-contract.test.js` — **5/5 PASS**

- `profiles`: `is_premium`, `username`, `avatar_url`, `profile_role`, `comuna`, `verified`.
- `messages`: `deleted_at`, `client_id`, `author_id → profiles`, `media_*`, `edited_at`, índice `messages_room_created_idx`.
- Privados: `conversations.last_message_*`, `conversation_members.left_at`, `private_messages.sender_id/client_id`,
  `private_message_receipts`.
- RPC: `get_or_create_direct_conversation`, `send_private_message`, `mark_private_message_receipts`,
  `mark_private_conversation_read` definidos en migraciones y llamados por el servicio.
- Mapeo servicio→esquema: `deleted_at`, embed `author:profiles`, `conversation_id`, `is_premium`.

> Este test **no** certifica el remoto (no hace red); fija el contrato que el remoto debe cumplir para certificar A5.2 en
> una fase autorizada posterior.

---

## 12. Regression (paso 11)

| Suite | Resultado |
|---|---|
| A5.1 Realtime lifecycle | **10/10 PASS** |
| A5.1C Harness contract | **3/3 PASS** |
| A5.1E Protected route | **10/10 PASS** |
| A5.1F Public Chat send contract | **3/3 PASS** |
| A5.1G Public Chat receive contract | **5/5 PASS** |
| A5.1H Private Chat contract | **4/4 PASS** |
| **A5.2 Schema contract (nuevo)** | **5/5 PASS** |
| Default suite (7 archivos) | **70/70 PASS** |
| Supabase suite (7 archivos, `VITE_AUTH_PROVIDER=supabase`) | **70/70 PASS** |
| Build de producción (Supabase) | **PASS** (`BUILD_EXIT=0`, 0 sourcemaps) |
| Errores de runtime nuevos | **0** (no se ejecutó producto contra remoto) |

**No se modificó producto.** Los flujos A5.1G/A5.1H siguen PASS **contra el fixture local**; eso no certifica el proyecto
desplegado.

---

## 13. Integrity

```
supabasePrivateChatService.js  DEEDFDFBB13A5AFE17AA7F174E089B27FB86E9D362CCBA45585E8FBEF6309B9C  (unchanged)
socialService.js               46D8B259DAD28D11B6270A0099E76DA093FE486627F1DF6AF130140CF9F00491  (A5.1H; unchanged)
PrivateChatWindowV2.jsx        A93D990A7F4ABFAA054FD3D29746353FB3BF2A77EBC5BAD24F80AC99652DE613  (A5.1H; unchanged)
supabaseChatService.js         BD2015CACDA2A31A0EF1EEB2B205FDDB44E7CEEB4E85719C1B69BE9BEC80A92D  (A5.1G; unchanged)
ChatPage.jsx                   E3A0997E7C0DAFE66B484D6C8267545124D40F8482EE3C5AA01DFEA017B159E4  (unchanged)
firebase_firestore.js          C867ABF8D64EFD7166A3E34FC1C86255B1C8C2B05BCD5EB8B12C332594DD2802  (unchanged)
public/version.json            B06E47FE… / blob 0bfe216d…                                         (restaurado)
migraciones                    39                                                                  (sin cambios)
```

```
schema_changes = 0 · migrations_applied = 0 · RLS_changes = 0 · RPC_changes = 0
remote_writes = 0 · data_writes = 0 · OPIN_changes = 0 · Firebase_SDK_changes = 0
node_modules_changes = 0 · commits = 0 · pushes = 0 · deploys = 0
```

Sólo se añadieron `tests/supabase-schema-contract.test.js` y este informe.


---

## 14. Delta requerido (NO aplicado) — requiere nueva autorización

El remoto está en una generación previa; `create table if not exists` **no** añade columnas. Se necesita una migración de
reconciliación. Delta mínimo para los flujos certificados:

```sql
-- A) messages
alter table public.messages
  add constraint messages_author_id_fkey
  foreign key (author_id) references public.profiles(id) on delete cascade;
alter table public.messages
  add column if not exists deleted_at timestamptz,
  add column if not exists edited_at timestamptz,
  add column if not exists media_path text,
  add column if not exists media_bucket text,
  add column if not exists media_mime text,
  add column if not exists media_size integer;
create index if not exists messages_room_created_idx
  on public.messages (room_id, created_at desc);
create unique index if not exists messages_room_client_id_idx
  on public.messages (room_id, author_id, client_id) where client_id is not null;

-- B) profiles
alter table public.profiles add column if not exists is_premium boolean not null default false;

-- C) conversations
alter table public.conversations
  add column if not exists kind text not null default 'direct',
  add column if not exists direct_key text,
  add column if not exists last_message_id uuid,
  add column if not exists last_message_at timestamptz,
  add column if not exists last_message_preview text,
  add column if not exists last_message_type text,
  add column if not exists last_message_sender_id uuid references public.profiles(id) on delete set null;

-- D) conversation_members
alter table public.conversation_members
  add column if not exists left_at timestamptz,
  add column if not exists muted boolean not null default false;

-- E) private_messages (reconciliación legacy -> contrato CH-01)
alter table public.private_messages
  add column if not exists sender_id uuid references public.profiles(id) on delete cascade,
  add column if not exists client_id text,
  add column if not exists reply_to uuid,
  add column if not exists deleted_at timestamptz,
  add column if not exists edited_at timestamptz,
  add column if not exists media_path text,
  add column if not exists media_bucket text,
  add column if not exists media_mime text,
  add column if not exists media_size integer;
-- BACKFILL DE DATOS (requiere autorización explícita; A5.2 prohíbe data writes):
-- update public.private_messages set sender_id = author_id where sender_id is null;
-- alter table public.private_messages alter column sender_id set not null;
create unique index if not exists private_messages_conversation_sender_client_idx
  on public.private_messages (conversation_id, sender_id, client_id);
create index if not exists private_messages_conversation_created_idx
  on public.private_messages (conversation_id, created_at desc);

-- F) receipts
create table if not exists public.private_message_receipts (
  private_message_id uuid not null references public.private_messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  delivered_at timestamptz,
  read_at timestamptz,
  primary key (private_message_id, user_id),
  check (read_at is null or delivered_at is not null)
);

-- G) RPC (security definer + search_path + grants) desde
--    202608270006_private_chat_rpc.sql y 202608270028_private_replies_rpc.sql:
--    get_or_create_direct_conversation, send_private_message,
--    mark_private_message_receipts, mark_private_conversation_read.

-- H) RLS + realtime: 202608270004_rls_storage_realtime.sql y policies de 006.
--    Publicación supabase_realtime para messages, message_reactions,
--    private_messages, room_presence, notifications.
```

**Notas de seguridad:** el `update … set sender_id = author_id` es una **escritura de datos** y queda fuera de esta fase.
La FK `messages.author_id → profiles` puede fallar si hay filas huérfanas (legacy `user_id`); validar antes con:
`select count(*) from public.messages m left join public.profiles p on p.id = m.author_id where p.id is null;`


---

## 15. Veredicto final

```
CH01_A5_2_SCHEMA_BLOCKED
```

**Certificación de verdad de esquema: NO ALCANZADA.** El gate exige tablas, columnas, RPC, RLS y constraints
compatibles; el remoto incumple en objetos **BLOCKER** que rompen los flujos ya certificados:

1. **Public chat read** falla en remoto: `PGRST200` (sin FK `messages → profiles`) y `42703` (`deleted_at`).
2. **Private chat inoperable**: faltan `sender_id/client_id/deleted_at`, `private_message_receipts` y los 4 RPC.
3. `profiles.is_premium` y `conversation_members.left_at` ausentes → lecturas de privados fallan.

**No se reparó nada** (prohibido en esta fase): 0 escrituras remotas, 0 migraciones aplicadas, 0 cambios de
esquema/RLS/RPC.

**Acción:** STOP. Se requiere nueva autorización para (a) crear la migración de reconciliación con el delta de §14 y
(b) aplicarla con backfill controlado; después, re-ejecutar A5.2 para certificar `SUPABASE_SCHEMA_TRUTH_CERTIFIED`.

**A5 matrix:** permanece **7/12** (A5.2 certifica infraestructura, no añade dominio).

---

## STOP

Fase `CH-01 A5.2` finalizada en **modo lectura**. Sin INSERT/UPDATE/DELETE/UPSERT, sin cambios de
esquema/migraciones/RLS/RPC, sin escrituras remotas ni de producción, sin cambios en OPIN/SDK/`node_modules`, sin commit,
push ni deploy.

Estado emitido (único):

```
CH01_A5_2_SCHEMA_BLOCKED
```

