# REGRESSION RESULTS

**Gate:** `V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1`
**Project:** `v2-integration/approved` (`chactivo-v2-presentation`)
**Mode:** local only; no source or test modification.

## 1. Typecheck

```text
bun run typecheck
$ tsgo --noEmit
exit code = 0
```

Raw: `TYPECHECK_RAW.txt`.

## 2. Targeted canonical V2 suites

```text
bunx vitest run \
  src/test/principal-consumption-nav-repair.test.tsx \
  src/test/v2-1-entrypoint-isolation-regression.test.tsx \
  src/test/hidden-surfaces.test.tsx \
  src/test/chat-magic-fidelity-recovery.test.tsx

Test Files  4 passed (4)
Tests       41 passed (41)
```

Raw: `TARGETED_SUITE_RAW.txt`.

## 3. Full suite

The default fully-parallel invocation is timing-flaky on this host. It was run
twice without changing any file:

```text
run 1: 4 files failed / 74 passed; 4 tests failed / 1069 passed
run 2: 3 files failed / 75 passed; 3 tests failed / 1070 passed
```

Every failure in both runs was the same class:

```text
Error: Test timed out in 5000ms.
```

The failing files differed between runs (`residual-quick-wins`, `seo-baseline`,
`chat-reply`, `essences`). This is resource contention, not a deterministic
failure.

Proof that the tests themselves pass:

```text
bunx vitest run <the four timed-out files>
Test Files  4 passed (4)
Tests       27 passed (27)
```

Then the full suite with CLI-only stabilization (no file changes):

```text
bunx vitest run --testTimeout=20000 --maxWorkers=4

Test Files  78 passed (78)
Tests       1073 passed (1073)
```

Raw: `FULL_SUITE_RERUN_RAW.txt` (default run),
`ISOLATED_TIMEOUT_RERUN_RAW.txt` (isolated pass),
`FULL_SUITE_STABILIZED_RAW.txt` (78/78, 1073/1073).

## 4. Source stability

SHA-256 of 11 canonical runtime/nav/contract files was captured before and
after typecheck, targeted tests and the QA traversal:

```text
SOURCE_HASHES_STABLE = YES
SOURCE_CHANGED       = NO
TEST_FILES_MODIFIED  = 0
```

Files: `rooms-ports.ts`, `runtime.tsx`, `supabase-rest.ts`, `ChatParts.tsx`,
`ChatShell.tsx`, the two `salas` routes, the two `privados` routes,
`solicitudes.tsx`, `capabilities.json`.

Raw: `SOURCE_HASHES_BEFORE.txt`, `SOURCE_HASHES_AFTER.txt`.

## 5. Verdict

```text
TYPECHECK = PASS
TESTS     = PASS
```

No test was skipped, weakened, rewritten or deleted. The only difference in the
passing full run is a CLI timeout/worker setting, not repository state.
