# PRODUCTION ORDER — documentación únicamente

**NO EJECUTAR.** Este archivo no es un SQL candidate, no aplica migraciones y
no autoriza ninguna mutación de Production. Sólo fija el orden futuro y
reconcilia el paquete con `V2_PRODUCTION_PROMOTION_LEDGER_R1`.

## 0. Estado de partida

- Principal QA: `CERTIFIED / FROZEN_100` (63/63). No se reabre.
- Norms: `BLOCKED_OWNER_DECISION = NORMS_VERSION_APPROVAL`. No se aplica ni se
  asume que aceptar Policy equivale a aceptar Norms.
- Production: 10 salas, 10 activas, 1 principal activa; 0 mensajes; 4 perfiles;
  `rooms.is_public` ausente; `profiles.email` ausente;
  `profiles.access_restricted` ausente; `messages.legacy_source` y
  `historical_author` ausentes; `product_rules`, onboarding y photo ausentes.
- Catálogo real de policies/grants: `CATALOG_UNVERIFIED` hasta ejecutar
  `PRODUCTION_CATALOG_READONLY.sql`.

## 1. Precondición absoluta: captura read-only

```text
1. Owner ejecuta PRODUCTION_CATALOG_READONLY.sql en uvggszuvxdrdbaaedqyr.
2. Owner guarda la salida completa.
3. Se reconcilia con CATALOG_EXPECTED_OUTPUT.md.
4. Si hay conflicto: STOP. No se aplica ninguna unidad.
```

Sin este paso:

```text
POLICIES_CAPTURED           = NO
GRANTS_CAPTURED             = NO
RLS_MIGRATIONS_STATUS       = BLOCKED_BY_CATALOG_CAPTURE
PROFILE_PRIVILEGES_APPLY    = BLOCKED
M03_APPLY                   = BLOCKED
M04_APPLY                   = BLOCKED
```

`M01` y `M02` son estructuralmente independientes de policies/grants, pero
tampoco se aplican en este gate.

## 2. Orden canónico propuesto

El orden respeta las dependencias certificadas y evita escribir policies antes
de que existan sus columnas/funciones. Cada unidad tiene verifier y rollback
independientes.

### Fase A — captura y snapshot

| # | Unidad | Artefacto | Aplica Production | Criterio de salida |
|---|---|---|---|---|
| A1 | Catálogo read-only | `PRODUCTION_CATALOG_READONLY.sql` | No | salida guardada; sin conflictos |
| A2 | Snapshot de datos y grants | consultas de catálogo + backup operativo del owner | No | 10 rooms / 4 profiles / 0 messages / grants capturados |

### Fase B — compatibilidad estructural

| # | Unidad | Artefacto | Depende de | Criterio de salida |
|---|---|---|---|---|
| B1 | `rooms.is_public` | `M01_ROOMS_IS_PUBLIC_CANDIDATE.sql` | A1 | `M01_VERIFIER.sql` = PASS; principal única pública; 9 legacy no públicas |
| B2 | `messages` compatibilidad | `M02_MESSAGES_COMPAT_CANDIDATE.sql` | A1 | `M02_VERIFIER.sql` = PASS; `username` conservado y poblado |

M01 no borra ni desactiva salas. M02 no borra `username`, no crea fixtures y no
importa mensajes históricos. La decisión de `username` es
`KEEP_AND_POPULATE`, documentada en el candidato.

### Fase C — privilegios y columnas de identidad

| # | Unidad | Artefacto | Depende de | Criterio de salida |
|---|---|---|---|---|
| C1 | Privilegios de columna de `profiles` | `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` | A1 + snapshot de grants | `READ_ONLY_VERIFIER.sql` = PASS; sin SELECT/UPDATE de tabla ni de `email`/`access_restricted` |
| C2 | `profiles.email` | `M03_PROFILES_EMAIL_CANDIDATE.sql` | C1 | `M03_VERIFIER.sql` = PASS; columna nullable; sin exposición |
| C3 | `profiles.access_restricted` | `M04_PROFILES_ACCESS_RESTRICTED_CANDIDATE.sql` | C1 | `M04_VERIFIER.sql` = PASS; default false; sin exposición |
| C4 | Trigger de alta de perfil | `preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` | C2 + ART05 | verifier propio = PASS; no toca usuarios existentes |

C1 es un candidato de grants. Permanece `BLOCKED_BY_CATALOG_CAPTURE` hasta que
la salida de A1 confirme el estado real. No se aplica "a ciegas".

### Fase D — sustratos certificados existentes

| # | Unidad | Artefacto | Depende de | Criterio de salida |
|---|---|---|---|---|
| D1 | Photo core | `preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql` | A1 + reconciliación de ledger | `VERIFIER_READ_ONLY.sql` = PASS |
| D2 | `product_rules` + `app_get_rules` | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART01_APP_RULES_R1.sql` | A1 | verifier propio = PASS; revision `2026-10-28`; `rates={}` no se inventa |
| D3 | Onboarding / `is_eligible` | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql` | D1 + C3 + D2 | verifier propio = PASS; sin Norms |
| D4 | `person_card` / privacidad | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART06_PROFILE_PRIVACY_R1.sql` | D3 + C2/C3 | verifier propio = PASS; no expone email ni rutas |
| D5 | `reports` target / `safety_report` | `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_SAFETY_REPORT_TARGET.sql` | D2 + D3 + M01 + C3 | verifier propio = PASS |

**Discrepancia de ledger a resolver por el owner:** la tabla del ledger marca
Photo core como `BLOCKED_BY_DEPENDENCIES: B1/B3 (P0 ART01/ART05/ART06) + ventana`,
mientras que `PROMOTION_SEQUENCE_CANDIDATE.md` y ART05 exigen photo core antes
de onboarding. Es una dependencia circular documental, no una instrucción para
invertir el orden. Hasta que el owner la resuelva, D1-D3 quedan
`BLOCKED_BY_LEDGER_ORDER_DISCREPANCY`; no se aplica ninguna de las tres.

### Fase E — RLS, grants y verificación

| # | Unidad | Depende de | Criterio de salida |
|---|---|---|---|
| E1 | Policies y grants de `rooms`/`messages`/`profiles`/onboarding | A1 + B1 + B2 + C1-C4 + D3 + D4 | catálogo real conciliado; sin policies permisivas residuales |
| E2 | Verifier read-only completo | E1 | `PRODUCTION_VERIFIER_PLAN.md` completo = PASS |
| E3 | Ventana funcional autenticada | E2 + autorización nueva | actores desechables, `rooms.list/listMessages/send`, limpieza total |

E1 sigue `BLOCKED_BY_CATALOG_CAPTURE`. No se escriben policies ni grants en este
gate. E3 no pertenece a este paquete.

## 3. Reconciliación con `V2_PRODUCTION_PROMOTION_LEDGER_R1`

No se edita el ledger en este gate. Se documenta el delta:

| Dependencia ledger | Estado ledger | Estado actual medido | Este paquete |
|---|---|---|---|
| `rooms.is_public` | `MISSING_SUBSTRATE_ARTIFACT` | ausente | M01 preparado |
| `messages.legacy_source` | necesidad de compatibilidad | ausente | M02 preparado |
| `messages.historical_author` | necesidad de compatibilidad | ausente | M02 preparado |
| `messages.username` | requisito legacy | presente y requerido por OpenAPI | M02 `KEEP_AND_POPULATE` |
| `profiles.email` | `MISSING_SUBSTRATE_ARTIFACT` | ausente | M03 preparado |
| `profiles.access_restricted` | P0 ART05 `DEPENDENCY_NOT_YET_PROMOTED` | ausente | M04 preparado; ART05 sigue siendo la unidad completa |
| `product_rules` | `DEPENDENCY_NOT_YET_PROMOTED` | ausente | referenciado, no duplicado |
| `reports.target_*` | `DEPENDENCY_NOT_YET_PROMOTED` | legacy | referenciado, no duplicado |
| `is_eligible` / onboarding | `DEPENDENCY_NOT_YET_PROMOTED` | ausente | referenciado, no duplicado |
| photo core | `BLOCKED_BY_DEPENDENCIES` | ausente | referenciado, no duplicado |
| `person_card` / privacidad | `DEPENDENCY_NOT_YET_PROMOTED` | ausente | referenciado, no duplicado |
| Principal | ledger decía `NOT CERTIFIED` | QA certificado 63/63; Production sin cambios | delta sólo de QA; no se reabre |
| Norms | `BLOCKED_OWNER_DECISION` | no existe | no se aplica |

Hechos de Production que no cambian con este paquete:

```text
PRODUCTION_ROOMS_TOTAL        = 10
PRODUCTION_ROOMS_ACTIVE       = 10
PRODUCTION_PRINCIPAL_ROWS     = 1
PRODUCTION_MESSAGES_TOTAL     = 0
PRODUCTION_PROFILES_TOTAL     = 4
PRODUCTION_CHANGED            = NO
```

## 4. Rollback por unidad

El orden de rollback es el inverso al de aplicación. Ningún rollback elimina
tablas, salas, perfiles ni mensajes.

| Unidad | Rollback | Protección |
|---|---|---|
| M01 | `M01_ROLLBACK.sql` | bloquea si hay dependencias; archiva valores en tabla de evidencia antes de quitar la columna |
| M02 | `M02_ROLLBACK.sql` | no toca `username`; bloquea si `legacy_source`/`historical_author` tienen valores |
| M03 | `M03_ROLLBACK.sql` | bloquea si algún perfil tiene email |
| M04 | `M04_ROLLBACK.sql` | bloquea si algún perfil está restringido |
| C1 | `ROLLBACK_PROFILE_PRIVILEGES.sql` | restaura grants desde el snapshot; no toca datos |
| D1 | `ROLLBACK.sql` del photo core | según su propio alcance |
| D2-D5 | rollback de su artefacto original | según su propio alcance |
| E1 | rollback de policies/grants desde el catálogo capturado | nunca global; por policy/grant |

Regla: si un rollback no puede ejecutarse sin destruir datos reales, **se
detiene y se escala al owner**. No se usa un rollback global.

## 5. Condiciones de STOP

Detener la promoción completa si ocurre cualquiera:

1. `PRODUCTION_CATALOG_READONLY.sql` no se ejecutó o su salida no se guardó.
2. El catálogo no coincide con el baseline esperado (10 rooms, 4 profiles,
   0 messages, principal activa).
3. `messages.username` no existe o tiene una forma incompatible con
   `KEEP_AND_POPULATE`.
4. `authenticated` conserva SELECT/UPDATE de tabla o de columnas sensibles en
   `profiles`.
5. Hay policies permisivas residuales que anulan el contrato Principal.
6. El owner exige Norms antes de promover Principal.
7. Se detecta una dependencia circular distinta de la documentada en §2-D.
8. Cualquier verifier devuelve `FAIL`.
9. Se requiere crear usuarios, fixtures o mensajes en Production fuera de la
   ventana funcional autorizada.

## 6. Lo que este documento no autoriza

- No aplica M01-M04.
- No aplica C1 ni D1-D5.
- No crea ni modifica policies/grants.
- No ejecuta el catálogo por sí mismo.
- No crea usuarios, fixtures ni mensajes.
- No hace deploy ni push.
- No decide Norms.

La siguiente acción exacta es del owner: ejecutar
`PRODUCTION_CATALOG_READONLY.sql` y devolver la salida. Sin esa evidencia, el
paquete queda `PARTIAL / CATALOG_CAPTURE_REQUIRED`.
