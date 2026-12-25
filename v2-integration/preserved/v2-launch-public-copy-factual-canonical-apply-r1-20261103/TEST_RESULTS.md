# CHACTIVO V2 — TEST RESULTS
## V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1`
- **Worktree**: `v2-integration/approved`
- **Full Suite Baseline**: `1023/1023 PASS`

---

## 1. Typecheck

```text
$ bun run typecheck
$ tsgo --noEmit

Exit code: 0
Errors: 0
```

---

## 2. Targeted Test Execution Summary

| Test Suite | Total Tests | Passed | Failed | Status |
|---|---|---|---|---|
| `src/test/public-copy-factual-reconciliation.test.tsx` | 6 | 6 | 0 | **PASS** |
| `src/test/nonfunctional-control-cleanup.test.tsx` | 7 | 7 | 0 | **PASS** |
| `src/test/v2-1-entrypoint-isolation-regression.test.tsx` | 7 | 7 | 0 | **PASS** |
| `src/test/residual-quick-wins.test.tsx` | 9 | 9 | 0 | **PASS** |
| `src/test/hidden-surfaces.test.tsx` | 15 | 15 | 0 | **PASS** |
| `src/test/settings-legal-reconciliation.test.tsx` | 8 | 8 | 0 | **PASS** |
| `src/test/chat-magic-fidelity-recovery.test.tsx` | 11 | 11 | 0 | **PASS** |
| **Total** | **63** | **63** | **0** | **100% PASS** |

---

## 3. Suite Details: `public-copy-factual-reconciliation.test.tsx`

- `✓ 1. Landing reflects certified MVP reality: Sala principal, imagen original privada, conversación en vivo`
- `✓ 2. /entrar head metadata does not promise private chat or plural rooms`
- `✓ 3. public-routes.json root description contains truthful MVP description`
- `✓ 4. Preserved SEO landings have removed active OPIN links and uncertified promises`
- `✓ 5. Photo step copy truthfully declares original private and does not promise uncertified deletion or biometrics`
- `✓ 6. Legal placeholder surfaces display honest state without pretending drafts are definitive or approved`
