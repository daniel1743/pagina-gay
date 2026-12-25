# Current G0 blockers only

The requested reconciliation retains only the current blocker IDs below. Superseded G0-B4 and G0-B6 are not revived.

| ID | Current state | Evidence / effect |
|---|---|---|
| `G0_B1_ACTIVE_WRITERS` | `BLOCKED` | Writer closure is not declared; preserved G0 source activity says writer active during the gate and Anti Gravity writer is not declared. Freeze cannot establish a quiet tree. |
| `G0_B2_CANONICAL_TREE_NOT_PROTECTED` | `BLOCKED` | Canonical tree remains unprotected/untracked according to preserved G0 snapshot; no Git or backup action was taken here. |
| `G0_B3_CAPABILITIES` | `BLOCKED_BY_NAMED_ITEMS` | Manifest snapshot is accepted, but remote certification has no owner decision, `scopeRevision` is unbound, two stale copies remain, product truth is stale for onboarding, and Principal exposes private/request tabs. |
| `G0_B5_FINAL_SUITE_NOT_MEASURED` | `BLOCKED` | Final G0 suite was not measured in the current state. Prior bounded suites do not substitute after named repairs and writer drift. |

## Not blockers in this audit

- `PRINCIPAL500_QA_IMPORT = CERTIFIED` is respected.
- `PHOTO_WORKER_TYPE_SAFETY = CANONICAL_CERTIFIED` is respected.
- `BUN = INSTALLED / SHELL_PATH_VARIANCE` is respected; no old PATH blocker is revived.
- G0-B4 and G0-B6 are intentionally not revived.

