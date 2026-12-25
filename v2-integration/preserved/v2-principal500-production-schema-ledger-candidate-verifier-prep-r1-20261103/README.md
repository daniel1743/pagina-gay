# Schema + ledger candidate verifier prep R1

**Gate:** `V2_PRINCIPAL500_PRODUCTION_SCHEMA_LEDGER_CANDIDATE_VERIFIER_PREP_R1`
**Owner:** CIAN / AGENTE 1
**Date:** 2026-11-03
**Mode:** STRICT OFFLINE / READ_ONLY / ULTRA-LIGHT
**Predecessor:** `PRINCIPAL500_PRODUCTION_SCHEMA_LEDGER_ACCEPTANCE_CONTRACT_READY`

---

## 1. Purpose

MORADO will deliver the Production schema/ledger SQL candidate. This package
prepares an **independent verifier** for that candidate. It does not evaluate a
real candidate yet, does not write the candidate, does not repair M02, does not
create the ledger, and never contacts Production or QA.

## 2. What is in the package

| File | Content |
|---|---|
| `VERIFIER_SPEC.md` | static checks, catalog checks, IDs, expected values |
| `CATALOG_SNAPSHOT_CONTRACT.md` | exact JSON shape a future read-only capture must supply |
| `RUN1_RUN2_ACCEPTANCE.md` | frozen RUN1/RUN2 counts and verifier expectations |
| `HARD_STOPS.md` | mapping from failures to hard stops |
| `tools/verify-schema-ledger-candidate.mjs` | offline verifier, no dependencies, no network |
| `STATUS.json` | machine-readable result |
| `SHA256SUMS.txt` | package integrity |

## 3. Verifier modes

All modes are offline. The tool imports only `node:fs`, `node:process` and
`node:url`. It has no HTTP client, no child process, and writes no files.

### 3.1 Static inspection of the candidate

```bash
node tools/verify-schema-ledger-candidate.mjs --candidate <candidate.sql>
```

- Parses the SQL text only. **Never executes it.**
- Checks the 14 required messages columns (9 presence assumptions + 5 ADDs),
  `author_id` nullability, `username` compatibility, absence of
  `M02_USERNAME_UNAVAILABLE`, the legacy identity unique index, the reply FK,
  the same-room trigger, the full `import_ledger` contract, RLS/grants,
  `notify pgrst`, table scope, forbidden domains, DML absence and destructive
  statements.
- Exit `0` = PASS, `1` = FAIL, `2` = input error.

### 3.2 Offline catalog snapshot

```bash
node tools/verify-schema-ledger-candidate.mjs --catalog <snapshot.json>
```

- Reads a JSON snapshot produced by a separate authorized read-only gate.
- Verifies exact types, nullability, PK/identity, unique key, checks,
  RLS/grants, PostgREST exposure and `on_conflict` compatibility.
- It does not connect to Production; a snapshot is evidence, not a live probe.

### 3.3 Self-test

```bash
node tools/verify-schema-ledger-candidate.mjs --self-test
```

- Uses inline synthetic fixtures only. They are **not** migration candidates,
  are never written to disk and are never applied.
- Proves the verifier fails closed and passes a conforming shape.

## 4. Result

```text
MESSAGES_VERIFIER_READY        = YES
IMPORT_LEDGER_VERIFIER_READY   = YES
NULLABILITY_CHECKS_READY       = YES
INTEGRITY_CHECKS_READY         = YES
RUN1_RUN2_ACCEPTANCE_READY     = YES
HARD_STOPS_READY               = YES
```

Self-test: `PASS` (valid shapes pass, invalid shapes fail with named IDs).

## 5. What is NOT claimed

- No real candidate exists in this package and none was evaluated.
- Static inspection cannot prove live catalog state, PostgREST exposure or the
  actual `on_conflict` behavior. Those require the catalog snapshot or the
  future authorized runtime gate.
- The verifier is a contract checker, not an authorization. A PASS does not
  authorize RUN1/RUN2.
- No SQL was executed. No Production/QA contact. No source change.

## 6. Safety

```text
SOURCE_CHANGED        = NO
QA_CONTACTED          = NO
PRODUCTION_CONTACTED  = NO
SQL_EXECUTED          = NO
SQL_CANDIDATE_WRITTEN = NO
NETWORK_CALLS         = 0
BUILD                 = NO
FULL_SUITE            = NO
```

## 7. Verdict

```text
PRINCIPAL500_SCHEMA_LEDGER_CANDIDATE_VERIFIER_READY
```
