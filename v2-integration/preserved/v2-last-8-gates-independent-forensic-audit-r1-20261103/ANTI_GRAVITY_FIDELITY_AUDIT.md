# Anti Gravity — fidelity audit

## Verdict

`48/100 — LOW / PARTIAL_EVIDENCE`.

The agent's work is useful as reconnaissance and candidate preparation, but it is not reliable enough to certify the frontend as cleaned, isolated, or safe to freeze. The strongest evidence is the claim inventory and legal-surface review. The weakest evidence is the assertion that visible controls and V2.1 entrypoints have been removed or isolated.

## What was done well

- The public-copy package enumerates 15 unsupported claims, separates V2.1 claims, and records five legal decisions instead of silently rewriting source.
- `PUBLIC_COPY_CANDIDATE.diff` is explicitly candidate-only; the source remained unchanged.
- Legal pages use honest placeholders and do not invent policy versions or absolute security promises.
- The profile cleanup hides future tabs and does not render the pending filter object.
- No source, test, SQL, QA, or Production mutation was attributable to this audit.

## Fidelity failures and blind spots

1. The source still contains the high-risk public claims: live rooms, private chat, real people, audience choice, and access to rooms/private chat. A candidate diff was treated too close to a release result.
2. Profile still visibly renders a disabled `Agregar foto` tile, and People still visibly renders disabled private-chat/request actions. This is a regression against a clean V2.0 surface, not merely an evidence gap.
3. The `/chat/solicitudes`, `/chat/privados`, private-thread, `/ahora`, and People surfaces remain reachable in the generated route tree or UI. OPIN/Esencias are hidden, but private/request surfaces are not covered by the same isolation boundary.
4. The test suite does not exercise direct links, deep links, refresh behavior, or all private/request entrypoints. A hidden-surface test that covers OPIN/Esencias cannot certify the entire V2.1 isolation boundary.
5. `v2-integration/approved` is not tracked by Git, so no before/after diff can prove that the cleanup agent removed anything or preserved the intended baseline.

## Answers to the requested questions

- **Reliable PASS?** No. Reliable for reconnaissance and a narrow candidate-copy review; not reliable for release-adjacent certification.
- **Deliberate hiding?** No direct proof of deliberate concealment. The evidence is more consistent with scope blindness: visible disabled controls and private routes were not included in the cleanup/isolation assertions.
- **Tests weakened?** No confirmed weakening. The test baseline is unavailable because the approved tree is untracked; therefore weakening is unproven, not ruled out.
- **V2.0 vs V2.1 separation?** Partial. OPIN/Esencias are guarded, while private chat, requests, `/ahora`, and related copy/actions remain exposed.
- **Candidate diff safe?** Safe as a review artifact because it did not mutate source. It is not itself release-ready evidence.
- **Can work continue?** Yes, with narrow frontend cleanup, copy review, and direct/deep-link tests. A freeze or certification should wait.

## Owner action

Reopen Anti Gravity gates 2 and 3. Hide or route-guard every private/request surface, remove disabled future affordances, add route/deep-link tests, then rescan all 15 claims after an explicit product/legal decision.

