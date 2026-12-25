# Production target guard

**Expected target:** `uvggszuvxdrdbaaedqyr`
**Forbidden target:** `lbabocnkvdxjuddbaarn` (QA)

The guard is implemented in `PRODUCTION_CONTRACT.mjs` and is applied by every
remote-capable component.

---

## 1. Target assertion

`assertProductionTarget(targetRef)`:

1. empty/absent → `TARGET_REF_MISSING`;
2. exactly the QA ref → `QA_TARGET_REJECTED`;
3. any other value → `TARGET_REF_INVALID`;
4. only `uvggszuvxdrdbaaedqyr` passes.

The same assertion runs in:

- `createProductionPostgrestTransport` (executor writes and reads),
- `createProductionReadOnlyTransport` (verifier),
- the precheck CLI,
- the verifier CLI,
- the executor CLI.

There is no code path that accepts the QA ref for execution. The QA ref exists
in the contract only so it can be **rejected** and so environment checks can
detect it.

## 2. Confirmation flags

Remote execution requires both:

```
--target-ref uvggszuvxdrdbaaedqyr
--confirm-target uvggszuvxdrdbaaedqyr
```

`--confirm-target` must equal `--target-ref` (`TARGET_CONFIRMATION_MISMATCH`
otherwise). Batch creation additionally requires:

```
--batch-id principal500-prod-r1-YYYYMMDD-HHMM
--confirm-batch principal500-prod-r1-YYYYMMDD-HHMM
```

## 3. Environment assertion

`assertProductionEnvironment` rejects any environment that contains the QA ref
in `SUPABASE_URL`, `SUPABASE_DB_URL`, `VITE_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_PROJECT_REF`, or `TARGET_REF`
(`QA_REF_IN_ENVIRONMENT`). It also rejects a `SUPABASE_URL` that is not exactly
`https://uvggszuvxdrdbaaedqyr.supabase.co`, a `SUPABASE_PROJECT_REF` that is not
Production, or a `TARGET_REF` environment value that is not Production.

For execute/precheck-remote/verifier-remote, the environment assertion runs
**before** any transport is constructed.

## 4. Read-only remote gate

The precheck and verifier do not construct a transport unless
`--allow-production-read` is present. Without it they abort with
`PRODUCTION_READ_FLAG_MISSING` or never reach the remote path. This keeps
"prepared" distinct from "contacted".

## 5. Offline evidence

| Attack | Result |
|---|---|
| QA ref passed to `assertProductionTarget` | `QA_TARGET_REJECTED` |
| QA ref passed to the read-only verifier transport | `QA_TARGET_REJECTED` |
| Unknown ref | `TARGET_REF_INVALID` |
| Empty ref | `TARGET_REF_MISSING` |
| QA ref present in `SUPABASE_URL` | `QA_REF_IN_ENVIRONMENT` |
| QA-style batch id | `BATCH_ID_INVALID` |

See `LOCAL_TEST_OUTPUT.json`, tests `B/QA_TARGET_REJECTED`,
`B/UNKNOWN_TARGET_REJECTED`, `B/MISSING_TARGET_REJECTED`,
`B/QA_ENV_REF_REJECTED`, `B/BATCH_ID_FORMAT_REJECTED`,
`F/VERIFIER_QA_TARGET_REJECTED`.

## 6. Current state

| Check | State |
|---|---|
| Production contacted in this gate | **NO** |
| QA contacted in this gate | **NO** |
| QA executor modified | **NO** |
| Target guard tested offline | **PASS** |
