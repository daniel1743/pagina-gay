# Agent fidelity scorecard

| Agent / workstream | Score | Assessment |
|---|---:|---|
| Anti Gravity | 48/100 | Good inventory and candidate discipline; materially overstates cleanup/isolation completion. |
| CIAN | 86/100 | Strong adapter provenance, deterministic tests, and explicit gaps; runbook/runner edge cases remain. |
| MORADO | 78/100 | Migration intent is fail-closed and well documented; Production catalog, grants, RLS, and eligibility remain unverified. |
| CLEANIE | 74/100 | Deterministic freeze hash is reproducible; own status exposes unresolved writers, backup, capability, and test blockers. |

## Interpretation

The scores measure evidence fidelity, not product quality. CIAN is the most faithful because it preserves rejected snapshots, names unresolved semantics, and supplies a passing 26/26 adapter suite. Anti Gravity is the least faithful because its declared cleanup/isolation posture conflicts with directly observable route and UI exposure. MORADO and CLEANIE are directionally strong but cannot convert local artifacts into Production or freeze certification without their missing external evidence.

Overall agent fidelity: `71/100 — mixed; suitable for continued evidence work, not for unconditional release certification`.

