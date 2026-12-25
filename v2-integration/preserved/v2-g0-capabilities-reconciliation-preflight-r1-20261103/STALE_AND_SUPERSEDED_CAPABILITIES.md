# STALE AND SUPERSEDED CAPABILITIES / STATES

Gate: `V2_G0_CAPABILITIES_RECONCILIATION_PREFLIGHT_R1` · `STRICT_READ_ONLY` · 2026-11-03

```text
STALE_OR_SUPERSEDED = 9
  S-1 stale manifest copy #1            (v2-integration/capabilities.json)
  S-2 stale manifest copy #2            (approved/delivery/PENDING_CAPABILITIES.json)
  S-3 stale evidence text in productTruth.ts
  S-4 superseded blocker G0-B4          (Principal PARTIAL)
  S-5 superseded blocker G0-B6          (bun "not installed")
  S-6 superseded marker WORKER_TYPE_SAFETY_APPLIED_LOCAL_ONLY
  S-7 reopened isolation freeze V2_LAUNCH_V2_1_ENTRYPOINT_ISOLATION_R1
  S-8 stale route naming in ROUTE_SURFACE_MATRIX.md
  S-9 historical r9 promotion snapshot
```

Nothing below was edited. Each item is registered with the evidence that supersedes it, so the final refresh can retire it with one line instead of re-litigating it.

---

## S-1 · `v2-integration/capabilities.json` is a stale manifest copy

| field | value |
|---|---|
| path | `v2-integration/capabilities.json` |
| `contractVersion` | `2.0.0-design.2` |
| `capabilitiesRevision` | **`r7-design2-20261022.1`** |
| available operations | **0** (every feature `available:false`) |
| canonical on disk | `v2-integration/approved/src/contracts/capabilities.json` · `r11-rooms-20261102.1` · **26 available** |
| verdict | **STALE — DO NOT READ AS TRUTH** |

Risk: any tool, agent or report reading the `v2-integration/` root copy concludes “nothing is certified”. This is the origin of several FALSE_BLOCKERS entries.

## S-2 · `v2-integration/approved/delivery/PENDING_CAPABILITIES.json` is also stale

| field | value |
|---|---|
| path | `v2-integration/approved/delivery/PENDING_CAPABILITIES.json` |
| `capabilitiesRevision` | **`r7-design2-20261022.1`** |
| available | **0** |
| verdict | **STALE** — same content as S-1, retained as delivery history |

The filename itself (“PENDING”) guarantees it can never reflect 26 certified operations. It must not be used as a capability source.

## S-3 · `productTruth.ts` carries pre-r9 evidence text

| location | text | contradicting fact |
|---|---|---|
| `src/server/assistant/productTruth.ts:380` | `status: 'NOT_IMPLEMENTED'` for `product.onboarding` | r11 has `onboarding.getState/acceptPolicyAge/complete` + `auth.signUp` all `CERTIFIED_AVAILABLE` |
| `:390` | `evidence: 'onboarding.* = NOT_IMPLEMENTED_YET; auth.signUp = AVAILABLE_AFTER_BOUNDED_FIX, available=false'` | r7/r8 wording, false since `r9-auth-rules-eligibility-20261102.1` |
| `:323` | `requests… = AVAILABLE_AFTER_BOUNDED_FIX, available=false` | still **true** — listed for completeness |
| `:341` | same wording for `privateChat…` | still **true** |

`product.onboarding` staying `NOT_IMPLEMENTED` may be a legitimate product/legal decision (norms not recordable), but **the stated reason is stale**. GAP-04: the status needs a written owner decision and a corrected evidence string, not a silent inheritance of r7 text.

## S-4 · `G0-B4 UNRESOLVED_P0_SOURCE_CHANGE` is superseded

| previous claim (`preserved/v2-g0-freeze-readiness-precheck-r1-20261103/BLOCKERS.md`) | current state |
|---|---|
| Principal = `PARTIAL / NAMED_CONTRACT_GAPS`; `PRINCIPAL500_QA_MIGRATION_CERTIFIED = NO`; 5 blockers (`BLK-QA-FOUNDATION`, `BLK-NO-SQL-CHANNEL`, `BLK-NO-REMOTE-EXECUTOR`, `BLK-RUNNER-FIELDS`, `BLK-OPIN-STATUS`) | `V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1` → `final_verdict = PRINCIPAL500_QA_IMPORT_CERTIFIED`, `blocked_by = NONE`; Run1 500 inserts, Run2 0 new inserts / 500 updates, 33/33 replies, 0 duplicates, 25/25 verifier checks, 8/8 local verifier scenarios, `messages_schema_reconciled = true` |

```text
PRINCIPAL500_QA_IMPORT = CERTIFIED      (was PENDING / BLOCKER)
OPIN_IN_PRINCIPAL500   = NOT IMPORTED   (opin_imported: false — separate, still open)
G0-B4                  = SUPERSEDED for the messages surface only
```

## S-5 · `G0-B6 TOOLCHAIN_GAP (bun not installed)` is superseded

| previous claim | measured now |
|---|---|
| `bun --version` → *no reconocido*; “instalar bun 1.3.3” | `C:\Users\Lenovo\.bun\bin\bun.exe` exists; `& bun.exe --version` → **1.3.3**; `bunx.exe` → **1.3.3** |
| classification | `NOT_INSTALLED` → **wrong** |

```text
BUN = INSTALLED / SHELL_PATH_VARIANCE
INSTALLED    = C:\Users\Lenovo\.bun\bin\bun.exe   (1.3.3)
PATH_MISSING = %USERPROFILE%\.bun\bin is not on the PATH of this shell
IMPACT       = bare `bun` / `bunx` fail; absolute path works
```

Operational note for the freeze gate: the test matrix uses `bunx vitest run`. Add the directory to PATH for that session or call the absolute path. This is **shell ergonomics**, not a missing toolchain.

## S-6 · `WORKER_TYPE_SAFETY_APPLIED_LOCAL_ONLY` is superseded

```text
OLD STATE = WORKER_TYPE_SAFETY_APPLIED_LOCAL_ONLY        → RETIRED
NEW STATE = PHOTO_WORKER_TYPE_SAFETY = CANONICAL_CERTIFIED
```

Evidence: `V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1` (verdict `PHOTO_WORKER_TYPE_SAFETY_CANONICAL_CERTIFIED`) plus re-verification of the three hashes **in this gate**:

```text
src/server/photo/derivative/engine.ts      aebab990c2e8aef133fb0ccf3a3ee14f4608c7d6b62b8ead5c3fa5f50a2f3438  ✓
src/server/photo/derivative/processor.ts   92cd4ef5d0d571e8cc01b666fab5b6adbaa11c921e640b0bdbd510a38a752394  ✓
tools/photo-worker/worker.ts               94b62c64b544c2879ded3a1d7b1133cdcbca5f29cebc1e273b3584a1e0874992  ✓
```

Limitations that remain attached (never blockers, do not lose them): worker host `HOST_NOT_ASSIGNED`; `PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff` **not applied**; certification is local (typecheck + tests + diff audit) and `sharp/libvips` was not executed.

## S-7 · `V2_LAUNCH_V2_1_ENTRYPOINT_ISOLATION_R1` = `REOPENED_BY_REGRESSION_EVIDENCE`

```text
PREVIOUS_FREEZE = CERTIFIED / FROZEN_100
CURRENT         = REOPENED_BY_REGRESSION_EVIDENCE
REPAIR PACKAGE  = preserved/v2-v2-1-entrypoint-isolation-regression-repair-r1-20261103
REPAIR VERDICT  = V2_1_ENTRYPOINT_ISOLATION_REPAIRED   (6/7 reproduced, 1 runtime false positive)
THIS GATE       = does NOT accept the repair as final (no writer closure declared)
```

Consequence: `privateChat.*`, `requests.*` and the `/ahora` capability rows remain `PENDING_RECONCILIATION_FROM_ACTIVE_WRITER`.

## S-8 · `ROUTE_SURFACE_MATRIX.md` route names are stale

| claimed in matrix | actual file in `approved/src/routes` |
|---|---|
| `/registro` → `src/routes/registro.tsx` | `crear-cuenta.tsx` |
| `/ingresar` → `src/routes/ingresar.tsx` | `entrar.tsx` |
| `/confirmar-correo` → `src/routes/confirmar-correo.tsx` | does not exist (`auth/callback.tsx` instead) |
| `/incorporacion/bienvenida`, `/incorporacion/edad`, `/incorporacion/normas` | `incorporacion/index.tsx` (single page) |
| `/terminos`, `/privacidad` | `legal/$slug.tsx` |
| `/chat/salas/$slug` | `chat/salas/$threadId.tsx` |
| `/soporte` “ISOLATED → HiddenSurface” | `soporte/index.tsx` renders `SupportUnavailable` (informational), not `HiddenSurface` |

The **repairs** the document describes are real; the **route inventory table** is not. Reconciling capabilities from that table would chase files that do not exist.

## S-9 · the `r9` promotion snapshot is historical

`preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/MANIFEST_PROMOTION.json` declares `capabilitiesRevision = r9-auth-rules-eligibility-20261102.1` and `manifestSha256 = 2f13a44b…`. Both were superseded by `r10-profile-people-safety-20261102.3` and then `r11-rooms-20261102.1` (`aa97172f…`). It is a receipt of what that gate promoted; it is **not** a description of the current manifest.

---

## Summary

```text
STALE_OR_SUPERSEDED = 9
  needs a written line to retire   = S-3 (product.onboarding decision), S-7 (writer closure)
  retirable by a documentation fix = S-1, S-2, S-8, S-9
  already superseded by measurement = S-4, S-5, S-6

NO capability was removed or edited to produce this list.
```

