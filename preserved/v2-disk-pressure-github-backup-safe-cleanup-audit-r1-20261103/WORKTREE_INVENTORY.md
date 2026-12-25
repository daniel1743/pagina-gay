# WORKTREE INVENTORY

| PATH | SIZE | BRANCH | HEAD | DIRTY | TRACKED MODIFIED | UNTRACKED | UNIQUE COMMITS | REMOTE BACKED | CLASSIFICATION |
|---|---:|---|---|---|---:|---:|---:|---|---|
| `gay chat` | full tree `UNKNOWN`; measured components documented separately | `integrar-cambios` | `f2d9d7d1...` | YES | 27 | 7,323 | local dirty work | YES for committed HEAD | `CANONICAL_KEEP` + `UNIQUE_UNBACKED_WORK` |
| `chactivo-clean-build-4634076a` | 187.30 MB | `security/clean-build-4634076a` | `4634076a...` | NO | 0 | 0 | 0 vs canonical HEAD | commit contained in `origin/integrar-cambios` | `REMOTE_BACKED_DUPLICATE` / generated build clone |

`WORKTREES_TOTAL = 2`. No worktree was removed. The clean-build worktree is a candidate for deletion only after agent stop, explicit owner approval and remote verification; it is not deleted in this gate.

