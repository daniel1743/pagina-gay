# CHACTIVO V2 — MASTER PRODUCTION PROMOTION LEDGER

```
GATE      = V2_PRODUCTION_PROMOTION_LEDGER_RECONCILIATION_R1
BASE_GATE = V2_PRODUCTION_PROMOTION_LEDGER_R1
MODE      = READ_ONLY / LEDGER MAINTENANCE
DATE      = 2026-11-02
OWNER     = MORADO (SQL / SUPABASE / BACKEND / PROMOTION)
AGENT     = PROMOTION LEDGER / RELEASE ACCOUNTING
QA        = lbabocnkvdxjuddbaarn
PRODUCTION= uvggszuvxdrdbaaedqyr
```

Este ledger fue reconciliado el 2026-11-02 (`PROMOTION_LEDGER_PARTIAL / NAMED_DEPENDENCIES_REMAIN`). Solo se corrigio contabilidad/documentacion dentro de esta carpeta; no se reabrio el inventario. Es contabilidad de release. No ejecuta SQL, no modifica QA ni Production, no aplica migraciones, no cambia capabilities, no toca codigo de producto, no despliega, no hace commit ni push, no reabre gates certificados y no muestra valores secretos.

La fuente de verdad son los artefactos preservados y su evidencia guardada. Donde no hay evidencia, el ledger escribe `UNKNOWN / REQUIRES RECONCILIATION`; no se infiere nada por la existencia de un archivo.

## 0. Resultado de la reconciliacion

| Resultado | Valor |
|---|---|
| `CHAT_OPIN_FINAL_STATE` | `LOCAL_REPAIRED_CLEAN / REMOTE_QA_REPAIR_PENDING` |
| `PRODUCTION_DEPENDENCIES_CLASSIFIED` | 5 — 3 `DEPENDENCY_NOT_YET_PROMOTED`, 2 `MISSING_SUBSTRATE_ARTIFACT`, 0 `BROKEN_PRODUCTION_CANDIDATE` |
| `DISCREPANCIES_BEFORE` | 20 |
| `DISCREPANCIES_RESOLVED` | 12 |
| `DISCREPANCIES_UNRESOLVED` | 8 (7 MORADO, 1 OWNER) |
| `MISSING_VERIFIERS` | 1 |
| `MISSING_ROLLBACKS` | 1 |
| `MISSING_QA_EVIDENCE` | 3 |
| `MISSING_SUBSTRATE_ARTIFACTS` | 2 (`profiles.email`, `rooms.is_public`) |
| `SUPERSEDED_CANDIDATES` | 3 (`DO_NOT_EXECUTE`) |
| `PRODUCTION_APPLIED` / `VERIFIED` | 0 / 0 |

Chat/OPIN: `FAILED (4 proofs)` → `REPAIRED (solo replica local, 19/0 proofs)` → `REMOTE_RERUN_PENDING`. El fallo historico se conserva; el estado vigente no es "4 proofs failed". No hay certificacion remota.

Dependencias: `profiles.email` y `rooms.is_public` **no tienen artefacto aplicable** (solo `CREATE TABLE IF NOT EXISTS`, no-op sobre la tabla existente) → `MISSING_SUBSTRATE_ARTIFACT`, owner MORADO. `access_restricted` (P0 ART05), `reports.target_*` (P0 ART02) y `product_rules` (P0 ART01) existen como artefactos pero no estan promovidos → `DEPENDENCY_NOT_YET_PROMOTED`. Ninguno es `BROKEN_PRODUCTION_CANDIDATE`.

---

## 1. NIVEL A — artefactos y paquetes (conteo de archivos)

| Metrica | Valor | Definicion |
|---|---:|---|
| `TOTAL_LEDGER_ITEMS` | 225 | 202 artefactos ejecutables + 23 documentos/evidencias/manifiestos |
| `TOTAL_SQL_ARTIFACTS` | 194 | archivos `.sql` en el indice |
| `TOTAL_DIFF_ARTIFACTS` | 8 | parches `.diff` |
| `TOTAL_EXECUTABLE_ARTIFACTS` | 202 | SQL + diffs |
| `TOTAL_MIGRATION_PACKAGES` | 39 | 38 paquetes preservados con SQL/diff + 1 conjunto `supabase/migrations` |
| `ROOT_MIGRATION_FILES` | 39 | `202608270001` … `202608270038` y `202608270040` (039 ausente) |
| `PRESERVED_PACKAGES_TOTAL` | 56 | paquetes bajo `v2-integration/preserved/` |
| `APPROVED_EVIDENCE_SQL_ARTIFACTS` | 0 | `approved/evidence/**` solo contiene capturas/logs/html |
| `TOTAL_QA_ONLY` | 11 | artefactos cuya unica finalidad es QA |
| `TOTAL_TEST_FIXTURES` | 29 | fixtures/harness/tests locales |
| `TOTAL_VERIFIERS` | 42 | verificadores/recon read-only |
| `TOTAL_ROLLBACKS` | 29 | artefactos de rollback |
| `TOTAL_NOT_FOR_PRODUCTION` | 160 | items con `PRODUCTION_REQUIRED = NO` |
| `SUPERSEDED_ITEMS` | 35 | items con `STATUS = SUPERSEDED` |
| `PRODUCTION_CANDIDATE_ITEMS` | 10 | items marcados candidato (7 unidades reales; ver §3) |

Desglose por estado:

| STATUS | Items |
|---|---:|
| `LOCAL_ONLY` | 73 |
| `SUPERSEDED` | 35 |
| `READ_ONLY_VERIFIER` | 44 |
| `TEST_FIXTURE` | 29 |
| `QA_PENDING` | 8 (6 SQL + 2 documentos) |
| `QA_ONLY` | 10 |
| `QA_CERTIFIED` | 6 |
| `QA_APPLIED` | 2 |
| `QA_FAILED` | 5 |
| `PRODUCTION_PENDING` | 13 |

**Nunca se cuenta un archivo como cambio de base de datos.** Los 202 artefactos no equivalen a 202 cambios: la mayoria son fixtures, verificadores, rollbacks, borradores o duplicados. El conteo real de objetos esta en NIVEL B.

---

## 2. NIVEL B — objetos Supabase (DDL de candidatos listos)

Solo se cuentan los 4 SQL que hoy tienen categoria de candidato y un estado de ejecucion definido. No es un conteo de la base viva.

| Componente | Tablas | Columnas | Indices | FK | RLS | Policies | Grants | Funciones | RPC | Triggers | Buckets | Storage policies | Otros |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `PHOTO_CORE_PRODUCTION_CANDIDATE.sql` | 4 | 36 | 14 | 6 | 4 | 1 | 13 | 12 | 6 | 3 | 2 | 1 | 2 |
| `PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` | 0 | 0 | 0 | 0 | 1* | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 |
| `PRODUCTION_CANDIDATE_SAFETY_REPORT_TARGET.sql` | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 0 |
| `PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 1 | 0 | 0 | 0 |
| **TOTAL PENDIENTE** | **4** | **36** | **14** | **6** | **5*** | **1** | **17** | **14** | **7** | **4** | **2** | **1** | **2** |

`*` 4 RLS nuevas + 1 re-afirmacion de RLS en `profiles` (no es una RLS nueva).
`Otros` = 1 secuencia (`photo_reveal_events_id_seq`) + 1 seed (`photo_rules`).
`Indices` = 8 explicitos + 6 implicitos (4 PK + 2 UNIQUE).
`RPC` = subconjunto de funciones con EXECUTE a `authenticated`; el total de funciones es 14.

Objetos QA ya aplicados (referencia, NO pendientes de Production):

| Componente QA | Tablas | Columnas | Indices | FK | RLS | Policies | Grants | Funciones | Triggers |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql` | 2 | 18 | 8 | 5 | 2 | 0 | 15 | 18 | 3 |
| `QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql` | 4 | 37 | 11 | 3 | 4 | 8 | 10 | 1 | 1 |

Baseline de Production confirmado por evidencia guardada (preexistente, no atribuible a esta promocion): **31 tablas, 334 columnas, 25 RPC, 1 bucket (`user-media`)**. Policies, triggers, indices, FKs, RLS, storage policies y publicaciones realtime **no son observables** en la evidencia PostgREST guardada: `UNKNOWN / REQUIRES RECONCILIATION`.

---

## 3. Candidatos de Production: 7 unidades, 0 aplicadas

| # | Unidad | Artefacto | SHA256 | Verifier | Rollback | Blocker |
|---|---|---|---|---|---|---|
| 1 | Photo core SQL | `preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql` | `82b3c036…f27a9fc2` | `VERIFIER_READ_ONLY.sql` | `ROLLBACK.sql` | `BLOCKED_BY_DEPENDENCIES`: B1/B3 (P0 ART01/ART05/ART06) + ventana |
| 2 | Photo worker patch | `.../WORKER_PRODUCTION_PATCH.diff` | `0b212eee…58c4f` | apply-check PASS | `rollback-operativo.sh` | `READY_AFTER_HOST` |
| 3 | Photo worker deploy | `.../WORKER_DEPLOYMENT.md` + paquete systemd | — | runbook checks | `rollback-operativo.sh` | `READY_AFTER_HOST` |
| 4 | Photo Production smoke | `.../SMOKE_TEST.md` | — | el propio smoke | cleanup del actor | `READY_AFTER_HOST`; pasos 1–3 |
| 5 | Profile privileges | `.../PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` | `8cdb65f7…9ff8fbe` | `READ_ONLY_VERIFIER.sql` | `ROLLBACK_PROFILE_PRIVILEGES.sql` | `READY_AFTER_SNAPSHOT` de grants reales |
| 6 | Safety report target | `.../PRODUCTION_CANDIDATE_SAFETY_REPORT_TARGET.sql` | `461a930c…c85ab1a` | `READ_ONLY_VERIFIER.sql` | `ROLLBACK_SAFETY_REPORT_TARGET.sql` | `BLOCKED_BY_DEPENDENCIES`: ART01/ART02/ART05 + `rooms.is_public` sin creador |
| 7 | Auth profile trigger | `preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` | `c279612a…4753aa` | `READ_ONLY_VERIFIER.sql` | `ROLLBACK.sql` | `BLOCKED_BY_DEPENDENCIES`: `profiles.email` sin creador + P0 ART05 |

Los 10 items marcados `PRODUCTION_CANDIDATE` en el JSON incluyen: 2 copias identicas del patch del worker (mismo SHA), el `MANIFEST.json` del paquete runtime y un 8.º candidato **NO listo** (`V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql`, `NOT_READY`, sin verifier ni rollback). No se cuentan como unidades nuevas.

Detalle completo, precondiciones y orden: `PRODUCTION_PENDING.md`.

---

## 4. Panel final por dominio

| Dominio | QA | Certificado | Production candidate | Production | Falta |
|---|---|---|---|---|---|
| Auth | `CODE_RUNTIME_CERTIFIED` 37/37 | SI (runtime) | Trigger de perfil | `NOT APPLIED` | `EMAIL_CONFIGURATION_PENDING`; `PRODUCTION_EMAIL_SIGNUP_SMOKE_PENDING`; trigger bloqueado por columnas |
| Onboarding | CERTIFIED (flujo tecnico QA) | SI | P0 ART05 (DESIGN_ONLY) | `NOT APPLIED` | `NORMS_RECORDABLE=NO`; sin candidate limpio |
| Norms | `NOT CLOSED` | NO | NONE | `NOT APPLIED` | **P0 / NOT CLOSED** |
| Profile | CERTIFIED 97/97 | SI | Privilegios de `profiles` | `NOT APPLIED` | `person_card` (ART06 design-only); grants sin snapshot |
| People | CERTIFIED 97/97 | SI | NONE | `NOT APPLIED` | `person_card`/`profile_privacy`/`is_eligible` ausentes en Production |
| Safety | CERTIFIED 97/97 | SI | `safety_report` target | `NOT APPLIED` | `reports`/`product_rules`/`safety_report_status`; block/unblock sin candidate limpio |
| Principal | `NOT CERTIFIED` | NO | NONE | `NOT APPLIED` | `rooms.list`/`listMessages`/`send` no disponibles; no equivale a chat foundation |
| Photo | CERTIFIED estructural; conductual parcial | SI (estructural) | Core + worker + deploy + smoke | `NOT APPLIED` | B1/B3, host, smoke |
| Chat/OPIN foundation | `REPAIRED_CLEAN (local) / REMOTE_QA_PENDING` | NO | NONE | `NOT APPLIED` | re-ejecutar `REPAIR_ONEPASTE` en QA remota + cleanup |
| OPIN | PARCIAL (foundation; repair local) | NO | NONE | `NOT APPLIED` | sin candidate; QA remota pendiente |
| Storage | CERTIFIED (photo estructural) | SI (estructural) | 2 buckets + 1 policy | `NOT APPLIED` | Storage E2E no certificado |
| Realtime | `NOT CERTIFIED` | NO | NONE | `NOT APPLIED` | `realtime.*` no disponible |

---

## 5. Estados por capacidad (no por gate)

### Profile / People / Safety (gate certificado 97/97)

| Operacion | QA | Evidencia | Production |
|---|---|---|---|
| `profile.getOwn` | `CERTIFIED_AVAILABLE` | post-repair `PROFILE_GET_OWN_*` | NO aplicado |
| `profile.get` | `CERTIFIED_AVAILABLE` | post-repair `PROFILE_PUBLIC_*` | NO aplicado |
| `profile.updateOwn` | `CERTIFIED_AVAILABLE` | `PROFILE_UPDATE_OWN`, `FOREIGN_DENIED` | NO aplicado |
| `people.list` | `CERTIFIED_AVAILABLE` | `PEOPLE_LIST_ELIGIBLE`, `PRIVATE_DATA_NOT_EXPOSED`, `HIDDEN_FILTER`, `BLOCK_FILTER_QA` | NO aplicado |
| `safety.block` | `CERTIFIED_AVAILABLE` | qa-r1 + post-repair | NO aplicado |
| `safety.unblock` | `CERTIFIED_AVAILABLE` | qa-r1 + post-repair | NO aplicado |
| `safety.report` | `CERTIFIED_AVAILABLE` | `REPORT_VALID_TARGET`, `NONEXISTENT_TARGET_DENIED`, `SELF_DENIED`, `FORGED_REPORTER_DENIED`, `RETRY_IDEMPOTENT` | NO aplicado |
| `safety.listBlocked` | no promovida | — | NO aplicado |
| `safety.listOwnReports` | no promovida | — | NO aplicado |

Certificar en QA **no** significa aplicado en Production. Cinco de estas operaciones (`profile.getOwn`, `profile.get`, `people.list`, `safety.block`, `safety.unblock`) **no tienen candidate limpio** porque dependen de sustrato P0 design-only.

### Principal (no confundir con la foundation de chat)

| Elemento | Estado |
|---|---|
| `rooms.list` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available=false` |
| `rooms.listMessages` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available=false` |
| `rooms.send` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available=false` |
| Sustrato de sala principal | QA-only con fixtures; en Production hay 10 salas, pero no se confirma cual es la principal |
| Realtime principal | `NOT_CERTIFIED` |

La foundation de chat/OPIN es procedencia/reply/RLS sobre datos historicos; **no** es un Principal operativo.

### Auth / Onboarding

| Estado | Valor |
|---|---|
| `CODE_RUNTIME_CERTIFIED` | SI (37/37) |
| `EMAIL_CONFIGURATION_PENDING` | SI (`AUTH-01` signup `RATE_LIMITED`, fallback admin) |
| `PRODUCTION_PROFILE_TRIGGER_PENDING` | SI (trigger ausente en QA; se uso bootstrap servidor) |
| `PRODUCTION_EMAIL_SIGNUP_SMOKE_PENDING` | SI |

### Photo (bloque obligatorio)

| Estado | Valor |
|---|---|
| `PHOTO QA` | `CERTIFIED` (estructural T01–T30; conductual NO) |
| `PHOTO PRODUCTION PREFLIGHT` | `PACKAGE_READY` |
| `PHOTO CORE PRODUCTION SQL` | `PRODUCTION_PENDING` |
| `PHOTO WORKER PATCH` | `PRODUCTION_PENDING` |
| `PHOTO WORKER DEPLOY` | `PRODUCTION_PENDING` |
| `PHOTO PRODUCTION SMOKE` | `PENDING` |

`PACKAGE_READY` **no** se lee como aplicado. `productionChanged=false` en todos los manifiestos.

### Norms

`NORMS_RECORDABLE = NO`. Estado: **P0 / NOT CLOSED**. No existe version aprobada/publicada de normas ni recibo backend; requiere decision product/legal o migracion nueva. No es reparable por este gate.

---

## 6. Reconciliacion Production

- `PLANNED_FOR_PRODUCTION`: 7 unidades (§3).
- `ACTUALLY_CONFIRMED_IN_PRODUCTION`: **0 artefactos de promocion**.
- Confirmado por evidencia guardada: baseline legacy de 31 tablas / 334 columnas / 25 RPC / 1 bucket.
- No observable en la evidencia: policies, triggers, indices, FKs, RLS, storage policies, publicaciones realtime, funciones fuera de PostgREST.
- No se ejecuto ninguna consulta ni mutacion contra Production en este gate.

Bloqueos de esquema verificados contra `PRODUCTION_RECON.json`:

| Dependencia | En Production | Creador aplicable | Clasificacion | Owner |
|---|---|---|---|---|
| `profiles.email` | ausente | **NO**: solo `CREATE TABLE IF NOT EXISTS` en migracion 001; ningun `ALTER` | `MISSING_SUBSTRATE_ARTIFACT` | MORADO |
| `profiles.community_policy_accepted_at/version`, `access_restricted` | ausentes | SI: P0 ART05 `ALTER ... ADD COLUMN IF NOT EXISTS` | `DEPENDENCY_NOT_YET_PROMOTED` | MORADO |
| `reports.target_type/target_id/target_user_id/client_mutation_id` | ausentes (solo `target_*_id` legacy) | SI: P0 ART02 `ALTER ... ADD COLUMN IF NOT EXISTS` | `DEPENDENCY_NOT_YET_PROMOTED` | MORADO |
| `rooms.is_public` | ausente | **NO**: solo `CREATE TABLE IF NOT EXISTS` en migracion 001; ningun `ALTER` | `MISSING_SUBSTRATE_ARTIFACT` | MORADO |
| `product_rules` | ausente (tabla) | SI: P0 ART01 `CREATE TABLE IF NOT EXISTS` + seed | `DEPENDENCY_NOT_YET_PROMOTED` | MORADO |
| `is_eligible`, onboarding, `person_card`, `profile_privacy`, `photo_*` | ausentes | P0 ART05/ART06 y photo core (candidates) | `DEPENDENCY_NOT_YET_PROMOTED` | MORADO |

**No llamar "bloqueado" a lo que solo debe aplicarse despues de su substrate.** Los 3 substrates con artefacto son `DEPENDENCY_NOT_YET_PROMOTED`. Solo `profiles.email` y `rooms.is_public` carecen de artefacto aplicable y requieren una migracion nueva (`MISSING_SUBSTRATE_ARTIFACT`). Ningun candidato es `BROKEN_PRODUCTION_CANDIDATE` por su propio SQL.

---

## 7. Orden de promocion propuesto (reconciliado)

0. Precondiciones read-only: capturar grants/RLS/policies reales de Production (`profiles`, `reports`, `rooms`) y confirmar fingerprint.
1. **Migraciones nuevas (MORADO):** `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text` y `ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT true`; QA + rollback + verificador. Sin esto, auth trigger y safety report no son aplicables.
2. **Substratos P0:** ART01 `product_rules` → ART02 columnas de `reports` → ART05 onboarding/`access_restricted`. Hoy design-only; requieren QA previo.
3. Profile privileges: `PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` con snapshot de grants.
4. Auth profile trigger, solo cuando `profiles` tenga `email` y las columnas de ART05.
5. Safety report target, solo tras ART01/ART02/ART05 y `rooms.is_public`.
6. Norms/eligibility: cerrar `NORMS_RECORDABLE`; el patch de sancion solo tras QA.
7. Principal: `rooms.list/listMessages/send` + realtime; sin candidate limpio.
8. Photo core → verifier V01–V08; luego worker patch → systemd → `worker.ready` → smoke.
9. Verificadores post-Production y reconciliacion final; `PRODUCTION_VERIFIED` solo con evidencia guardada.

---

## 8. Respuestas a las 12 preguntas

1. **Paquetes ejecutados en QA:** **3** (foto QA domain, profile final repair, chat/OPIN owner one-paste). Artefactos SQL efectivamente ejecutados: **5**.
2. **Fallaron en algun momento:** **2** — chat/OPIN (4 proofs) y profile QA closure (2 checks).
3. **Reparados con exito:** **1** — profile/people/safety 97/97. Chat/OPIN: reparacion solo local, no aplicada en QA.
4. **Certificados hoy en QA:** **3** — Foto (estructural), Profile/People/Safety (97/97), Auth/Rules/Eligibility (runtime 37/37).
5. **Candidatos esperando Production:** **7** unidades (4 SQL + 3 operativas de foto).
6. **Aplicados realmente en Production:** **0**.
7. **Verificados post-Production:** **0**.
8. **QA-only/fixtures no promovibles:** **98 items** (25 QA-only por estado + 29 fixtures + 44 verificadores). Por clase, 11 artefactos son QA-only; el resto son fixtures, verificadores y evidencia.
9. **Objetos esperando Production:** NIVEL B = 4 tablas, 36 columnas, 14 indices, 6 FK, 5 RLS (4+1), 1 policy, 17 grants, 14 funciones (7 RPC), 4 triggers, 2 buckets, 1 storage policy, 0 realtime, 2 otros.
10. **Candidatos duplicados o superados:** **3 superados** (privilegios profile qa-r1, ART07 R1, ART07 R2) + duplicado identico del worker patch en 2 rutas.
11. **QA-certified sin candidate limpio:** **5 operaciones** (`profile.getOwn`, `profile.get`, `people.list`, `safety.block`, `safety.unblock`) + `photo.readBlurred/readOriginal` bloqueadas por B1/B3.
12. **Candidatos sin verifier/rollback/evidencia:** eligibility patch (sin verifier, sin rollback, sin QA); auth trigger (sin evidencia QA); worker patch/deploy (sin evidencia de despliegue). `MISSING_QA_EVIDENCE = 3` cuenta solo las 3 unidades listas; el patch de sancion es un 4.º candidato autoclasificado pero `NOT_READY`, fuera de las 7 unidades. Ver `MASTER_LEDGER.json → answers_12`.

---

## 9. Discrepancias

20 registradas en `DISCREPANCIES.md`, cada una con **una sola categoria**: `CERRAR_AHORA` 2, `EXPECTED_DEPENDENCY` 5, `HISTORICAL_ONLY` 4, `SUPERSEDED` 1, `MORADO_REQUIRED` 7, `OWNER_INPUT_REQUIRED` 1. **12 resueltas en ledger, 8 abiertas con owner.** No se crearon 20 gates nuevos y no se reparo ninguna en fuente/QA/Production.

---

## 10. Bloque final

```
GATE = V2_PRODUCTION_PROMOTION_LEDGER_RECONCILIATION_R1
CHAT_OPIN_FINAL_STATE = LOCAL_REPAIRED_CLEAN / REMOTE_QA_REPAIR_PENDING
PRODUCTION_DEPENDENCIES_CLASSIFIED = 5 (3 DEPENDENCY_NOT_YET_PROMOTED / 2 MISSING_SUBSTRATE_ARTIFACT / 0 BROKEN_PRODUCTION_CANDIDATE)
DISCREPANCIES_BEFORE = 20
DISCREPANCIES_RESOLVED = 12
DISCREPANCIES_UNRESOLVED = 8
MISSING_VERIFIERS = 1
MISSING_ROLLBACKS = 1
MISSING_QA_EVIDENCE = 3
MISSING_SUBSTRATE_ARTIFACTS = 2
SUPERSEDED_CANDIDATES = 3
QA_APPLIED = 5
QA_CERTIFIED = 3
QA_PENDING = 6
PRODUCTION_CANDIDATES = 7
PRODUCTION_PENDING = 7
PRODUCTION_APPLIED = 0
PRODUCTION_VERIFIED = 0
PRODUCTION_PENDING_TABLES = 4
PRODUCTION_PENDING_FUNCTIONS_RPCS = 14
PRODUCTION_PENDING_POLICIES = 1
PRODUCTION_PENDING_GRANTS = 17
PRODUCTION_PENDING_TRIGGERS = 4
PRODUCTION_PENDING_BUCKETS = 2
PRODUCTION_PENDING_STORAGE_POLICIES = 1
PRODUCTION_PENDING_REALTIME = 0
QA_CHANGED = NO
PRODUCTION_CHANGED = NO
SQL_EXECUTED = NO
DEPLOY = NO
FINAL_VERDICT = PROMOTION_LEDGER_PARTIAL / NAMED_DEPENDENCIES_REMAIN
```
