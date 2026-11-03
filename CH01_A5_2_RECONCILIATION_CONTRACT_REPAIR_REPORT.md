# CH-01 · A5.2 — REPARACIÓN DEL CONTRATO DE RECONCILIACIÓN (RECERTIFICACIÓN)

```
id:      CHACTIVO_CH01_A5_2_RECONCILIATION_CONTRACT_REPAIR
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.2-RECONCILIATION-PREP
mode:    LOCAL_CONTRACT_REPAIR_AND_RECERTIFICATION
fecha:   2026-10-19 (local -03:00)

branch:  integrar-cambios            (verificado)
HEAD:    4634076a                    (sin cambios)
ref:     uvggszuvxdrdbaaedqyr        (verificado en las sondas)
```

> **Nota (2026-10-19, endurecimiento de seguridad):** la auditoría posterior
> exigió probar la protección de escritura de `profiles.role/verified/is_premium`.
> Se añadió **Stage B3** (trigger `profiles_protect_system_fields`) y una prueba
> real en PostgreSQL 17. Ver
> `CH01_A5_2_PROFILE_PRIVILEGE_WRITE_PROTECTION_REPORT.md`. La decisión vigente
> de Step 1 es la de ese informe.

> **Resultado en una frase:** la migración de reconciliación fue reparada para
> el **remoto legacy real** (no para una generación intermedia): orden de
> `client_id`, semántica de visibilidad de salas, contrato de `notifications`,
> contrato de `private_requests` y contrato de `profiles`. El escaneo estático
> de referencias da **0 tablas / 0 columnas / 0 usos-antes-de-crear**, la
> regresión local es **87/87** y el rollback sigue **24/24**. **Step 1 queda
> re-certificado.**

---

## 1. Remote generation truth

Evidencia: certificación A5.2 previa + sondas read-only de esta fase
(32 comprobaciones de columna `limit=0` → **0 filas**; agregados técnicos de
`profiles.verified_state/profile_role` (4) y `rooms.is_active/is_indexable` (10),
sin PII; y `GET /rest/v1/` OpenAPI, 29 tablas).

| Objeto | Remoto real | Lo que asumía la migración |
|---|---|---|
| `rooms` | `category, created_at, description, id, is_active, is_indexable, name, rules, slug, updated_at` (**sin** `is_public`) | `is_public` |
| `notifications` | `actor_id, body, created_at, id, is_read, message, notification_type, read, resource_id, resource_type, title, type, user_id` | `content, entity_type, entity_id, read_at` |
| `private_requests` | `created_at, from_user_id, id, message, source_id, source_type, status, to_user_id, updated_at` | `requester_id, recipient_id, conversation_id` |
| `profiles` | `… verified_state, profile_role, …` (sin `verified`, `role`, `profile_visible`, `is_premium`) | `verified, role, profile_visible, is_premium` |
| `private_messages` | `author_id, content, conversation_id, created_at, id, media, message_type, status, updated_at` | `sender_id, client_id, reply_to, media_*…` |

Datos medidos (read-only): `notifications` **0**, `private_requests` **0**,
`messages` **0**, `profiles` **4** (`verified_state='none'`, `profile_role=null`),
`rooms` **10** (todas `active=true, indexable=false`).

> Conclusión: el delta debía reconciliar **columnas existentes** (o añadir sólo
> lo genuinamente ausente), no replicar nombres de una generación distinta.

---

## 2. client_id order fix

**Defecto:** Stage A consultaba `private_messages.client_id` antes de que
Stage B la creara → `42703` garantizado en el remoto auditado.

**Reparación aplicada**

| Cambio | Detalle |
|---|---|
| Stage A | se retiraron ambos checks `A52_DUPLICATE_*_CLIENT_KEYS`; queda comentario de trazabilidad |
| Stage B | `messages.client_id` también se garantiza (`add column if not exists`; no-op en el remoto actual) |
| **Stage B2** (nuevo) | los dos checks de duplicados se ejecutan **después** del esquema aditivo y **antes** de todo índice único |

Requisitos verificados:

- **preflight sigue fail-closed**: `raise exception` en B2 aborta la transacción;
- **duplicados antes del índice único**: B2 precede a Stage D;
- **sin fabricar `client_id`**: no hay `set client_id = …`;
- **histórico nullable**: `client_id text` sin `NOT NULL` + índice único parcial.

Tests: `tests/ch01-a52-reconciliation-migration.test.js` (orden A→B→B2→C→D→E→F→G
y ausencia de `client_id` en Stage A) + máquina de estados

---

## 3. room visibility semantics

Pregunta del gate: ¿qué condición define hoy que una sala y sus mensajes sean
públicamente legibles?

Evidencia inspeccionada:

| Fuente | Hallazgo |
|---|---|
| `firestore.rules:438-440` (`match /rooms/{roomId}`) | `allow read: if true;` — **lectura pública sin condición** |
| `firestore.rules:446-450` (`…/messages`) | `allow read: if true;` — **lectura pública sin condición** |
| `firestore.rules:424-426` (`roomPresence`) | `allow read: if isAuthenticated();` |
| Producto Supabase | **no** consulta la tabla `rooms` en ningún punto (`from('rooms')` = 0 resultados); los ids vienen de `src/config/rooms.js` |
| `rooms` remoto | 10 filas, todas `is_active=true`, `is_indexable=false`; **no existe** flag de visibilidad |
| Migraciones locales | `202608270004` usaba `rooms.is_public` (generación intermedia), no verificable en remoto |

**Semántica autoritativa encontrada:** en la generación desplegada (Firebase,
que es la que el producto certificado usa) **todas las salas y sus mensajes son
públicos**; no existe concepto de sala privada ni de visibilidad por flag.
`is_indexable` es SEO/descubrimiento y `is_active` es operación, **no**
visibilidad.

**Decisión (evidencia, no invención):**

| Policy | Antes | Después |
|---|---|---|
| `messages_select_public` | `deleted_at is null AND rooms.is_public AND rooms.is_active` | `deleted_at is null` |
| `messages_insert_self` | `author_id = auth.uid() AND rooms.is_public/is_active` | `author_id = auth.uid()` |
| `room_presence_select_public` | `rooms.is_public AND rooms.is_active` | `auth.uid() is not null` (authenticated) |

Por qué **no** se usó `is_active`/`is_indexable` como sustituto:

- sería una invención de semántica nueva (ningún flujo los consulta como
  visibilidad);
- `is_active=false` **estrecharía** el comportamiento legacy (rompería SEO y la
  lectura pública ya certificada) sin evidencia;
- la decisión de arriba reproduce exactamente la regla Firebase vigente
  (`allow read: if true`), sin ampliar nada (ya era público).

Resultado: **`room_visibility_semantics_resolved = true`**. La migración ya no
referencia `rooms` en ninguna policy.

---

## 4. notifications mapping

**Estrategia elegida: `ADAPT_RPC_AND_PRODUCT_TO_LEGACY_CANONICAL`**
(no se añaden columnas nuevas). Datos: **0 filas**, por lo que no hay datos que
preservar ni migrar; se fija una única asignación canónica por concepto.

### 4.1 Matriz de mapeo

| Concepto | Canónico (se escribe/se lee) | Alias legacy **no usados** | Justificación |
|---|---|---|---|
| texto | **`message`** (text) | `body`, `content` | `message` es el nombre que usa el producto (`mapSupabaseNotification.message`) y el objeto Firebase legacy (`systemNotificationsService.createSystemNotification` escribe `message`) |
| tipo | **`type`** | `notification_type` | `type` es el que usan producto, migración 002 y el RPC; los valores (`private_message`, …) ya están definidos |
| puntero tipo | **`resource_type`** | `entity_type` | único par existente en el remoto; semántica 1:1 |
| puntero id | **`resource_id`** | `entity_id` | ídem (uuid) |
| estado de lectura | **`is_read`** (boolean) | `read`, `read_at` | booleano explícito; **no se fabrica un timestamp** que el esquema no puede representar |

### 4.2 Cambios

- **RPC (3 inserts)** → `insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read) values (…, false)`.
  `is_read` se escribe **explícitamente** para no depender de defaults del remoto.
- **Producto** (`systemNotificationsService`, `supabasePrivateChatService`):
  lectura canónica (`row.message`, `row.resource_*`, `row.is_read`), marcado de
  lectura con `update({ is_read: true })`, conteo de no leídas con
  `.eq('is_read', false)`.
- **No se añaden** `content`, `entity_type`, `entity_id`, `read_at`.

Veredicto: **`notifications_contract_resolved = true`**, sin duplicar el mismo
hecho bajo dos nombres nuevos y sin inventar timestamps.

---

## 5. private_requests mapping

| Concepto | Remoto legacy | Decisión |
|---|---|---|
| solicitante | `from_user_id` | **canónico** (equivalente exacto de `requester_id`) |
| destinatario | `to_user_id` | **canónico** (equivalente de `recipient_id`) |
| vínculo a conversación | **no existe**; `source_type`/`source_id` son el origen del request (no el resultado) | se **añade** `conversation_id uuid references conversations(id) on delete set null` |
| estado / mensaje / timestamps | `status`, `message`, `created_at`, `updated_at` | se mantienen |

- `source_type`/`source_id` **no se sobrecargan** (su semántica legacy es el
  origen, p. ej. un post; usarlos para la conversación sería inventar).
- Se añade `private_requests_open_pair_idx` (único parcial `where status='pending'`)
  sobre `(from_user_id, to_user_id)` para preservar la semántica de invitación
  duplicada; 0 filas ⇒ sin conflicto.
- RPC: `send_private_request` (búsqueda/inserción por `from/to`) y
  `respond_private_request` (`to_user_id = actor`, `conversation_id` al aceptar).
- Reglas preservadas: `blocks` antes de invitar, `SELF_REQUEST_NOT_ALLOWED`,
  reutilización de `pending` existente, `unique_violation` tolerado.

Veredicto: **`private_requests_contract_resolved = true`**.


---

## 6. profiles mapping

| Campo | Remoto | Decisión | Motivo |
|---|---|---|---|
| `verified` | **ausente** (`verified_state='none'`) | **añadir** `verified boolean not null default false` | el producto lee/escribe un **booleano** (`rewardsService`, `supabaseProfileService`, `userService`); `verified_state` es un **estado** (string) que ningún flujo CH-01 lee → no es el mismo contrato |
| `role` | **ausente** (`profile_role=null`) | **añadir** `role text not null default 'user' check (role in ('user','moderator','admin'))` | es el rol de autorización (`supabaseProfileService.row.role === 'admin'`, `limitService`, `rooms.js` admin). `profile_role` es un **badge descriptivo**, no autorización → hechos distintos |
| `profile_visible` | **ausente** | **añadir** `boolean not null default true` | el producto filtra listados por este campo (`userService`, `topParticipantsService`); no hay equivalente remoto (`is_active` es cuenta, no privacidad). `default true` preserva la visibilidad actual |
| `is_premium` | **ausente** | mantener `boolean not null default false` (ya previsto) | no existe otra fuente autoritativa de entitlement en el remoto (`user_rewards` no existe); el default **no sobrescribe** nada |

- No se crean duplicados "para satisfacer SELECT viejos": `verified_state` y
  `profile_role` se conservan intactos y **no se usan** en CH-01.
- `default true`/`false` conserva el comportamiento actual (4 perfiles, todos
  visibles y no premium).

Veredicto: **`profiles_contract_resolved = true`**.

---

## 7. RPC runtime contract

Toda tabla/columna referenciada por las RPC existe tras la migración
(verificado por el escáner estático, §10).

| RPC | Dependencias | Estado |
|---|---|---|
| `get_or_create_direct_conversation` | `conversations(kind, direct_key, created_by, updated_at)`, `conversation_members(conversation_id, user_id, member_role, left_at)`, `profiles(id)`, `blocks` | **OK** |
| `send_private_message` | `private_messages(conversation_id, sender_id, client_id, content, message_type, media_*, reply_to, deleted_at, created_at)`, `conversations(last_message_*)`, `private_message_receipts`, `conversation_members`, `blocks`, `notifications(message, resource_*, is_read)` | **OK** |
| `send_private_request` | `private_requests(from_user_id, to_user_id, status, message)`, `profiles`, `blocks`, `notifications(…)` | **OK** |
| `respond_private_request` | `private_requests%rowtype`, `to_user_id`, `conversation_id`, `notifications(…)` | **OK** |
| `mark_private_message_receipts` | `private_message_receipts`, `conversation_members(last_read_at, left_at)`, `private_messages(sender_id, deleted_at)` | **OK** |
| `mark_private_conversation_read` | `conversation_members(last_read_at, left_at)` | **OK** |

Seguridad (sin cambios, re-verificada): `auth.uid()` como actor, checks de
membership, `sender_id := actor_id`, `SECURITY DEFINER` sólo donde se requiere
con `search_path` fijo, grants mínimos y revocación de escrituras directas.
**`RPC_security = PASS` · `RPC_runtime_contract = PASS`.**

---

## 8. RLS executable contract

| Tabla | Policy | Compila contra el remoto |
|---|---|---|
| `messages` | SELECT público (`deleted_at is null`), INSERT/UPDATE/DELETE por autor | **sí** (sin `rooms`) |
| `message_reactions` | SELECT por mensaje, ALL dueño | sí |
| `conversations` | SELECT miembro, INSERT/UPDATE por `created_by` | sí |
| `conversation_members` | SELECT miembro, INSERT self, UPDATE self | sí |
| `private_messages` | SELECT/INSERT/UPDATE/DELETE por miembro/sender | sí (`sender_id`/`deleted_at` creados en B) |
| `private_message_receipts` | SELECT dueño/miembro; sin escritura directa | sí |
| `room_presence` | SELECT authenticated, ALL dueño | **sí** (sin `rooms.is_public`) |
| `notifications` | SELECT/UPDATE dueño (`user_id`) | sí |

- `enable row level security` únicamente; **0** `disable`.
- Cliente de navegador con `VITE_SUPABASE_ANON_KEY` (nunca `service_role`).

**`RLS_plan = PASS`.**

---

## 9. post-verification coverage

`scripts/ch01-a52-post-verify.mjs` (read-only) ampliado:

| Área | Cobertura nueva |
|---|---|
| `notifications` | `message`, `is_read`, `resource_type`, `resource_id`, `type`, `title`, `user_id`, `actor_id` |
| `private_requests` | `from_user_id`, `to_user_id`, `conversation_id`, `status`, `message` |
| `profiles` | `is_premium`, `verified`, `role`, `profile_visible` |
| RPC | 7 firmas (incluye `send_private_request`, `respond_private_request`) |
| relaciones | huérfanos `conversation_members → conversations` y `private_messages → conversations` |
| restantes | columnas de chat, FK embebible, integridad de `sender_id`, drift |

Siguen siendo **manuales** (SQL de Step 2): policies exactas, índices,
constraints y `pg_publication_tables`.


---

## 10. static unresolved reference scan

**Test nuevo:** `tests/ch01-a52-remote-compat.test.js`
**Fixture:** `tests/fixtures/ch01-a52-remote-schema.json` (captura read-only de
`GET /rest/v1/`, 29 tablas, `projectRef` incluido).

Método: para cada sentencia se extraen tablas, listas `INSERT` (+ `ON CONFLICT`),
`SET` de `UPDATE`, `ALTER COLUMN`, columnas de índices, expresiones de policies
(`USING`/`WITH CHECK`) y referencias cualificadas por alias; se exige que cada
referencia exista en el remoto **o** haya sido creada antes en la migración.

| Métrica | Resultado |
|---|---|
| `unresolved_table_refs` | **0** |
| `unresolved_column_refs` | **0** |
| `use_before_create_refs` | **0** |

Controles negativos (el escáner no es vacuo):

| Inyección | Detectada |
|---|---|
| policy con `r.is_public` sobre `rooms` | ✔ (`unresolved: rooms.is_public`) |
| `insert into notifications (user_id, content)` | ✔ (`unresolved: notifications.content`) |
| `insert into private_messages (client_id)` antes de Stage B | ✔ (`use_before_create`) |

El fixture se verifica como **verdad legacy**: `messages.client_id` presente,
`private_messages.client_id` ausente, `rooms` sin `is_public`, `notifications`
sin `content`/`entity_*`/`read_at`, `private_requests` sin
`requester_id`/`recipient_id`/`conversation_id`, `profiles` sin
`verified`/`profile_visible` pero con `verified_state`.

---

## 11. local regression

| Suite | Resultado |
|---|---|
| `tests/ch01-a52-reconciliation-migration.test.js` | **13/13 PASS** |
| `tests/ch01-a52-remote-compat.test.js` (nuevo) | **6/6 PASS** |
| `tests/ch01-a52-rollback-delta-safety.test.js` | **18/18 PASS** |
| `tests/ch01-a52-transactional-truth.test.js` | **6/6 PASS** |
| `tests/supabase-schema-contract.test.js` | **5/5 PASS** |
| `tests/supabase-migration-contract.test.js` | **17/17 PASS** |
| `tests/private-chat-supabase-contract.test.js` | **4/4 PASS** |
| `tests/public-chat-realtime-receive-contract.test.js` | **5/5 PASS** |
| `tests/public-chat-send-contract.test.js` | **3/3 PASS** |
| `tests/realtime-notification-registry.test.js` | **10/10 PASS** |
| **Total** | **87/87 PASS** |

`node --check` OK en migración/scripts (`ch01-a52-post-verify.mjs`,
`ch01-a52-reconciliation-delta.mjs`). Los tests siguen siendo estáticos/de
contrato local; no certifican el remoto.

---

## 12. integrity

```
remote_schema_changes = 0 · remote_data_writes = 0 · migrations_applied = 0
remote_INSERT/UPDATE/DELETE/UPSERT/DDL/RPC_mutation = 0
remote_RLS_changes = 0 · remote_RPC_changes = 0 · remote_realtime_changes = 0
commits = 0 · pushes = 0 · deploys = 0
```

| Comprobación | Resultado |
|---|---|
| Recipient lock | `integrar-cambios` · `4634076a` · `uvggszuvxdrdbaaedqyr` ✔ |
| Consultas remotas | sólo `GET` read-only: sondas `limit=0`, agregados técnicos y OpenAPI · sin PII, sin escrituras |
| Migración | **editada localmente** (no aplicada) |
| Rollback | delta inventory ampliado (nuevas columnas/índice) · **24/24 PASS**, sin rediseño |
| Producto | 2 adaptadores de lectura/estado (`systemNotificationsService`, `supabasePrivateChatService`), comportamiento preservado |
| `public/version.json` | restaurado a HEAD tras la suite |
| Scripts temporales | eliminados (0 residuos) |

**Cambios locales por archivo**

| Archivo | Cambio |
|---|---|
| `supabase/migrations/202608270040_…reconciliation.sql` | Stage B2, columnas de perfiles/requests, policies sin `rooms`, RPC canónicas |
| `scripts/ch01-a52-reconciliation-delta.mjs` | delta ampliado (5 columnas + 1 índice) |
| `scripts/ch01-a52-post-verify.mjs` | probes/contratos nuevos + huérfanos + 7 RPC |
| `supabase/preflight/ch01_a52_pre_state_manifest.sql` | inventario del manifiesto alineado |
| `src/services/systemNotificationsService.js` | lectura/estado canónicos (`message`/`is_read`) |
| `src/services/supabasePrivateChatService.js` | puntero canónico (`resource_*`) y `is_read` |
| tests + docs + este informe | contrato actualizado |

---

## 13. final readiness

| Requisito del gate | Estado |
|---|---|
| `migration_executable_against_remote_generation` | **true** (0 refs no resueltas) |
| `unresolved_schema_refs` | **0** |
| `room_visibility_semantics_resolved` | **true** (Firestore `allow read: if true`) |
| `notifications_contract_resolved` | **true** (message/type/is_read/resource_*) |
| `private_requests_contract_resolved` | **true** (from/to + conversation_id) |
| `profiles_contract_resolved` | **true** (verified/role/profile_visible/is_premium) |
| `RPC_security` | **PASS** |
| `RPC_runtime_contract` | **PASS** |
| `RLS_plan` | **PASS** |
| `rollback` | **ROLLBACK_DELTA_SAFETY_READY** (24/24) |
| `local_regression` | **PASS** (87/87) |

### Condiciones de entrada de Step 2 (no ejecutadas aquí)

1. Captura read-only `pre_step2` del manifiesto (RLS/policies/índices/
   constraints/publication) — cierra los `UNVERIFIED` de catálogo.
2. Declarar `traffic` (con `UNSET` el rollback no hace operaciones destructivas).
3. Ventana + backup + rollback de producto coordinado.

### Riesgos residuales (documentados, no bloqueantes)

- `status` de `private_requests`: el check remoto no es observable; los valores
  usados (`pending`/`accepted`/`rejected`) son los de la migración local 002.
- `private_requests_open_pair_idx`: si ya existiera un índice equivalente con
  otro nombre, se añadiría un segundo (inofensivo con 0 filas).
- `notifications.body`, `notification_type`, `read` quedan como alias legacy
  **no usados**; no se escriben (una sola verdad canónica).
- `create_system_notification` (migración 011) sigue **fuera del delta** y no
  existe en el remoto: los avisos de sistema del admin no forman parte de A5.2.
- Los patches de producto son adaptadores de lectura/estado; no cambian
  comportamiento visible (el timestamp de lectura no se mostraba en UI).

```
READY_FOR_AUTHORIZED_STEP_2_PREFLIGHT
```

**STOP** — reparación local terminada. Sin mutaciones remotas, sin aplicar la
migración, sin backfill, sin commit/push/deploy.

(`ch01-a52-transactional-truth`, fallo en cualquier punto ⇒ pre-estado).
