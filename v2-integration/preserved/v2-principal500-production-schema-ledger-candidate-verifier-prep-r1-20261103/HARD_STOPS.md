# HARD STOPS

**Rule:** any failed check is a hard stop. The verifier does not downgrade,
waive or partially accept. It exits non-zero and names the failed IDs.

---

## 1. Gate hard stops → verifier checks

| Hard stop | Static | Catalog |
|---|---|---|
| missing required messages column | `MSG-01`…`MSG-05` | `CAT-03` |
| wrong column type | `MSG-01`…`MSG-05` | `CAT-04`, `CAT-13` |
| wrong nullability (`author_id`) | `MSG-06` | `CAT-05` |
| wrong nullability (`username`) | `MSG-07` | `CAT-06` |
| missing ledger | `LED-01`…`LED-08` | `CAT-11`…`CAT-13` |
| wrong unique contract | `LED-05` | `CAT-15`, `CAT-20` |
| missing required constraint | `MSG-08`, `MSG-09`, `MSG-10`, `LED-06`, `LED-07` | `CAT-08`, `CAT-09`, `CAT-10`, `CAT-16` |
| unexpected destructive trigger | `MSG-07`, `MSG-12`, `SCOPE-04` | `CAT-10` |
| Principal room mutation | `SCOPE-01`, `SCOPE-02` | — (scope is a candidate property) |
| OPIN dependency | `SCOPE-02` | — |
| fake-user dependency | `SCOPE-02`, `SCOPE-03` | — |
| Production target mismatch | `TARGET-01` | `CAT-01` |
| `is_historical` added | `MSG-11` | `CAT-07` |
| DML in candidate | `SCOPE-03` | — |
| table outside messages/ledger | `SCOPE-01` | — |
| missing RLS/grants/exposure | `LED-09`…`LED-12` | `CAT-17`…`CAT-20` |
| capture not read-only | — | `CAT-02` |

## 2. Additional non-negotiable stops

| Situation | Action |
|---|---|
| Candidate contains the QA ref `lbabocnkvdxjuddbaaarn` | stop; wrong target |
| Candidate does not declare the Production ref | stop; target unproven |
| Candidate drops a column, table, constraint or policy | stop; destructive |
| Candidate recreates `M02_USERNAME_UNAVAILABLE` or an M02 username trigger | stop; historical import would fail |
| Candidate references `profiles`, `auth.users`, OPIN, rooms mutation or other chat domains | stop; scope violation |
| Candidate inserts/updates/deletes any row | stop; DDL only |
| Candidate invents a ledger column | stop; exact 11-column contract |
| Candidate uses a non-unique index for `on_conflict` | stop; upsert would fail |
| Catches an input/parse error | stop; unreadable evidence is not a pass |
| Catalog snapshot missing a required field | stop; fail closed |
| Static PASS used as import authorization | forbidden; catalog + precheck still required |

## 3. What the verifier never does

```text
never connects to Production or QA
never executes the candidate SQL
never writes a probe row to test on_conflict
never creates the ledger, the columns or the trigger
never repairs M02
never modifies source or tests
never treats a CATALOG_CONFIRMED marker as a substitute for the catalog snapshot
```

A marker only lets the static mode acknowledge a catalog-confirmed fact without
failing on absence. It does not prove the fact. `--catalog` is required to
accept nullability, the reply FK, the same-room trigger and PostgREST exposure.

## 4. Stop output

The tool emits:

```json
{
  "verdict": "FAIL",
  "hard_stop": true,
  "checks_failed": 3,
  "failed_ids": ["MSG-03", "MSG-07", "LED-05"]
}
```

Exit code `1`. Exit code `2` means the input could not be read or parsed, which
is also a stop. No partial PASS exists.
