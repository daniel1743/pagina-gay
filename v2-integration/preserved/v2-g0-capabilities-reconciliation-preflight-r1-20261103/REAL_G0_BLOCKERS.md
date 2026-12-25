# REAL G0 BLOCKERS (capability scope)

Gate: `V2_G0_CAPABILITIES_RECONCILIATION_PREFLIGHT_R1` · `STRICT_READ_ONLY` · 2026-11-03

Scope discipline: this file only registers what **this gate** can prove. It resolves `G0-B3` into named sub-items, retires `G0-B4`/`G0-B6` (superseded, see `STALE_AND_SUPERSEDED_CAPABILITIES.md`), and **carries** `G0-B1`/`G0-B2`/`G0-B5` without touching them.

```text
REAL_G0_BLOCKERS = 8
  G0-B1   ACTIVE_WRITER                       (carried)
  G0-B2   UNPROTECTED_CANONICAL_TREE          (carried)
  G0-B3a  TWO_STALE_MANIFEST_COPIES           (new, precise)
  G0-B3b  REMOTE_CERTIFICATION_UNDECIDED      (was inside G0-B3)
  G0-B3c  SCOPE_REVISION_UNBOUND              (was inside G0-B3)
  G0-B3d  PRODUCT_ONBOARDING_TRUTH_CONFLICT   (new)
  G0-B3e  V2_1_NAV_ENTRYPOINT_RESIDUAL        (new, source-verified)
  G0-B5   FAILED_TEST_NOT_MEASURED            (carried)

SUPERSEDED / RETIRED
  G0-B4  UNRESOLVED_P0_SOURCE_CHANGE  → Principal messages CERTIFIED (FB-2)
  G0-B6  TOOLCHAIN_GAP (bun)          → INSTALLED / SHELL_PATH_VARIANCE (FB-4)
```

---

## G0-B1 · `ACTIVE_WRITER`

| field | value |
|---|---|
| state | **OPEN — and proven live** |
| evidence | source writes measured in this gate: `2026-11-03T14:40:37Z` (photo worker type safety), `14:58:05Z → 15:10:46Z` (isolation repair: 6 routes + 3 tests), and then **new writes during the gate itself**: `16:01:36Z` (`personas.tsx`) and `16:07:26Z` (`nonfunctional-control-cleanup.test.tsx`) |
| note | `CANONICAL_TREE_QUIET` from `v2-g0-freeze-readiness-precheck-r1` (baseline `2026-11-02T22:22Z`) is **stale twice over**: the tree moved on 2026-11-03 in two separate windows |
| closes when | one closure line per writer with UTC, per `G0_ENTRY_CHECKLIST.md` §5 |

```text
writes after 2026-11-02T22:22:00Z  = 13 events / 12 distinct files
last write                         = 2026-11-03T16:07:26Z
snapshot of this packet            = 2026-11-03T16:13:36Z
gap                                = 6 min 10 s  → writer ACTIVE, not quiet

CIAN_WRITER_CLOSED          = NOT DECLARED
MORADO_WRITER_CLOSED        = NOT DECLARED
SCOTTX_WRITER_CLOSED        = NOT DECLARED  (last write 2026-11-03T14:40:37Z)
ANTI_GRAVITY_WRITER_CLOSED  = NOT DECLARED  (last write 2026-11-03T16:07:26Z)
```

This is the strongest reason the gate cannot call `READY_FOR_FINAL_REFRESH`: the object being reconciled was still moving while it was being reconciled.

## G0-B2 · `UNPROTECTED_CANONICAL_TREE`

| field | value |
|---|---|
| state | **OPEN** (scoped by the previous gate, not closed) |
| evidence | previous gate: `FILES_REQUIRING_PROTECTION = 522`; `BACKUP_EXECUTED = NO`, `FILE_COPIED = NO`, `COPIES_OUTSIDE_PRIMARY_DISK = 0` |
| this gate | wrote **only** inside `v2-integration/preserved/**` (git-ignored by design). No copy, move, archive or protection action |
| closes when | a physical/remote copy with an identical `tree_hash`, per `BACKUP_PROTECTION_REQUIREMENTS.md` |

## G0-B3a · `TWO_STALE_MANIFEST_COPIES`

| field | value |
|---|---|
| severity | **HIGH** (truth hazard, not a product defect) |
| files | `v2-integration/capabilities.json` · `v2-integration/approved/delivery/PENDING_CAPABILITIES.json` |
| both declare | `r7-design2-20261022.1`, **0 available** |
| canonical declares | `r11-rooms-20261102.1`, **26 available** |
| risk | any agent/tool reading either copy reports “nothing certified” and re-opens gates already closed |
| closes when | written decision: delete both, or convert each into a pointer quoting the canonical revision + sha256. **Not done here** (read-only) |

## G0-B3b · `REMOTE_CERTIFICATION_UNDECIDED`

| field | value |
|---|---|
| state | **OPEN** |
| evidence | canonical manifest `remoteCertification: false`; `G0_ENTRY_CHECKLIST.md` §1 row 7 demands a **written decision**, not a value change |
| what it means | no gate re-ran the 26 certifications against a freshly rebuilt remote; the evidence is the QA measurement recorded per operation |
| closes when | owner writes one of: (a) “accepted: certification is QA-measured, remote re-certification happens after the public switch”, or (b) “blocked: re-certify remotely before freeze” |

## G0-B3c · `SCOPE_REVISION_UNBOUND`

| field | value |
|---|---|
| state | **OPEN** |
| evidence | canonical manifest `scopeRevision: "unbound"`; `src/v2/capability.ts:26` only tests `typeof scopeRevision === 'string' && scopeRevision.length > 0` |
| risk | the scope half of the availability rule is **always true**, so “scope-valid” is not really enforced |
| closes when | a real scope revision is published, **or** the contract declares scope intentionally unbindable at this stage. Both are decisions, not edits this gate may make |

## G0-B3d · `PRODUCT_ONBOARDING_TRUTH_CONFLICT`

| field | value |
|---|---|
| state | **OPEN** (needs an owner line) |
| three sources disagree | manifest: `onboarding.*` + `auth.signUp` = `CERTIFIED_AVAILABLE` · `productTruth.ts:380` = `product.onboarding` `NOT_IMPLEMENTED` with a **stale** r7 reason · QA gates: `onboardingCanComplete = NO`, `normsRecordable = NO` |
| why it matters | the assistant answers from `productTruth.ts`; with a stale reason it will either explain a certification gap that no longer exists or hide one that does |
| what is NOT true | it is **not** “onboarding is unimplemented” (FB-5) |
| closes when | owner writes the `product.onboarding` decision and the evidence string is corrected to cite `r9` + DEP-1. Source edit belongs to the writer, not to this gate |

## G0-B3e · `V2_1_NAV_ENTRYPOINT_RESIDUAL`

| field | value |
|---|---|
| state | **OPEN** — `PENDING_RECONCILIATION_FROM_ACTIVE_WRITER` |
| evidence | `ChatShell.tsx:83` renders `<ChatTabs>`; `ChatParts.tsx:42-45` `TABS` include `/chat/privados` and `/chat/solicitudes`; `ChatShell` is mounted by `_app/chat/salas/index.tsx:8` and `_app/chat/salas/$threadId.tsx:99` — both **certified** screens |
| severity | MEDIUM. No data leak (both capabilities `available:false`); the entrypoints are visible |
| why not dismissible | a previous gate froze this as `CERTIFIED / FROZEN_100` and was proven wrong once. Repeating that is worse than registering the gap |
| closes when | the active writer drops the two tabs from `TABS` or gates them on `privateChat.list` / `requests.list`, then re-runs `v2-1-entrypoint-isolation-regression.test.tsx`. **This gate may not edit source** |
| note | `V2_LAUNCH_V2_1_ENTRYPOINT_ISOLATION_R1` stays `REOPENED_BY_REGRESSION_EVIDENCE` until then |

## G0-B5 · `FAILED_TEST_NOT_MEASURED`

| field | value |
|---|---|
| state | **OPEN** |
| evidence | read-only gate: typecheck, targeted suites and full suite were **not** executed (`bun` reachable only by absolute path). Last recorded green runs: `1042/1042` (principal gate), `1023/1023` (isolation repair baseline), 31/31 + 3/3 targeted — all **before** the 2026-11-03 writes |
| closes when | `PRE_FREEZE_TEST_MATRIX.md` runs after the writers close |

---

## Register of what this gate closed or re-classified

| id | before | after | basis |
|---|---|---|---|
| `G0-B3` | `CAPABILITIES_RECONCILIATION_PENDING` (one opaque blocker) | **split into B3a…B3e**, each with a named closure condition | manifest read, three sources compared, navigation verified in source |
| `G0-B4` | `UNRESOLVED_P0_SOURCE_CHANGE` (blocker) | **superseded** for the messages surface | `PRINCIPAL500_QA_IMPORT_CERTIFIED`, `blocked_by = NONE` |
| `G0-B6` | `TOOLCHAIN_GAP` (blocker) | **false blocker** | bun 1.3.3 installed at `~/.bun/bin` |
| `PHOTO_WORKER_TYPE_SAFETY` | `APPLIED_LOCAL_ONLY` | **`CANONICAL_CERTIFIED`** | three hashes recomputed and matched |
| `PRINCIPAL500_QA_IMPORT` | `PENDING` / `BLOCKER` | **`CERTIFIED`** | retry gate STATUS + verifier 25/25 |

## Bottom line for `G0_B3`

```text
G0_B3_CAPABILITIES = PARTIAL

reconciliation done: 102/102 classified · arithmetic exact · 26 certified ·
                     15 pending · 46 deferred · 15 excluded

remaining to close G0-B3 as a whole:
  1. decision on remoteCertification           (owner, one line)
  2. decision/repair on scopeRevision=unbound  (owner, one line)
  3. retire or repoint the two stale copies    (documentation fix)
  4. product.onboarding truth decision         (owner, one line)
  5. close G0-B3e with the active writer       (source fix by the writer, not this gate)
```

No item in this list postpones the freeze indefinitely. Every one is a **line of text** or a **two-tab edit**, and none of them changes what the product can do today.

## What this gate explicitly does NOT claim

```text
It does not declare freeze.
It does not produce a freeze hash.
It does not accept the V2.1 repair as closed.
It does not mark G0 ready.
It does not touch source, git, QA or production.
```

