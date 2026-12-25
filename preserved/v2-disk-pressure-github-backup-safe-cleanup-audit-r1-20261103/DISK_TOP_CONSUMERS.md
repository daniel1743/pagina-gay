# DISK TOP CONSUMERS

## C:

| Medición | Bytes | GB decimales |
|---|---:|---:|
| Total | 510,652,342,272 | 510.65 |
| Usado | 505,993,261,056 | 505.99 |
| Libre (`bavail`) | 4,659,081,216 | 4.66 |

## Principales consumidores medidos

| Ruta | Bytes | GB | Estado |
|---|---:|---:|---|
| `C:\Users\Lenovo\AppData\Local\Temp` | 17,170,794,777 | 17.17 | presión principal; no borrar en este gate |
| `gay chat\v2-integration` | 1,194,764,401 | 1.19 | source V2 + copias/caches |
| `cripqer-analytics-canary-release-v2` | 574,747,132 | 0.57 | proyecto protegido |
| `gay chat\.git` | 166,660,433 | 0.17 | metadata/historial; KEEP |
| `chactivo-clean-build-4634076a` | 187,298,080 | 0.19 | worktree limpio, remote-backed |
| `gay chat\dist` | 14,186,016 | 0.01 | build regenerable; no borrar ahora |
| `gay chat\preserved` | 21,760 | 0.00002 | evidence; KEEP |
| `.codex\visualizations` | 17,488,609 | 0.02 | artefactos de visualización; revisar por sesión |

## Dentro de V2

| Ruta | Bytes | GB | Clasificación |
|---|---:|---:|---|
| `v2-integration\approved` | 466,344,054 | 0.47 | canonical source; KEEP |
| `v2-integration\.magic-reference-codex-r1` | 535,055,752 | 0.54 | copia de source + `node_modules`; backup/owner review |
| `v2-integration\.chat-before-codex-r1` | 10,305,455 | 0.01 | copia de comparación; owner review |
| `v2-integration\push-architecture` | 730,545 | 0.0007 | source/evidence; KEEP |

## Temp: top roots

| Carpeta | Bytes | GB | Última escritura observada | Clasificación inicial |
|---|---:|---:|---|---|
| `chactivo-magic-p2-ps-r1` | 1,685,777,921 | 1.69 | 2026-10-31 | Chrome profiles/cache; no borrar sin revisión |
| `chactivo-gate5` | 1,026,168,435 | 1.03 | 2026-10-30 | contiene app/source/logs; UNIQUE/UNKNOWN |
| `chactivo-magic-evidence-r1` | 975,337,724 | 0.98 | 2026-10-30 | logs/manifests/evidence; KEEP hasta reconciliar |
| `su_data` | 425,140,072 | 0.43 | 2026-11-03 | installer data; OWNER_REVIEW |
| `vscode-stable-user-x64` | 251,623,971 | 0.25 | 2026-11-03 | installer/cache; OWNER_REVIEW |
| `chactivo-cdp-stk` | 196,530,486 | 0.20 | 2026-10-31 | Chrome profile/downloads; review |
| `magic-ahora-r2` | 167,413,546 | 0.17 | 2026-10-30 | source + `node_modules`; no delete |
| `claude-deepseek-prueba` | 125,221,141 | 0.13 | 2026-11-03 | agent session/cache; active/unknown |

Temp contiene además muchas carpetas CDP/E2E/QA de 60–120 MB. Su suma está incluida en los 17.17 GB, no se considera automáticamente recuperable.

