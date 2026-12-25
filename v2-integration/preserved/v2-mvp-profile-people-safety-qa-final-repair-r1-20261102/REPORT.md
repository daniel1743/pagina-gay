# V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1

```
gate:                 V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1
classification:       PRODUCTION_CANDIDATE
QA project:           lbabocnkvdxjuddbaarn
Production:           uvggszuvxdrdbaaedqyr — UNCHANGED
deploy:               NO
owner action:         COMPLETED 2026-11-02
verdict:              V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CERTIFIED
```

## Estado post-SQL

El owner ejecutó `QA_REPAIR_ONEPASTE.sql` una sola vez en
`lbabocnkvdxjuddbaarn` (SQL Editor: «Éxito. No se devolvió ninguna fila»).

La corrida viva posterior
(`AI_PROFILE_PEOPLE_SAFETY_QA_EVIDENCE_POST_REPAIR.json`) quedó:

```
checks: 97
pass:   97
fail:   0
fatal:  null
verdict: PASS
```

Confirmaciones exigidas:

```
PROFILE_AUTHENTICATED_PRIVATE_READ_DENIED = PASS
PROFILE_AUTHENTICATED_INTERNAL_READ_DENIED = PASS
PROFILE_RLS_READ_OWN_ALLOWED = PASS
PROFILE_RLS_READ_PUBLIC_ALLOWED = PASS

REPORT_VALID_TARGET = PASS
REPORT_NONEXISTENT_TARGET_DENIED = PASS
REPORT_SELF_DENIED = PASS
REPORT_FORGED_REPORTER_DENIED = PASS
REPORT_RETRY_IDEMPOTENT = PASS
REPORT_TARGET_CANNOT_PATCH = PASS
REPORT_TARGET_CANNOT_DELETE = PASS
```

Cleanup de la corrida:

```
TEST_USERS_REMAINING = 0
TEST_PROFILES_REMAINING = 0
TEST_BLOCKS_REMAINING = 0
TEST_REPORTS_REMAINING = 0
```

## Verifier read-only

`READ_ONLY_VERIFIER.sql` no pudo ejecutarse desde este agente: no existe canal
SQL hacia QA (la CLI no lista `lbabocnkvdxjuddbaarn`; el entorno sólo entrega
URL, anon key y service_role; PostgREST no expone `information_schema` ni una
RPC de SQL). Se ejecutó la verificación equivalente viva contra PostgreSQL/
PostgREST mediante el runner: lectura directa denegada por columna, lectura de
columnas públicas permitida, updates de columnas permitidas y denegación de
columnas protegidas. El SQL de verificación estructural queda disponible para
ejecución read-only del owner en el mismo SQL Editor.

## Repairs aplicados

### P0-1 · profile email cross-read

`QA_REPAIR_ONEPASTE.sql`:

- revoca `SELECT/INSERT/UPDATE/DELETE` de tabla en `public.profiles` a
  `PUBLIC`, `anon` y `authenticated`;
- revoca privilegios de columna residuales (incluido `email`);
- concede a `authenticated` sólo
  `id, username, display_name, bio, city, profile_visible, created_at, updated_at`;
- concede `UPDATE` sólo de `display_name, bio, city`;
- mantiene RLS y `service_role`;
- verifica `email`, `is_guest`, `access_restricted`,
  `community_policy_version` denegados y las columnas permitidas presentes.

### P0-2 · safety.report target validation

Reemplaza `public.safety_report(text,uuid,text,text,text)` conservando firma,
retorno `jsonb`, categoría, idempotencia y `reporter = auth.uid()`.
Antes del insert valida:

- `profile`: existe, `profile_visible=true`, no `access_restricted`, no self;
- `opin`: `opin_posts` existe, no borrado/oculto;
- `comment`: `opin_comments` existe, no borrado/oculto;
- `message`: mensaje de sala pública activa o mensaje privado visible por
  membresía/sender.

Target inexistente → `INVALID_INPUT`; no crea fila.

## Evidencia previa (histórica, sin repair)

```
checks: 83
pass:   81
fail:   2
  PROFILE_AUTHENTICATED_PRIVATE_READ_DENIED
  REPORT_INVALID_TARGET_DENIED
```

Conservada en `QA_EVIDENCE_PRE_REPAIR.json`.

## Capabilities promovidas

`approved/src/contracts/capabilities.json`:

```
profile.getOwn      AVAILABLE_AFTER_BOUNDED_FIX -> CERTIFIED_AVAILABLE
profile.get         AVAILABLE_AFTER_BOUNDED_FIX -> CERTIFIED_AVAILABLE
profile.updateOwn   AVAILABLE_AFTER_BOUNDED_FIX -> CERTIFIED_AVAILABLE
people.list         NOT_IMPLEMENTED_YET          -> CERTIFIED_AVAILABLE
safety.report       AVAILABLE_AFTER_BOUNDED_FIX -> CERTIFIED_AVAILABLE
```

Se mantienen `safety.block` y `safety.unblock` como ya certificadas. Total de
operaciones disponibles: **23** (antes 18).

`capabilitiesRevision` pasa a `r10-profile-people-safety-20261102.3`.
SHA256 del manifiesto:
`a78bc1873a413de99f4ac060b606c562e7e81323b6583ecacf4239b1e396cbba`.

## Product-truth del asistente

`product.people` pasa de `NOT_IMPLEMENTED` a `CERTIFIED` con la evidencia viva de
`people.list`; `product.profile` pasa de `NOT_CERTIFIED` a `CERTIFIED`.

No se abren solicitudes ni chat privado: el tema `personas` sigue cerrado porque
su copy también cita `product.requests`, que permanece sin certificar. El tema
`ciudad` sí se sirve porque su única afirmación de capacidad es
`product.people`, ya certificada.

## Norms recordable

```
NORMS_RECORDABLE = NO
ONBOARDING_CAN_COMPLETE = NO
```

`03_NORMS_RECORDABLE_BLOCKER_PACKET_R1.md` no se cierra en este turno. No existe
una versión aprobada/publicada de normas ni un recibo backend; la opción A exige
una decisión de producto/legal que declare que la política vigente incluye las
normas, y la opción B exige una migración nueva y una operación dedicada. El
propio copy de `/legal/normas` declara que no se publica un borrador ni se da
por aceptado un texto no aprobado. No se puso `NORMS_RECORDABLE = true`.

## Tests

```
typecheck: PASS
targeted:  PASS (capability, design2, revision4, revision5, assistant product
           truth/KB/policy/guards, profile-people-safety, personas,
           local-visual-qa, legal-onboarding, residual)
full suite: PASS — 73 archivos, 1023/1023 tests
```

## Production package

Preparado, **no aplicado**:

| Archivo | Uso |
|---|---|
| `PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` | grants de columnas |
| `PRODUCTION_CANDIDATE_SAFETY_REPORT_TARGET.sql` | validación de target |
| `READ_ONLY_VERIFIER.sql` | verificación catálogo QA/Production |
| `ROLLBACK_PROFILE_PRIVILEGES.sql` | rollback de grants |
| `ROLLBACK_SAFETY_REPORT_TARGET.sql` | rollback de función |
| `MANIFEST_PROMOTION_PLAN.json` | registro de promociones |
| `QA_REPAIR_ONEPASTE.sql` | ejecución única en QA (ya aplicada) |
| `QA_ROLLBACK_REPAIR.sql` | rollback QA |

Production permanece `UNCHANGED`; `DEPLOY = NO`; `PUSH = NO`.

## Veredicto

```
V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CERTIFIED
```

`NORMS_RECORDABLE` y `ONBOARDING_CAN_COMPLETE` siguen en `NO` por el bloqueo de
normas descrito arriba, fuera del alcance reparado por este gate.
