# SAFE DELETE MANIFEST

**STATUS: PREPARED, NOT EXECUTED.**
No file listed here has been deleted, moved, renamed or modified. This document
is the approval artifact only.

- Root: `C:\Users\Lenovo\AppData\Local\Temp`
- Prepared: 2026-11-03 21:35 (America/Santiago)
- Certified recoverable: **12.093 GB** over **774 entries**
- Exact per-entry list: `safe-delete-inventory.tsv` (774 rows, 164 KB) — columns
  `CLASS`, `PATH`, `BYTES`, `LAST_WRITE`, `SAFETY`, `PROOF`, `ACTIVE_PROCESS_RISK`, `WHEN`

Paths in this document are shown relative to `%TEMP%`. The TSV carries the
absolute path for every entry.

---

## 1. `SAFE_DELETE_IMMEDIATELY_AFTER_OWNER_APPROVAL` — 21 entries, 0.396 GB

Nothing here is held open by a running process.

| PATH | SIZE | CLASS | WHY_SAFE | PROOF | ACTIVE_PROCESS_RISK |
|---|---:|---|---|---|---|
| `su_data` | 405.4 MB | `SAFE_GENERATED` | Vendor installer extracts (wsl, node, OneDriveSetup). Installing already completed; the payload is re-downloadable from Microsoft. | No user data inside; MSI/EXE only. | none observed |
| `__PSScriptPolicyTest_*.ps1/.psm1` (20 files) | 60 B each | `SAFE_CACHE` | PowerShell policy probe scripts, rewritten on every invocation. | Each is a 60-byte stub. | none |

Recovery if approved: **0.396 GB**.

---

## 2. `SAFE_DELETE_AFTER_AGENT_CLOSE` — 753 entries, 11.697 GB

Every entry is Chrome or Node runtime scratch. All are `REGENERABLE = YES` and
`REMOTE_BACKED = NO` is irrelevant because they hold no source. The shared
blocker is 30 running `chrome.exe` processes.

| PATH pattern | Entries | SIZE | CLASS | WHY_SAFE | REMOTE_OR_REGENERABLE_PROOF | ACTIVE_PROCESS_RISK |
|---|---:|---:|---|---|---|---|
| `*.tmp` with header `Cr24` | 426 | 4.004 GB | `SAFE_GENERATED` | Chrome CRX3 extension install package | header verified byte-for-byte; Chrome re-downloads from Web Store | `chrome.exe` writing possibly |
| `scoped_dir*` | 154 | 1.988 GB | `SAFE_GENERATED` | Chrome install/scratch dirs (47 with `CRX_INSTALL`, 107 with one UUID `.tmp`) | recreated on demand by Chrome | `chrome.exe` |
| `chactivo-cdp-*`, `chactivo-e2e-*`, `chactivo-smoke-*`, `cdp-shot-*`, `chactivo-ex-*` | 126 | 5.427 GB | `SAFE_CACHE` | throwaway automation browser profiles (cookies/cache/GPU/local storage) | 126/126 structurally verified as Chrome profiles; 0 evidence files found | `chrome.exe` |
| `vscode-stable-user-x64` | 1 | 0.240 GB | `SAFE_GENERATED` | VS Code installer payload | re-downloadable | `Code.exe` running |
| root `*.tmp` without `Cr24` | 45 | 0.021 GB | `SAFE_GENERATED` | installer/extension scratch | no source content | `chrome.exe` |
| `node-compile-cache` | 1 | 0.021 GB | `SAFE_CACHE` | V8 compile cache | rebuilt on next Node run | `node.exe` |

**Preconditions before executing this group:**

1. All `chrome.exe`, `Code.exe` and agent Node processes are closed.
2. Re-run the inventory and confirm each path still exists with the same class.
3. Delete only paths present in the regenerated inventory; never a wildcard over
   `%TEMP%`.

Recovery if approved: **11.697 GB**.

---

## 3. `DO_NOT_DELETE` — 21 entries, 4.48 GB

### 3.1 Project work and evidence (12)

| PATH | SIZE | WHY KEPT | UNIQUE_UNBACKED | REMOTE_BACKED |
|---|---:|---|---|---|
| `chactivo-magic-p2-ps-r1` | 1.57 GB | `shots/` 9.0 MB, `pairs/` 6.1 MB, `magic/` 2.5 MB, `shots-c2/`, `shots-batch/`, `tools/`, logs | YES | NO |
| `chactivo-gate5` | 978.6 MB | `app2/`, `app3/` source copies, `results.json`, md5 ledgers | YES | NO |
| `chactivo-magic-evidence-r1` | 930.2 MB | `magic/` source 15.8 MB, `remediation/`, manifests, build logs | YES | NO |
| `magic-ahora-r2` | 159.7 MB | Vite source tree (128 source files) | YES | NO |
| `claude-deepseek-prueba` | 125.5 MB | this session's transcript/state | YES | NO |
| `chactivo-v2-r2-3-executable-20261023` | 75.2 MB | executable SQL/JSON/py products | YES | NO |
| `p0qa-pg` | 75.9 MB | PostgreSQL data directory | YES | NO |
| `elig-pg` | 73.8 MB | PostgreSQL data directory | YES | NO |
| `chactivo-v2-r2-4b-dml-design-20261023` | 65.1 MB | DML design products | YES | NO |
| `chactivo-v2-chat02-20261025` | 42.8 MB | project work package | YES | NO |
| `chactivo-evidence` | 30.8 MB | evidence profile, 2026-11-03 | YES | NO |
| `claude` | 13.0 MB | Claude state | YES | NO |

`claude` and `claude-deepseek-prueba` are also `ACTIVE_SESSION` — the running
harness owns them.

### 3.2 QA evidence profiles (9)

| PATH | SIZE | WHY KEPT |
|---|---:|---|
| `qa-contrast2` | 65.5 MB | `qa-*` roots have carried screenshots/reports; not audited deeply |
| `qa-b2` | 63.1 MB | same |
| `qa-c` | 57.7 MB | same |
| `qa-a` | 57.2 MB | same |
| `qa-d` | 51.4 MB | same |
| `qa-probe` | 49.2 MB | same |
| `qa-debug` | 42.9 MB | same |
| `qa-probe2` | 24.3 MB | same |
| `qa-retire-build` | 0.0 MB | same |

---

## 4. `UNKNOWN` — 1,272 entries, 0.104 GB

Not proposed for deletion. Largest entries, for Owner review:

| PATH | SIZE | Note |
|---|---:|---|
| `S-1-5-21-…-1001` | 21.1 MB | per-user Temp subtree, contents not audited |
| `gate5_recon_20261030_114617` | 12.9 MB | agent recon output; may be unique |
| `out-public`, `out-preview` | 3.3 MB each | likely build output; not proven |
| `eslint.json` | 3.3 MB | tool output; regenerable if it is truly eslint's cache |
| `probe-r1`, `magic-ref-app`, `chactivo-photo-probe` | ~2 MB each | agent probes |
| `gate_r1_*` files | ~2 MB | **this gate's own working files** |

---

## 5. Tier-2 optional — 3.39 GB, needs separate approval

Nested throwaway Chrome profiles inside three KEEP directories. Deleting only
the `chrome-*`/`cdp-*` subdirectories keeps every payload.

| Parent | Nested dirs | Recovers | Must survive |
|---|---:|---:|---|
| `chactivo-magic-p2-ps-r1` | 14 | 1.55 GB | `shots/`, `pairs/`, `magic/`, `shots-c2/`, `shots-batch/`, `tools/`, `prev.tsv`, `v2-dev.log` |
| `chactivo-gate5` | 14 | 0.95 GB | `app2/`, `app3/`, `results.json`, `before*.json`, md5 ledgers, logs |
| `chactivo-magic-evidence-r1` | 15 | 0.88 GB | `magic/`, `zipverify/`, `remediation/`, `tools/`, manifests, logs, `profile-debug.png` |

Evidence: a targeted scan found **0** non-internal media/document files ≥20 KB
inside those nested profile trees, and each payload directory is a sibling of
the `chrome-*` trees, not a descendant.

---

## 6. Recovery summary

| Group | Entries | GB | Executable now |
|---|---:|---:|---|
| `SAFE_DELETE_IMMEDIATELY_AFTER_OWNER_APPROVAL` | 21 | 0.396 | after Owner approval |
| `SAFE_DELETE_AFTER_AGENT_CLOSE` | 753 | 11.697 | after Chrome/Code/Node close |
| **Certified total** | **774** | **12.093** | — |
| Tier-2 optional | 43 | 3.39 | separate approval |
| `DO_NOT_DELETE` | 21 | 4.48 | never |
| `UNKNOWN` | 1,272 | 0.104 | not proposed |

The 10 GB recovery objective is met by the certified set alone (12.09 GB),
without touching any unique source and without counting Tier-2.

## 7. Execution rules (for the future gate that deletes)

- Delete only after `%TEMP%` is quiescent and the inventory has been re-measured.
- No wildcard deletion; iterate the TSV rows.
- Abort if any path's parent directory changed identity or if a payload path from
  section 5 is newly missing.
- `chactivo-clean-build-4634076a` is never a deletion target, and no worktree may
  be removed in any gate.
- Deleting from `%TEMP%` is not a git operation: no `git clean`, no
  `worktree remove`, no `reset --hard` is implied or permitted.

**DELETE_EXECUTED = NO**
