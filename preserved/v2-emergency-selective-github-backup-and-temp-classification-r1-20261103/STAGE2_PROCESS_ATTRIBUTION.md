# STAGE 2 — PROCESS ATTRIBUTION

Gate: `V2_DISK_CERTIFIED_CLEANUP_STAGE2_PROCESS_ATTRIBUTION_R1`
Date: 2026-11-03 (America/Santiago)
Mode: read-only attribution. **No delete, no kill, no close.**

## State at entry

```text
C_FREE_GB          = 13.215  (reported by Stage 1)
STAGE1_RECOVERED   = 0.477 GB
```

Measured in this gate: 28 `chrome.exe`, 30 `node.exe`, 20 `Code.exe`, 12 node
listening sockets.

## 1. Chrome inventory

Full table: `stage2-chrome-processes.tsv` (28 rows, PID, parent, type, headless,
window, remote-debugging port, user-data-dir, start time, likely owner, agent,
command line).

| Group | Processes | Browser PID | Parent | Headless | Window | User-data-dir |
|---|---:|---:|---|---|---|---|
| OWNER_BROWSER | 19 | 28092 | explorer.exe | NO | **YES** (hwnd 12459042) | default `AppData\Local\Google\Chrome\User Data` |
| AUTOMATION_ORPHAN | 9 | 32340 | 48284 (gone) | **YES** (`--headless=new`) | NO | `%TEMP%\chactivo-evidence\profile-esencias-1440` |

Only two browser roots exist. Every other chrome process is a child of one of
them. No process carries `--remote-debugging-port`.

### OWNER_BROWSER

```text
OWNER_BROWSER_PIDS = 28092, 11836, 16236, 19268, 21244, 21772, 22948, 26984,
                     27896, 40820, 43152, 44016, 44692, 45356, 47340, 48456,
                     50168, 50888, 53036
OWNER_BROWSER_TEMP_GB = 0.000
```

Evidence: parent `explorer.exe`, visible window title
`Chatactivo Product Design System | Magic Patterns - Google Chrome`, 206 MB
working set, started 2026-10-27 19:01. Its profile lives outside `%TEMP%`, so no
certified Temp path belongs to it.

### AUTOMATION_ORPHAN

```text
ORPHAN_AUTOMATION_PIDS = 32340, 3200, 18904, 19144, 20396, 26224, 35444, 38676, 48184
```

`--headless=new --disable-gpu`, no window, no debugging port, parent 48284 no
longer exists, started 2026-10-27 17:42 and idle since. Its profile is the whole
of `%TEMP%\chactivo-evidence` (30.84 MB, zero media files).

## 2. Process ↔ Temp relation

Method: for each of the 774 certified paths, a non-destructive Windows sharing
test (`CreateFileW` with `dwShareMode=0`, read access, handle closed
immediately). A share violation means another process holds the file.

| Class | Probed | In use | GB |
|---|---:|---:|---:|
| `C_SAFE_CACHE_PROFILE` (126) | 126 | **0** | 5.427 |
| `A_SAFE_GENERATED_CRX` (426) | 426 | **0** | 4.004 |
| `B_SAFE_GENERATED_SCOPED` (154) | 154 | **0** | 1.988 |
| `D_SAFE_GENERATED_INSTALLER` (2) | 2 | **1** (`vscode-stable-user-x64`) | 0.630 |
| `F_SAFE_GENERATED_TMP` (45) | 45 | **3** (`wctDD18`, `wctE3B2`, `wctF90C`) | 0.021 |
| `E_SAFE_OS_TEMP` (20) | 20 | 0 | 0.000 |
| `G_SAFE_CACHE_NODE` (1) | 1 | 0 | 0.021 |

Full per-path relation: `stage2-attribution.tsv` (774 rows, columns
`TEMP_PATH`, `BYTES`, `IN_USE`, `PROCESS_TYPE`, `SAFE_TO_CLOSE_PROCESS`,
`SAFE_TO_DELETE_AFTER_CLOSE`).

Key result: **not one of the 126 automation profiles, 426 CRX packages or 154
scoped dirs is open by any process**, including the Owner browser. The Stage-1
blanket flag "chrome.exe running → AFTER_AGENT_CLOSE" was conservative and is
now superseded by attribution.

Correction to Stage 1: `%TEMP%\chactivo-evidence` was listed as KEEP. It contains
a single directory, `profile-esencias-1440`, with no screenshots, reports or
source — it is the live profile of the orphan headless browser, not an evidence
package.

## 3. Ghost servers

```text
GHOST_REQUIRED_NODE_PIDS = 39256 (8081), 38280 (8082), 33088 (8083)
```

Listener verification: all three sockets are `LISTEN` on `127.0.0.1`.

Ancestor chains (must not be closed either):

| Port | listener | wrapper | cmd | npm/npx |
|---:|---|---|---|---|
| 8081 | 39256 node vite | 39948 vite.exe | — | 44512 npm (`run dev -- --port 8081`) |
| 8082 | 38280 node vite | 14228 cmd | 31132 cmd | 48032 npx, 26576 npm |
| 8083 | 33088 node vite | 5820 vite.exe | 52388 cmd | 35800 npm |

No serving process reads a certified Temp path. The 8082 instance serves
`.magic-reference-codex-r1` and the 8081/8083 instances serve
`v2-integration/approved` — both are repository paths, not Temp.

```text
GHOST_REQUIRED_CHROME_PIDS = (none)
```

No chrome process is attached to 8081/8082/8083.

## 4. Other node servers (must stay untouched)

Listening: 4172 (30556), 4173 (7092), 4180 (21280), 4187 (6660), 4394 (45164),
4395 (33632), 4410 (25816), 5322 (49604), 8080 (26212), 8081, 8082, 8083.

`4410` is the Magic P2 Vite server rooted in the KEEP directory
`%TEMP%\chactivo-magic-p2-ps-r1\magic`. Temp paths referenced by live node
processes and therefore **not** deletable:

| Temp path | Held by |
|---|---|
| `%TEMP%\chactivo-magic-p2-ps-r1` | 25816 (vite, port 4410) |
| `%TEMP%\chactivo-v2-vercel-20261025` | 28856, 2884 (srvx static server) |
| `%TEMP%\.tmpasqnlm` | 28328, 13052 (Codex) |
| `%TEMP%\.tmpov6t6v` | 19336, 20652 (Codex) |

Classification: `ACTIVE_AUTOMATION_KEEP`. None of these is part of the certified
12.09 GB.

## 5. Orphans

| Candidate | Verdict |
|---|---|
| 32340 + 8 children | `ORPHAN_AUTOMATION_SAFE_TO_CLOSE` — headless, no window, no port, parent gone, idle 7 days |
| `wctDD18.tmp`, `wctE3B2.tmp`, `wctF90C.tmp` | `UNKNOWN_KEEP` — locked by an unidentified holder, 235 KB total |
| `vscode-stable-user-x64` | held by the VS Code updater → `REQUIRES_VSCODE_CLOSE` |
| all 126 profiles, 426 CRX, 154 scoped | `NONE` — orphaned data, no owning process |

## 6. Surgical recovery

| Bucket | GB |
|---|---:|
| `RECOVERABLE_WITHOUT_CLOSING_OWNER_BROWSER_GB` | **11.858** |
| `RECOVERABLE_REQUIRING_OWNER_BROWSER_CLOSE_GB` | 0.000 |
| `RECOVERABLE_REQUIRING_VSCODE_CLOSE_GB` | 0.234 |
| `RECOVERABLE_REQUIRING_NODE_CLOSE_GB` | 0.000 |

11.858 GB is available with the Owner browser, VS Code, Ghost and
8081/8082/8083 untouched — an order of magnitude above the 1 GB trigger.

Stage-1/Stage-2 estimate reconciliation: the reported `STAGE2_CHROME_ASSOCIATED
≈ 12.285 GB` does not match the measured certified set. Measured
chrome-associated (profiles + CRX + scoped) = **11.419 GB**; adding the OS-temp,
Node cache and installer classes gives the certified 12.093 GB. The 0.79 GB
difference is not accounted for in any path this gate could attribute.

## 7. Stage 2A — `STAGE2A_SAFE_AUTOMATION_ONLY`

```text
STAGE2A_SAFE_AUTOMATION_ONLY_READY = YES
PROCESS_PIDS_TO_CLOSE              = (none required for certified recovery)
OPTIONAL_PIDS_TO_CLOSE             = 32340 + 8 children  → frees 0.030 GB
EXPECTED_RECOVERY_GB               = 11.858
```

`TEMP_PATHS_TO_DELETE_AFTER_CLOSE` = every row of `stage2-attribution.tsv` with
`SAFE_TO_DELETE_AFTER_CLOSE = YES` (771 of 774; 11.858 GB). Excluded:
`vscode-stable-user-x64` (live) and the three `wct*.tmp` (locked).

Execution preconditions for the future gate:

1. Re-run the sharing probe immediately before deletion; skip any path that
   reports `IN_USE`.
2. Delete per recorded path only — no wildcard, no `%TEMP%\*`.
3. Leave `chactivo-evidence`, `chactivo-magic-p2-ps-r1`,
   `chactivo-v2-vercel-20261025`, `.tmpasqnlm`, `.tmpov6t6v` untouched.
4. Ghost, Owner browser, VS Code and node servers stay running.

## 8. Compliance

```text
DELETE_EXECUTED   = NO
PROCESS_KILLED    = NO
WORKTREES_TOUCHED = NO
REPO_SOURCE_TOUCHED = NO
GIT_OPERATION     = documentation commit only (this report)
```

No file was deleted, no process was stopped, no window was closed, no service
was contacted.
