# AGENT TEMP INVENTORY

## Measured agent/session areas

| PATH | SIZE | LAST WRITE | PROJECT / ROLE | SOURCE FILES | UNIQUE UNCOMMITTED WORK | REPRODUCIBLE | CLASSIFICATION |
|---|---:|---|---|---|---|---|---|
| `.codex\tmp` | 0.01 MB | current inventory | Codex temp | no evidence of source | unknown | likely | `SAFE_CACHE` candidate, not deleted |
| `.codex\visualizations` | 17.49 MB | current session history | Codex visualizations | generated images/data | unknown | usually | `SESSION/GENERATED`, review |
| `Temp\claude` | 9.59 MB | 2026-11-03 | Claude state/cache | no source proven | unknown | likely | `SESSION_LOG_ONLY` / active risk |
| `Temp\claude-deepseek-prueba` | 125.22 MB | 2026-11-03 | Claude/DeepSeek session | contains session/config dirs | unknown | no | `UNKNOWN`, keep |
| `Temp\chactivo-magic-p2-ps-r1` | 1.69 GB | 2026-10-31 | Chactivo browser automation | Chrome profile dirs | possible downloads/evidence | reproducible browser state, content not fully verified | `SAFE_CACHE` candidate + evidence risk |
| `Temp\chactivo-gate5` | 1.03 GB | 2026-10-30 | Chactivo gate/browser run | `app2`, `app3`, scripts, logs | YES possible | partial | `UNIQUE_WORK / UNKNOWN` |
| `Temp\chactivo-magic-evidence-r1` | 0.98 GB | 2026-10-30 | Chactivo evidence run | manifests/logs/browser dirs | YES possible | partial | `UNIQUE_WORK / KEEP` |
| `Temp\magic-ahora-r2` | 0.17 GB | 2026-10-30 | Magic/visual source copy | `src`, `node_modules` | YES | reproducible dependencies, source not disposable | `UNIQUE_WORK` |

No unambiguous Antigravity-owned directory was located in the inspected Temp top level. That is `UNKNOWN`, not proof of absence. The same applies to explicit MORADO/SCOTTX ownership.

No temporary folder was deleted. Large Temp roots are not automatically safe merely because their names include `cdp`, `chrome`, `magic`, `qa` or `e2e`.

