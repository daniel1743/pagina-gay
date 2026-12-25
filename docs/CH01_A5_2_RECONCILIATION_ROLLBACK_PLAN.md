# CH-01 A5.2 — PLAN DE ROLLBACK / FALLO (DELTA-AWARE, ESTADO EXACTO)

```
id:      CH01_A5_2_RECONCILIATION_ROLLBACK_DELTA_SAFETY_FIX
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.2-RECONCILIATION-PREP (corrección del plan de rollback)
scope:   preparación local. NO se aplicó ni se ejecutó nada.
target:  proyecto Supabase uvggszuvxdrdbaaedqyr
migration: supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql
remote_writes: 0 · migrations_applied: 0 · commits: 0
```

> **Este documento reemplaza el plan anterior.** El plan previo eliminaba
> objetos por su **nombre/existencia posterior** a la migración. Eso podía
> borrar objetos que ya existían **antes** de Step 2 (policies del chat,
> membresías realtime, funciones compartidas). El rollback ahora se **genera
> desde un manifiesto de estado exacto** y sólo revierte el **DELTA** de Step 2.

---

## 1. Defecto corregido (por qué el plan anterior no era seguro)

La migración es aditiva e idempotente (`create ... if not exists`,
`add column if not exists`, `create or replace`). Sobre un remoto de
generación previa puede **no haber creado nada**: sólo reemplazó o fue no-op.
Un rollback basado en "existe después de migrar" es por tanto destructivo.

| Regla anterior | Riesgo real | Evidencia local |
|---|---|---|
| `alter publication supabase_realtime drop table` para toda tabla presente | Quita del realtime tablas que ya estaban publicadas | `202608270004_rls_storage_realtime.sql:518-542` publica `messages`, `message_reactions`, `private_messages`, `notifications`, `room_presence`; `202608270006:411` publica `private_message_receipts` |
| `drop policy if exists <nombre esperado>` incondicional | Deja tablas **sin ninguna policy** (deny-all con RLS activo) o elimina reglas preexistentes | las 21 policies del delta existen con el mismo nombre en `202608270004:203-343` |
| `drop function` por nombre | Elimina funciones usadas por producto/policies | 6 de 7 firmas del delta existen en `001-029`; A5.2 confirma `is_conversation_member` **PRESENTE** en el remoto |
| `drop index` / `drop constraint` por nombre | Elimina objetos creados por migraciones previas | `202608270002:26,28,77,105,107` crea 5 de los 9 índices del delta |
| `drop column` por nombre | Borra columnas con datos de negocio | `202608270001:18` (`is_premium`), `202608270002:18,54,58,71,86` ya definen columnas del delta |

**Regla corregida (invariante del generador):**

1. Nunca se elimina un objeto cuyo `pre.exists === true`.
2. Lo reemplazado se restaura con su definición/owner/ACL exactos.
3. Realtime: sólo se retira una tabla si `was_member_before_step2 = false`
   **y** Step 2 la añadió.
4. Columnas y tabla de receipts: `FORWARD_FIX` por defecto.
5. Si el manifiesto no cubre el delta, no se genera rollback (fallo cerrado).

---

## 2. Exact pre-state manifest design — diseño del manifiesto exacto

Dos capturas de catálogo, **read-only**, con la misma consulta:

| Captura | Cuándo | Para qué |
|---|---|---|
| `pre_step2` | antes de cualquier escritura de Step 2 | existencia/definición **previa** = decisión de rollback |
| `post_step2` | después del `COMMIT`, sin tráfico nuevo | huella exacta de lo que Step 2 instaló = guarda de drift |

Query única (una sola sentencia `WITH ... SELECT`, salida JSON):
`supabase/preflight/ch01_a52_pre_state_manifest.sql`.
Cubre `pg_class`, `pg_attribute` (+`pg_attrdef`), `pg_constraint`,
`pg_index`/`pg_get_indexdef`, `pg_proc`+`pg_get_functiondef`,
`aclexplode`/`acldefault` (grants), `pg_policies`,
`relrowsecurity`/`relforcerowsecurity` y `pg_publication_tables`.

### 2.1 Secciones y campos

| Sección | Campos por objeto | Fuente de catálogo |
|---|---|---|
| `tables` | `schema`, `name`, `exists`, `replicaIdentity` | `pg_class.relreplident` |
| `columns` | `schema`, `table`, `name`, `exists`, `definition`, `notNull`, `default` | `pg_attribute`, `pg_attrdef` |
| `constraints` | `schema`, `table`, `name`, `exists`, `definition`, `type` | `pg_constraint` + `pg_get_constraintdef` |
| `indexes` | `schema`, `table`, `name`, `exists`, `definition`, `unique`, `predicate` | `pg_index` + `pg_get_indexdef` |
| `functions` | `schema`, `name`, `identityArguments`, `exists`, `definition`, `securityMode`, `owner`, `grants` | `pg_proc`, `pg_get_functiondef`, `aclexplode` |
| `policies` | `schema`, `table`, `name`, `exists`, `command`, `roles`, `permissive`, `using`, `withCheck` | `pg_policies` |
| `rls` | `schema`, `table`, `exists`, `enabled`, `forced` | `pg_class.relrowsecurity/relforcerowsecurity` |
| `realtime` | `schema`, `table`, `exists` (= miembro de `supabase_realtime`) | `pg_publication_tables` |
| `tableGrants` | `schema`, `table`, `exists`, `owner`, `grants` | `aclexplode`/`acldefault('r', …)` |
| `triggers` | `schema`, `table`, `name`, `exists`, `definition` | `pg_trigger` + `pg_get_triggerdef` |
| `traffic` | `cutoverAt`, `newBusinessWrites`, `receiptsTableBusinessData`, `receiptsEvidence`, `evidence`, `source` | **no derivable del catálogo** (telemetría/audit log/WAL) |

`exists` es explícito y obligatorio en **todas** las entradas: un objeto
ausente del manifiesto **no** equivale a "no existía", equivale a "captura
incompleta" → el generador rechaza el plan.

### 2.2 Reglas fail-closed del generador

`node scripts/ch01-a52-rollback-plan.mjs --pre=pre.json --post=post.json`

| Validación | Error |
|---|---|
| Falta una entrada del delta en `pre` o `postStep2` | `MANIFEST_COVERAGE_PRE/POST:<sección>:<objeto>` |
| `exists` no es booleano | `MANIFEST_*_EXISTS_NOT_BOOLEAN` |
| Objeto creado por Step 2 ausente en `post` | `MANIFEST_POST_EXPECTED_PRESENT` |
| Firma retirada por Step 2 aún presente en `post` | `MANIFEST_POST_EXPECTED_ABSENT` |
| Falta payload para restaurar/guardar (`definition`, `owner`, `grants`, `using`, …) | `MANIFEST_*_PAYLOAD_MISSING/NOT_ARRAY` |
| Manifiesto de otra migración | `MANIFEST_MIGRATION_MISMATCH` |

Salidas: `0` plan generado · `2` manifiesto inválido · `3` operación
destructiva rechazada · `4` uso. **El script no abre conexiones ni ejecuta SQL.**


---

## 3. Objects created vs replaced vs pre-existing

Tres cubos, decididos **sólo** por el manifiesto:

| Cubo | Definición | Acción de rollback |
|---|---|---|
| `CREATED` | `pre.exists = false`, `post.exists = true` | eliminar (con guarda de drift y, si es destructivo, con gate) |
| `REPLACED` | `pre.exists = true`, Step 2 la sobrescribió (`create or replace`, `drop+create`, `alter column`) | restaurar la versión previa **exacta** |
| `PRE_EXISTING / NO-OP` | `pre.exists = true` y Step 2 no la modificó (`if not exists`, `if absent`) | **no tocar** |

### 3.1 Clasificación del delta (evidencia local = pista, NO verdad)

| Objeto del delta | Acción Step 2 | Pista local | Fuente de verdad |
|---|---|---|---|
| tabla `private_message_receipts` | `create table if not exists` | A5.2: **no existe** en remoto | manifiesto |
| `profiles.is_premium` | `add column if not exists` | preexistente (`202608270001:18`) | manifiesto |
| `profiles.verified` / `role` / `profile_visible` | `add column if not exists` | **ausentes** en el remoto legacy | manifiesto |
| trigger `profiles_protect_system_fields` | `drop trigger` + `create trigger` (B3) | **ausente** en el remoto legacy | manifiesto |
| función `protect_profile_system_fields()` | `create or replace` (B3) | **ausente** en el remoto legacy | manifiesto |
| `private_requests.conversation_id` | `add column if not exists` | **ausente** (`source_type`/`source_id` no son el vínculo) | manifiesto |
| `messages.client_id` | `add column if not exists` | presente en remoto (no-op) | manifiesto |
| índice `private_requests_open_pair_idx` | `create unique index if not exists` | 0 filas; sin equivalente confirmado | manifiesto |
| `messages.deleted_at/edited_at` | `add column if not exists` | preexistentes (`002:18-19`) | manifiesto |
| `messages.media_path/bucket/mime/size` | `add column if not exists` | probables nuevos | manifiesto |
| `conversations.kind/direct_key/last_message_*` | add + backfill + `set default`/`set not null` | preexistentes (`002:54-58`, `116`) | manifiesto |
| `conversation_members.left_at/muted` | `add column if not exists` | preexistentes (`002:71-72`) | manifiesto |
| `private_messages.sender_id/client_id/reply_to/...` | add + backfill + `set not null` | preexistentes (`002:86-102`) | manifiesto |
| índices `messages_room_created_idx`, `messages_author_created_idx`, `private_messages_*_created_idx`, `conversation_members_user_idx` | `create index if not exists` | preexistentes (`002:26,28,77,105,107`) | manifiesto |
| índices únicos `*_uidx` (3) | `create unique index if not exists` | nuevos | manifiesto |
| constraints `messages_author_id_fkey`, `private_messages_sender_id_fkey`, `conversations_last_message_sender_id_fkey` | `add constraint` si falta | nuevas | manifiesto |
| `is_conversation_member(uuid,uuid)` | `create or replace` | preexistente (`004:5`) **y PRESENTE** en remoto | manifiesto |
| `get_or_create_direct_conversation`, `mark_private_message_receipts`, `mark_private_conversation_read`, `send_private_request`, `respond_private_request` | `create or replace` | preexistentes (`006`) | manifiesto |
| `send_private_message(uuid,…,integer,jsonb)` (9 args) | `create or replace` | A5.2: **MISSING** → creada | manifiesto |
| `send_private_message(uuid,…,integer)` (8 args) | `drop function if exists` | A5.2: **MISSING** → no existía | manifiesto |
| 21 policies | `drop policy if exists` + `create policy` | preexistentes con **nombre idéntico** (`004:203-343`) | manifiesto |
| RLS de 8 tablas | `enable row level security` | preexistente (`004`) | manifiesto |
| realtime: `messages`, `message_reactions`, `private_messages`, `room_presence`, `notifications` | `add table` si falta | preexistentes (`004:518-542`) | manifiesto |
| realtime: `private_message_receipts` | `add table` | nueva (`006:411` en otra generación) | manifiesto |
| ACL de tabla (4 tablas) | `revoke insert,update,delete from authenticated` | desconocida | manifiesto |

> **Aviso:** la evidencia local describe la *intención* de las migraciones, no
> el remoto. A5.2 demostró que el proyecto desplegado está en otra generación
> (4 de 5 RPC `MISSING`). Por eso el manifiesto es obligatorio: sin él, la
> clasificación es una suposición y el rollback sería otra vez destructivo.

---

## 4. Delta-aware rollback matrix

| Categoría | `CREATED` (pre.exists=false) | `REPLACED` (pre.exists=true, modificado) | `PRE_EXISTING` sin cambios | Guarda / gate |
|---|---|---|---|---|
| Realtime | `alter publication … drop table` sólo si `was_member_before_step2 = false` | no aplica (Step 2 sólo añade) | **no se toca** | lista explícita + guarda de pertenencia |
| Policy | `drop policy if exists` | `ALTER POLICY` exacto; si la forma no es alterable → `drop+create` en la misma txn | no se toca | definición viva == snapshot `post` |
| Función | `drop function if exists <firma>` | `create or replace` con `pg_get_functiondef` previo + `owner` + ACL | no se toca | `pg_get_functiondef` vivo == snapshot `post`; ACL == snapshot `post` |
| Función retirada por Step 2 | — (no existía) | — | **se recrea exacta** si existía antes | firma debe estar ausente al aplicar |
| Índice | `drop index if exists` | no aplica (`create index if not exists` no altera) | **no se toca** | `pg_get_indexdef` vivo == snapshot `post` |
| Constraint | `drop constraint if exists` | no aplica | **no se toca** | `pg_get_constraintdef` vivo == snapshot `post` |
| Columna | `FORWARD_FIX` (drop sólo con `--allow-column-drop` + evidencia pre-tráfico) | restaurar `default` / `NOT NULL` | `FORWARD_FIX` / no tocar | tipo vivo == snapshot `post` |
| Tabla receipts | `FORWARD_FIX`; drop sólo con `--allow-table-drop` + evidencia sin datos | restaurar `replica identity` | **nunca se elimina** | `to_regclass` + evidencia de cutover |
| RLS | — | restaurar `enabled`/`forced` (disable exige `--ack-rls-restore`) | no se toca | flags vivos == snapshot `post` |
| ACL de tabla | — | `revoke all` + `grant` exactos desde el manifiesto | no se toca | ACL viva == snapshot `post` |

Toda excepción de guarda aborta la transacción con
`A52_ROLLBACK_DRIFT: <objeto> …`: el rollback **no** destruye un objeto que

---

## 5. Realtime restoration semantics

**Regla:** una tabla sale de `supabase_realtime` **sólo** si

```
pre.realtime[tabla].was_member_before_step2 = false
AND post.realtime[tabla].exists = true      ← Step 2 la añadió
```

Si `was_member_before_step2 = true`, la tabla **se preserva** aunque el delta
la nombre. El generador emite la lista preservada en el encabezado y construye
el `foreach` sólo con las retirables:

```sql
-- 1) REALTIME — sólo se retira lo que Step 2 añadió
--    preservadas (was_member_before_step2 = true): messages, message_reactions,
--    private_messages, room_presence, notifications
--    retirables (was_member_before_step2 = false): private_message_receipts
do $$
declare v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array['private_message_receipts'] loop
      if exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime'
                   and schemaname = 'public' and tablename = v_table) then
        execute format('alter publication supabase_realtime drop table public.%I', v_table);
      end if;
    end loop;
  end if;
end $$;
```

- Si la publicación no existe, el bloque es no-op (no se crea ni se borra).
- `replica identity`: si la tabla preexistía y Step 2 cambió `relreplident`, se
  restaura el valor previo (`default`/`full`/`nothing`). Si el previo era
  `using index`, el generador **rechaza** (`REPLICA_IDENTITY_MANUAL_RESTORE_REQUIRED`)
  porque requiere el nombre del índice, que no forma parte del delta.
- Nunca se hace `drop publication`, ni se recrean tablas para "limpiar" realtime.

---

## 6. Policy restoration semantics

**Regla:** nunca se elimina una policy por su nombre esperado.

| Caso | Acción |
|---|---|
| `pre.exists = false` | `drop policy if exists <name> on <table>;` (con guarda: la viva debe ser la de Step 2) |
| `pre.exists = true` e idéntica a `post` | no-op |
| `pre.exists = true` y modificada, forma alterable | `ALTER POLICY` con `to`, `using`, `with check` previos |
| `pre.exists = true` y forma **no** alterable (cambia `command`, `permissive` o la nulabilidad de `USING`/`WITH CHECK`) | `drop policy` + `create policy` con la definición previa exacta, en la misma transacción |

Ejemplo generado (preexistente modificada):

```sql
-- public.messages.messages_select_public: preexistente MODIFICADA por Step 2 → ALTER POLICY (sin drop)
alter policy messages_select_public on public.messages
  to "anon", "authenticated"
  using ((deleted_at IS NULL) AND (room_id IS NOT NULL));
```

Campos restaurados exactamente: `command`, `permissive`
(`AS RESTRICTIVE` cuando aplica), `roles`, `USING`, `WITH CHECK`.
`WITH CHECK`/`USING` nulos se respetan (no se inventa `true`).

---

## 7. Function restoration semantics

**Regla:** la unidad es la **firma exacta** `schema.name(identity_arguments)`,
no el nombre. `send_private_message` tiene dos firmas y se tratan por separado.

| Caso | Acción | Guarda |
|---|---|---|
| `CREATED` | `drop function if exists <firma>;` | `pg_get_functiondef` vivo == snapshot `post` |
| `REPLACED` | `create or replace` con el `pg_get_functiondef` **previo**; `alter function … owner to <owner>`; ACL previa | definición viva == `post`; ACL viva == `post` |
| `dropped-by-step2` y existía antes | se **recrea** la firma exacta + owner + ACL | la firma debe estar ausente |
| `dropped-by-step2` y no existía | no-op documentado | — |

- `security_mode` (`definer`/`invoker`) y `search_path` viajan **dentro** de
  `pg_get_functiondef`; no se reconstruyen a mano.
- La ACL se captura con `aclexplode(coalesce(proacl, acldefault('f', proowner)))`
  y se restaura con `revoke all … from public, anon, authenticated` seguido de
  los `grant` exactos (incluye `PUBLIC` y `with grant option`).
- Ejemplo real del remoto: `is_conversation_member(uuid,uuid)` está
  **PRESENTE** antes de Step 2 (evidencia read-only A5.2). El rollback **no**
  la elimina: restaura su definición/owner/ACL previos.
- **Trigger de privilegios (B3):** el rollback elimina primero
  `profiles_protect_system_fields` y **después** su función
  `protect_profile_system_fields()` (dependencia). Si el trigger existía antes
  con otra definición, se restaura la previa exacta desde el manifiesto.

---

## 8. Index & constraint restoration semantics

- Step 2 usa `create index if not exists` / `add constraint si falta`: **no
  puede modificar** un índice o constraint preexistente.
- Por tanto:
  - `pre.exists = true` → **nunca** se elimina. Si la definición capturada
    difiere, se documenta como cambio **ajeno al delta A5.2** y queda fuera
    del rollback (no se "restaura" sobrescribiendo trabajo posterior).
  - `pre.exists = false` → se elimina, con guarda de drift sobre
    `pg_get_indexdef` / `pg_get_constraintdef`.
- Esto elimina el riesgo de borrar un índice preexistente "porque el índice
  final tiene el mismo propósito".


---

## 9. Columns & receipts table — forward-fix by default

| Objeto | Regla |
|---|---|
| Columna `CREATED` | **`FORWARD_FIX`**: no se elimina. Sólo con `--allow-column-drop` **y** `traffic.evidence = 'pre_traffic'` **y** `traffic.newBusinessWrites = false` el generador emite `drop column`. |
| Columna `PRE_EXISTING` con `default`/`NOT NULL` cambiados por Step 2 | se restauran (`drop default` / `set default`, `drop not null` / `set not null`). `set not null` puede fallar si ya hay NULLs: la transacción aborta (fail-closed). |
| Tabla `private_message_receipts` `CREATED` | `FORWARD_FIX` por defecto. |
| Tabla `private_message_receipts` `PRE_EXISTING` | **nunca** se elimina; sólo se restaura `replica identity`. |

El drop de la tabla exige **las tres** condiciones:

1. `pre.tables.private_message_receipts.exists = false` (la creó Step 2);
2. `--allow-table-drop`;
3. evidencia de cutover/tráfico: `traffic.evidence = 'pre_traffic'`,
   `traffic.newBusinessWrites = false`, `traffic.receiptsTableBusinessData = false`
   y `traffic.receiptsEvidence` no vacío.

```sql
-- FORWARD_FIX_ONLY private_message_receipts: ausente antes de Step 2, pero el drop
-- exige autorización explícita
```

> **Un `count(*) = 0` actual NO es evidencia suficiente**: pudo haber filas
> creadas y borradas. `receiptsTableBusinessData` debe venir de audit
> log/WAL/telemetría, y se declara explícitamente en el manifiesto.

---

## 10. RLS restoration semantics

- Se capturan `relrowsecurity` y `relforcerowsecurity` de las 8 tablas.
- Si `pre` y `post` coinciden → no se toca nada.
- Si difieren → se restauran `ENABLE`/`DISABLE` y `FORCE`/`NO FORCE`.
- Si la restauración implica **deshabilitar** RLS (porque antes estaba
  deshabilitado), el generador **rechaza** con
  `RLS_RESTORE_REQUIRES_ACK:<tabla>` salvo `--ack-rls-restore`: volver a un
  estado sin RLS es una regresión de seguridad que exige firma explícita.
- Para la tabla `private_message_receipts` ausente antes de Step 2 no hay RLS
  previo que restaurar (se gestiona con la tabla).

---

## 11. Post-commit traffic decision gate

| Momento | Rollback posible | Requisitos |
|---|---|---|
| **Antes** de tráfico de producto nuevo | **sí** | manifiesto pre+post exacto, cero filas/escrituras nuevas en el delta, rollback de producto coordinado (cliente anterior desplegado) |
| **Después** de tráfico de producto nuevo | **no por defecto** | `FORWARD_FIX` (migración correctiva). Un rollback destructivo exige **autorización nueva y explícita** (id propio) y evidencia de conservación de datos |

Consecuencias prácticas:

- `sender_id`, `client_id`, `media_*`, `direct_key`, receipts y conversaciones
  creadas por los RPC **sólo existen** en el esquema nuevo: revertir el esquema
  las pierde.
- El rollback de esquema **debe ir acompañado** del rollback del producto; si
  no, Public/Private Chat fallarán contra el remoto (esperado y documentado).
- La decisión se registra en el manifiesto (`traffic`) y el generador la aplica
  mecánicamente: sin evidencia `pre_traffic`, no hay operaciones destructivas.


---

## 12. Transactional truth

Se **preserva** el diseño y se añade demostración estática:

- `begin; … commit;` único; DDL, backfill, constraints, RPC, RLS y realtime en
  la **misma** transacción (sin `commit` intermedios).
- Precondiciones (`raise exception`) antes de cualquier suposición destructiva:
  `A52_PREFLIGHT_MISSING_OBJECTS`, `A52_ORPHAN_*`, `A52_DUPLICATE_*`,
  `A52_KIND_UNRESOLVED`, `A52_SENDER_ID_UNRESOLVED`, `A52_DUPLICATE_DIRECT_KEY`.
- Backfill y constraints dentro de la transacción: un fallo no deja filas a
  medias ni constraints parciales.

**Test añadido:** `tests/ch01-a52-transactional-truth.test.js`
(máquina de estados estática, 6 casos):

1. una sola transacción (`begin` primero, `commit` último, sin controles
   intermedios);
2. sin DDL no transaccional (`create index concurrently`, `vacuum`,
   `alter system`, `create database/tablespace`, `reindex`);
3. el preflight precede a la primera mutación;
4. todas las mutaciones viven dentro de `begin/commit`;
5. fallo simulado en **cada** punto → el estado vuelve al pre-estado exacto
   (incluidos los objetos preexistentes): **0 estado parcial**;
6. `commit` → post-estado declarado (incluida la firma de 8 args retirada).

**Limitación declarada:** demuestra atomicidad/orden, **no** semántica de
datos; eso requiere un PostgreSQL desechable en el preflight autorizado
(`remote_execution: false`).

---

## 13. Runbook de rollback (sólo futuro, autorizado)

1. **Congelar** escrituras de producto (modo mantenimiento / feature flag).
2. Capturar `post_step2` (misma query read-only) → guardar JSON.
3. `node scripts/ch01-a52-rollback-plan.mjs --pre=… --post=… --out=rollback.sql`.
4. Revisar el plan: sección “preservadas”, objetos preexistentes detectados,
   lista de `FORWARD_FIX_ONLY` y ausencia de drops indebidos.
5. Ejecutar en una ventana controlada con el rol owner, leyendo el SQL
   generado (nunca editado a mano).
6. Verificar (§14) y recién entonces habilitar tráfico.

---

## 14. Verificación tras rollback

1. `node scripts/ch01-a52-legacy-preflight.mjs` → `CLEAN`.
2. `node scripts/ch01-a52-post-verify.mjs` → `DRIFT_REMAINING` (estado previo).
3. Re-ejecutar la captura read-only y comparar con `pre_step2`:
   `tables/columns/constraints/indexes/functions/policies/rls/realtime/grants`
   deben coincidir objeto por objeto (diff vacío salvo datos).
4. Conteos de filas idénticos al snapshot previo salvo datos nuevos post-corte
   (documentados en `traffic`).
5. Producto anterior desplegado y smoke test de chat público/privado.

---

## 15. Riesgos residuales / alcance

- La captura `pre_step2` **todavía no se ejecutó** (`execute_now: false`): este
  plan es correcto por diseño, pero su contenido final depende de esa captura.
- `traffic` no es derivable del catálogo y debe completarse con evidencia real.
- El rollback no repara drift **ajeno** al delta (p. ej. un índice preexistente
  con otra definición): lo documenta y lo deja intacto.
- `REPLICA IDENTITY USING INDEX` previo no es restaurable automáticamente.

---

## 16. Artefactos

| Archivo | Rol |
|---|---|
| `supabase/preflight/ch01_a52_pre_state_manifest.sql` | captura read-only del manifiesto (una sola sentencia `WITH … SELECT`, no ejecutada) |
| `scripts/ch01-a52-reconciliation-delta.mjs` | delta declarativo (cobertura obligatoria) |
| `scripts/ch01-a52-rollback-plan.mjs` | generador local del rollback delta-aware (sin DB, sin red) |
| `tests/ch01-a52-rollback-delta-safety.test.js` | 20 casos estáticos del rollback (incluye trigger de privilegios) |
| `tests/ch01-a52-transactional-truth.test.js` | 6 casos de atomicidad (máquina de estados) |
| `tests/ch01-a52-profile-privilege.test.js` | 15 casos reales en PostgreSQL descartable (auto-escalada denegada) |
| `docs/CH01_A5_2_RECONCILIATION_ROLLBACK_PLAN.md` | este documento |

**Estado:** `remote_writes = 0`, `migrations_applied = 0`,
`ALTER/UPDATE/INSERT/DELETE/CREATE/DROP = 0`, sin commit/push/deploy.

ya no coincide con lo que Step 2 instaló.
