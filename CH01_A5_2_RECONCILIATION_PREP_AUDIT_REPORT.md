# CH-01 · A5.2-RECONCILIATION-PREP — AUDITORÍA Y PAQUETE DE RECONCILIACIÓN (SIN APLICAR)

```
id:      CHACTIVO_CH01_A5_2_RECONCILIATION_MIGRATION_PREP_AND_AUDIT
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.2-RECONCILIATION-PREP — PREPARE + AUDIT (LOCAL_PREPARATION_REMOTE_READONLY)
fecha:   2026-10-19 (local -03:00)
previo:  A5.2 -> CH01_A5_2_SCHEMA_BLOCKED
```

> **Resultado en una frase:** auditoría read-only del legacy remoto (`uvggszuvxdrdbaaedqyr`): **0 filas** en todas las
> tablas de chat, **4 perfiles**, **sin huérfanos, sin duplicados y sin media legacy** ⇒ no hay datos que impidan la
> reconciliación. Se preparó localmente la migración completa (aditiva+backfill+constraints+RPC+RLS+realtime), el
> preflight read-only, el verificador post-migración, el plan de rollback y un test estático de seguridad.
> **No se aplicó nada.** Readiness: **`READY_FOR_AUTHORIZED_REMOTE_RECONCILIATION`**.

---

## 1. Environment confirmation

| Comprobación | Valor |
|---|---|
| Proyecto / branch / HEAD | `chactivo` · `integrar-cambios` · `4634076a547962c3584cf1a09f1ac8c967cacffd` |
| Supabase URL | `https://uvggszuvxdrdbaaedqyr.supabase.co` (**ref** `uvggszuvxdrdbaaedqyr`, sin cambios) |
| Credenciales | `service_role` **sólo** para GET/OpenAPI y `count=exact`; `anon` para paridad |
| Secretos impresos | **ninguno** |
| Peticiones remotas | **sólo GET** (OpenAPI / SELECT / count). 0 POST/PATCH/PUT/DELETE, 0 RPC invocados |
| Escrituras remotas | **0** |
| Entorno ambiguo | **no** (la URL de `.env` coincide con el ref esperado) |

Herramientas creadas (locales):

| Archivo | Rol |
|---|---|
| `scripts/ch01-a52-legacy-preflight.mjs` | auditoría read-only (conteos, huérfanos, duplicados, pares directos) |
| `scripts/ch01-a52-post-verify.mjs` | verificación read-only **post**-migración |
| `supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql` | migración de reconciliación (no ejecutada) |
| `docs/CH01_A5_2_RECONCILIATION_ROLLBACK_PLAN.md` | plan de fallo/rollback |
| `tests/ch01-a52-reconciliation-migration.test.js` | validación estática de seguridad del SQL |

---

## 2. Legacy remote data inventory

Ejecución real de `scripts/ch01-a52-legacy-preflight.mjs` (exit 0):

| Tabla | Filas |
|---|---|
| `profiles` | **4** |
| `messages` | **0** |
| `private_messages` | **0** |
| `conversations` | **0** |
| `conversation_members` | **0** |
| `message_receipts` (legacy público) | **0** |
| `room_presence` | **0** |
| `private_message_receipts` | **no existe** (esperado) |

**No se leyó contenido ni PII**: sólo conteos, ids de relación y claves técnicas.

---

## 3. Orphan / conflict matrix

| Check | Conteo | ¿Seguro automático? | ¿Decisión? | Acción SQL futura | Riesgo |
|---|---|---|---|---|---|
| `messages.author_id` sin profile | **0** | sí | no | FK `messages_author_id_fkey` | CLEAN |
| `private_messages.author_id` sin profile | **0** | sí | no | FK `private_messages_sender_id_fkey` | CLEAN |
| `private_messages.conversation_id` sin conversación | **0** | sí | no | (FK existente) | CLEAN |
| `conversation_members.user_id` sin profile | **0** | sí | no | (FK existente) | CLEAN |
| `conversation_members.conversation_id` sin conversación | **0** | sí | no | (FK existente) | CLEAN |
| Duplicados `room_id+author_id+client_id` | **0** | sí | no | índice único parcial | CLEAN |
| Duplicados `conversation_id+author_id+client_id` | **0** | sí | no | índice único parcial | CLEAN |
| Pares directos duplicados | **0** | sí | no | `direct_key` único | CLEAN |
| Conflicts de receipts legacy | **0** (tabla vacía) | sí | no | nueva tabla `private_message_receipts` | CLEAN |

**Clasificación global: `CLEAN`** (ningún `AUTO_RECONCILABLE`, `MANUAL_DECISION_REQUIRED` ni `BLOCKER`).

---

## 4. Backfill design

| Backfill | Origen | Destino | Regla | Verificación previa |
|---|---|---|---|---|
| `private_messages.sender_id` | `author_id` | `sender_id` | copia directa; **no** se fabrican identidades | preflight de huérfanos + `raise` si queda algún NULL |
| `private_messages.media_*` | `media jsonb` | `media_path/bucket/mime/size` | sólo claves existentes; `size` sólo si es numérico; **el jsonb se conserva** | `jsonb_typeof(media)='object'`; 0 filas legacy hoy |
| `conversations.kind` | `conversation_type` | `kind` | `'group'`→`group`, resto→`direct`; luego `default 'direct'` + `not null` | `raise` si queda NULL |
| `conversations.direct_key` | 2 miembros | `direct_key` | `least(id)||':'||greatest(id)` (mismo orden que el producto) | `raise` si hay duplicados |
| `conversations.last_message_*` | `private_messages` | metadatos | último mensaje no borrado por `created_at`; sólo si `last_message_at` es NULL | no sobrescribe valores existentes |
| `profiles.is_premium` | — | default | `false` | aditivo |
| `conversation_members.left_at` | — | default | `NULL` | aditivo |
| `conversation_members.muted` | — | default | `false` | aditivo |

**Decisión justificada:** `private_messages.client_id` queda **NULLABLE** (legacy no tiene fuente de client_id).
Inventar valores sería una coerción silenciosa; el producto tolera `clientId: null` (A5.1G/A5.1H). La unicidad se aplica
con índice **parcial** `where client_id is not null`. Las filas nuevas siempre traen `client_id` (RPC lo exige).

---

## 5. Migration order (diseñado)

| Stage | Contenido | Fail-closed |
|---|---|---|
| **A — Preflight** | objetos requeridos + huérfanos + duplicados de claves | `raise exception` antes de cualquier cambio |
| **B — Additive schema** | columnas nullable, tabla `private_message_receipts`, índices no únicos | `if not exists` |
| **C — Backfill** | `kind`, `sender_id`, media mapping, `direct_key`, `last_message_*` | `raise` si queda NULL/duplicado |
| **D — Constraints** | FKs guardadas, `set not null` tras backfill, únicos parciales | `pg_constraint` + `if not exists` |
| **E — RPC** | `is_conversation_member`, `get_or_create_direct_conversation`, `send_private_message`, `mark_private_message_receipts`, `mark_private_conversation_read` + grants | `security definer` + `search_path` fijo |
| **F — RLS** | `enable row level security` + policies por tabla + `revoke` de escrituras directas | nunca `disable RLS` |
| **G — Realtime** | `supabase_realtime` add table si no está | `pg_publication_tables` guard |

Todo dentro de **una transacción** (`begin; … commit;`).

---

## 6. Prepared reconciliation migration

`supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql` (783 líneas):

- **Sin** `DROP TABLE`, `DROP COLUMN`, `TRUNCATE` ni `DELETE` (verificado por test estático).
- Conserva columnas legacy (`author_id`, `media jsonb`, `conversation_type`, `messages.user_id/...`).
- **Única** sentencia "drop": `drop function if exists public.send_private_message(uuid, text, text, text, text, text, text, integer)`
  para reemplazar la firma legacy de 8 args por la canónica de 9 (`reply_to jsonb`). No toca datos; se documenta como
  reemplazo de firma, no como operación destructiva.
- `client_id` nullable + índice único **parcial**; mismo criterio para `direct_key`.
- Preflight eleva excepciones con códigos `A52_*` antes de modificar nada.
- Instala **7 funciones**: `is_conversation_member` (invoker) + **6 `security definer`**
  (`get_or_create_direct_conversation`, `send_private_message`, `mark_private_message_receipts`,
  `mark_private_conversation_read`, `send_private_request`, `respond_private_request`).

---

## 7. RPC security audit

| Función | Security | search_path | Actor | Membership | Dedupe | Notas |
|---|---|---|---|---|---|---|
| `is_conversation_member` | **invoker** | `public` | `auth.uid()` por default (acepta `target_user_id` explícito para policies) | consulta `conversation_members.left_at is null` | — | no escribe |
| `get_or_create_direct_conversation` | **definer** | `public, auth, pg_temp` | `auth.uid()` | inserta/actualiza ambos miembros (`on conflict … left_at=null`) | `direct_key` único + manejo de `unique_violation` | valida target existente y blocks |
| `send_private_message` | **definer** | `public, auth, pg_temp` | `auth.uid()` | `is_conversation_member` + blocks | `on conflict (conversation_id, sender_id, client_id) do nothing` y relectura | **no acepta userId**; valida media (bucket, path, mime, tamaño) |
| `mark_private_message_receipts` | **definer** | `public, auth, pg_temp` | `auth.uid()` | `is_conversation_member` | sólo mensajes de otros + `deleted_at is null` | no puede marcar receipts ajenos |
| `mark_private_conversation_read` | **definer** | `public, auth, pg_temp` | `auth.uid()` | actualiza **sólo** su fila | — | `raise` si no es miembro |
| `send_private_request` | **definer** | `public, auth, pg_temp` | `auth.uid()` | valida target y `blocks` | reutiliza solicitud `pending` (maneja `unique_violation`) | mensaje acotado a 500 chars |
| `respond_private_request` | **definer** | `public, auth, pg_temp` | `auth.uid()` | `recipient_id = actor_id` con `for update` | idempotente por estado `pending` | crea la conversación vía `get_or_create_direct_conversation` |

**Riesgos revisados:** ningún RPC confía en un id de usuario controlado por el cliente; no hay `SECURITY DEFINER` sin
`search_path`; no se amplían policies; los grants son `authenticated` (execute) y se revocan escrituras directas en
`private_messages`, `conversations`, `conversation_members` y receipts.

**Resultado:** `SECURITY_REVIEW_REQUIRED` **no** aplica.

### 7.1 Gaps residuales fuera del delta A5.2 (informativos, **no** bloquean la reconciliación)

Evidencia read-only del remoto: **29 tablas** y **3 funciones** (`is_conversation_member`, `record_opin_profile_click`,
`record_opin_view`). La migración cubre el contrato certificado A5 (público + privado + solicitudes). Quedan **fuera** de
este delta (preexistentes, requieren autorización separada):

| Gap | Evidencia | Impacto |
|---|---|---|
| `private_typing` (tabla + realtime) | no existe en remoto | indicador de escritura; **flag `ENABLE_PRIVATE_TYPING = false`** ⇒ no se usa |
| RPCs contact-share (5) + tablas `profile_private_contacts` / `private_contact_shares` | no existen en remoto | compartir contacto dentro del privado; **no** forma parte de la matriz A5 |
| `saved_profiles`, `baul_*` | no existen en remoto | favoritos/BAUL; fuera de CH-01 |

---

## 8. RLS plan

Policies preparadas (idempotentes, `drop policy if exists` + `create policy`):

| Tabla | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `messages` | público (`deleted_at is null` + room público activo) | autor = `auth.uid()` | autor | autor |
| `message_reactions` | mensaje no borrado | dueño | dueño | dueño |
| `conversations` | miembro | `created_by = auth.uid()` | owner | — |
| `conversation_members` | miembro | self + (owner o miembro) | self | — |
| `private_messages` | miembro + `deleted_at is null` | sender = `auth.uid()` + miembro | sender + miembro | sender |
| `private_message_receipts` | dueño **o** miembro de la conversación | **sin policy** (sólo RPC definer) | sin policy | sin policy |
| `room_presence` | sala pública activa | dueño | dueño | dueño |
| `notifications` | dueño | — | dueño (`read_at`) | — (sin policy; comportamiento preexistente) |

Reglas duras respetadas: **no** se deshabilita RLS, **no** se usa `service_role` en browser, **no** se amplían policies más
allá del patrón ya certificado.

**Limitación read-only:** el texto de `pg_policies` no es observable por PostgREST; la verificación exacta queda en el
script post-migración como *manual check* con SQL/Management API.

---

## 9. Realtime plan

`alter publication supabase_realtime add table` **sólo si** la tabla no está en `pg_publication_tables` (bucle `DO`
idempotente) para: `messages`, `message_reactions`, `private_messages`, `private_message_receipts`, `room_presence`,
`notifications`.

Además `alter table public.private_message_receipts replica identity full` (paridad con 006, necesario para el stream de
receipts). No se crea la publicación si no existe (`supabase_realtime` debe existir) y **no** se elimina ninguna tabla
publicada.


---

## 10. Rollback / failure plan

Documento completo: `docs/CH01_A5_2_RECONCILIATION_ROLLBACK_PLAN.md`
(**reescrito como delta-aware**; ver
`CH01_A5_2_RECONCILIATION_ROLLBACK_DELTA_SAFETY_REPORT.md`).

| Escenario | Comportamiento |
|---|---|
| Preflight detecta huérfanos/duplicados | `raise` → **rollback automático**, 0 cambios |
| Falla un `ALTER`/backfill/constraint/RPC/RLS/realtime | **rollback automático** (transacción única) |
| Falla tras el `commit` (aplicación) | preferir **forward-fix**; rollback sólo con reversión de producto |
| Pérdida de datos históricos | **ninguna**: no hay `DROP`/`DELETE` de legacy |
| Datos nuevos post-corte | receipts, conversaciones y mensajes nuevos **no** son trivialmente reversibles (documentado) |

**Corrección de seguridad (A5.2-RECONCILIATION-PREP):** el rollback ya **no**
elimina objetos por su existencia/ nombre posterior a Step 2. Se genera desde
un manifiesto de estado exacto (captura read-only `pre_step2` + `post_step2`) y
sólo revierte el delta:

| Regla | Implementación |
|---|---|
| Realtime | retira una tabla sólo si `was_member_before_step2 = false` |
| Policies | `CREATED` → drop; `REPLACED` → `ALTER POLICY` con definición previa exacta |
| Funciones | por **firma exacta**; `REPLACED` → `create or replace` + owner + ACL previos; retirada por Step 2 → se recrea |
| Índices / constraints | preexistentes **nunca** se eliminan |
| Columnas / receipts | `FORWARD_FIX` por defecto; drop sólo con flag + evidencia pre-tráfico |
| RLS | restaura `enabled`/`forced`; deshabilitar exige `--ack-rls-restore` |

Antes de aplicar: **snapshot/backup**, captura `pre_step2` (query read-only
preparada, no ejecutada), guardar el JSON del preflight y el baseline del
post-verify.

---

## 11. Post-migration verification

`scripts/ch01-a52-post-verify.mjs` (solo GET) comprueba:

- OpenAPI accesible; tablas del contrato presentes.
- Columnas requeridas por tabla (`messages`, `profiles`, `conversations`, `conversation_members`,
  `private_messages`, `private_message_receipts`).
- **FK `messages.author_id → profiles`** mediante el embed `author:profiles` (200 esperado).
- RPC presentes en OpenAPI (`get_or_create_direct_conversation`, `send_private_message`,
  `mark_private_message_receipts`, `mark_private_conversation_read`, `is_conversation_member`).
- Probes `200` para cada columna nueva; `private_message_receipts` accesible.
- Integridad: todo `sender_id` resuelve a `profiles`.

*Manual checks* (requieren SQL/Management API, no observables read-only): `pg_policies` (RLS), `pg_indexes`/`pg_constraint`,
`pg_publication_tables`.

**Validación del script hoy (pre-migración):** `status = DRIFT_REMAINING` (exit 5), con fallos exactamente en los objetos
que la migración añadirá. Es el comportamiento esperado.

---

## 12. Local validation

| Suite | Resultado |
|---|---|
| `tests/supabase-schema-contract.test.js` (A5.2) | **5/5 PASS** |
| `tests/ch01-a52-reconciliation-migration.test.js` (nuevo) | **8/8 PASS** |
| `tests/private-chat-supabase-contract.test.js` | **4/4 PASS** |
| `tests/public-chat-realtime-receive-contract.test.js` | **5/5 PASS** |
| `tests/public-chat-send-contract.test.js` | **3/3 PASS** |
| `tests/supabase-migration-contract.test.js` | **17/17 PASS** |
| **Total targeted (6 archivos)** | **42/42 PASS** |
| Default suite (7 archivos) | **70/70 PASS** |
| Supabase suite (7 archivos) | **70/70 PASS** |
| Build de producción | **PASS** (`BUILD_EXIT=0`, 0 sourcemaps) |
| SQL ejecutado localmente | **0** (ningún motor remoto ni local) |

Chequeos estáticos del SQL: `begin/commit` únicos; **6 bloques `DO` y 7 funciones** con `$$` balanceados (26 marcas); stages
A→G en orden; sin `DROP TABLE/COLUMN`, `TRUNCATE` ni `DELETE`; `client_id` nullable + único parcial; RLS sólo `enable`;
realtime idempotente + `replica identity full` en receipts.

> La migración se re-validó (8/8) después de añadir `send_private_request`, `respond_private_request`, la policy
> `notifications_owner_update` y `private_message_receipts` en realtime.

---

## 13. Step-2 readiness decision

```
READY_FOR_AUTHORIZED_REMOTE_RECONCILIATION
```

| Requisito | Estado |
|---|---|
| Sin BLOCKER de datos legacy | ✔ (`CLEAN`, 0 huérfanos/duplicados) |
| SQL de migración completo | ✔ (A→G, 783 líneas, 7 funciones) |
| Backfill determinista | ✔ (`author_id→sender_id`, media defensivo, `direct_key` canónico, last-message derivable) |
| Precondiciones de constraints | ✔ (validadas en preflight + guards) |
| RPC security revisada | ✔ (definer + search_path + `auth.uid()`) |
| Plan RLS explícito | ✔ |
| Plan realtime explícito | ✔ |
| Verificación post-migración preparada | ✔ (probada: hoy `DRIFT_REMAINING`) |
| Rollback/fallo preparado | ✔ delta-aware + estado exacto (24/24 tests) |

**Condiciones para Step 2 (no ejecutadas aquí):** snapshot/backup previo, aplicar la migración en una ventana controlada y
ejecutar `scripts/ch01-a52-post-verify.mjs`; después repetir A5.2 para `SUPABASE_SCHEMA_TRUTH_CERTIFIED`.

**Alcance de esta decisión:** certifica la preparación del **delta A5.2** (esquema + 4 RPC canónicas + solicitudes de
privado). Los gaps residuales de §7.1 (`private_typing` con flag apagado, contact-share, `saved_profiles`/`baul_*`) son
preexistentes, **no** forman parte de la matriz A5 y **no** se resuelven con esta migración; requieren autorización
separada. No hay ninguna decisión de datos pendiente (`MANUAL_DATA_DECISION_REQUIRED` no aplica).

---

## 14. Integrity

```
remote_schema_changes = 0 · remote_data_writes = 0 · migrations_applied = 0
RPC_remote_changes = 0 · RLS_remote_changes = 0 · realtime_remote_changes = 0
product_code_changes = 0 · commits = 0 · pushes = 0 · deploys = 0
rollback_plan = DELTA_AWARE (manifest-driven) · rollback_tests = 24/24 PASS
manifest_capture = PREPARED_NOT_EXECUTED (execute_now = false)
public/version.json = restaurado a HEAD (artefacto de build regenerado por la suite de tests)
HEAD = 4634076a547962c3584cf1a09f1ac8c967cacffd (sin cambios)
```

Archivos **nuevos** de esta fase (todos locales):

| Archivo | Tipo |
|---|---|
| `supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql` | migración preparada (no aplicada) |
| `scripts/ch01-a52-legacy-preflight.mjs` | auditoría read-only |
| `scripts/ch01-a52-post-verify.mjs` | verificación read-only post-migración |
| `docs/CH01_A5_2_RECONCILIATION_ROLLBACK_PLAN.md` | plan de rollback/fallo (**delta-aware, corregido**) |
| `supabase/preflight/ch01_a52_pre_state_manifest.sql` | captura read-only del manifiesto exacto (no ejecutada) |
| `scripts/ch01-a52-reconciliation-delta.mjs` | delta declarativo (cobertura obligatoria del manifiesto) |
| `scripts/ch01-a52-rollback-plan.mjs` | generador local del rollback delta-aware (sin DB/red) |
| `tests/ch01-a52-reconciliation-migration.test.js` | validación estática de seguridad |
| `tests/ch01-a52-rollback-delta-safety.test.js` | 18 casos de seguridad del rollback |
| `tests/ch01-a52-transactional-truth.test.js` | 6 casos de atomicidad (máquina de estados) |
| `CH01_A5_2_RECONCILIATION_ROLLBACK_DELTA_SAFETY_REPORT.md` | informe de la corrección de rollback |
| `CH01_A5_2_RECONCILIATION_PREP_AUDIT_REPORT.md` | este informe |

No se modificó producto, ni `OPIN`, ni el SDK de Firebase, ni `node_modules`, ni migraciones existentes.

---

## 15. Final verdict

```
READY_FOR_AUTHORIZED_REMOTE_RECONCILIATION
```

El legacy remoto **no contiene datos que impidan** la reconciliación y el paquete preparado cubre esquema, backfill,
constraints, RPC, RLS, realtime, verificación y rollback. **Nada se aplicó**: 0 escrituras remotas, 0 DDL, 0 migraciones
ejecutadas.

El paso siguiente requiere **autorización explícita de Step 2** (aplicar la migración con backup previo). Hasta entonces,
el estado de verdad del remoto sigue siendo el documentado por A5.2 (`SCHEMA_BLOCKED`).

---

## STOP

Fase `CH-01 A5.2-RECONCILIATION-PREP` finalizada en **preparación y auditoría**. Sin `ALTER`/`CREATE`/`UPDATE`/`INSERT`/
`DELETE`/`UPSERT`, sin RPC mutantes, sin aplicar migraciones, sin cambios de RLS ni de publicación realtime, sin
escrituras remotas ni de producción, sin commit, push ni deploy.

Estado emitido (único):

```
READY_FOR_AUTHORIZED_REMOTE_RECONCILIATION
```

