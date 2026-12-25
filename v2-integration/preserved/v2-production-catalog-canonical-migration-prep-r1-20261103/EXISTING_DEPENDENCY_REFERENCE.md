# EXISTING DEPENDENCY REFERENCE

Este paquete **no duplica** los sustratos ya diseñados o preparados en otros
paquetes. Sólo añade las cuatro migraciones que el ledger clasificó como
`MISSING_SUBSTRATE_ARTIFACT` o que necesitan una resolución explícita
(`messages.username`). Las dependencias existentes se promueven desde sus
artefactos originales, en su propio gate y con su propio verifier/rollback.

## 1. Matriz de referencia

| Dependencia | Artefacto de referencia | Estado | Relación con M01-M04 | No duplicar |
|---|---|---|---|---|
| `product_rules` + `app_get_rules()` | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART01_APP_RULES_R1.sql` | `DEPENDENCY_NOT_YET_PROMOTED` / design-only | Independiente; M03/M04 no lo crean | Sí: no se copia tabla, seed ni RPC |
| `reports.target_type/id/target_user_id/client_mutation_id` + `safety_report` | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART02_SAFETY_R1.sql`; candidato: `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_SAFETY_REPORT_TARGET.sql` | `DEPENDENCY_NOT_YET_PROMOTED`; candidate bloqueado por ART01/ART05 + `rooms.is_public` | M01 aporta `is_public`, pero no promueve `safety_report` | Sí: no se replican columnas ni función |
| Onboarding, recibos, `is_eligible`, `onboarding_get_state` | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql` | `DEPENDENCY_NOT_YET_PROMOTED` / design-only; requiere photo core | M04 extrae únicamente `access_restricted`; ART05 sigue siendo la unidad completa | Sí: no se copian tablas, RLS, RPC ni checks |
| `profile_photo_versions`, `platform_settings`, RPC de foto | `preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql` (+ `VERIFIER_READ_ONLY.sql`, `ROLLBACK.sql`) | `BLOCKED_BY_DEPENDENCIES` (ART01/ART05/ART06 + ventana) | Independiente; `is_eligible` no puede existir sin este sustrato | Sí: no se duplica photo core |
| `person_card(uuid)`, `profile_privacy`, privacidad de perfil | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART06_PROFILE_PRIVACY_R1.sql` | `DEPENDENCY_NOT_YET_PROMOTED`; QA Profile/People certificado, no reabierto | Independiente; M03/M04 no crean `person_card` | Sí: no se replica la proyección ni sus RLS |
| Privilegios de columna de `profiles` | `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` (+ `ROLLBACK_PROFILE_PRIVILEGES.sql`, `READ_ONLY_VERIFIER.sql`) | `READY_AFTER_SNAPSHOT` de grants reales | **Prerrequisito de M03 y M04**: sin él, las columnas nuevas podrían quedar legibles/escribibles por `authenticated` | Sí: M03/M04 no revocan ni conceden grants |
| Trigger de alta de perfil | `preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` (+ `READ_ONLY_VERIFIER.sql`, `ROLLBACK.sql`) | Bloqueado por `profiles.email` + ART05 | M03 desbloquea la columna `email`; el trigger sigue siendo su propia unidad | Sí: M03 no crea el trigger ni toca `auth.users` |
| RLS y grants de `rooms`/`messages`/`profiles` | Certificación QA `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1`; artefactos QA de referencia | `BLOCKED_BY_CATALOG_CAPTURE` | No se incluyen en M01-M04 | Sí: no se escriben policies ni grants nuevos |
| Norms | No existe artefacto aplicable | `BLOCKED_OWNER_DECISION = NORMS_VERSION_APPROVAL` | Fuera de M01-M04 | Sí: no se inventa versión ni recibo |

## 2. Por qué M03 y M04 no sustituyen a ART05

ART05 añade `access_restricted` junto con
`community_policy_accepted_at`, `community_policy_version`,
`age_rule_version`, los recibos de onboarding y las RPC de elegibilidad. M04
extrae **sólo** `access_restricted` para que el sustrato de identidad pueda
promoverse como unidad independiente y con rollback propio. ART05 conserva su
`ADD COLUMN IF NOT EXISTS`, por lo que sigue siendo idempotente si M04 ya se
aplicó. No hay dos fuentes de verdad: ART05 sigue siendo la unidad canónica de
onboarding.

M03 hace lo mismo con `profiles.email`: es la columna que el trigger de alta y
el ledger de identidad necesitan. El trigger, sus grants y su verifier siguen
en `v2-mvp-auth-rules-eligibility-qa-r1-20261102`.

## 3. Orden de dependencia real

```text
snapshot read-only de Production
  └─ PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql
       ├─ M03 profiles.email
       ├─ M04 profiles.access_restricted
       └─ (después) PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql

M01 rooms.is_public                     independiente
M02 messages compatibility              independiente

photo core
  └─ ART01 product_rules
       └─ ART05 onboarding / is_eligible
            └─ ART06 person_card / profile privacy
                 └─ ART02 reports target / safety_report

RLS/grants                              después de M01 + ART05 + ART06
  └─ verifier de Production
       └─ ventana funcional autenticada (autorización separada)
```

La secuencia completa, con reconciliación del ledger, está en
`PRODUCTION_ORDER.md`. Este archivo no autoriza ninguna aplicación.

## 4. Lo que este paquete deliberadamente no incluye

- `product_rules` ni su seed `revision='2026-10-28'`.
- `reports` target columns ni `safety_report`.
- `onboarding_policy_receipts`, `onboarding_completions`, `is_eligible`,
  `onboarding_get_state`.
- `profile_photo_versions`, `platform_settings`, RPC de foto.
- `person_card`, `profile_privacy`.
- Policies, grants, RLS o `SECURITY DEFINER` de esas unidades.
- Cualquier versión o recibo de Norms.
- Cualquier fila, fixture, usuario o mensaje de QA.

Cada uno se promueve desde su artefacto original, con su propio verifier y
rollback, y sólo después de la captura de catálogo cuando dependa de policies o
grants reales.
