# REGRESSION RESULTS

**Gate:** `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1`
**Project:** `v2-integration/approved` (`chactivo-v2-presentation`)
**Mode:** local only, no network.

## 1. Typecheck

```text
bun run typecheck
$ tsgo --noEmit
exit code = 0
```

No type errors.

## 2. Targeted suites

```text
bunx vitest run \
  src/test/principal-consumption-nav-repair.test.tsx \
  src/test/chat-magic-fidelity-recovery.test.tsx \
  src/test/v2-1-entrypoint-isolation-regression.test.tsx \
  src/test/hidden-surfaces.test.tsx
```

```text
Test Files  4 passed (4)
Tests       41 passed (41)
Duration    13.39s
```

These cover:

- Privados and Solicitudes tabs absent.
- No `privateChat.list` or `requests.list` read while `ChatShell section="salas"` is mounted.
- Deep-link fail-closed via `HiddenSurface`.
- The four prepared verifier checks (against the verifier's own legacy binding,
  as documented in `CONSUMPTION_4_GAP_RESULTS.md`).

## 3. Full suite

```text
bunx vitest run
```

```text
Test Files  78 passed (78)
Tests       1073 passed (1073)
Duration    91.52s
```

No test was modified, skipped, or weakened to obtain this result.

## 4. Verifier self-tests

```text
node preserved/v2-principal-application-consumption-repair-verifier-prep-r1-20261103/LOCAL_VERIFIER_TESTS.mjs
```

```text
total = 20
passed = 20
failed = 0
network_calls = 0
```

Raw output: `VERIFIER_SELF_TESTS_RAW.json`.

## 5. Source stability

```text
SOURCE_CHANGED_BY_THIS_GATE = NO
TEST_FILES_MODIFIED_BY_THIS_GATE = 0
SOURCE_HASHES_STABLE_DURING_GATE = YES
DEPLOY = NO
PUSH = NO
```

The verifier's own flags for the default run report
`source_changed=false`, `source_hashes_stable=true`, `network_calls_local=0`,
`remote_writes=0`, `sql_executed=false`, `credentials_included=false`,
`pii_in_evidence=false`.

## 6. What the suite does not prove

The full suite passing does not repair the source-boundary defect. The
`principal-consumption-nav-repair.test.tsx` GAP assertions import the prepared
verifier, which loads root legacy source. They prove that verifier's four
checks pass; they do not prove the repair is in V2. The separate V2 runtime
traversal in `PRINCIPAL500_TRAVERSAL.md` is what proves the canonical V2
implementation behaves correctly today.
