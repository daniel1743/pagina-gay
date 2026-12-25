# SCOPE_COUNTS — V2_G0_UNTRACKED_SCOPE_AND_PROTECTION_PREFLIGHT_R1

GATE: `V2_G0_UNTRACKED_SCOPE_AND_PROTECTION_PREFLIGHT_R1`
MODE: `STRICT_READ_ONLY` (no gitignore edit, no add, no commit, no push, no clean, no rm, no reset, no move, no G0, no build, no E2E)
REPO ROOT: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
BRANCH: `integrar-cambios`
HEAD: `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc`
SNAPSHOT (local): `2026-11-03T12:27:30-03:00`
SNAPSHOT (UTC): `2026-11-03T15:27:30Z`

## 0. Why this packet exists

There are three different numbers circulating for "pending files": `7308`, `402` and `0`.
None of them is wrong. They measure three different scopes:

| Reported number | What it actually measured | Real scope |
|---|---|---|
| `7308` | untracked files across the **whole repo** | every untracked non-ignored file anywhere |
| `402` | untracked files under **`v2-integration/approved/`** that git will actually accept | approved includeable scope only |
| `0` | untracked files under **`v2-integration/approved/tools/`** that git will actually accept | approved tools sub-scope only |

`7308`, `402` and `0` are **not** in conflict: `0` is a true subset of `402`, and `402` is a true
subset of `7308`. The only real discrepancy vs. this snapshot is **drift** (+1 on repo-wide,
+1 on approved), caused by live writers touching the working tree between measurements.
There is **no measurement regression**.

## 1. Required metrics (this snapshot)

```text
REPO_WIDE_UNTRACKED            = 7309
V2_INTEGRATION_UNTRACKED       = 2203
APPROVED_ALL_FILES             = 39089
APPROVED_GIT_INCLUDEABLE       = 403
APPROVED_PRODUCT_FILES         = 409
APPROVED_GENERATED_IGNORED     = 250
APPROVED_EVIDENCE_FILES        = 472
APPROVED_NODE_MODULES          = 37958
APPROVED_BUILD_OUTPUT          = 248
PRESERVED_FILES                = 5041
APPROVED_TOOLS_INCLUDEABLE     = 0
```

## 2. Definition of each metric

| Metric | Definition | Read-only command |
|---|---|---|
| `REPO_WIDE_UNTRACKED` | untracked **and not ignored** files, whole repo, expanded (`-uall`) | `git ls-files --others --exclude-standard` |
| `V2_INTEGRATION_UNTRACKED` | same, restricted to `v2-integration/` | `git ls-files --others --exclude-standard -- v2-integration/` |
| `APPROVED_ALL_FILES` | every file on disk under `v2-integration/approved/` (node_modules + evidence + build + product) | `[IO.Directory]::EnumerateFiles('v2-integration/approved','*',AllDirectories)` |
| `APPROVED_GIT_INCLUDEABLE` | untracked + **not ignored** under `v2-integration/approved/` = what `git add` would pick up today | `git ls-files --others --exclude-standard -- v2-integration/approved/` |
| `APPROVED_PRODUCT_FILES` | approved product/config files on disk, excluding node_modules, evidence and build output | disk enumeration minus the excluded buckets |
| `APPROVED_GENERATED_IGNORED` | approved build/log output that is **deliberately** ignored (`.output`, `.wrangler`, `.tanstack`, `.lovable`, `.dev-server-*.log*`) | `git ls-files --others --ignored --exclude-standard -- v2-integration/approved` |
| `APPROVED_EVIDENCE_FILES` | `approved/evidence/**` + `approved/delivery/evidence/**` (deliberately ignored) | idem |
| `APPROVED_NODE_MODULES` | `approved/node_modules/**` + `approved/**/node_modules/**` | idem |
| `APPROVED_BUILD_OUTPUT` | `.output` 246 + `.wrangler` 1 + `.tanstack` 0 + `.lovable` 1 | idem |
| `PRESERVED_FILES` | every file under `v2-integration/preserved/**` (whole zone ignored by the `preserved/` rule) | disk enumeration |
| `APPROVED_TOOLS_INCLUDEABLE` | untracked **and not ignored** under `v2-integration/approved/tools/` | `git ls-files --others --exclude-standard -- v2-integration/approved/tools` |

## 3. Reconciliation — approved scope closes exactly

```text
APPROVED_NODE_MODULES        37 958
APPROVED_EVIDENCE_FILES         472
APPROVED_BUILD_OUTPUT           248
APPROVED_PRODUCT_FILES          411   (incl. 2 .dev-server log files)
                              ------
APPROVED_ALL_FILES           39 089   <- exact match, no residue
```

`APPROVED_PRODUCT_FILES` split:

```text
403  includeable            -> APPROVED_GIT_INCLUDEABLE
  6  ignored by accident    -> v2-integration/approved/tools/photo-worker/{worker.ts,e2e.ts,
                               secret-scan.ts,package.json,bun.lock,PRODUCTION_CANDIDATE.md}
  2  ignored on purpose     -> .dev-server-5173.log, .dev-server-5173.log.err  (root rule `*.log`)
---
411
```

- `APPROVED_GENERATED_IGNORED = 250` = `248` build output + `2` dev-server logs.
- `APPROVED_PRODUCT_FILES = 409` = `411` minus the `2` dev-server logs.
- `APPROVED_TOOLS_INCLUDEABLE = 0` because **all six** photo-worker product files are swallowed by
  `v2-integration/.gitignore:7  approved/*` and there is no `!approved/tools/` re-include.
  See `CANONICAL_PRODUCT_RISK.md`.

## 4. Reconciliation — repo-wide untracked closes exactly

```text
REPO_WIDE_UNTRACKED                       7 309
  of which v2-integration/**              2 203
  of which approved/**                      403
  outside approved                        6 906   (7 309 - 403)
```

```text
outside v2-integration/                   5 106
inside  v2-integration/ outside approved  1 800
                                         ------
outside approved                          6 906   <- exact match
```

## 5. Why the ignored universe is not part of `REPO_WIDE_UNTRACKED`

```text
FILES_ON_DISK_EXCLUDING_.git             107 515
FILES_IN_NODE_MODULES                     93 054   (4 trees, all ignored)
FILES_ELSEWHERE_EXCLUDING_NODE_MODULES    14 461
```

Of those 14 461 files, `7 309` are untracked-but-not-ignored (the metric of this packet) and
`6 132` are untracked-and-ignored (`99 186` ignored entries minus `93 054` node_modules files:
preserved 5 041, approved evidence 472, approved build 248, root `dist` 133,
`nuevo estilo magic patterns` 128, tracked-file backups, `.env*`, `supabase/.temp`, etc.).

`7 309 + 6 132 = 13 441`, and the remaining `1 020` files are tracked-with-modifications or
non-modifiable bookkeeping (`886` tracked files, `26` of them modified, plus binary/edge entries).

Ignored files are invisible to `git add`, so they are **not** pending work. They appear in
`PROTECTION_SCOPE.md` only where they represent real data-loss risk.

## 6. Drift observed inside this single session (writers are still active)

| Metric | First measurement | At snapshot | At gate close | Delta |
|---|---|---|---|---|
| `REPO_WIDE_UNTRACKED` | 7 309 | 7 309 | 7 309 | 0 |
| `APPROVED_GIT_INCLUDEABLE` | 403 | 403 | 403 | 0 |
| `PRESERVED_FILES` | 5 024 | 5 041 | 5 047 | **+23** |

`v2-integration/preserved/` grew by **+23 files** during this preflight. Part of that is self-inflicted:
this packet writes **8 files** into `preserved/v2-g0-untracked-scope-protection-preflight-r1-20261103/`,
which is itself inside the counted zone. Net external drift is therefore **>= 15 files written by other
active writers**, confirmed by filesystem timestamps of foreign packages.

Consequence: every count in this packet is a **timestamped snapshot**, not a frozen value.
Per gate instruction, the **freeze hash was NOT recalculated**.

Corollary for the next gate: any freeze hash taken over `preserved/` will move while writers are active,
and will also move whenever a new evidence packet is created. Freezing must happen **after** writer
quiescence, or over an explicit, stable file set.

## 7. Gate verdict input

```text
DESTRUCTIVE_ACTIONS = 0
GIT_ADD             = NO
COMMIT              = NO
PUSH                = NO
G0                  = NO
FREEZE_HASH_RECALC  = NO
```


