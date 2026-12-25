# FALSE BLOCKERS

Gate: `V2_G0_CAPABILITIES_RECONCILIATION_PREFLIGHT_R1` · `STRICT_READ_ONLY` · 2026-11-03

```text
FALSE_BLOCKERS = 6
  FB-1  "capabilities are all unavailable"          → 26 are CERTIFIED_AVAILABLE
  FB-2  "PRINCIPAL500 QA import is PENDING/BLOCKER" → CERTIFIED
  FB-3  "PHOTO_WORKER_TYPE_SAFETY is local only"    → CANONICAL_CERTIFIED (hash-verified)
  FB-4  "bun is not installed"                      → installed 1.3.3, PATH variance
  FB-5  "onboarding is not implemented"             → implemented + certified; only DEP-1 norms blocks the flow
  FB-6  "the deferred V2.1 routes are reachable"    → destinations fail closed (except the nav tabs, GAP-05)
```

A “false blocker” means: it has been reported as a blocker at some point, and the measurement in this gate shows it is not one. None of these was resolved by changing code — all six were resolved by reading the right artifact.

---

## FB-1 · “The capabilities are all unavailable”

| report | reality |
|---|---|
| `v2-integration/capabilities.json` → 102 features, 0 available | that is `r7-design2-20261022.1`, a **stale copy** (see S-1) |
| `v2-integration/approved/delivery/PENDING_CAPABILITIES.json` → 0 available | also `r7` (see S-2) |
| canonical `approved/src/contracts/capabilities.json` | `r11-rooms-20261102.1`, **26 `CERTIFIED_AVAILABLE`** |

```text
AVAILABLE_TOTAL = 26
  auth/login/session/logout + rules + onboarding + profile + people + safety + rooms + photo pipeline
```

Kills the false blocker: the manifest, not the copies, is authoritative. `26` is confirmed twice — by the file and by `capabilitiesAvailableAfter = 26` in `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1`.

## FB-2 · “`PRINCIPAL500_QA_IMPORT` is PENDING or a BLOCKER”

| field | value (source: `preserved/v2-principal500-qa-import-retry-after-schema-reconciliation-r1-20261103/STATUS.json`) |
|---|---|
| `final_verdict` | **`PRINCIPAL500_QA_IMPORT_CERTIFIED`** |
| `blocked_by` | `NONE` |
| run1 | 500 inserts · 0 duplicates · 0 quarantine · replies 33/33 · 25/25 verifier checks |
| run2 | 0 new inserts · 500 updates (idempotent) · 0 duplicates · replies 33/33 · 25/25 |
| final | `principal500_rows = 500`, `unrelated_messages_changed = 0`, `profiles_changed = false`, `production_changed = false` |
| schema | `messages_schema_reconciled = true` (see `V2_QA_MESSAGES_SCHEMA_PRINCIPAL500_RECONCILIATION_R1`; `client_id` present, `edited_at` present, `is_historical` absent as required) |

```text
PRINCIPAL500_QA_IMPORT = CERTIFIED
```

Carried forward honestly: the **OPIN** half is still open (`opin_imported: false`, `opin_rows: 0`) and the import lives in **QA only**. Neither of those makes the 500-message import a blocker.

## FB-3 · “`PHOTO_WORKER_TYPE_SAFETY` is still local-only”

```text
CLAIMED = WORKER_TYPE_SAFETY_APPLIED_LOCAL_ONLY
MEASURED = PHOTO_WORKER_TYPE_SAFETY = CANONICAL_CERTIFIED
```

Proof by hash (computed in this gate, compared to the apply gate):

```text
engine.ts      aebab990…a2f3438   ✓ match
processor.ts   92cd4ef5…a752394   ✓ match
worker.ts      94b62c64…0874992   ✓ match
```

Typecheck baseline was `worker 2 errors` → `0`, app `0` → `0`; photo suites `85/85`. The apply was a **canonical** apply onto `approved/src`, not a scratch copy.

## FB-4 · “`bun` is not installed”

```text
MEASURED = INSTALLED / SHELL_PATH_VARIANCE
C:\Users\Lenovo\.bun\bin\bun.exe   →  1.3.3
C:\Users\Lenovo\.bun\bin\bunx.exe  →  1.3.3
bare `bun` in this pwsh session    →  not recognised (PATH)
```

Not a toolchain gap. For the freeze test matrix, prefix the session PATH or invoke the absolute path.

## FB-5 · “Onboarding is not implemented”

Three separate facts were being collapsed into one:

| fact | status |
|---|---|
| Is the capability implemented? | **YES** — `onboarding.getState`, `acceptPolicyAge`, `complete` are `CERTIFIED_AVAILABLE` since `r9` |
| Is it certified live? | **YES** — actors A–E, `stage=complete`, `is_eligible=true`, receipts recorded |
| Can a real user finish today? | **NO** — `NORMS_RECORDABLE = NO` / `onboardingCanComplete = NO` (product+legal, DEP-1), not a capability defect |

```text
ONBOARDING_CAPABILITY = CERTIFIED
ONBOARDING_PRODUCT_FLOW = BLOCKED BY DEP-1 (norms not approved/published)
```

The genuine leftover is GAP-04: `productTruth.ts` still states the stale reason. That is a truth-maintenance item, not an implementation item.

## FB-6 · “The deferred V2.1 routes are reachable”

True at the **navigation** layer, false at the **data** layer:

| check | result |
|---|---|
| `/chat/privados`, `/chat/solicitudes`, `/opin`, `/esencias` render working shells? | **NO** — all render `HiddenSurface` with exits `/chat/salas` and `/` |
| Do their capabilities return data? | **NO** — `available:false` → `BACKEND_NOT_READY`; badges render nothing |
| Are the controls present in `/personas` (`Abrir chat`, `Solicitar chat`, `Chat no disponible`)? | **NO** — removed; the 16:01:36Z rewrite reintroduced neither (a disabled `Ver perfil` with an explicit reason title is the only gated control) |
| Is `AddPhotoTile` still mounted in `/perfil`? | **NO** — excised; `MainPhotoTile` preserved |
| Do tabs `Privados` / `Solicitudes` still appear in the certified Principal chat? | **YES** — this is **not** a false blocker, it is GAP-05 |

So the honest split is: the “reachable” claim is **false for data and destinations**, and **true for two nav tabs**. Only the nav tabs remain open, and they are carried in `REAL_G0_BLOCKERS.md` as G0-B3e, not dismissed here.

---

## What this file does NOT do

```text
It does not delete any blocker from the previous registry by fiat.
It does not close G0-B1 (writers), G0-B2 (protection), G0-B5 (tests).
It does not close G0-B3: three of its sub-items survive as real (manifest copies, remoteCertification, scopeRevision).
```

Every false blocker above is retired by **evidence**, and the evidence path is cited so it can be re-checked in the final refresh.
