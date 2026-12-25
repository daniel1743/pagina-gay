# TEMP CLASSIFICATION — route by route

Root: `C:\Users\Lenovo\AppData\Local\Temp`
Measured: 2026-11-03, 21:00–21:35 (America/Santiago)
Method: recursive logical-byte walk, per-entry signature checks (CRX3 magic bytes,
profile structure), no file opened for content beyond the 4-byte header.

## Totals

| Metric | Value |
|---|---:|
| Temp total (logical) | 17,075.8 MB = **16.68 GB** |
| Top-level entries | 2,067 |
| Entries certified safe to delete | **774** |
| Certified recoverable | **12.09 GB** (12.68 GB decimal) |
| Held for keep | 4.48 GB |
| Unknown | 0.11 GB |

`Temp` is a live directory: totals move while the gate runs (concurrent Chrome,
Node and VS Code activity). The certificate below was measured in one pass; the
per-entry inventory is timestamped and will drift.

## Gate classes

| Gate class | Internal class | Entries | GB | Basis |
|---|---|---:|---:|---|
| `SAFE_CACHE` | Chrome automation profiles | 126 | 5.427 | browser runtime state only |
| `SAFE_CACHE` | `node-compile-cache` | 1 | 0.021 | V8 compile cache |
| `SAFE_GENERATED` | Chrome CRX3 packages (`.tmp`) | 426 | 4.004 | magic bytes `Cr24` verified |
| `SAFE_GENERATED` | Chrome `scoped_dir*` | 154 | 1.988 | Chrome temp install dirs |
| `SAFE_GENERATED` | Installers (`su_data`, `vscode-stable-user-x64`) | 2 | 0.630 | re-downloadable |
| `SAFE_GENERATED` | Non-CRX `.tmp` at root | 45 | 0.021 | installer/extension scratch |
| `SAFE_SESSION_LOG` | — | 0 | 0.000 | none found usable |
| `SAFE_CACHE`/`OS_TEMP` | `__PSScriptPolicyTest_*` | 20 | 0.000 | PowerShell policy probes |
| `PROJECT_UNIQUE_UNBACKED` | Agent work dirs (KEEP) | 12 | 4.08 | source/evidence/logs, not remote-backed |
| `PROJECT_UNIQUE_UNBACKED` | `qa-*` evidence profiles | 9 | 0.40 | screenshots/reports inside |
| `PROJECT_BACKED_REMOTE` | — | 0 | 0.000 | no Temp entry verified remote-backed |
| `ACTIVE_SESSION` | `claude`, `claude-deepseek-prueba` | 2 | 0.14 | this session's state (subset of KEEP) |
| `UNKNOWN` | mixed small entries | 1,272 | 0.104 | not safely classifiable |

Delete-window split:

| Window | Entries | GB |
|---|---:|---:|
| `SAFE_DELETE_IMMEDIATELY_AFTER_OWNER_APPROVAL` | 21 | 0.396 |
| `SAFE_DELETE_AFTER_AGENT_CLOSE` | 753 | 11.697 |
| **Certified total** | **774** | **12.093** |

## Route 1 — Chrome CRX3 extension packages

426 files, 4.004 GB, last write 2026-10-27 → 2026-11-03.

Every file was opened for its first four bytes; only `Cr24` files are counted
here. Chrome writes an extension `.tmp` while installing or updating from the
Web Store and deletes it when done; Chrome re-downloads on next install.

`ACTIVE_PROCESS_DEPENDENCY`: `chrome.exe` running (30 processes observed).
Deleting a `.tmp` a live Chrome is writing would fail or corrupt that install →
`AFTER_AGENT_CLOSE`.

## Route 2 — Chrome `scoped_dir*`

154 directories, 1.988 GB. Contents verified:

- 47 contain a `CRX_INSTALL` subtree (extension install staging).
- 107 contain a single UUID-named `.tmp` file (Chrome scratch).

Both shapes are Chrome-created scratch space, recreated on demand.

`ACTIVE_PROCESS_DEPENDENCY`: `chrome.exe` running → `AFTER_AGENT_CLOSE`.

## Route 3 — Chrome automation profiles

126 directories, 5.427 GB. Structural verification: 126 of 127 candidate
profile roots contain `Local State` and/or `Default`. The one exception,
`chactivo-magic-p2-ps-r1`, is classed KEEP (see route 6).

Content is cookies, cache, GPU/shader state and local storage for throwaway
automation sessions (`chactivo-cdp-*`, `chactivo-e2e-*`, `cdp-shot-*`,
`chactivo-smoke-*`). A targeted scan for non-internal media/evidence files
(≥20 KB `.png/.jpg/.webp/.pdf/.har/.md/.sql`, excluding Chrome's own
`Extensions`, `Web Applications`, `Icons`, `ShaderCache` trees) returned **0
hits in the three mixed KEEP directories** and no evidence payload in the 126
pure profiles.

Largest: `chactivo-cdp-stk` 187.4 MB, `chactivo-e2e-26hEWX` 183.5 MB,
`chactivo-v2-smoke-4iepUw` 141.6 MB.

`ACTIVE_PROCESS_DEPENDENCY`: `chrome.exe` running → `AFTER_AGENT_CLOSE`.
The mapping of a running `chrome.exe` to a specific user-data-dir could not be
established (`wmic ... CommandLine` returned nothing usable), so **every**
profile carries the same risk flag rather than assuming which is idle.

## Route 4 — Installers

| Path | Size | Window | Why |
|---|---:|---|---|
| `su_data` | 405.4 MB | IMMEDIATE | MSI/EXE payloads (wsl, node, OneDriveSetup); re-downloadable |
| `vscode-stable-user-x64` | 240.0 MB | AFTER_AGENT_CLOSE | VS Code installer payload; `Code.exe` running (20 procs) |

Neither holds user data; both are vendor installer extracts.

## Route 5 — OS temp

20 `__PSScriptPolicyTest_*` scripts, 1,140 bytes total. PowerShell policy
probes, regenerated per invocation. Safe immediately.

## Route 6 — KEEP (do not delete)

| Path | Size | Reason |
|---|---:|---|
| `chactivo-magic-p2-ps-r1` | 1.57 GB | holds `shots/` 9.0 MB, `pairs/` 6.1 MB, `magic/` 2.5 MB, `shots-c2/`, `shots-batch/`, `tools/`, logs — nested Chrome profiles are 1.55 GB of it (Tier-2 candidate) |
| `chactivo-gate5` | 978.6 MB | `app2/`, `app3/` source copies, `results.json`, md5 ledgers — nested Chrome profiles are 0.95 GB of it (Tier-2 candidate) |
| `chactivo-magic-evidence-r1` | 930.2 MB | `magic/` 15.8 MB source, `remediation/`, manifests, build logs — nested Chrome profiles are 0.88 GB of it (Tier-2 candidate) |
| `magic-ahora-r2` | 159.7 MB | Vite source tree (128 source files) |
| `chactivo-v2-r2-3-executable-20261023` | 75.2 MB | executable SQL/JSON/py work products |
| `p0qa-pg` | 75.9 MB | PostgreSQL data directory |
| `elig-pg` | 73.8 MB | PostgreSQL data directory |
| `chactivo-v2-r2-4b-dml-design-20261023` | 65.1 MB | DML design work products |
| `chactivo-v2-chat02-20261025` | 42.8 MB | project work package |
| `chactivo-evidence` | 30.8 MB | evidence profile, 2026-11-03 |
| `claude-deepseek-prueba` | 125.5 MB | this session's transcript/state |
| `claude` | 13.0 MB | Claude state |

## Route 7 — QA evidence profiles

9 `qa-*` directories, 0.40 GB: `qa-contrast2` 65.5, `qa-b2` 63.1, `qa-c` 57.7,
`qa-a` 57.2, `qa-d` 51.4, `qa-probe` 49.2, `qa-debug` 42.9, `qa-probe2` 24.3,
`qa-retire-build` 0.0 MB. Kept because `qa-*` roots have carried screenshots and
reports in this project; no deep content audit was performed, so they are
`PROJECT_UNIQUE_UNBACKED` rather than safe.

## Route 8 — UNKNOWN

1,272 entries, 0.104 GB. Largest: `S-1-5-21-…-1001` 21.1 MB (per-user Temp
subtree), `gate5_recon_20261030_114617` 12.9 MB, `out-public` / `out-preview`
3.3 MB each, `eslint.json` 3.3 MB, `probe-r1`, `magic-ref-app`,
`chactivo-photo-probe`. Classed UNKNOWN, not safe, because the gate forbids
assuming a Temp folder is disposable and these have not been individually
proven regenerable.

`gate_r1_*.tsv/.py/.txt` files in this bucket are **this gate's own working
files** (≈2 MB), produced by the audit; they are not agent session data.

## Tier-2 (optional, not certified)

Three KEEP directories hold 3.39 GB of nested throwaway Chrome profiles
alongside their evidence payload:

| Directory | Total | Nested `chrome-*` | Payload to preserve | Recovers |
|---|---:|---:|---:|---:|
| `chactivo-magic-p2-ps-r1` | 1.57 GB | 1.55 GB (14 dirs) | `shots/`, `pairs/`, `magic/`, `shots-c2/`, `shots-batch/`, `tools/`, `prev.tsv`, `v2-dev.log` | 1.55 GB |
| `chactivo-gate5` | 978.6 MB | 0.95 GB (14 dirs) | `app2/`, `app3/`, `results.json`, `before*.json`, md5 ledgers, logs | 0.95 GB |
| `chactivo-magic-evidence-r1` | 930.2 MB | 0.88 GB (15 dirs) | `magic/`, `zipverify/`, `remediation/`, `tools/`, manifests, logs, `profile-debug.png` | 0.88 GB |

Deleting only the nested `chrome-*`/`cdp-*` subdirectories preserves every
payload listed. This is **not** part of the 12.09 GB certificate and requires
its own Owner approval plus a re-verification that each payload path still
exists outside the deleted subtree.

## Limits of this classification

- The certificate covers logical bytes, not on-disk allocation; Windows
  compressed/sparse files may free less than stated.
- Active-process risk is conservative: any `chrome.exe` running marks every
  profile and CRX candidate `AFTER_AGENT_CLOSE`.
- No file was deleted, moved or modified by this gate.
