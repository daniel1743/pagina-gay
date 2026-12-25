# FOUNDATION_CERTIFICATE_DERIVATION

This file documents how `FOUNDATION_CERTIFICATE.json` was produced for the
executor's foundation guard. No value was invented; each field maps to a real
recorded value in MORADO's formal closure package.

Source evidence:

```text
preserved/v2-qa-chat-opin-foundation-remote-repair-r1-20261103/STATUS.json
sha256 = 7bf737c9a8b0be9271822e6c29e43c4bb7bc1671604ce982499e7ec42b234637
package SHA256SUMS.txt = 10/10 OK
```

Field mapping:

| Executor field | Source field | Value |
|---|---|---|
| `status` | `final_verdict` | `REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN` |
| `project_ref` | `target` | `lbabocnkvdxjuddbaarn` |
| `verifier_result` | `results.VERIFIER_FAIL_COUNT = 0` and `results.VERIFIER_PASS_COUNT = 38` | `PASS` |
| `fixtures_remaining` | `results.FIXTURE_ROWS_REMAINING` | `0` |
| `ledger_receipts_remaining` | `results.FIXTURE_RECEIPTS_REMAINING` | `0` |
| `certified_at` | `closed_at` | `2026-11-03T14:18:35Z` |

Additional corroboration present in the same source:

```text
FIXTURE_CLEANUP_RESULT            = PASS
FOUNDATION_PRESERVED_AFTER_CLEANUP= YES
remote_qa_foundation              = CERTIFIED_CLEAN
production_touched                = false
independent_readonly_corroboration.fixtures_messages = 0
independent_readonly_corroboration.fixture_receipts  = 0
independent_readonly_corroboration.principal_active  = true
```

The certificate does not copy the OPIN source rows, fixture data or any
credential. It contains only the closing status and the values required by
`assertFoundationCert()`.

`verifier_result` is `PASS` because the formal closure records 38 verifier
passes and 0 failures; a non-zero failure count would have produced `FAIL`.
