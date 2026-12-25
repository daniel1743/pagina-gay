# Test weakening audit

## Verdict

`UNPROVEN_NO_BASELINE` — no confirmed test weakening, but no trustworthy before/after baseline exists.

`git ls-files v2-integration/approved` returns zero files, while the approved tree contains 402 untracked files. Consequently, Git cannot establish whether assertions, fixtures, route coverage, or runner configuration were removed before this audit.

## Observed evidence

- The settings/legal reconciliation tests contain meaningful assertions for hidden tabs and disabled settings; this is positive evidence, not proof of complete coverage.
- The hidden-surface test covers OPIN/Esencias, but not private chat, requests, `/ahora`, People, or direct/deep links.
- The adapter suite executes independently and reports 26/26 passing.
- `tsgo --noEmit` exits 0.
- The attempted Bun invocation used an incompatible test command and produced runner/mock/jsdom failures; it is not a valid product regression result.
- The correct Vitest attempt is blocked before tests execute by an `EPERM` rename in the sandbox/cache environment. This is an environment blocker, not evidence that assertions pass or fail.

## Assessment

No evidence supports a claim that tests were intentionally weakened. The absence of a tracked baseline prevents a stronger conclusion. The highest-risk coverage gap is V2.1 isolation: a green OPIN/Esencias hidden-surface test does not exercise private/request routes or refresh/deep-link behavior.

## Required proof

Create or restore a tracked test baseline, run the intended Vitest command in a writable test cache, and add assertions for every private/request route and UI affordance. Record the exact test command, exit code, and case count in the next gate package.

