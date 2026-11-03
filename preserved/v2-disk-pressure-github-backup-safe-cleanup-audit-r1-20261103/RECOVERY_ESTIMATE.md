# RECOVERY ESTIMATE

| Metric | Value | Interpretation |
|---|---:|---|
| `FREE_SPACE_NOW` | 4.66 GB | measured with filesystem stats |
| `SAFE_DELETE_NOW_GB` | 0.00 GB | no candidate approved while active/unknown state remains |
| `SAFE_DELETE_AFTER_BACKUP_GB` | 0.19 GB | clean remote-backed worktree candidate only; requires approval and stop |
| `POTENTIAL_TOTAL_RECOVERY_GB` | 17.36 GB | logical upper bound from measured Temp (17.17 GB) plus the clean-build clone; **not safe/recommended total** |

The 17.17 GB Temp value is a logical file-size sum, not a promise that all bytes are deletable. It includes source copies, evidence, browser downloads, agent sessions, installers and unknown active state. The safe recoverable amount is therefore currently **0 GB** until backup, ownership and liveness checks pass.

