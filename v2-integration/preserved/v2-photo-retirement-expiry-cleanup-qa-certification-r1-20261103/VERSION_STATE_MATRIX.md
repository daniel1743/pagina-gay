# VERSION_STATE_MATRIX

Canonical states (`contract.ts:44`) and their lifecycle semantics. This matrix
describes the **contract as implemented**; the "Observed in this gate" column
points at the live QA evidence in `RETIREMENT_RUN.json`.

| State | Meaning in the contract | Presentation (`photo_operation_vm` / `person_card`) | Original authorization | Physical cleanup | Observed here |
|---|---|---|---|---|---|
| `pending_upload` | Row reserved; original not yet activated | `none` | Never (not `ready`) | Operator sweep may `mark_failed upload_expired` + delete the original after the age threshold | not used by this gate |
| `processing` | Original present, blur pending | `none` | Never | Operator sweep may `mark_failed processing_timeout` | V1/V2 passed through it during real processing |
| `ready` | The **single active** photo of the profile (`profile_photo_one_ready`) | `blurred`; `presentationHandle='pv:<id>'` | Owner self-read allowed; viewer requires a live grant | None (live) | V2 after replacement |
| `failed` | Terminal failure; `process_error` set | `none` (`error.code='PHOTO_FAILED'` in VM) | Never | Residual objects may be swept for the authorised profile | not used by this gate |
| `retired` | Superseded by a newer `ready` version; `retired_at` set | `none` (`photoVersion=null`) | Never (`state='ready'` predicate fails) | **Retained by default.** Only `--purge-retired` deletes the original; derivative always retained | V1 after replacement |

## Transitions

```
pending_upload --photo_activate--> processing --photo_set_derivative--> ready
pending_upload --photo_cancel--> failed
processing     --photo_fail--> failed
ready          --photo_set_derivative(new version)--> retired
```

`retired` is terminal in the canonical SQL. No writer moves a row out of
`retired`, and no writer deletes it.

## Side effects of `ready -> retired`

1. `retired_at = now()`.
2. Trigger `photo_invalidate_on_version_retire` updates every `pending` or
   `granted` reveal request **for that version**:
   `state='invalidated'`, `invalidated_reason='photo_replaced'`,
   `decided_at=now()`, `revision = revision + 1`.
3. Trigger `photo_reveal_audit` inserts a `photo_reveal_events` row with
   `action='invalidate'` and the new revision.
4. No storage I/O. No row deletion. No derivative deletion. No new grants.

## Invariants verified live

- At every measured point **exactly one** `ready` row existed for OWNER_A.
- `version_no` was monotonic: V1 = 1, V2 = 2.
- `retired_at` was non-null for V1 and equal (to the microsecond) to V2's
  `ready_at`, because both are written by the same `photo_set_derivative`
  statement.
- All 31 pre-existing QA `retired` rows also had `retired_at` (preflight), so
  the invariant is not an artefact of this fixture.

## Classification of the retired artifacts (required taxonomy)

| Artifact | Classification | Basis |
|---|---|---|
| V1 `profile_photo_versions` row | `LOGICALLY_RETIRED` | `state='retired'`, `retired_at` set; row intentionally retained |
| V1 reveal grant (`photo_reveal_requests`) | `ACCESS_INVALIDATED` | `state='invalidated'`, `invalidated_reason='photo_replaced'`, revision incremented |
| V1 original object | `STORAGE_OBJECT_RETAINED` by default; `STORAGE_OBJECT_DELETED` only after explicit `--purge-retired` | Default sweep: 0 actions. Opt-in sweep: exactly one `delete_object`, `ok=true` |
| V1 blurred derivative | `STORAGE_OBJECT_RETAINED` | Present after both sweeps; no contract deletes it |
| V2 original + derivative | active (`ready`) | Served by the real handler; untouched by both sweeps |
| Expiry of V1/V2 versions | `NO_CERTIFIED_EXPIRY_CONTRACT` | No expiry column/TTL/worker |
| Expiry of V1/V2 grants | `CERTIFIED_LAZY_7D_DEFAULT` | 604 800 s measured; enforced at authorization |
