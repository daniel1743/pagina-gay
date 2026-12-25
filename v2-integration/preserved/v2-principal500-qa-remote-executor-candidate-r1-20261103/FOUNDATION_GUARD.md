# FOUNDATION_GUARD

**Status:** `FOUNDATION_GUARD_READY`
**Current remote status:** `NOT_CERTIFIED`

---

## 1 · Exact requirement

`preflight()` calls `assertFoundationCert()` before reading any hash or
building any batch. The certificate object must satisfy **all** of:

| Field | Required value |
|---|---|
| `status` | exactly `REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN` |
| `project_ref` | exactly `lbabocnkvdxjuddbaarn` |
| `verifier_result` | exactly `PASS` |
| `fixtures_remaining` | `0` |
| `ledger_receipts_remaining` | `0` |
| `certified_at` | parseable ISO timestamp |

Any deviation aborts before network.

---

## 2 · Rejected statuses

The comparison is exact equality. These are rejected, not normalized:

```text
LOCAL_REPAIRED_CLEAN
REMOTE_QA_REPAIR_PENDING
PARTIAL
UNKNOWN
CERTIFIED_CLEAN        (without the REMOTE_QA_ prefix)
missing certificate
non-object certificate
```

Abort codes:

| Condition | Code |
|---|---|
| certificate absent / not an object | `FOUNDATION_CERT_MISSING` |
| wrong status | `FOUNDATION_NOT_CERTIFIED` |
| wrong project | `FOUNDATION_PROJECT_MISMATCH` |
| verifier not PASS | `FOUNDATION_VERIFIER_NOT_PASS` |
| fixtures remain | `FOUNDATION_FIXTURES_REMAIN` |
| ledger receipts remain | `FOUNDATION_LEDGER_NOT_EMPTY` |
| bad timestamp | `FOUNDATION_CERT_INVALID` |

---

## 3 · Current state

`REMOTE_QA_FOUNDATION` is owned by MORADO. No explicit report named
`REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN` exists in the workspace at the time of
this gate. Therefore:

```text
FOUNDATION_STATUS = NOT_CERTIFIED
BLOCKED_BY        = REMOTE_QA_FOUNDATION_NOT_CERTIFIED
```

The R2 runbook itself records
`LOCAL_REPAIRED_CLEAN / REMOTE_QA_REPAIR_PENDING`. A historical README that
says `CERTIFIED_CLEAN` is not evidence and was deliberately not used.

---

## 4 · Reproduced abort

Using the real R2 input files and a local certificate carrying the actual
recorded status `LOCAL_REPAIRED_CLEAN`, the CLI produced:

```json
{
  "status": "ABORT_BEFORE_NETWORK",
  "code": "FOUNDATION_NOT_CERTIFIED",
  "detail": "LOCAL_REPAIRED_CLEAN",
  "remote_execution": false,
  "qa_changed": false,
  "production_changed": false
}
```

Exit code `78`. No hash was read, no transport was constructed, no socket was
opened. This certificate was a **negative test fixture**, not a certification.

---

## 5 · Test coverage

| Test | Assertion |
|---|---|
| T03 | `REMOTE_QA_REPAIR_PENDING` aborts |
| T04 | `LOCAL_REPAIRED_CLEAN`, `PARTIAL`, `UNKNOWN`, bare `CERTIFIED_CLEAN`, null and empty certificates all abort |

The suite never creates or records a `REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN`
certificate, because no such certificate exists.
