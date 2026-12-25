# TARGET_GUARDS

**Status:** `TARGET_GUARD_READY`
**Scope:** every execution path, before any network construction.

---

## 1 · Contract

```text
QA_TARGET_REF      = lbabocnkvdxjuddbaarn
PRODUCTION_REF     = uvggszuvxdrdbaaedqyr
```

Both are frozen in `CONTRACT`:

```js
targetRef: 'lbabocnkvdxjuddbaarn',
productionRef: 'uvggszuvxdrdbaaedqyr',
```

The QA ref is the only value the executor can ever use as a transport base:

```js
const base = `https://${targetRef}.supabase.co/rest/v1`;
```

The base URL is built only after `assertTargetRef()` has accepted the ref. The
executor contains no hardcoded Production URL and no default target.

---

## 2 · `assertTargetRef(targetRef)`

Order of checks:

1. missing or blank → `TARGET_REF_MISSING`;
2. exactly the Production ref → `PRODUCTION_REF_REJECTED`;
3. anything other than the QA ref → `TARGET_REF_INVALID`;
4. QA ref → accepted.

Production is checked **before** the generic mismatch so the rejection is
explicit and cannot be misreported as a typo.

---

## 3 · `assertEnvironment({ targetRef, env })`

- If `SUPABASE_URL` is present, it must be exactly
  `https://<targetRef>.supabase.co`; otherwise `SUPABASE_URL_MISMATCH`.
- If `SUPABASE_DB_URL` contains the Production ref, abort with
  `PRODUCTION_REF_REJECTED`.
- A missing environment variable is not treated as approval; the CLI still
  requires an explicit `--target-ref`.

---

## 4 · `createPostgrestTransport(...)`

The first statement is `assertTargetRef(targetRef)`. A Production ref aborts
before `fetch` is inspected or called. The service-role key is read only at
this point and only in execute mode.

---

## 5 · CLI

`main()` requires `--target-ref` explicitly. There is no `TARGET_REF` default
fallback and no file-based target selection. In `--dry-run`, the transport
factory is wired to throw if called, and its call counter is reported as
`transport_created`.

---

## 6 · Test coverage

| Test | Assertion |
|---|---|
| T01 | Wrong target aborts before network (direct and via `main`) |
| T02 | Production ref rejects directly, through `SUPABASE_URL` mismatch, and through `SUPABASE_DB_URL` |
| T22 | Production target and credentials cannot select a transport; missing target aborts |

All three tests assert `NETWORK_CALLS=0`.

---

## 7 · Residual note

The guard trusts the operator-supplied `--target-ref` string. It does not
resolve DNS, inspect certificates, or prove that the remote instance is QA.
That is acceptable for this gate because no network call is made; the future
execution gate must additionally verify the remote foundation identity before
any write.
