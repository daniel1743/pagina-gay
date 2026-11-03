# CH-01 · A5.2 — PREFLIGHT AUTORIZADO DE STEP 2 (READ-ONLY)

> **SUPERSEDED (2026-10-20):** ver `CH01_A5_2_STEP2_PREFLIGHT_RESUME_REPORT.md`.
> Este informe refleja el intento detenido en el primer gate (manifiesto ausente).
> El veredicto vigente es `STEP2_PREFLIGHT_BLOCKED` por defecto del artefacto (D1/D2),
> con rehearsal completo verde sobre el parche local.


```
id:      CHACTIVO_CH01_A5_2_AUTHORIZED_STEP_2_PREFLIGHT
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.2 · STEP_2_PREFLIGHT
mode:    READ_ONLY_REMOTE + DISPOSABLE_LOCAL_REHEARSAL
fecha:   2026-10-19 (local -03:00)

branch:  integrar-cambios      (verificado)
HEAD:    4634076a              (sin cambios)
target:  uvggszuvxdrdbaaedqyr  (verificado vía PostgREST)
```

> **Resultado en una frase:** el preflight **NO puede cerrarse**: la captura
> exacta del pre-estado es imposible porque **no existe un canal read-only de
> catálogo para el proyecto objetivo** (no hay Management API token y el único
> connection string del repo apunta a **otro** proyecto), y la disponibilidad
> de backup/PITR no es verificable. Se capturó todo lo observable (identidad,
> inventario OpenAPI, datos) y se demostró que el generador de rollback
> **falla cerrado** con un manifiesto incompleto. Estado:
> `STEP2_PREFLIGHT_BLOCKED`.

---

## 1. Remote identity

| Comprobación | Resultado |
|---|---|
| Branch / HEAD | `integrar-cambios` · `4634076a` ✔ |
| `VITE_SUPABASE_URL` | `https://uvggszuvxdrdbaaedqyr.supabase.co` ✔ |
| `project_ref` derivado | **`uvggszuvxdrdbaaedqyr`** ✔ (coincide con el lock) |
| PostgREST alcanzable | `200` · **29 tablas** en OpenAPI |
| Huella de generación (inventario OpenAPI) | `CD5FC60CFF3C2B7AA728C62F17C48F5DEEA4AA12D0BD5DD9C18E9D45E6280F55` |
| Versión de PostgreSQL | **no observable** por PostgREST (requiere SQL) |

**Hallazgo crítico de identidad:**

| Fuente | Valor | Consecuencia |
|---|---|---|
| `supabase/.temp/project-ref` | **`tjigzcyoogmvdkivypym`** | estado del CLI de **otro** proyecto |
| `supabase/.temp/pooler-url` | `postgresql://postgres.tjigzcyoogmvdkivypym@…` | **no se usa** (violaría el lock) |
| `.env` / `.env.local` | sin `DATABASE_URL`, sin contraseña DB, sin `SUPABASE_ACCESS_TOKEN` | sin canal SQL para el objetivo |

> Por la regla `stop_if_wrong_remote`, **no se abrió conexión** al pooler
> encontrado: pertenece a otro proyecto. No se imprimieron credenciales.

---

## 2. Exact pre_step2 manifest

**Estado: `INCOMPLETE` (bloqueante).**

Se generó `CH01_A52_PRE_STEP2_MANIFEST.json` con:

| Capturado | Fuente | Estado |
|---|---|---|
| `projectRef`, `capturedAt`, PostgREST reachable | PostgREST | ✔ |
| inventario de **29 tablas** y sus columnas (nombre + formato) | OpenAPI | ✔ |
| conteos y agregados de datos (§3) | `count=exact` | ✔ |
| presencia de columnas de privilegio (§5) | OpenAPI | ✔ |
| `complete: false`, `captureBlocked: CATALOG_NOT_OBSERVABLE_FOR_TARGET` | — | ✔ explícito |

**No capturable (lista exacta):**

```
tables.replicaIdentity · columns.notNull/default · constraints · indexes
functions.definition/owner/ACL · policies · rls.enabled/forced
realtime.publicationMembership · tableGrants · triggers
```

Motivo: PostgREST no expone `pg_class`, `pg_attribute`, `pg_constraint`,
`pg_index`, `pg_proc`, `pg_policies`, `pg_trigger` ni `pg_publication_tables`,
y no hay conexión SQL ni Management API para `uvggszuvxdrdbaaedqyr`.

**Fail-closed demostrado:** al pasar el manifiesto parcial al generador:

```
node scripts/ch01-a52-rollback-plan.mjs --manifest=CH01_A52_PRE_STEP2_MANIFEST.json
→ status: MANIFEST_INVALID
→ errors: ["MANIFEST_MISSING_FIELD:pre", "MANIFEST_MISSING_FIELD:postStep2"]
→ sql: null   (no se genera ningún plan de rollback)
```

Es el comportamiento requerido: sin pre-estado exacto **no hay rollback**.

---

## 3. Remote data safety

Snapshot **read-only** (sólo conteos y agregados; sin contenido ni PII):

| Tabla | Filas | Estado |
|---|---|---|
| `messages` | **0** | CLEAN |
| `message_reactions` | **0** | CLEAN |
| `private_messages` | **0** | CLEAN |
| `conversations` | **0** | CLEAN |
| `conversation_members` | **0** | CLEAN |
| `private_message_receipts` | **no existe** (`404`) | CLEAN (la crea el delta) |
| `private_requests` | **0** | CLEAN |
| `notifications` | **0** | CLEAN |
| `profiles` | **4** | CLEAN |
| `blocks` | **0** | CLEAN |
| `rooms` | **10** | CLEAN |
| `room_presence` | **0** | CLEAN |
| `message_receipts` (legacy) | **0** | CLEAN (sin remapeo) |

Agregados verificados:

| Comprobación | Resultado |
|---|---|
| duplicados `client_id` (messages / private_messages) | **0** (tablas vacías: derivación de conteo medido) |
| duplicados `direct_key` / pares directos | **0** (0 conversaciones) |
| miembros huérfanos / conversaciones huérfanas | **0** (0 filas) |
| `private_messages` huérfanos | **0** (0 filas) |
| `private_requests.status` | sin valores (0 filas) |
| riesgo resolución `sender_id` | **ninguno** (0 filas; columna ausente pre-Step 2) |
| riesgo `kind` | **ninguno** (0 conversaciones) |
| `profiles.verified_state` | `['none']` (4 filas) |
| `profiles.profile_role` | `[null]` (4 filas) |
| `rooms` flags | **10/10** `is_active=true, is_indexable=false` |

**Resultado:** datos `CLEAN`; **no hay decisión manual de datos pendiente**.

---

## 4. Exact delta classification

**Estado: `NOT_PRODUCED` (0% clasificable).**

El delta declarativo está completo e inventariado (**93 objetos**):

| Sección | Objetos |
|---|---|
| `tables` | 1 (`private_message_receipts`) |
| `columns` | 30 |
| `indexes` | 10 |
| `constraints` | 3 |
| `functions` | 9 (8 RPC + guard de perfiles) |
| `policies` | 21 |
| `rls` | 8 |
| `realtime` | 6 |
| `tableGrants` | 4 |
| `triggers` | 1 |

Pero **clasificar CREATED / REPLACED / PRE_EXISTING_NOOP / DROPPED_BY_STEP2 exige
`exists` por objeto**, y esa evidencia vive en el catálogo (§2), no en OpenAPI.
Por tanto:

- cobertura de clasificación: **0%**;
- `CH01_A52_STEP2_DELTA_CLASSIFICATION.md` se emite como **BLOQUEADO** con el
  inventario y la lista exacta de datos que faltan (no se inventan clases).

---

## 5. Profiles privilege pre-state

| Comprobación | Resultado |
|---|---|
| `profiles.role` | **ausente** (`42703`) |
| `profiles.verified` | **ausente** (`42703`) |
| `profiles.is_premium` | **ausente** (`42703`) |
| `profiles.profile_visible` | **ausente** (`42703`) |
| `profiles.verified_state` | presente (`'none'` en 4 filas) |
| `profiles.profile_role` | presente (`null` en 4 filas) |
| `profiles_protect_system_fields` (trigger) | **NO OBSERVABLE** (catálogo) |
| `protect_profile_system_fields()` (función) | **NO OBSERVABLE** (catálogo) |
| `profiles` policies / grants / tabla ACL / column grants | **NO OBSERVABLE** |

**Regla aplicada:** “manifest truth wins”. No se asume que el trigger esté
ausente: se desconoce. Lo que sí está probado es que, **tras** el delta, la
guarda B3 se instala con `drop trigger if exists` + `create trigger`, por lo
que la protección efectiva post-Step 2 no depende del estado previo.

---

## 6. Disposable PostgreSQL migration rehearsal

**Estado: `NOT_CERTIFIED` para el gate** (no existe el pre-estado exacto que
exige el propio gate).

Lo que sí se ejecutó (evidencia real, aunque no sobre la generación exacta):

| Prueba | Entorno | Resultado |
|---|---|---|
| Guarda de privilegios (B3) con RLS owner-update permisiva | PostgreSQL 17.11 descartable | **15/15 PASS** |
| Compatibilidad estática migración ↔ remoto OpenAPI | Node | **0 tablas / 0 columnas / 0 usos-antes-de-crear** |
| Atomicidad estructural (BEGIN/COMMIT único, sin DDL no transaccional) | Node | **6/6 PASS** |
| Rollback delta-aware | Node | **20/20 PASS** |
| Regresión | Node | **105/105 PASS** |

Lo que **no** puede hacerse sin el manifiesto:

1. construir el clon **exacto** (tipos, `NOT NULL`, defaults, FKs, índices,
   policies, grants, triggers y publicación realtime);
2. aplicar la migración contra esa generación y afirmar `migration_exit = 0`;
3. clasificar el delta (§4);
4. generar y ejecutar el rollback real (§10–§11);
5. inyectar fallos por etapa sobre el clon exacto (§8).

> Nota: una reconstrucción aproximada desde OpenAPI permitiría “ver algo
> pasar”, pero produciría un PASS sin valor probatorio y podría ocultar
> incompatibilidades reales. Se descarta deliberadamente (el gate exige verdad
> exacta, no una simulación aproximada).


---

## 7. Privilege tests

Re-ejecutados en esta fase sobre **PostgreSQL 17.11 descartable**:
**15/15 PASS**.

| Caso | Resultado |
|---|---|
| `role → admin` / `role → moderator` | **DENIED** (`PROFILE_PRIVILEGED_FIELD_READONLY`) |
| `is_premium → true` / `verified → true` | **DENIED** |
| combinado `display_name` + `role` | **DENIED** (sentencia completa) |
| `display_name` / `profile_visible` (dueño) | **ALLOWED** y persistido |
| fila de otro usuario | **0 filas** (RLS), dato intacto |
| `anon` update | **DENIED** |
| INSERT `role='admin'` | **DENIED**; INSERT normal **ALLOWED** (`role='user'`) |
| `service_role` / owner | **ALLOWED** (ruta servidor) |

**Limitación declarada:** el test corre contra un esquema **emulado** del
contrato de profiles, no contra el clon exacto del remoto (imposible, §2). Por
tanto certifica la **guarda** (el objeto que se instalará), no la generación.

---

## 8. Transactional failure injection

**Estado: `NOT_CERTIFIED` (no ejecutado).**

| Escenario | Estado |
|---|---|
| early failure / mid-DDL / backfill / constraint / RPC / RLS / realtime | **no ejecutados** en PostgreSQL real |
| atomicidad estructural (BEGIN/COMMIT único, sin DDL no transaccional, fallo simulado en cada sentencia ⇒ pre-estado) | **6/6 PASS** (máquina de estados estática) |

No se declara PASS real porque inyectar fallos exige el clon exacto: un fallo
provocado sobre una reconstrucción aproximada no prueba nada sobre el remoto.

---

## 9. Disposable post_step2 manifest

**Estado: `NOT_CAPTURED`.**

No hubo migración sobre un clon exacto, por lo que no existe un
`post_step2` válido. El script de captura
(`supabase/preflight/ch01_a52_pre_state_manifest.sql`) está listo para
ejecutarse en el clon en cuanto exista el pre-estado real (misma query, campo
`capture_phase = 'post_step2'`).

---

## 10. Rollback generation

**Estado: `FAILED_CLOSED` (correcto).**

```
node scripts/ch01-a52-rollback-plan.mjs --manifest=CH01_A52_PRE_STEP2_MANIFEST.json
status: MANIFEST_INVALID
errors: MANIFEST_MISSING_FIELD:pre · MANIFEST_MISSING_FIELD:postStep2
sql: null
```

| Requisito del generador | Estado |
|---|---|
| cobertura 100% del delta | imposible sin catálogo |
| payloads (`definition`, `owner`, `grants`, `using/withCheck`, `definition` de trigger) | no capturados |
| plan generado | **ninguno** (por diseño) |

La maquinaria está validada por tests (20/20): trigger antes que función,
restauración exacta de objetos reemplazados, realtime preservado y
`FORWARD_FIX` por defecto.

---

## 11. Rollback rehearsal

**Estado: `NOT_PERFORMED`.**

No hay plan que ejecutar (§10), por lo que no se puede medir
`schema_diff_vs_pre_manifest = EMPTY`. Ejecutar un rollback generado con datos
incompletos sería exactamente el fallo que el diseño delta-aware evita.


---

## 12. Backup readiness

**Estado: `NOT_READY` → bloqueante.**

| Comprobación | Resultado |
|---|---|
| Management API token (`SUPABASE_ACCESS_TOKEN`) | **ausente** |
| Consulta de backups/PITR por API | **no posible** |
| DB directa para `pg_stat_archiver` / recovery | **no disponible** para el ref objetivo |
| Último punto de recuperación observable | **ninguno** |
| Plan/ventana de retención | **desconocido** |

No se ejecutó ningún restore ni cambio de retención/configuración.

**Acción del owner requerida antes de aplicar:** confirmar el mecanismo
(backup diario o PITR), verificar el punto de recuperación más reciente y
aportar su marca temporal, o habilitar un backup manual inmediatamente antes de
la ventana. Sin esta evidencia el gate queda bloqueado
(`STEP2_PREFLIGHT_BACKUP_NOT_READY`).

---

## 13. Traffic/cutover runbook

**Hallazgo:** no existe un interruptor de mantenimiento en runtime.

| Mecanismo | Evidencia | Disponible hoy |
|---|---|---|
| `VITE_ENABLE_SUPABASE` | `src/config/supabase.js:22,59` — flag de **build** | requiere build + **deploy** (no autorizado) |
| `VITE_DATA_BACKEND` | declarado en `.env`, **sin uso** en `src` | no sirve como freeze |
| Modo mantenimiento / kill-switch | **no existe** | no |
| `revoke insert, update, delete … from authenticated` | SQL | sería una **mutación remota** en la ventana de Step 2 (requiere autorización) |

### Runbook propuesto (a validar por el owner)

**Antes de aplicar**
1. Elegir freeze: (A) desplegar build con `VITE_ENABLE_SUPABASE=false`, o
   (B) revocar escrituras a `anon/authenticated` al inicio de la transacción.
2. Verificar backup/PITR (§12) y guardar su marca temporal.
3. Ejecutar la captura `pre_step2` **exacta** (SQL) y guardarla como
   `CH01_A52_PRE_STEP2_MANIFEST.json`.
4. Confirmar preflight de datos (`CLEAN`) y 0 escrituras nuevas.

**Después del COMMIT, antes de tráfico**
5. Capturar `post_step2` (misma query).
6. Post-verify + smoke de chat público/privado.
7. Ventana de decisión: rollback sólo si no hubo escrituras nuevas y el
   producto se revierte en coordinación.

**Después de tráfico nuevo**
8. `FORWARD_FIX` por defecto; rollback destructivo exige autorización nueva.

**Cutover:** `COMMIT` de `202608270040_…`. **Rollback:** fallo de post-verify,
RPC/smoke roto o drift inexplicado. **Forward-fix:** toda escritura posterior.

**Estado del runbook:** `DRAFT` — falta decidir el mecanismo de freeze y la
evidencia de backup; **no READY** para el gate.

---

## 14. Post verification

`scripts/ch01-a52-post-verify.mjs` está preparado (tablas, columnas,
constraints, 7 RPC, RLS/realtime manuales, grants, triggers, huérfanos), pero:

- **no se ejecutó** contra un post-estado disposable (no existe, §9);
- las comprobaciones de catálogo (policies, índices, constraints, publicación,
  trigger) siguen requiriendo SQL y quedan para el clon exacto.

**Estado: `NOT_RUN` (preparado, sin evidencia).**

---

## 15. Regression

| Suite | Resultado (esta fase) |
|---|---|
| `ch01-a52-reconciliation-migration` | **14/14** |
| `ch01-a52-remote-compat` | **6/6** |
| `ch01-a52-rollback-delta-safety` | **20/20** |
| `ch01-a52-transactional-truth` | **6/6** |
| `supabase-schema-contract` | **5/5** |
| `supabase-migration-contract` | **17/17** |
| `private-chat-supabase-contract` | **4/4** |
| `public-chat-realtime-receive-contract` | **5/5** |
| `public-chat-send-contract` | **3/3** |
| `realtime-notification-registry` | **10/10** |
| `ch01-a52-profile-privilege` (PostgreSQL 17.11) | **15/15** |
| **Total** | **105/105 PASS** |

---

## 16. Integrity

```
remote_INSERT = 0 · remote_UPDATE = 0 · remote_DELETE = 0 · remote_UPSERT = 0
remote_DDL = 0 · remote_RPC_mutations = 0 · remote_RLS_changes = 0
remote_policy_changes = 0 · remote_trigger_changes = 0 · remote_realtime_changes = 0
migrations_applied_remote = 0 · commits = 0 · pushes = 0 · deploys = 0
```

| Comprobación | Resultado |
|---|---|
| Canal remoto | **sólo `GET`** (OpenAPI + `count=exact` + agregados) |
| Pooler de otro proyecto | **no utilizado** (violaría el lock) |
| Secretos impresos | ninguno |
| Manifiesto | `CH01_A52_PRE_STEP2_MANIFEST.json` con `complete:false` y bloqueo explícito |
| Clúster disposable | PostgreSQL 17.11 local, eliminado (0 residuos) |
| HEAD | `4634076a` (sin cambios) |
| `public/version.json` | restaurado |
| Scripts temporales | eliminados |


---

## 17. Final gate

| Requisito | Estado |
|---|---|
| `exact_remote_identity` | **PASS** (`uvggszuvxdrdbaaedqyr`) |
| `pre_step2_manifest_complete` | **FAIL** (catálogo no observable) |
| `data_preflight_clean` | **PASS** (0 filas, 0 huérfanos, 0 duplicados) |
| `unresolved_schema_refs` | **PASS** (0/0/0, estático) |
| `unresolved_delta_objects` | **FAIL** (0% clasificable) |
| `disposable_migration` | **NOT CERTIFIED** |
| `disposable_post_verify` | **NOT RUN** |
| `privilege_tests` | **PASS** (15/15 real PG; esquema emulado) |
| `transactional_failure_injection` | **NOT CERTIFIED** (estático 6/6) |
| `rollback_generation` | **FAIL CLOSED** (sin plan, correcto) |
| `disposable_rollback` | **NOT PERFORMED** |
| `local_regression` | **PASS** (105/105) |
| `backup_readiness` | **FAIL** |
| `cutover_runbook` | **DRAFT** (freeze sin decidir) |
| `remote_writes` / `remote_schema_changes` | **0 / 0** |

### Bloqueos (exactos)

| # | Bloqueo | Evidencia | Acción del owner |
|---|---|---|---|
| B1 | Sin canal de catálogo read-only para `uvggszuvxdrdbaaedqyr` | sin `DATABASE_URL`/PAT; el pooler apunta a `tjigzcyoogmvdkivypym` | habilitar `SUPABASE_ACCESS_TOKEN` (solo lectura) **o** ejecutar `supabase/preflight/ch01_a52_pre_state_manifest.sql` en el SQL Editor y entregar el JSON |
| B2 | Manifiesto pre/post incompleto ⇒ sin clasificación ni rollback | `MANIFEST_INVALID`, `complete:false` | derivado de B1 |
| B3 | Backup/PITR no verificable | sin API/DB para el ref objetivo | confirmar backup y punto de recuperación (marca temporal) |
| B4 | Freeze de escrituras no disponible/decidido | sin kill-switch runtime | elegir A (deploy flag) o B (revoke en ventana) y autorizarlo |

### Plan de cierre (tras B1–B4)

1. Capturar `pre_step2` exacto → `CH01_A52_PRE_STEP2_MANIFEST.json` completo.
2. Clasificar el delta (93 objetos) al 100%.
3. Clonar el esquema remoto en PostgreSQL local (`pg_dump --schema-only` del
   canal read-only) + fixtures sintéticos.
4. Aplicar la migración, capturar `post_step2`, post-verify, privilegios y
   **failure injection** real (7 escenarios).
5. Generar el rollback con el manifiesto real y ejecutarlo en el clon;
   verificar `schema_diff = EMPTY` (salvo forward-fix).
6. Confirmar backup y freeze; actualizar el runbook a READY.
7. Re-emitir este preflight.

```
STEP2_PREFLIGHT_BLOCKED
```

**STOP** — preflight read-only completado **sin mutaciones remotas**. La
migración **no** se aplicó. Este informe no autoriza Step 2.

Esto no sustituye al manifiesto de catálogo (§2).
