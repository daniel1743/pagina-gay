# APPLICATION DEPENDENCY

**Gate:** `V2_PRINCIPAL500_PRODUCTION_CUTOVER_SEQUENCE_RUNBOOK_R1`
**Dependency:** `PRINCIPAL_APPLICATION_CONSUMPTION_CERTIFIED`
**Current state:** `PENDING` — Anti Gravity repair plus CIAN independent
certification.

## 1. Status

```text
PRINCIPAL_APPLICATION_CONSUMPTION_CERTIFIED = PENDING
PENDING_COMPONENTS =
  ANTI_GRAVITY_REPAIR_REPORT (not present in the preserved tree at gate time)
  CIAN_INDEPENDENT_CERTIFICATION (not run)
DOES_THIS_INVALIDATE_QA_IMPORT = NO
DOES_THIS_INVALIDATE_PRODUCTION_IMPORT_PACKAGE = NO
```

The QA import and the Production import package are data-import artifacts. They
are valid independently of whether the frontend can consume the data. The
application dependency is a **consumer** dependency, not a data-import
dependency.

## 2. Evidence for the dependency

| Artifact | Finding |
|---|---|
| `v2-principal500-qa-application-consumption-certification-r1-20261103/STATUS.json` | `PARTIAL / NAMED_PRINCIPAL500_CONSUMPTION_FAILURES`; 4 failures |
| `v2-principal-application-consumption-repair-verifier-prep-r1-20261103/STATUS.json` | Verifier ready; current source 0/4 PASS; local verifier tests 20/20 |
| `v2-principal-application-consumption-repair-verifier-prep-r1-20261103/PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs` | Read-only verifier for the four named defects; QA mode implemented but not executed |

## 3. The four open defects

| Gap | Code | Observed | Required after repair |
|---|---|---|---|
| GAP-01 | `REACTIONS_FAILURE_DISCARDS_BASE_MESSAGES` | `message_reactions` returns `PGRST205`; hydration throws; 0 base messages delivered | Base messages render without the reactions table; fail-soft |
| GAP-02 | `NO_CONTINUATION_TOKEN` | 100 of 500 rows reachable at page size 100; no cursor | 500/500 reachable, 0 duplicates, 0 missing, no cursor loop |
| GAP-03 | `WRITE_PAYLOAD_USES_REPLY_TO_COLUMN` | Write payload uses `reply_to`; `reply_to_id` absent | Write column is `reply_to_id` |
| GAP-04 | `MAPPER_IGNORES_REPLY_TO_ID` | 33 reply rows read; 0 mapped; 0/33 renderable | Mapper reads `reply_to_id`; 33/33 renderable |

These are the exact defects named by the existing certification. This runbook
does not add a fifth defect and does not re-score them.

## 4. What “certified” would require

`PRINCIPAL_APPLICATION_CONSUMPTION_CERTIFIED = CERTIFIED` requires all of:

```text
1. ANTI GRAVITY repair report present and accepted.
2. Repaired source hashes recorded.
3. CIAN independent verifier run against the repaired source: 4/4 PASS.
4. QA read-only traversal against lbabocnkvdxjuddbaarn:
   - 500/500 principal rows reachable
   - 33/33 replies renderable
   - 0 duplicates, 0 missing
   - no cursor loop
5. No write to QA or Production during verification.
6. Production ref rejected by the verifier.
```

The existing verifier prep already defines the checks and the QA read-only
traversal shape. It does **not** certify the repair, because the repair has not
been applied and the verifier has not been run against repaired source.

## 5. What this dependency blocks

| Action | Blocked? | Reason |
|---|---|---|
| QA Principal500 import | No | Already certified; data is present |
| Production import package | No | Package validity is independent |
| Production RUN1 / RUN2 | No | Import writes do not consume the frontend |
| Production import verifier | No | Verifier reads database state, not UI |
| `APPLICATION_SMOKE` | **Yes** | Smoke exercises the application contract |
| V2 deploy | **Yes** | Deploy would expose a consumer with known failures |
| DNS switch | **Yes** | Same |
| Public traffic switch | **Yes** | Same |

## 6. Application smoke entry conditions

The smoke step in `CUTOVER_SEQUENCE.md` requires:

```text
PRINCIPAL_APPLICATION_CONSUMPTION_CERTIFIED = CERTIFIED
ANTI_GRAVITY_REPAIR_REPORT = AVAILABLE_AND_ACCEPTED
CIAN_INDEPENDENT_CERTIFICATION = PASS (4/4)
REALTIME_FILTERED_CONTRACT = PASS
PRODUCTION_RLS_GRANTS_CERTIFIED = CERTIFIED
```

Current state: `APPLICATION_SMOKE = NOT_RUNNABLE`.

## 7. Ordering rule

```text
Principal500 import
  -> RUN1 -> verifier -> RUN2 -> final verifier
  -> [application repair + CIAN certification]
  -> APPLICATION_SMOKE
  -> [separate release authorization]
```

The application dependency must not be used to delay or invalidate the import
if the import is independently authorized. It must be used to block smoke and
deploy.

## 8. Anti Gravity report arrival rule

At gate time, no distinct Anti Gravity application repair report was present in
the preserved tree. If that report arrives before this runbook is closed:

1. preserve this runbook checkpoint and all files;
2. do not lose or overwrite any file;
3. switch immediately to `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1`;
4. return to this runbook afterwards.

A report arriving does **not** retroactively change the import sequence or the
QA import certification.
