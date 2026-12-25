# QA READ-ONLY RESULTS

**Gate:** `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1`
**QA target:** `lbabocnkvdxjuddbaarn`
**Production target (rejected):** `uvggszuvxdrdbaaedqyr`

## 1. Result

```text
QA_READONLY_EXECUTED = NO
QA_ROWS_REACHABLE = NOT_MEASURED
QA_REPLIES = NOT_MEASURED
QA_DUPLICATES = NOT_MEASURED
QA_MISSING = NOT_MEASURED
```

## 2. Why it was not executed

The gate permits Phase 6 only when both conditions hold:

1. the runtime binding is valid;
2. the local verifier passes **for that runtime**.

Condition 1 fails:

```text
ROOT_SRC_SUPABASE_CHAT_SERVICE_USED_BY_V2 = NO
```

The verifier passes 4/4 only against the root legacy service, and returns
`0/4 NOT_RUN (SOURCE_SERVICE_NOT_FOUND)` against the canonical V2 root. There
is therefore no valid V2-bound verifier result to unlock QA.

The Phase 0 hard stop takes precedence:

```text
FINAL_VERDICT = PARTIAL / REPAIR_APPLIED_TO_NON_RUNTIME_OR_LEGACY_SOURCE
```

## 3. Contact statement

```text
QA_CONTACTED = NO
QA_CHANGED = NO
PRODUCTION_CONTACTED = NO
PRODUCTION_CHANGED = NO
NETWORK_CALLS_TO_QA = 0
NETWORK_CALLS_TO_PRODUCTION = 0
ENV_FILE_READ = NO
CREDENTIALS_USED = NO
```

No QA or Production URL was constructed or contacted. No `.env` file was read.
No request was made to either project. All execution in this gate was local:
the verifier, the V2 runtime harness, typecheck, and the test suite.

## 4. Prepared future plan

The QA read-only plan already exists and remains unused:

```text
preserved/v2-principal-application-consumption-repair-verifier-prep-r1-20261103/QA_READONLY_VERIFICATION_PLAN.md
```

It is designed for `GET`/`HEAD` only and rejects Production before any request.
It must not be executed under this verdict. It becomes executable only after:

1. ANTI GRAVITY corrects the source boundary or rebinds the verifier to the V2
   runtime;
2. a new certification gate proves the binding;
3. the local verifier passes against that runtime;
4. a separate authorization explicitly permits the QA read-only run.

This gate does not authorize that run.
