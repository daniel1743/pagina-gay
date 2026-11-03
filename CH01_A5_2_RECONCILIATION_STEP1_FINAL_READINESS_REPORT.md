# CH-01 · A5.2 — STEP 1 FINAL READINESS (CONSOLIDACIÓN)

```
id:      CHACTIVO_CH01_A5_2_RECONCILIATION_STEP1_FINAL_READINESS
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.2-RECONCILIATION-PREP
mode:    STEP1_FINAL_READINESS_CONSOLIDATION_READ_ONLY
fecha:   2026-10-19 (local -03:00)

branch:  integrar-cambios            (verificado)
HEAD:    4634076a                    (sin cambios)
ref:     uvggszuvxdrdbaaedqyr        (verificado en cada sonda)
```

> **SUPERADO (2026-10-19):** este informe dejó STEP 1 en `STEP1_INCOMPLETE`.
> La reparación de contrato (`CH01_A5_2_RECONCILIATION_CONTRACT_REPAIR_REPORT.md`)
> corrige los bloqueos verificados (client_id, rooms, notifications,
> private_requests, profiles) y re-certifica Step 1. Consultar ese informe para
> la decisión vigente.

> **Resumen ejecutivo:** la **seguridad de datos legacy** y el **rollback**
> están cerrados (0 decisiones manuales de datos; rollback delta-aware 24/24
> tests). Pero la consolidación de la evidencia de catálogo (read-only)
> demuestra que la migración preparada **no es ejecutable ni contractualmente
> completa** contra el remoto auditado: referencia columnas que no existen
> (`private_messages.client_id` antes de crearla, `rooms.is_public`,
> `notifications.content/entity_type/entity_id`, `private_requests.requester_id/…`).
> STEP 1 **no se puede cerrar** como "listo para Step 2".

---

## 0. Método de esta consolidación

- **Reutilización**: no se repitieron auditorías ya cerradas; se consolidan
  `CHACTIVO_CH01_A5_2_RECONCILIATION_MIGRATION_PREP_AND_AUDIT`,
  `CHACTIVO_CH01_A5_2_SCHEMA_TRUTH_REMOTE_READONLY_CERTIFICATION` y
  `CH01_A5_2_RECONCILIATION_ROLLBACK_DELTA_SAFETY_REPORT`.
- **Cierre de huecos NOT_MEASURED (read-only, sin filas):** 32 sondas
  PostgREST `GET … &limit=0` (validan resolución de columnas/tablas sin
  devolver datos) + 1 lectura de `/rest/v1/` (OpenAPI). **0 filas devueltas,
  0 escrituras.**
- **No** se capturó el manifiesto de catálogo SQL de Step 2 (`pg_*`): requiere
  la autorización de Step 2 (regla dura respetada).
- La migración y el plan de rollback **no se modificaron**.

---

## 1. Inherited schema drift

| Verdad heredada | Valor |
|---|---|
| Estado de esquema remoto | `CH01_A5_2_SCHEMA_BLOCKED` |
| Matriz A5 | `7/12` |
| Migración de reconciliación | `202608270040_…` · `PREPARED_LOCAL_NOT_APPLIED` (783 líneas, A→G) |
| Rollback | `ROLLBACK_DELTA_SAFETY_READY` |
| Remoto | generación anterior: 29 tablas, 3 funciones (`is_conversation_member`, `record_opin_profile_click`, `record_opin_view`) |

### 1.1 Drift verificado en esta fase (sondas read-only)

| Objeto remoto | Estado verificado | ¿La migración lo cubre? |
|---|---|---|
| `messages.deleted_at/edited_at/media_*` | **ausente** (`42703`) | **sí** — Stage B |
| `conversations.kind/direct_key/last_message_*` | **ausente** (`42703` en `kind`) | **sí** — Stage B/C |
| `private_messages.sender_id/client_id/deleted_at/media_*` | **ausente** (`42703`) | **sí** — Stage B/C… **pero ver §4** |
| `profiles.is_premium` | **ausente** (`42703`) | **sí** — Stage B |
| `private_message_receipts` | **no existe** | **sí** — Stage B |
| `rooms.is_public` | **ausente** (`42703`) | **NO** — referenciado por 3 policies (Stage F) → **BLOCKER** |
| `notifications.content` / `entity_type` / `entity_id` | **ausentes** (`42703`) | **NO** — los insertan las RPC del delta → **BLOCKER** |
| `notifications.read_at` | **ausente** (`42703`) | **NO** — lo usa el producto (notificaciones privadas) |
| `private_requests.requester_id` / `recipient_id` / `conversation_id` | **ausentes** (`42703`) | **NO** — los usan `send/respond_private_request` → **BLOCKER** |
| `profiles.verified` / `role` / `profile_visible` | **ausentes** (`42703`) | **NO** — los selecciona A5.1H/1E (`supabasePrivateChatService`, `userService`) |

### 1.2 Columnas remotas reales (OpenAPI, `200`)

| Tabla | Columnas observadas |
|---|---|
| `rooms` | `category, created_at, description, id, is_active, is_indexable, name, rules, slug, updated_at` (**sin** flag de visibilidad pública) |
| `notifications` | `actor_id, body, created_at, id, is_read, message, notification_type, read, resource_id, resource_type, title, type, user_id` |
| `private_requests` | `created_at, from_user_id, id, message, source_id, source_type, status, to_user_id, updated_at` |
| `profiles` | `… verified_state, …` (**sin** `verified`, `role`, `profile_visible`, `is_premium`) |
| `private_messages` | `author_id, content, conversation_id, created_at, id, media, message_type, status, updated_at` |
| `messages` | `author_id, client_id, content, media, message_type, reply_to_id, room_id, sender_uid, timestamp, type, user_id, username, …` |
| `conversations` | `conversation_type, created_at, created_by, id, is_active, title, updated_at` |
| `conversation_members` | `conversation_id, joined_at, last_read_at, member_role, user_id` |

> **Lectura clave:** el delta de reconciliación fue calibrado contra la
> generación *intermedia* (notifications/private_requests "nuevos"), no contra

---

## 2. Legacy data safety matrix

Evidencia base: `scripts/ch01-a52-legacy-preflight.mjs` ejecutado en la fase
previa (exit 0, `CLEAN`), más los conteos `count=exact` del mismo script.

```
profiles 4 · messages 0 · private_messages 0 · conversations 0
conversation_members 0 · message_receipts 0 · room_presence 0
private_message_receipts: no existe
```

**Base de cada fila:** `directa` (consulta ejecutada) · `vacua` (derivada de un
conteo 0 **medido**; la consulta específica no se ejecutó) · `schema` (OpenAPI).
Ninguna fila es "ausencia de evidencia": todas parten de un 0 medido.

| Dominio | Comprobación | Valor | Base | Clasificación |
|---|---|---|---|---|
| `messages` | filas totales | 0 | directa | **CLEAN** |
| `messages` | `author_id` NULL | 0 | vacua | **CLEAN** |
| `messages` | `author_id` huérfanos | 0 | directa | **CLEAN** |
| `messages` | duplicados `room_id+author_id+client_id` | 0 | vacua | **CLEAN** |
| `messages` | `user_id` vs `author_id` | ambas coexisten; 0 filas; la migración no toca `user_id` | schema + vacua | **CLEAN** |
| `private_messages` | filas totales | 0 | directa | **CLEAN** |
| `private_messages` | `author_id` NULL | 0 | vacua | **CLEAN** |
| `private_messages` | `author_id` huérfanos | 0 | directa | **CLEAN** |
| `private_messages` | `conversation_id` huérfanos | 0 | directa | **CLEAN** |
| `private_messages` | duplicado candidato tras backfill `sender_id` | 0 | vacua | **CLEAN** |
| `private_messages` | compatibilidad `media jsonb` | columna existe; **0 filas con media** ⇒ sin formas que mapear | directa (`legacyMediaRows=0`) | **CLEAN** (mapeo no ejercitado) |
| `private_messages` | limitación `client_id` históricos | 0 filas históricas; diseño NULLABLE + único parcial | vacua + diseño | **CLEAN** |
| `conversation_members` | huérfanos de profile | 0 | directa | **CLEAN** |
| `conversation_members` | huérfanos de conversación | 0 | directa | **CLEAN** |
| `conversation_members` | pares duplicados | 0 | directa | **CLEAN** |
| `conversations` | población de directas | 0 candidatas (2 miembros) | directa | **CLEAN** |
| `conversations` | pares de participantes duplicados | 0 | directa | **CLEAN** |
| `conversations` | derivabilidad de `direct_key` | 0 conversaciones ⇒ nada que derivar; fórmula determinista | vacua | **CLEAN** |
| `conversations` | derivabilidad `last_message_*` | 0 mensajes ⇒ nada que derivar | vacua | **CLEAN** |
| receipts | `message_receipts` legacy | existe, **0 filas** | directa | **CLEAN** — sin remapeo |
| receipts | `private_message_receipts` | no existe | directa | **CLEAN** — la crea el delta |
| receipts | decisión de migración/remapeo | **ninguna**: tabla nueva separada; legacy intacta | — | **CLEAN** |

**Resultado Gate 1:** `CLEAN` global. **0** `AUTO_RECONCILABLE` (no hay nada que
reconciliar), **0** `MANUAL_DECISION_REQUIRED`, **0** `BLOCKER` de datos,
**0** `NOT_MEASURED` safety-critical **de datos legacy**.

> Este `CLEAN` es de **datos**, no de **contrato de esquema**. El drift de
> §1.1 impide ejecutar la migración; eso se evalúa en §4–§6.


---

## 3. Backfill readiness

| Backfill | Diseño preparado | Veredicto |
|---|---|---|
| `private_messages.sender_id` ← `author_id` | copia directa; preflight de huérfanos; `raise` si queda NULL; `set not null` **después** del backfill | **PASS** (determinista, no ejercitado: 0 filas) |
| media legacy → `media_path/bucket/mime/size` | sólo claves presentes; `size` sólo si es numérico (`^[0-9]{1,9}$`); **el jsonb original se conserva**; no se inventan mime/size | **PASS** (no ejercitado: 0 filas con media) |
| `conversations.direct_key` | orden canónico `least(id)||':'||greatest(id)`; duplicados detectados (`A52_DUPLICATE_DIRECT_KEY`) **antes** del índice único; sin merge destructivo | **PASS** (0 conversaciones) |
| `conversations.last_message_*` | último mensaje real no borrado por `created_at`; sólo si `last_message_at` es NULL (no sobrescribe) | **PASS** (0 mensajes) |
| defaults | `profiles.is_premium = false`; `conversation_members.left_at = NULL`; `muted = false` | **PASS** |
| `client_id` histórico | NULLABLE; unicidad parcial `where client_id is not null`; nunca se fabrica | **PASS** |

**Resultado Gate 2:** `PASS` — determinista o explícitamente limitado. El
backfill está **no ejercitado** (0 filas), lo que es aceptable porque el
preflight del Stage A aborta si aparecen datos incompatibles.

---

## 4. Migration ordering

| Requisito | Estado | Evidencia |
|---|---|---|
| `BEGIN`/`COMMIT` único | **PASS** | `tests/ch01-a52-transactional-truth.test.js` 6/6 |
| preflight antes de mutaciones | **PASS** | Stage A precede al primer `ALTER` (test) |
| esquema aditivo primero | **PASS** | B (columnas/tabla/índices) antes de C/D |
| backfill antes de `NOT NULL`/único/FK | **PASS** | `set not null` y únicos en C/D, tras backfill |
| constraints tras comprobaciones de datos | **PASS** | Stage D + guards `pg_constraint` |
| sin limpieza destructiva legacy | **PASS** | 0 `DROP TABLE/COLUMN`, 0 `TRUNCATE`, 0 `DELETE` |
| sin `DELETE` silencioso | **PASS** | test estático |
| sin coerción silenciosa de identidad | **PASS** | `sender_id = author_id`, sin valores inventados |
| **ejecutabilidad contra el remoto auditado** | **FAIL** | ver 4.1 |

### 4.1 Defectos de orden/contrato (verificados, no hipótesis)

| # | Defecto | Evidencia | Efecto |
|---|---|---|---|
| 1 | Stage A consulta `private_messages.client_id` **antes** de que Stage B la cree | `private_messages.client_id` → `400 42703` (sonda control) | `42703` → aborta la transacción en Stage A (0 cambios, pero Step 2 fracasa) |
| 2 | Stage F crea `messages_select_public`, `messages_insert_self` y `room_presence_select_public` con `rooms.is_public` | `rooms.is_public` → `400 42703`; OpenAPI de `rooms` sin flag de visibilidad | `42703` al crear la policy → aborta Stage F |

**Resultado Gate 3:** `FAIL` — el diseño es correcto (atómico, fail-closed,
aditivo, no destructivo) pero **no aplicable** tal cual al remoto auditado.
El fallo es seguro (rollback automático, 0 cambios), pero convierte Step 2 en
un no-op fallido.


---

## 5. RPC security

### 5.1 Postura de seguridad (diseño)

| Función | Actor | Membresía | Suplantación | Conversación ajena | `search_path` | Grants |
|---|---|---|---|---|---|---|
| `get_or_create_direct_conversation` | `auth.uid()` | inserta/actualiza **ambos** miembros; `unique_violation` controlado | no acepta `userId` actor | N/A (crea la propia) | `public, auth, pg_temp` | `authenticated` |
| `send_private_message` | `auth.uid()` | `is_conversation_member` + `blocks` | `sender_id := actor_id` (no hay parámetro de emisor) | rechaza (`USER_NOT_CHAT_PARTICIPANT`) | `public, auth, pg_temp` | `authenticated` |
| `mark_private_message_receipts` | `auth.uid()` | `is_conversation_member` | sólo escribe receipts de `actor_id` | filtra por `conversation_id` miembro | `public, auth, pg_temp` | `authenticated` |
| `mark_private_conversation_read` | `auth.uid()` | actualiza **sólo** su fila; `raise` si no es miembro | — | — | `public, auth, pg_temp` | `authenticated` |

Extras verificados: `SECURITY DEFINER` sólo en las RPC que lo requieren (siempre
con `search_path` fijo); `is_conversation_member` es `SECURITY INVOKER`; se
revocan escrituras directas a `authenticated` en `private_messages`,
`conversations`, `conversation_members` y receipts. El cliente de navegador usa
**sólo** `VITE_SUPABASE_ANON_KEY` (`src/config/supabase.js:52,61-63`).

**Clasificación de seguridad: `PASS`.**

### 5.2 Contrato de ejecución (runtime)

| RPC | Dependencia | Remoto | Efecto |
|---|---|---|---|
| `send_private_message` | `notifications(content, entity_type, entity_id)` | **ausentes** (`42703`) | excepción → rollback de la RPC ⇒ el mensaje **no se persiste** |
| `send_private_request` | `private_requests(requester_id, recipient_id)` + `notifications(...)` | **ausentes** (`42703`) | invitación a privado **no funciona** |
| `respond_private_request` | `private_requests(recipient_id, conversation_id)` + `notifications(...)` | **ausentes** (`42703`) | aceptar/rechazar **no funciona** |
| `mark_private_*` | `conversation_members(last_read_at)`, `private_message_receipts` | presentes / la crea el delta | OK |

**Clasificación de contrato: `FAIL`** — no es un defecto de seguridad: es un
desajuste de esquema (el delta escribe en columnas de la generación nueva).

---

## 6. RLS / realtime readiness

| Tabla | Plan de policies preparado | ¿Ejecutable hoy? |
|---|---|---|
| `messages` | SELECT público, INSERT/UPDATE/DELETE autor | **NO** — `rooms.is_public` ausente |
| `message_reactions` | SELECT por mensaje, ALL dueño | sí |
| `conversations` | SELECT miembro, INSERT `created_by`, UPDATE owner | sí (`created_by` existe) |
| `conversation_members` | SELECT miembro, INSERT self, UPDATE self | sí |
| `private_messages` | SELECT/INSERT/UPDATE/DELETE por miembro/sender | sí (`sender_id`/`deleted_at` los crea Stage B) |
| `private_message_receipts` | SELECT dueño/miembro; sin escritura directa | sí (tabla nueva) |
| `room_presence` | SELECT sala pública activa, ALL dueño | **NO** — `rooms.is_public` ausente |
| `notifications` | SELECT/UPDATE dueño | sí (`user_id` existe) |

| Requisito | Estado |
|---|---|
| `rls_disable_shortcut = false` | ✔ sólo `enable`, nunca `disable` |
| `service_role_in_browser = false` | ✔ cliente con `anon` |
| `realtime_delta_aware = true` | ✔ plan idempotente + rollback delta-aware |
| Estado RLS/policies/indexes/publication actual | **UNVERIFIED** — no observable sin SQL (se cierra en el preflight de Step 2) |

**Bloqueo de RLS:** no es sólo una columna ausente. `rooms` **no tiene ningún
flag de visibilidad pública** (`is_active`, `is_indexable` son lo más cercano).
Elegir `is_active` como sustituto de `is_public` **amplía la legibilidad** y es
una decisión de producto/seguridad que no puede tomarse implícitamente.

**Resultado Gate 5:** `INCOMPLETE` — plan de 8 tablas completo, pero 3 policies
no ejecutables + semántica de visibilidad por decidir.

---

## 7. Rollback delta safety

| Requisito | Estado |
|---|---|
| `status = ROLLBACK_DELTA_SAFETY_READY` | ✔ |
| manifiesto pre-estado exacto diseñado | ✔ `supabase/preflight/ch01_a52_pre_state_manifest.sql` (no ejecutado) |
| delta-aware | ✔ generado desde `scripts/ch01-a52-rollback-plan.mjs` |
| objetos preexistentes preservados | ✔ (realtime `was_member_before_step2`, policies, funciones, índices, constraints) |
| objetos reemplazados restaurables | ✔ definición/owner/ACL exactos; `ALTER POLICY` cuando aplica |
| forward-fix tras tráfico | ✔ gates por evidencia (`traffic = UNSET` ⇒ sin operaciones destructivas) |
| tests | **18/18** delta safety · **6/6** transactional truth |

> No se modificó el rollback (instrucción de la fase). Sigue siendo la parte más
> sólida del paquete y **no depende** de los defectos de §4.

**Resultado Gate 6:** `PASS`.


---

## 8. Post-migration verification readiness

`scripts/ch01-a52-post-verify.mjs` (read-only, exit 0/5) cubre:

| Área | Cobertura |
|---|---|
| columnas | OpenAPI de `messages`, `profiles`, `conversations`, `conversation_members`, `private_messages`, receipts |
| constraints | FK `messages.author_id → profiles` vía embed (`PGRST200`) |
| índices | **manual** (requiere SQL) |
| RPC / firmas | existencia en `/rpc/*` (5) |
| RLS | **manual** (requiere SQL) |
| realtime | **manual** (`pg_publication_tables`) |
| backfill `sender_id` | completitud + integridad referencial |
| relaciones huérfanas | sólo `sender_id` (no cubre `conversations`/`members`) |
| drift restante | `status = DRIFT_REMAINING | VERIFIED_READ_ONLY` |

**Resultado Gate 7:** `PREPARED_WITH_MANUAL_GAPS`. Al corregir el delta (§11)
deberá ampliarse para `notifications`, `private_requests` y
`profiles.verified/role`.

---

## 9. Local tests

Ejecutados en esta fase (reutilizando suites existentes; sin repetir auditorías):

| Suite | Resultado |
|---|---|
| `tests/supabase-schema-contract.test.js` | **5/5 PASS** |
| `tests/ch01-a52-reconciliation-migration.test.js` | **8/8 PASS** |
| `tests/ch01-a52-rollback-delta-safety.test.js` | **18/18 PASS** |
| `tests/ch01-a52-transactional-truth.test.js` | **6/6 PASS** |
| `tests/private-chat-supabase-contract.test.js` | **4/4 PASS** |
| `tests/public-chat-realtime-receive-contract.test.js` | **5/5 PASS** |
| `tests/public-chat-send-contract.test.js` | **3/3 PASS** |
| **Total** | **49/49 PASS** |

`node --check` OK en `ch01-a52-reconciliation-delta.mjs` y
`ch01-a52-rollback-plan.mjs`. Los tests son **estáticos/de contrato local**: no
certifican el remoto (por eso §4 sigue siendo bloqueante).

**Resultado Gate 8:** `PASS` (local), sin valor probatorio sobre el remoto.

---

## 10. Remaining unknowns

| # | Desconocido | Por qué no se cerró | Cómo se cierra |
|---|---|---|---|
| 1 | Estado exacto de RLS/policies | PostgREST no expone `pg_policies` | captura de catálogo en el preflight de Step 2 (SQL read-only) |
| 2 | Índices/constraints exactos | ídem (`pg_index`/`pg_constraint`) | ídem |
| 3 | Pertenencia real a `supabase_realtime` | ídem (`pg_publication_tables`) | ídem |
| 4 | Semántica de "sala pública" (`rooms`) | no existe ningún flag de visibilidad | **decisión de producto/seguridad** + fix del delta |
| 5 | Mapeo canónico `notifications` (`body` vs `content`, `resource_*` vs `entity_*`, `is_read`/`read` vs `read_at`) | dos generaciones conviven | decisión de contrato (reconciliar tabla vs adaptar producto/RPC) |
| 6 | Uso de `private_requests.source_type/source_id` | puede codificar el vínculo a conversación | decisión de contrato |
| 7 | `profiles.verified_state` vs `verified`, `role` vs `profile_role` | el producto selecciona `verified`/`role` | decisión (añadir columnas o adaptar producto) |
| 8 | Evidencia de tráfico para rollback (`traffic`) | no derivable del catálogo | se declara explícitamente antes del rollback |
| 9 | Fuera de alcance (sin cambios) | `private_typing` (flag off), contact-share, `saved_profiles`/`baul_*` | autorización separada |

Ningún desconocido de **datos legacy** queda abierto (§2). Los desconocidos son
de **catálogo** y de **contrato de esquema**.


---

## 11. Final Step-1 decision

La seguridad de datos legacy y el rollback están cerrados. Lo que impide cerrar
STEP 1 es la **ejecutabilidad/contrato del delta** frente al remoto auditado:
2 fallos de DDL garantizados (`client_id` en Stage A, `rooms.is_public` en
Stage F) y 5 desajustes de columnas en rutas que el propio delta escribe o que
A5.1E/1H consume.

### Qué falta para poder solicitar Step 2 (lista de cierre)

1. **Fix de orden (migración)**: mover/guardar la comprobación
   `A52_DUPLICATE_PRIVATE_CLIENT_KEYS` para después de Stage B (o condicionarla
   a la existencia de `client_id`).
2. **Fix de RLS (migración + decisión)**: sustituir `rooms.is_public` por el
   predicado de visibilidad aprobado (probablemente `is_active = true`) con
   **firma de seguridad**, ya que amplía la legibilidad de `messages`.
3. **Fix de contrato (migración o producto)**: `notifications`
   (`content`/`entity_type`/`entity_id`/`read_at`) y `private_requests`
   (`requester_id`/`recipient_id`/`conversation_id`). Sin esto, privados y
   solicitudes fallan en runtime.
4. **Fix de contrato de perfiles**: `profiles.verified`/`role` (usadas por
   A5.1H) y `profile_visible` (A5.1E), o adaptación equivalente del producto.
5. **Evidencia de catálogo**: captura read-only `pre_step2` (RLS, índices,
   constraints, realtime, policies) en el preflight autorizado de Step 2.

Con (1)–(4) resueltos y revalidados (49/49 locales + contrato estático
actualizado), el paquete pasaría a `READY_FOR_AUTHORIZED_STEP_2_PREFLIGHT`.

### Clasificaciones evaluadas

| Criterio | ¿Aplica? |
|---|---|
| `READY_FOR_AUTHORIZED_STEP_2_PREFLIGHT` | **NO** — quedan BLOCKERs de ejecución/contrato |
| `MANUAL_DATA_DECISION_REQUIRED` | **NO** — 0 decisiones de **datos** (0 filas, 0 huérfanos, 0 duplicados, 0 media) |
| `STEP1_INCOMPLETE` | **SÍ** — la evidencia de catálogo faltante reveló que el delta no es aplicable/completo |
| `SECURITY_REVIEW_REQUIRED` | Parcial — sólo por la semántica de visibilidad de `rooms` (sub-gate del fix 2), no por RPC/RLS inseguras |
| `PREPARATION_BLOCKED` | **NO** — la verdad se puede establecer con SQL read-only autorizado |

```
STEP1_INCOMPLETE
```

---

## 12. Integrity

```
remote_schema_changes = 0 · remote_data_writes = 0 · migrations_applied = 0
remote_INSERT/UPDATE/DELETE/UPSERT/DDL/RPC_mutation = 0
commits = 0 · pushes = 0 · deploys = 0
migration_changes = 0 · rollback_changes = 0 · product_code_changes = 0
```

| Comprobación | Resultado |
|---|---|
| Recipient lock (branch / ref) | `integrar-cambios` · `uvggszuvxdrdbaaedqyr` ✔ |
| HEAD | `4634076a` (sin cambios) |
| Consultas remotas | **sólo GET read-only**: 32 sondas `limit=0` + 1 OpenAPI · **0 filas devueltas** |
| Manifiesto de catálogo Step 2 | **NO capturado** (requiere autorización de Step 2) |
| `public/version.json` | restaurado a HEAD tras la suite |
| Scripts temporales de sonda | creados y **eliminados** (0 residuos) |
| Archivos nuevos | `CH01_A5_2_RECONCILIATION_STEP1_FINAL_READINESS_REPORT.md` |
| Sin tocar | `supabase/migrations/202608270040_…`, `docs/CH01_A5_2_RECONCILIATION_ROLLBACK_PLAN.md`, `scripts/ch01-a52-rollback-plan.mjs`, tests, producto |

**STOP** — STEP 1 consolidado y **no cerrado**. No se aplicó Step 2, no se
modificó Supabase, no se hizo backfill ni cambios de esquema/RLS/RPC/realtime.

> el remoto auditado. Falta reconciliar esas tablas o adaptar las RPC/producto.
