# DISCREPANCIES — V2_PRODUCTION_PROMOTION_LEDGER_R1 (reconciled)

Fecha: 2026-11-02. Ownership: **MORADO** (SQL / Supabase / Backend / Promotion) y **OWNER** donde se indique. Este gate es read-only de ledger: **ninguna discrepancia fue reparada en fuente, QA ni Production**. Las unicas correcciones aplicadas son de contabilidad/documentacion dentro de este ledger. Cada entrada indica el artefacto exacto, la categoria y el owner que debe resolverla.

Total: **20**. Resueltas en ledger: **12**. Abiertas con owner: **8**.

| Categoria | N | Estado |
|---|---:|---|
| `CERRAR_AHORA` | 2 | RESUELTA |
| `EXPECTED_DEPENDENCY` | 5 | RESUELTA |
| `HISTORICAL_ONLY` | 4 | RESUELTA |
| `SUPERSEDED` | 1 | RESUELTA |
| `OWNER_INPUT_REQUIRED` | 1 | ABIERTA |
| `MORADO_REQUIRED` | 7 | ABIERTA |
| **Total** | **20** | **12 resueltas / 8 abiertas** |

Categorias sin uso: `V2_1`, `FALSE_POSITIVE`, `CODEX_REQUIRED`, `SCOTTX_REQUIRED` (0 cada una).

---

### D-01 — Dos evidencias distintas para el mismo gate QA de perfil

- **Categoria:** `HISTORICAL_ONLY` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** Evidencia pre-repair superada por QA_EVIDENCE_POST_REPAIR.json 97/97. Canonica: post-repair.

- **A:** `AI_PROFILE_PEOPLE_SAFETY_QA_EVIDENCE.json` (raiz) — 81 checks, 80 PASS, **1 FAIL**, 19:40:23–19:41:37Z.
- **B:** `v2-integration/preserved/v2-mvp-profile-people-safety-qa-r1-20261102/QA_EVIDENCE.json` — 83 checks, 81 PASS, **2 FAIL**, 19:44:53–19:46:23Z.
- **Owner:** MORADO (QA evidence).
- **Impacto:** no se puede citar un unico numero pre-repair. El ledger usa la evidencia preservada (83/81/2) por ser la mas completa y la que origino el repair.

### D-02 — El paquete qa-r1 se presenta como certificado pese a tener 2 FAIL

- **Categoria:** `SUPERSEDED` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** Paquete qa-r1 marcado SUPERSEDED; su REPORT.md no es estado vigente.

- **A:** `.../v2-mvp-profile-people-safety-qa-r1-20261102/REPORT.md` — cabecera que confirma el repair final `CERTIFIED 97/97`.
- **B:** `.../v2-mvp-profile-people-safety-qa-r1-20261102/QA_EVIDENCE.json` — `verdict FAIL`, 2 FAIL.
- **Owner:** MORADO (metadata del paquete).
- **Impacto:** el paquete antiguo debe leerse como `SUPERSEDED`, no como certificado. El ledger lo marca `SUPERSEDED` y remite al paquete FINAL_REPAIR.

### D-03 — La instruccion del gate describia el repair como pendiente; el artefacto ya esta certificado

- **Categoria:** `HISTORICAL_ONLY` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** Transicion QA_APPLIED -> CERTIFIED documentada; la condicion 0 FAIL se cumplio.

- **A:** Texto del gate: `STATUS: QA_APPLIED / POST_RUN_CERTIFICATION_PENDING`; no certificar hasta recibir runner post-SQL con 0 FAIL.
- **B:** `.../v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/STATUS.json` — `status: CERTIFIED`, 97/97, 0 FAIL; `QA_EVIDENCE_POST_REPAIR.json` presente.
- **Owner:** MORADO.
- **Impacto:** la condicion de certificacion se cumple con evidencia guardada. El ledger registra `QA_CERTIFIED` y deja la traza del estado anterior en `QA_EXECUTION_HISTORY.md`.

### D-04 — Gate certificado sin ejecutar su verificador read-only

- **Categoria:** `MORADO_REQUIRED` — **Estado ledger:** ABIERTA — **Owner:** MORADO
- **Resolucion / proximo paso:** Verificador read-only no ejecutado; requiere canal SQL de MORADO. Salvedad ya registrada.

- **A:** `STATUS.json` — `readOnlyVerifier: NOT_EXECUTED_NO_SQL_CHANNEL_BEHAVIORAL_EQUIVALENT_PASS`.
- **B:** `READ_ONLY_VERIFIER.sql` existe y el gate se declara `CERTIFIED`.
- **Owner:** MORADO (QA channel).
- **Impacto:** la certificacion de privilegios se apoya en pruebas conductuales, no en el verificador estatico. Queda como salvedad explicita; no invalida el 97/97.

### D-05 — Chat/OPIN: reparacion "certificada" solo en local; QA remota sigue fallida y sucia

- **Categoria:** `MORADO_REQUIRED` — **Estado ledger:** ABIERTA — **Owner:** MORADO
- **Resolucion / proximo paso:** Repair solo local; falta ejecutar REPAIR_ONEPASTE en QA remota y guardar evidencia.

- **A:** `evidence/29_repair_onepaste_run_certified.log` — 19/0 proofs, 38/0 verifier, `REPAIRED_CLEAN` (PostgreSQL local 17.11).
- **B:** `evidence/27_remote_qa_diagnostic_readonly.log` — QA remota con 4 proofs FAIL y fixtures 20/10/2/32/0. `REMOTE_SQL_EXECUTED = NO`.
- **Owner:** MORADO.
- **Impacto:** el gate no es `QA_CERTIFIED`. Cronologia: `FAILED -> REPAIRED (solo local) -> REMOTE_RERUN_PENDING`; el fallo historico se conserva, pero el estado vigente no es "4 proofs failed". La certificacion local no sustituye la remota.

### D-06 — La foundation chat/OPIN es QA-only pero deja sustrato persistente en QA

- **Categoria:** `MORADO_REQUIRED` — **Estado ledger:** ABIERTA — **Owner:** MORADO
- **Resolucion / proximo paso:** QA remota conserva sustrato/fixtures; falta cleanup remoto.

- **A:** `QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql` — clasificado `QA_ONLY_SQL`.
- **B:** crea 4 tablas (incl. `qa_r1_room_state`, `qa_r1_policy_backup`) y datos; el cleanup no corrio.
- **Owner:** MORADO.
- **Impacto:** QA no esta limpia. No es un candidato de Production; el ledger no lo promueve.

### D-07 — El header del candidato de foto subcuenta tablas

- **Categoria:** `CERRAR_AHORA` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** Corregido en el ledger: NIVEL B cuenta 4 tablas. Artefacto fuente no se modifica.

- **A:** `PHOTO_CORE_PRODUCTION_CANDIDATE.sql` — comentario de cabecera: "3 photo tables".
- **B:** el DDL crea **4** tablas: `platform_settings`, `profile_photo_versions`, `photo_reveal_requests`, `photo_reveal_events`.
- **Owner:** MORADO (autor del SQL).
- **Impacto:** NIVEL B usa el conteo real (4), no el comentario. `platform_settings` no es "photo table" por nombre, pero es parte del cambio.

### D-08 — Candidato marcado pese a preflight BLOCKED

- **Categoria:** `EXPECTED_DEPENDENCY` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** Tier correcto es BLOCKED_BY_DEPENDENCIES; no es aplicable ni aplicado.

- **A:** `PROMOTION_MANIFEST.json` — `V2_PHOTO_PRODUCTION_PROMOTION_PREFLIGHT_BLOCKED`, B1–B4 abiertos.
- **B:** `PHOTO_CORE_PRODUCTION_CANDIDATE.sql` figura como `PRODUCTION_CANDIDATE` / `PRODUCTION_PENDING`.
- **Owner:** MORADO.
- **Impacto:** se resuelve con el tier `READY_BLOCKED`: es candidato empaquetado, no promovible. `PRODUCTION_APPLIED=0`.

### D-09 — Patch del worker duplicado en dos rutas

- **Categoria:** `CERRAR_AHORA` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** Deduplicado en el ledger: una unidad de promocion; copia marcada DUPLICATE_OF.

- **A:** `preserved/v2-photo-production-promotion-preflight-r1-20261102/WORKER_PRODUCTION_PATCH.diff` — SHA `0b212eee…58c4f`.
- **B:** `preserved/v2-photo-worker-production-runtime-package-r1-20261102/artifacts/WORKER_PRODUCTION_PATCH.diff` — SHA identico.
- **Owner:** MORADO.
- **Impacto:** se cuenta **una** unidad de promocion, no dos. El ledger marca la copia con `DUPLICATE_OF`.

### D-10 — Candidato de trigger auth sin evidencia QA

- **Categoria:** `MORADO_REQUIRED` — **Estado ledger:** ABIERTA — **Owner:** MORADO
- **Resolucion / proximo paso:** Falta aplicar el trigger en QA y capturar evidencia; ademas depende de columnas ausentes.

- **A:** `PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` — `PRODUCTION_CANDIDATE`.
- **B:** el trigger no existe en QA; el gate auth uso bootstrap de servidor (`QA_EVIDENCE.json`).
- **Owner:** MORADO.
- **Impacto:** `MISSING_QA_EVIDENCE`; el candidato esta bloqueado por columnas ausentes ademas de no haber sido probado.

### D-11 — Auth 37/37 con signup real rate-limited

- **Categoria:** `OWNER_INPUT_REQUIRED` — **Estado ledger:** ABIERTA — **Owner:** OWNER
- **Resolucion / proximo paso:** Configuracion de email/confirmacion y decision de smoke de alta real.

- **A:** `QA_EVIDENCE.json` — veredicto PASS, 37/37.
- **B:** `REPORT.md` — `AUTH-01` signup `RATE_LIMITED` por email confirmation; se uso fallback admin.
- **Owner:** OWNER (configuracion de email); MORADO (evidencia QA).
- **Impacto:** `CODE_RUNTIME_CERTIFIED` no cubre el alta real por email. `EMAIL_CONFIGURATION_PENDING` y `PRODUCTION_EMAIL_SIGNUP_SMOKE_PENDING` quedan abiertos.

### D-12 — Manifiesto de promocion auth historico con SHA anterior

- **Categoria:** `HISTORICAL_ONLY` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** Manifiesto r9 superado por capabilities r10.3 (23 disponibles).

- **A:** `MANIFEST_PROMOTION.json` — `manifestSha256: 2f13a44b…afca59`, revision r9, 18 capacidades.
- **B:** `approved/src/contracts/capabilities.json` — SHA `a78bc187…396cbba`, revision r10.3, 23 capacidades.
- **Owner:** MORADO (contract).
- **Impacto:** el manifiesto r9 es historico; el ledger lo marca `SUPERSEDED`. El numero vigente es 23.

### D-13 — Manifiesto auth clasificado QA_ONLY pero promueve capacidades del contrato

- **Categoria:** `HISTORICAL_ONLY` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** Clasificacion QA_ONLY del manifiesto r9 no describe el contrato vigente; historico.

- **A:** `MANIFEST_PROMOTION.json` — `classification: QA_ONLY`.
- **B:** el mismo archivo lista 8 operaciones promovidas a `CERTIFIED_AVAILABLE` en el contrato de producto.
- **Owner:** MORADO.
- **Impacto:** la clasificacion del paquete no describe su efecto. Se registra sin reparar; el contrato vigente manda.

### D-14 — Trigger de perfil depende de columnas inexistentes en Production

- **Categoria:** `MORADO_REQUIRED` — **Estado ledger:** ABIERTA — **Owner:** MORADO
- **Resolucion / proximo paso:** No existe ALTER aplicable: falta migracion profiles.email; no es solo orden.

- **A:** `PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` inserta `profiles(email, community_policy_accepted_at, community_policy_version, ...)`.
- **B:** `PRODUCTION_RECON.json` — `profiles` no tiene `email`, `community_policy_accepted_at` ni `community_policy_version`.
- **Owner:** MORADO (schema Production).
- **Impacto:** aplicarlo hoy haria fallar cada alta. Bloqueado por esquema; orden de promocion lo pone despues de la reconciliacion.

### D-15 — Safety report depende de `profiles.access_restricted` inexistente

- **Categoria:** `EXPECTED_DEPENDENCY` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** P0 ART05 crea access_restricted; debe promoverse antes.

- **A:** `PRODUCTION_CANDIDATE_SAFETY_REPORT_TARGET.sql` — valida `access_restricted`.
- **B:** `PRODUCTION_RECON.json` — columna ausente en Production.
- **Owner:** MORADO.
- **Impacto:** bloqueo de esquema. El candidato no es aplicable tal cual.

### D-16 — `reports` de Production usa columnas legacy de target

- **Categoria:** `EXPECTED_DEPENDENCY` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** P0 ART02 crea target_type/target_id/client_mutation_id; debe promoverse antes.

- **A:** candidato exige `target_type`, `target_id`, `client_mutation_id`.
- **B:** Production solo tiene `target_message_id`, `target_opin_comment_id`, `target_opin_post_id`, `target_private_message_id`, `target_user_id`.
- **Owner:** MORADO.
- **Impacto:** `safety_report` no compila/opera contra Production sin reconciliacion previa.

### D-17 — `rooms.is_public` ausente en Production

- **Categoria:** `MORADO_REQUIRED` — **Estado ledger:** ABIERTA — **Owner:** MORADO
- **Resolucion / proximo paso:** No existe ALTER aplicable: falta migracion rooms.is_public; no es solo orden.

- **A:** candidato `safety_report` consulta `rooms(is_public)`.
- **B:** Production tiene `is_active`, `is_indexable`, etc., pero no `is_public`.
- **Owner:** MORADO.
- **Impacto:** bloqueo de esquema del candidato de safety report.

### D-18 — Capacidades certificadas sin sustrato en Production

- **Categoria:** `EXPECTED_DEPENDENCY` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** CERTIFIED_AVAILABLE es estado de contrato/QA; produccion depende de P0 ART02/ART05/ART06.

- **A:** `capabilities.json` — `people.list`, `safety.block`, `safety.unblock` en `CERTIFIED_AVAILABLE`.
- **B:** Production no tiene `person_card`, `profile_privacy`, `is_eligible` ni el sustrato P0 ART02/ART06 (design-only). No hay candidate limpio para esas operaciones.
- **Owner:** MORADO.
- **Impacto:** "certificado" es estado de contrato/QA, no de Production. `remoteCertification=false` en el propio manifiesto. El ledger separa ambos estados.

### D-19 — `photo.readOriginal/readBlurred` disponibles en contrato sin esquema de foto en Production

- **Categoria:** `EXPECTED_DEPENDENCY` — **Estado ledger:** RESUELTA (ledger)
- **Resolucion / proximo paso:** CERTIFIED_AVAILABLE es estado de contrato; el esquema photo_* no esta promovido.

- **A:** `capabilities.json` — `photo.readOriginal`, `photo.readBlurred` en `CERTIFIED_AVAILABLE`.
- **B:** Production no tiene tablas `photo_*`, ni buckets de foto; el preflight de foto esta `BLOCKED`.
- **Owner:** MORADO.
- **Impacto:** disponibilidad de contrato ≠ disponibilidad operativa. No se cuenta como aplicado.

### D-20 — Secuencia de migraciones raiz incompleta y sin evidencia de apply

- **Categoria:** `MORADO_REQUIRED` — **Estado ledger:** ABIERTA — **Owner:** MORADO
- **Resolucion / proximo paso:** Falta 039 y no hay recibo de apply por archivo; requiere MORADO.

- **A:** `supabase/migrations/` — 001–038 y **040**; falta **039**.
- **B:** `202608270040_ch01_legacy_schema_reconciliation.sql` asume un esquema legacy que Production ya muestra, pero no hay recibo de aplicacion por archivo.
- **Owner:** MORADO (migraciones).
- **Impacto:** el estado aplicado de las 39 migraciones es `UNKNOWN / REQUIRES RECONCILIATION`; no se marca ninguna como aplicada ni pendiente por inferencia.
