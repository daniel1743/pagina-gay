# CH-01 · A5.2 — CORRECCIÓN DEL ROLLBACK (DELTA-AWARE, ESTADO EXACTO)

```
id:      CH01_A5_2_RECONCILIATION_ROLLBACK_DELTA_SAFETY_FIX
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.2-RECONCILIATION-PREP
type:    NARROW_FIX
mode:    LOCAL_PREPARATION_ONLY · remote_writes_authorized = false
fecha:   2026-10-19 (local -03:00)
previo:  CHACTIVO_CH01_A5_2_RECONCILIATION_MIGRATION_PREP_AND_AUDIT
```

> **Resultado en una frase:** el plan de rollback ya no elimina objetos por
> existir después de Step 2; ahora se **genera desde un manifiesto de estado
> exacto** (captura read-only preparada, no ejecutada) y revierte **sólo el
> delta**, restaurando definiciones, owner, ACL, RLS, realtime y policies
> previas, con `FORWARD_FIX` por defecto tras tráfico real.
> **0 escrituras remotas, 0 DDL, 0 migraciones aplicadas.**

---

## 1. Defecto corregido

El plan anterior derivaba el rollback de la **existencia posterior**:

| Regla anterior | Consecuencia |
|---|---|
| `alter publication supabase_realtime drop table` para toda tabla presente | retiraba tablas que ya estaban publicadas |
| `drop policy if exists <nombre esperado>` incondicional | podía dejar tablas sin policy (deny-all) |
| `drop function` por nombre | eliminaba funciones compartidas |
| `drop index` / `drop constraint` por nombre | eliminaba objetos de migraciones previas |
| `drop column` por nombre | pérdida de datos de negocio |

Causa raíz: la migración es **aditiva e idempotente**
(`create … if not exists`, `add column if not exists`, `create or replace`).
Sobre un remoto de generación previa puede no haber creado nada.

---

## 2. Evidencia del riesgo (código local + verdad A5.2)

| Evidencia | Implicación |
|---|---|
| `202608270004_rls_storage_realtime.sql:518-542` publica `messages`, `message_reactions`, `private_messages`, `notifications`, `room_presence` | eran miembros realtime **antes** de Step 2 |
| `202608270006_private_chat_rpc.sql:411` publica `private_message_receipts` en otra generación | la membresía no puede asumirse "nueva" |
| 21 policies con **nombre idéntico** en `202608270004:203-343` | son reemplazos, no creaciones |
| 5 de 9 índices ya existen en `202608270002:26,28,77,105,107` | `create index if not exists` = no-op |
| `is_premium` (`001:18`), `sender_id`/`direct_key`/`left_at`/`last_message_*` (`002`) | columnas preexistentes |
| A5.2 read-only: `is_conversation_member` **PRESENT**, 4 RPC **MISSING** | la evidencia local no sustituye al manifiesto |

**Conclusión:** la clasificación created/replaced/pre-existing **no** se puede
inferir del nombre; sólo de una captura de catálogo antes de Step 2.

---

## 3. Exact pre-state manifest design

Dos capturas **read-only** con la misma query
(`supabase/preflight/ch01_a52_pre_state_manifest.sql`, una sola sentencia
`WITH … SELECT`, salida JSON):

| Captura | Momento | Uso |
|---|---|---|
| `pre_step2` | antes de cualquier escritura | decisión created/replaced |
| `post_step2` | tras `COMMIT`, sin tráfico | guarda de drift (huella de Step 2) |

Secciones capturadas (todas con `exists` explícito): `tables`
(`pg_class.relreplident`), `columns` (`pg_attribute`+`pg_attrdef`),
`constraints` (`pg_constraint`), `indexes` (`pg_index`/`pg_get_indexdef`),
`functions` (`pg_proc`+`pg_get_functiondef`+`securityMode`+`owner`+`grants`
vía `aclexplode`/`acldefault`), `policies` (`pg_policies`), `rls`
(`relrowsecurity`/`relforcerowsecurity`), `realtime` (`pg_publication_tables`),
`tableGrants` (ACL de tabla) y `traffic` (evidencia de producto, **no**
derivable del catálogo).

Reglas fail-closed del generador: `MANIFEST_COVERAGE_PRE/POST`,
`MANIFEST_*_EXISTS_NOT_BOOLEAN`, `MANIFEST_POST_EXPECTED_PRESENT/ABSENT`,
`MANIFEST_*_PAYLOAD_MISSING/NOT_ARRAY`, `MANIFEST_MIGRATION_MISMATCH`.
Sin cobertura total del delta **no hay plan**.

---

## 4. Delta-aware rollback matrix

| Categoría | CREATED | REPLACED | PRE_EXISTING |
|---|---|---|---|
| Realtime | `drop table` sólo si `was_member_before_step2 = false` | — | **no se toca** |
| Policy | `drop policy if exists` | `ALTER POLICY` exacto; si la forma no es alterable, `drop+create` en la misma txn | **no se toca** |
| Función | `drop function if exists <firma>` | `create or replace` con definición previa + owner + ACL | **no se toca** |
| Función retirada | — | — | se **recrea** exacta si existía |
| Índice | `drop index if exists` | — (`create index if not exists` no altera) | **no se toca** |
| Constraint | `drop constraint if exists` | — | **no se toca** |
| Columna | `FORWARD_FIX` (drop con flag + evidencia) | restaurar `default`/`NOT NULL` | `FORWARD_FIX` / no tocar |
| Tabla receipts | `FORWARD_FIX` (drop con flag + evidencia) | restaurar `replica identity` | **nunca se elimina** |
| RLS | — | restaurar `enabled`/`forced` | no se toca |
| ACL de tabla | — | `revoke all` + `grant` exactos | no se toca |

Cada operación destructiva lleva **guarda de drift**: si el objeto vivo ya no

---

## 5. Objects created vs replaced vs pre-existing

| Cubo | Criterio | Acción |
|---|---|---|
| CREATED | `pre.exists = false` y `post.exists = true` | eliminar (con gate si es destructivo) |
| REPLACED | `pre.exists = true` y Step 2 la sobrescribió | restaurar exactamente |
| PRE_EXISTING | `pre.exists = true` y Step 2 no la modificó | no tocar |

Casos concretos que el plan anterior rompía y ahora se preservan:
`supabase_realtime` (5 tablas preexistentes), las 21 policies con nombre
idéntico, `is_conversation_member`, los 5 índices de `002`, las constraints
preexistentes y `is_premium`/`sender_id`/`direct_key`.

Caso especial implementado: `send_private_message(uuid,…,integer)` (8 args) es
un objeto **retirado** por Step 2 (`drop function if exists`). Si existía
antes, el rollback lo **recrea** con definición, owner y ACL previos; si no
existía (verdad actual A5.2: MISSING), no hay nada que restaurar.

---

## 6. Realtime restoration semantics

- Sólo se retira una tabla si `was_member_before_step2 = false` **y** Step 2 la
  añadió. Las preservadas se listan explícitamente en el SQL generado.
- Si la publicación no existe → no-op (no se crea ni se destruye).
- `replica identity` previa se restaura; `USING INDEX` previo se rechaza
  (`REPLICA_IDENTITY_MANUAL_RESTORE_REQUIRED`).
- Nunca se hace `drop publication`.

---

## 7. Policy restoration semantics

- CREATED → `drop policy if exists`.
- REPLACED → `ALTER POLICY` (roles/USING/WITH CHECK) sin drop; si cambia
  `command`/`permissive`/nulabilidad, `drop+create` exacto en la misma
  transacción.
- Se restauran `command`, `permissive`, `roles`, `USING`, `WITH CHECK` tal como
  estaban (incluidos `NULL`).

---

## 8. Function restoration semantics

- Unidad: **firma exacta** (`identity_arguments`), no el nombre.
- REPLACED → `create or replace` con `pg_get_functiondef` previo; `owner`
  restaurado; ACL restaurada con `revoke all` + `grant` exactos (incluye
  `PUBLIC` y `WITH GRANT OPTION`).
- CREATED → `drop function if exists <firma>` con guarda de drift.
- `security_mode` y `search_path` viajan dentro de la definición capturada.

---

## 9. Index / constraint restoration semantics

Step 2 sólo crea si falta (`create index if not exists`, `add constraint` si no
existe), por lo que **no puede modificar** un índice/constraint preexistente:
el rollback los deja intactos y documenta cualquier diferencia como drift ajeno
al delta. Sólo elimina los `CREATED`, con guarda sobre
`pg_get_indexdef` / `pg_get_constraintdef`.

---

## 10. Columns & receipts — FORWARD_FIX por defecto

- Columnas `CREATED`: no se eliminan salvo `--allow-column-drop` + evidencia
  `pre_traffic` + `newBusinessWrites = false`.
- Columnas `PRE_EXISTING` con `default`/`NOT NULL` cambiados: se restauran.
- Tabla `private_message_receipts`: `FORWARD_FIX`; drop sólo si
  `exists_before = false` + `--allow-table-drop` + `pre_traffic` +
  `receiptsTableBusinessData = false` + `receiptsEvidence` no vacío.
- `count(*) = 0` actual no se acepta como prueba (filas creadas y borradas).

---

## 11. Post-commit traffic decision gate

| Momento | Rollback | Requisitos |
|---|---|---|
| Antes de tráfico nuevo | **posible** | manifiesto exacto + 0 escrituras nuevas + rollback de producto coordinado |
| Después de tráfico nuevo | **`FORWARD_FIX` por defecto** | rollback destructivo exige **autorización nueva explícita** |

Gates mecánicos: `COLUMN_DROP_REQUIRES_PRE_TRAFFIC_EVIDENCE`,
`TABLE_DROP_REQUIRES_PRE_TRAFFIC_EVIDENCE`,
`TABLE_DROP_REQUIRES_NO_BUSINESS_DATA_EVIDENCE`,
`TABLE_DROP_REQUIRES_CUTOVER_EVIDENCE`, `RLS_RESTORE_REQUIRES_ACK`.


---

## 12. Transactional truth (preservada + demostrada)

- Se mantiene `begin; … commit;` único, preflight fail-closed antes de la
  primera mutación y backfill+constraints en la misma transacción.
- **Test nuevo** `tests/ch01-a52-transactional-truth.test.js` (6 casos,
  máquina de estados estática sobre el SQL real): transacción única, ausencia
  de DDL no transaccional, preflight previo, mutaciones dentro del bloque,
  **fallo en cada punto → pre-estado exacto** (incluidos preexistentes) y
  `commit` → post-estado declarado.
- **Limitación:** demuestra atomicidad/orden, no semántica de datos
  (`remote_execution: false`; se validará en PostgreSQL desechable durante el
  preflight autorizado).

---

## 13. Verificación ejecutada (local, sin remoto)

| Comprobación | Resultado |
|---|---|
| `tests/ch01-a52-rollback-delta-safety.test.js` | **18/18 PASS** |
| `tests/ch01-a52-transactional-truth.test.js` | **6/6 PASS** |
| `node --check` en delta + generador | OK |
| CLI `--pre/--post --out` (fixture sintético) | exit **0**; 5 realtime preservadas, sólo `private_message_receipts` retirable |
| CLI con `--allow-column-drop` y `traffic.evidence = UNSET` | exit **3** (`COLUMN_DROP_REQUIRES_PRE_TRAFFIC_EVIDENCE:*`) |
| CLI con evidencia completa + flags | exit **0**; `drop table` sólo de receipts |
| Generado: `ALTER POLICY` para la policy preexistente | ✔ sin `drop policy` |
| Generado: `drop index`/`drop constraint` sobre preexistentes | **0** |

---

## 14. Final gate

| Requisito | Valor |
|---|---|
| `rollback_removes_preexisting_objects` | **false** |
| `rollback_restores_replaced_objects_exactly` | **true** |
| `forward_fix_after_live_writes_is_default` | **true** |
| `remote_writes` | **0** |
| `migrations_applied` | **0** |
| `ALTER/UPDATE/INSERT/DELETE/CREATE/DROP remotos` | **0** |
| `commits / pushes / deploys` | **0** |

---

## 15. Integridad y archivos

```
remote_schema_changes = 0 · remote_data_writes = 0 · migrations_applied = 0
RPC_remote_changes = 0 · RLS_remote_changes = 0 · realtime_remote_changes = 0
product_code_changes = 0 · commits = 0 · pushes = 0 · deploys = 0
```

| Archivo | Tipo |
|---|---|
| `docs/CH01_A5_2_RECONCILIATION_ROLLBACK_PLAN.md` | **reescrito** (delta-aware, estado exacto) |
| `supabase/preflight/ch01_a52_pre_state_manifest.sql` | nuevo — captura read-only (no ejecutada) |
| `scripts/ch01-a52-reconciliation-delta.mjs` | nuevo — delta declarativo + cobertura |
| `scripts/ch01-a52-rollback-plan.mjs` | nuevo — generador local (sin DB/red) |
| `tests/ch01-a52-rollback-delta-safety.test.js` | nuevo — 18 casos |
| `tests/ch01-a52-transactional-truth.test.js` | nuevo — 6 casos |
| `CH01_A5_2_RECONCILIATION_ROLLBACK_DELTA_SAFETY_REPORT.md` | este informe |

La migración `202608270040_ch01_legacy_schema_reconciliation.sql` **no se
modificó** (su diseño transaccional se conserva y se verifica).

---

## 16. Estado

```
ROLLBACK_DELTA_SAFETY_READY · AWAITING_AUTHORIZED_STEP_2_PREFLIGHT
```

La captura del manifiesto (`execute_now: false`) se ejecutará únicamente en el
preflight autorizado de Step 2; hasta entonces **no existe** un manifiesto real
y el generador no puede producir un rollback ejecutable (por diseño).

**STOP** — sin `ALTER`/`CREATE`/`DROP`/`UPDATE`/`INSERT`/`DELETE` remotos, sin
aplicar migraciones, sin cambios de producto, sin commit/push/deploy.

coincide con el snapshot `post_step2`, aborta con `A52_ROLLBACK_DRIFT`.
