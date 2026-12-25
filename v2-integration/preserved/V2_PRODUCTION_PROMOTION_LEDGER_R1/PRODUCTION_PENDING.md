# PRODUCTION PENDING — V2_PRODUCTION_PROMOTION_LEDGER_RECONCILIATION_R1

Fecha: 2026-11-02. Production: `uvggszuvxdrdbaaedqyr`.

**Nada de este documento fue aplicado.** `PRODUCTION_APPLIED = 0`, `PRODUCTION_VERIFIED = 0`. Un candidate existe solo como paquete verificado; no se lee como cambio en Production. Este gate no ejecuto SQL ni abrio ventana de promocion.

## Resumen

| # | Unidad | Tipo | Estado | Tier | Blocker actual |
|---|---|---|---|---|---|
| 1 | Photo core SQL | SQL | `PRODUCTION_PENDING` | `BLOCKED_BY_DEPENDENCIES` | B1/B3: P0 ART01/ART05/ART06 + preflight |
| 2 | Photo worker patch | Code patch | `PRODUCTION_PENDING` | `READY_AFTER_HOST` | host Linux persistente |
| 3 | Photo worker deploy | Operacion | `PRODUCTION_PENDING` | `READY_AFTER_HOST` | host + patch |
| 4 | Photo Production smoke | Smoke | `PRODUCTION_PENDING` | `READY_AFTER_HOST` | 1–3 y host |
| 5 | Profile privileges | SQL | `PRODUCTION_PENDING` | `READY_AFTER_SNAPSHOT` | snapshot de grants reales |
| 6 | Safety report target | SQL | `PRODUCTION_PENDING` | `BLOCKED_BY_DEPENDENCIES` | ART01 + ART02 + ART05 + `rooms.is_public` sin creador |
| 7 | Auth profile trigger | SQL | `PRODUCTION_PENDING` | `BLOCKED_BY_DEPENDENCIES` | `profiles.email` sin creador + ART05 |

Objetos NIVEL B pendientes: **4 tablas, 36 columnas, 14 indices, 6 FK, 5 RLS (4 nuevas + 1 re-afirmacion), 1 policy, 17 grants, 14 funciones (7 RPC), 4 triggers, 2 buckets, 1 storage policy, 0 realtime, 2 otros**.

`PRODUCTION_CANDIDATES = 7` unidades (10 items marcados; el patch del worker duplicado cuenta una sola vez). Ninguna es `BROKEN_PRODUCTION_CANDIDATE`: el SQL de los candidatos no falla por si mismo, pero varias dependen de substrates que aun no existen en Production.

---

## Dependencias de Production (clasificadas)

| Dependencia | Falta en Production | Creada por | Aplicable a tabla existente | Clasificacion | Owner |
|---|---|---|---|---|---|
| `profiles.email` | SI | `supabase/migrations/202608270001_identity_profiles.sql` — solo `CREATE TABLE IF NOT EXISTS` | **NO** (tabla ya existe; ningun `ALTER ... ADD COLUMN`) | `MISSING_SUBSTRATE_ARTIFACT` | MORADO |
| `profiles.access_restricted` (+ `community_policy_*`) | SI | `V2_P0_ART05_ONBOARDING_R1.sql` — `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` | SI | `DEPENDENCY_NOT_YET_PROMOTED` | MORADO |
| `reports.target_type/target_id/target_user_id/client_mutation_id` | SI | `V2_P0_ART02_SAFETY_R1.sql` — `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` | SI | `DEPENDENCY_NOT_YET_PROMOTED` | MORADO |
| `rooms.is_public` | SI | `supabase/migrations/202608270001_identity_profiles.sql` (solo CREATE) y `P0_MINIMAL_SCHEMA_R4_DESIGN_ONLY.sql` | **NO** (tabla ya existe; ningun `ALTER ... ADD COLUMN`) | `MISSING_SUBSTRATE_ARTIFACT` | MORADO |
| `product_rules` | SI (tabla ausente) | `V2_P0_ART01_APP_RULES_R1.sql` — `CREATE TABLE IF NOT EXISTS` + seed | SI (creacion valida) | `DEPENDENCY_NOT_YET_PROMOTED` | MORADO |

**Resumen:** 5 dependencias — 3 `DEPENDENCY_NOT_YET_PROMOTED`, 2 `MISSING_SUBSTRATE_ARTIFACT`, 0 `BROKEN_PRODUCTION_CANDIDATE`.

Distincion obligatoria:

- `DEPENDENCY_NOT_YET_PROMOTED`: el artefacto que crea el substrate existe; solo debe promoverse/QA-certificarse **antes** del candidato. No es un defecto del candidato.
- `MISSING_SUBSTRATE_ARTIFACT`: no existe ningun artefacto aplicable sobre la tabla existente. El `CREATE TABLE IF NOT EXISTS` es no-op en Production; hace falta una migracion `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` nueva, con QA y rollback. No se genera en este gate.

## Orden de promocion propuesto

1. **Substrates P0:** ART01 `product_rules` → ART02 columnas de `reports` → ART05 onboarding/`access_restricted`.
2. **Migraciones nuevas (MORADO):** `ALTER profiles ADD email` y `ALTER rooms ADD is_public`; QA + rollback + verificador.
3. **Profile privileges:** snapshot de grants de Production, ajustar rollback, aplicar.
4. **Auth profile trigger:** despues de `profiles.email` y ART05; QA del trigger.
5. **Safety report target:** despues de ART01/ART02/ART05 y `rooms.is_public`.
6. **Photo core:** despues de B1/B3; luego worker patch → deploy → smoke.
7. **Verificacion post-apply** por unidad; sin verificador no se marca `PRODUCTION_VERIFIED`.

---

## 1. Photo core SQL

- **Artefacto:** `preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql`
- **SHA256:** `82b3c0369008c6c9a651fc19ab21aae34707032eb6cf58192667d179f27a9fc2` (30,195 B)
- **QA:** aplicado en `lbabocnkvdxjuddbaarn` el 2026-10-29; recertificacion estructural T01–T30 PASS, `DOMAIN_BEHAVIORALLY_CERTIFIED=NO`.
- **Verifier:** `VERIFIER_READ_ONLY.sql` (esperado V01–V08 PASS, V09 BLOCKED_EXPECTED, V10 INFO).
- **Rollback:** `ROLLBACK.sql`, solo pre-lanzamiento y con tablas/buckets vacios; aborta si hay filas.
- **Objetos:** 4 tablas (`platform_settings`, `profile_photo_versions`, `photo_reveal_requests`, `photo_reveal_events`), 36 columnas, 2 buckets (`profile-original`, `profile-blurred`), 1 storage policy, 12 funciones, 3 triggers.
- **Blockers:** B1 (sustrato auth/onboarding ausente: `is_eligible`, onboarding), B3 (sustrato profile/privacy ausente: `product_rules`, `person_card`, `profile_privacy`), y ventana de promocion no autorizada.
- **Clasificacion:** `BLOCKED_BY_DEPENDENCIES` (P0 ART01/ART05/ART06 + preflight apertura B1/B3/B4).
- **Nota:** el header del candidato dice "3 photo tables"; el DDL real crea 4 (incluye `platform_settings`). Corregido en el ledger (D-07); el artefacto fuente no se modifica.

## 2. Photo worker patch

- **Artefacto primario:** `preserved/v2-photo-production-promotion-preflight-r1-20261102/WORKER_PRODUCTION_PATCH.diff`
- **Duplicado identico:** `preserved/v2-photo-worker-production-runtime-package-r1-20261102/artifacts/WORKER_PRODUCTION_PATCH.diff`
- **SHA256:** `0b212eee1a4c5d15d61f0efde07ac8de6fbb1d4c27670ba07ff1145b67d58c4f` (2,218 B)
- **Contenido:** elimina el guard QA hardcodeado y habilita target Production.
- **Apply check:** PASS; `applied=false` en el manifiesto.
- **Rollback:** `preserved/v2-photo-worker-production-runtime-package-r1-20261102/scripts/rollback-operativo.sh`.
- **Estado:** `READY_AFTER_HOST`; `WORKER_PRODUCTION_HOST = REQUIRED`; ventana no autorizada. No hay evidencia de despliegue.

## 3. Photo worker deploy

- **Runbook:** `preserved/v2-photo-production-promotion-preflight-r1-20261102/WORKER_DEPLOYMENT.md`
- **Paquete runtime:** `preserved/v2-photo-worker-production-runtime-package-r1-20261102/` — `MANIFEST.json`, `systemd/chactivo-photo-worker.service`, `env/photo-worker.env.example` (solo nombres, sin valores), `scripts/*`.
- **Estado:** `WORKER_RUNTIME_PACKAGE_READY=YES`, `READY_NOT_INSTALLED`, `DEPLOY=NO`; tier `READY_AFTER_HOST`.
- **Blockers:** host Linux persistente; patch aplicado; variables configuradas fuera del ledger.
- **Rollback:** `scripts/rollback-operativo.sh`.

## 4. Photo Production smoke

- **Procedimiento:** `preserved/v2-photo-production-promotion-preflight-r1-20261102/SMOKE_TEST.md`
- **Cobertura:** actor desechable, upload, `ready`, lectura privada, cleanup.
- **Estado:** `PHOTO PRODUCTION SMOKE = PENDING`; nunca ejecutado; `READY_AFTER_HOST`.
- **Dependencias:** unidades 1, 2 y 3.
- **Rollback:** cleanup del actor desechable (documentado en el smoke).

## 5. Profile privileges

- **Artefacto:** `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql`
- **SHA256:** `8cdb65f73640a00dc4ca0275676b83324c7b3300dd9aa0d59c74ef6059ff8fbe` (5,542 B)
- **Que hace:** revoca privilegios de tabla/columnas y concede solo columnas publicas (8 SELECT, 3 UPDATE) y `service_role`; reafirma RLS en `profiles`; guards que abortan si `authenticated` conserva SELECT de tabla, `email`, `is_guest` o `access_restricted`.
- **Objetos:** 0 tablas/columnas nuevas; 3 sentencias GRANT; 1 re-afirmacion RLS.
- **QA:** el repair equivalente fue aplicado y certificado 97/97; **este artefacto de Production no fue ejecutado**.
- **Verifier:** `READ_ONLY_VERIFIER.sql`.
- **Rollback:** `ROLLBACK_PROFILE_PRIVILEGES.sql` (basado en la foto de QA).
- **Estado:** `READY_AFTER_SNAPSHOT`. Blocker: capturar los grants reales de Production y ajustar el rollback. `profiles.email` ausente no bloquea el resto: los grants usan `bio`/`city`, que existen; el guard de `email` no puede revocar una columna inexistente.

## 6. Safety report target

- **Artefacto:** `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_SAFETY_REPORT_TARGET.sql`
- **SHA256:** `461a930cdfc1930001b1ddbff53478265651b64836d5cb77c65d7e062c85ab1a` (6,467 B)
- **Que hace:** `create or replace function public.safety_report(text, uuid, text, text, text)` valida tipo/existencia/visibilidad del target; el reporter sale siempre de `auth.uid()`.
- **Objetos:** 1 funcion (RPC), 1 grant.
- **Dependencias y clasificacion:**
  - `product_rules` → `DEPENDENCY_NOT_YET_PROMOTED` (P0 ART01).
  - `reports.target_type/target_id/target_user_id/client_mutation_id` → `DEPENDENCY_NOT_YET_PROMOTED` (P0 ART02).
  - `profiles.access_restricted` → `DEPENDENCY_NOT_YET_PROMOTED` (P0 ART05).
  - `rooms.is_public` → `MISSING_SUBSTRATE_ARTIFACT` (no existe `ALTER` aplicable).
  - `profiles.profile_visible`, `opin_posts`, `opin_comments`, `messages`, `private_messages`, `conversation_members`, `safety_report_status()` → presentes o parte de substrates ya contemplados.
- **Estado:** `BLOCKED_BY_DEPENDENCIES`; no es `BROKEN_PRODUCTION_CANDIDATE` por su propio SQL.
- **Verifier / rollback:** `READ_ONLY_VERIFIER.sql` / `ROLLBACK_SAFETY_REPORT_TARGET.sql`.

## 7. Auth profile trigger

- **Artefacto:** `preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql`
- **SHA256:** `c279612ae45e82537c7ecd3ad942a7f735909897c830a5fb5dcf02048a4753aa` (3,691 B)
- **Que hace:** `handle_new_user_profile()` + trigger `on_auth_user_created_profile` after insert en `auth.users`; inserta en `profiles`, `profile_private_settings`, `user_preferences`.
- **Objetos:** 1 funcion, 1 trigger.
- **QA:** el trigger **no existe en QA**; se uso bootstrap de servidor. No hay evidencia de este trigger ejecutandose (`MISSING_QA_EVIDENCE`).
- **Dependencias:** `profiles.email` → `MISSING_SUBSTRATE_ARTIFACT`; `community_policy_accepted_at/version` → `DEPENDENCY_NOT_YET_PROMOTED` (P0 ART05).
- **Estado:** `BLOCKED_BY_DEPENDENCIES`. Aplicarlo hoy haria fallar cada alta.
- **Verifier / rollback:** `READ_ONLY_VERIFIER.sql` / `ROLLBACK.sql`.

---

## Artefactos faltantes (registrados, no generados)

| Dominio | Gate | Artefacto | Falta | Owner | LAUNCH_P0 | Generable ahora |
|---|---|---|---|---|---|---|
| Auth/Onboarding | `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1` | `V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql` | verifier | MORADO | NO | NO |
| Auth/Onboarding | `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1` | `V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql` | rollback | MORADO | NO | NO |
| Auth/Onboarding | `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` | `PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` | QA evidence (nunca aplicado) | MORADO | SI | NO |
| Photo | `V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1` | `WORKER_PRODUCTION_PATCH.diff` | apply/deploy real | MORADO | SI | NO |
| Photo | `V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1` | `systemd/chactivo-photo-worker.service` | instalacion/arranque/`worker.ready` | MORADO | SI | NO |
| Profile | `V2_PRODUCTION_PROMOTION_LEDGER_RECONCILIATION_R1` | `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email text` | migracion aplicable | MORADO | SI | NO |
| Principal/Storage | `V2_PRODUCTION_PROMOTION_LEDGER_RECONCILIATION_R1` | `ALTER TABLE rooms ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT true` | migracion aplicable | MORADO | SI | NO |

Contadores: `MISSING_VERIFIERS=1`, `MISSING_ROLLBACKS=1`, `MISSING_QA_EVIDENCE=3`, `MISSING_SUBSTRATE_ARTIFACTS=2`. Ninguno fue generado por este gate (ownership MORADO).

---

## NO son pendientes de Production

| Artefacto | Razon |
|---|---|
| `V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql` | `QA_PENDING` / `NOT_READY`: solo local 27/27, sin verifier, sin rollback, sin QA remota |
| P0 ART01–ART08 | `DESIGN_ONLY_NOT_EXECUTED`: no aplicados ni certificados; son substrates, no candidates de este ledger |
| `V2_MODERATION_SUPERVISOR_STAFF_*_R2.sql` y legal candidate | `QA_ONLY`; nunca aplicados en QA; 0 capacidades de moderacion |
| `QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql` | Reparacion QA; `REPAIRED_CLEAN` solo en local; QA remota sigue con fixtures 20/10/2/32/0 |
| `V2_PHOTO_UPLOAD_QA_CANDIDATE_R1.sql` | QA candidate nunca ejecutado; sin rollback |
| `QA_REPAIR_ONEPASTE.sql`, fixtures, proofs, verificadores, rollbacks | QA-only / test / verificacion |
| Migraciones raiz 001–040 | Sin evidencia de aplicacion; estado `UNKNOWN / REQUIRES RECONCILIATION` |

## Superados — DO_NOT_EXECUTE

| Old artifact | Superseded by |
|---|---|
| `v2-mvp-profile-people-safety-qa-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` (SHA `a485097d…3a808`) | `v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` |
| `p0-canonical-backend-sql-r1/V2_P0_ART07_REQUESTS_R1.sql` | `V2_P0_ART07_REQUESTS_R3.sql` |
| `p0-canonical-backend-sql-r1/V2_P0_ART07_REQUESTS_R2.sql` | `V2_P0_ART07_REQUESTS_R3.sql` |

## Resume conditions (owners)

- **MORADO:** ejecutar `REPAIR_ONEPASTE` en QA remota + cleanup y guardar evidencia; crear migraciones `ALTER` de `profiles.email` y `rooms.is_public`; promover/QA-certificar P0 ART01/ART02/ART05; QA del trigger y del patch de sanciones; host del worker.
- **OWNER:** configuracion de email/confirmacion y decision de smoke de alta real.
