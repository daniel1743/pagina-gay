# CACHE / BUILD INVENTORY

| Path | Size | Regenerable | Required by active agent | Safe delete after agent stop | Decision |
|---|---:|---|---|---|---|
| `gay chat\dist` | 14.19 MB | YES | UNKNOWN | YES only after verifying no active preview uses it | no delete |
| root `gay chat\node_modules` | absent | n/a | n/a | n/a | no root dependency cache |
| `v2-integration\approved` | 466.34 MB | NO | YES/source | NO | KEEP |
| `v2-integration\.magic-reference-codex-r1` | 535.06 MB | partly; includes source + node_modules | UNKNOWN | only after source backup and owner review | OWNER_REVIEW |
| `v2-integration\.chat-before-codex-r1` | 10.31 MB | source snapshot | UNKNOWN | after backup only | OWNER_REVIEW |
| `chactivo-clean-build-4634076a` | 187.30 MB | YES/clone | no dirty work | candidate after remote verification | B after backup |
| `preserved` | 0.02 MB | NO for certified evidence | no | NO | KEEP |

No `.next`, `build`, `coverage` or `.vite` root size was certified in this gate. Do not infer zero from their absence in the top-level sample; keep as `UNKNOWN` until a focused scan is run.

