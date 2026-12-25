# Cross-gate contradictions and reconciliations

| Finding | Evidence | Classification | Impact |
|---|---|---|---|
| Gate 3 says V2.1 is frozen, but private/request surfaces remain reachable | Generated routes, `ChatShell` private sections, `/ahora`, People actions | Contradiction | Real launch blocker; reopen isolation gate |
| Capabilities disable requests/privateChat, but UI still exposes entrypoints | `capabilities.json` versus routes and disabled controls | Contradiction | Fail-closed operations do not equal isolated surfaces |
| Gate 1 says public copy is ready, but source still contains 15 flagged claims | Source scan versus candidate-only diff | Contradiction | Candidate work cannot be counted as source completion |
| G0 says entry package is ready while its own status lists unknown writers, unstable capabilities, unmeasured tests, and unconfirmed backup | CLEANIE `STATUS.md` / checklist | Contradiction | Freeze certification is premature |
| “Principal operational CERTIFIED” versus “Principal500/OPIN PARTIAL” | G0 gate language versus CIAN Principal500 scope | False contradiction | They are different scopes; do not combine into one blocker |
| Bun was reported absent from PATH, but the audit shell resolves Bun 1.3.3 | Current shell `Get-Command bun` | False blocker | Correct the environment/path assertion; it does not make QA pass |
| E2E runner was described as absent, but `approved/evidence/e2e-runner-r1/e2e-runner.mjs` exists | Filesystem check | Partial contradiction | Runner existence does not prove transverse E2E coverage |
| Canonical adapter hash differs from external snapshots | Authoritative adapter `f536bf9c...` versus rejected `d39d3c8...` / original `b7bf00d5...` | Resolved concurrency finding | Keep `f536bf9c...` authoritative and preserve rejection evidence |

## Overall result

There are six material cross-gate contradictions or false-readiness signals. Two apparent contradictions are false blockers after scope/environment reconciliation. The package is not safe to freeze because the real contradictions are in the product surface and the G0 prerequisites.

