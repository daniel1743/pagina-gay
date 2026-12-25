# MASTER BUNDLE — RLS / REALTIME DELTA

```text
GATE = V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1
BUNDLE_HISTÓRICO = preserved/v2-production-promotion-master-bundle-prep-r1-20261103/
REGLA = NO EDITAR EL BUNDLE HISTÓRICO
EFECTO = delta de lectura; el bundle se interpreta con este documento delante
```

## 1. Inserción

| Fase | Antes | Este gate | Después |
|---|---|---|---|
| `P04` | `STATUS = NAMED_GAP`, `ARTIFACT = NONE`, `blocked_by = PRODUCTION_RLS_GRANTS_CANDIDATE_MISSING` | **`P04 = RLS / GRANTS`** con `PRODUCTION_RLS_GRANTS_CANDIDATE.sql`, verifier y rollback de este paquete | `P06` puede abrir su precheck de RLS cuando P04 PASS |
| `P05` | `STATUS = NAMED_GAP`, `ARTIFACT = NONE`, `blocked_by = REALTIME_PUBLICATION_CANDIDATE_MISSING + PRODUCTION_RLS_GRANTS_CANDIDATE_MISSING` | **`P05 = REALTIME / PUBLICATION`** con `PRODUCTION_REALTIME_PUBLICATION_CANDIDATE.sql`, verifier y rollback de este paquete | `P06` puede abrir su precheck de publication cuando P05 PASS |
| `P06` | Ventana de verificación completa | No cambia | Ejecuta `PRE-02`, `PRE-03`, `PRE-04`, verifiers por unidad y los de este paquete |

No se reescribe `DEPENDENCY_ORDER.md`, `STATUS.json` ni ningún otro archivo del
bundle histórico. Este delta es la única fuente nueva de inserción.

## 2. P04 — RLS / GRANTS

| Campo | Contenido |
|---|---|
| `BEFORE_STEP` | `P03G` aplicado y verificado. Además: `P01A` (PPS-01), `P01D` (M01 `rooms.is_public`), `P01E` (M02 `messages.legacy_source`/`historical_author`), `P02A` (Photo P1), `P03A` (ART01), `P03B` (ART02), `P03D` (ART05), `P03E` (ART06), `P03F` (safety target). Catálogo `P00` capturado. |
| `THIS_STEP` | Aplicar `PRODUCTION_RLS_GRANTS_CANDIDATE.sql`: 5 policies (`profiles_select_self_or_visible`, `profiles_update_self`, `rooms_select_active`, `messages_select_public`, `messages_insert_author`) y grants fail-closed de `rooms`/`messages`. No toca `profiles` grants, `blocks`, `reports`, onboarding, privacy, rules, settings ni Photo/Storage. |
| `AFTER_STEP` | Ejecutar `PRODUCTION_RLS_GRANTS_VERIFIER_READONLY.sql`; todo PASS salvo los `INFO` declarados. Si PASS, `P04 = APPLIED_VERIFIED`. Si FAIL, rollback manual y STOP. |
| `DEPENDENCIES` | `P01A` → obligatorio (el candidato aborta si `profiles` conserva SELECT de tabla o anon conserva SELECT). `P01D` → obligatorio (`rooms.is_public`). `P01E` → obligatorio (`legacy_source`, `historical_author`). `P02A` → obligatorio (Photo tables, settings, Storage policy). `P03A/B/D/E/F` → obligatorios (rules, safety, onboarding, privacy, target). `P03G` → recomendado antes de P04 por orden del bundle; el candidato no depende del trigger. |
| `STOP_CONDITION` | Cualquier `P04_ABORT[...]`: objeto/columna/función faltante; PPS-01 no aplicado; policy extra SELECT/INSERT/UPDATE en `profiles`/`rooms`/`messages`; `profiles_select_visible` presente; grant anon inesperado; Storage policy ausente. También STOP si el verifier devuelve cualquier FAIL. |

### 2.1 Ventana de disponibilidad de `profiles`

`P01A` revoca el SELECT de tabla de `profiles` y deja sólo grants por columna.
Si Production no tiene ya una policy SELECT/UPDATE válida, entre `P01A` y `P04`
las lecturas de perfil quedan denegadas (fail-closed). El delta impone:

```text
P01A_PRECONDITION:
  SI profiles NO tiene policy SELECT/UPDATE válida
  ENTONCES aplicar las dos policies de profiles de P04 en la MISMA ventana
           que P01A, o posponer P01A hasta P04.
```

Esto no cambia el candidato; cambia el orden de ejecución de la ventana. Queda
registrado como `PROFILE_RLS_POLICY_WINDOW`.

## 3. P05 — REALTIME / PUBLICATION

| Campo | Contenido |
|---|---|
| `BEFORE_STEP` | `P04` aplicado y verificado: `messages` con RLS, `messages_select_public` y `SELECT` para authenticated. Publication `supabase_realtime` existente y NO `FOR ALL TABLES`. `P00` confirma si `messages` ya era miembro. |
| `THIS_STEP` | Aplicar `PRODUCTION_REALTIME_PUBLICATION_CANDIDATE.sql`: añade **sólo** `public.messages` si no es miembro. No toca `message_reactions`, `blocks`, `notifications`, presence, private chat ni V2.1. |
| `AFTER_STEP` | Ejecutar `PRODUCTION_REALTIME_PUBLICATION_VERIFIER_READONLY.sql`; `messages` expected `true` / actual `member` / PASS. Las tablas diferidas quedan en `INFO`. |
| `DEPENDENCIES` | `P04` verificado. `messages` existe, RLS habilitado, policy `messages_select_public` y grant SELECT authenticated. Publication existente y no `FOR ALL TABLES`. |
| `STOP_CONDITION` | `P05_ABORT[publication missing]`, `P05_ABORT[FOR ALL TABLES]`, `P05_ABORT[messages RLS/policy/grant missing]`, o cualquier FAIL del verifier. Si `messages` ya era miembro, el candidato es no-op; NO ejecutar el rollback de P05 (atribuiría al gate un cambio que no hizo). |

## 4. Dependencias transversales

```text
P04  depende de  P01A, P01D, P01E, P02A, P03A, P03B, P03D, P03E, P03F
P05  depende de  P04
P06  depende de  P04 PASS + P05 PASS
P04  NO depende de  P03G (trigger de alta), pero el orden del bundle lo deja antes
P04  NO toca  Photo Storage, worker, QA, Production, Norms, legal, copy
```

## 5. Drift detectado en el bundle histórico (no corregido aquí)

`preserved/v2-production-promotion-master-bundle-prep-r1-20261103/DEPENDENCY_ORDER.md`
tiene una contradicción interna:

- Las secciones `### P04 — RLS / grants` y `### P05 — Realtime / publication`
  usan P04/P05.
- La tabla de “Correcciones respecto de órdenes previos” (filas 24–25) dice
  “RLS/grants → P05” y “Realtime/publication → P06”.
- `STATUS.json` usa `P04 = RLS_GRANTS` y `P05 = REALTIME_PUBLICATION`.

Este delta usa **P04 = RLS/grants, P05 = realtime**, consistente con las
secciones y con `STATUS.json`. El bundle no se edita; el drift queda como
`BUNDLE_PHASE_NUMBERING_DRIFT`.

## 6. Resultado esperado de la inserción

```text
P04 = CANDIDATE_READY_NOT_EXECUTED
P05 = CANDIDATE_READY_NOT_EXECUTED
P06 = BLOCKED_BY_PRODUCTION_AUTHORIZATION + P04/P05 EXECUTION
BUNDLE_HISTÓRICO = SIN CAMBIOS
```
