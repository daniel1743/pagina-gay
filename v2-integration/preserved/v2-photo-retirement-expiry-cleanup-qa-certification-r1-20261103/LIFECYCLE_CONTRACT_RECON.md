# LIFECYCLE_CONTRACT_RECON — Phase 1

Read-only reconnaissance of the canonical contract, before any QA write.

Sources (repo-relative, read from the working tree; nothing was deployed):

- `approved/src/server/photo/derivative/contract.ts`
- `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_CANONICAL_CANDIDATE.sql`
- `preserved/p0-photo-privacy-reveal-qa-r1-20261029/V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql`
- `preserved/p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql`
- `preserved/p0-canonical-backend-sql-r1/V2_P0_ART06_PROFILE_PRIVACY_R1.sql`
- `approved/src/server/photo/derivative/maintenance.ts`
- `approved/src/server/photo/derivative/orphan-scan.ts`
- `approved/tools/photo-worker/worker.ts`
- `approved/src/server/photo/handler.ts`
- Live QA PostgREST OpenAPI + table shape (read-only preflight, `PRECHECK_RAW.json`)

## Required answers

### `PHOTO_VERSION_STATES`

```
pending_upload | processing | ready | failed | retired
```

- `contract.ts:44` — `export const PHOTO_STATES = [...]`
- QA domain SQL CHECK (`V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql`, table definition).
- Live QA preflight observed only `ready=32`, `failed=3`, `retired=31`.

### `ACTIVE_STATE`

**`ready`**, and at most one per profile:

- `profile_photo_one_ready` — unique partial index on `(profile_id) where state='ready'`
  (`PHOTO_P1_CANONICAL_CANDIDATE.sql:215`).
- A complementary `profile_photo_one_inflight` index (pending/processing) exists
  (`:219`, QA SQL `:107`).
- Presentation reads only `state='ready'`:
  `photo_operation_vm` (`PHOTO_P1...:498`) and `person_card`
  (`V2_P0_ART06_PROFILE_PRIVACY_R1.sql:65`).

### `RETIRED_STATE`

**`retired`**, with `retired_at = now()`. Set in `photo_set_derivative`
(`PHOTO_P1_CANONICAL_CANDIDATE.sql:590`, QA copy `:273`), which first retires the
previous `ready` version of the same profile:

```sql
update public.profile_photo_versions
   set state = 'retired', retired_at = now()
 where profile_id = (...) and state = 'ready' and id <> p_version_id;
```

There is no other writer of `retired` in the canonical SQL.

### `EXPIRY_FIELD_IF_ANY`

**NONE for `profile_photo_versions`.**

Verified twice:

1. Canonical columns: `id, profile_id, version_no, state, original_bucket,
   original_path, original_mime, original_bytes, blurred_bucket, blurred_path,
   blurred_bytes, process_error, created_at, ready_at, retired_at`.
2. Live QA OpenAPI (`PRECHECK_RAW.json`): `expiryLikeColumns = []` for that table.

The only expiry in the photo domain belongs to **reveal grants**:
`photo_reveal_requests.expires_at` (`photo_respond_reveal`,
`V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql:646`).

### `CLEANUP_TRIGGER`

**NONE automatic.**

- No expiry/cleanup/purge/sweep/retention RPC exists: 53 RPCs exposed by QA,
  `expiryOrCleanupRpcs = []`.
- No scheduled cleanup daemon exists. The worker’s default `watch` mode only
  polls `processing` jobs (`worker.ts`, `pollProcessingJobs`).
- Cleanup is an **operator-invoked sweep**.
- The maintenance planner is deliberately conservative: `retired` is skipped
  unless the caller opts in, and the code comment states there is no product
  rule authorising its purge (`maintenance.ts:167-171`).
- The orphan scan is `READ_ONLY`, `autoDelete: false`, `autoRepair: false`
  (`orphan-scan.ts:2,67-68`); `retired_with_objects` has policy `UNKNOWN`
  (`:281-288`).

### `WORKER/SWEEP_ENTRYPOINT`

```
bun worker.ts --sweep
bun worker.ts --sweep --apply --profile <uuid> --older-than-minutes <n> [--purge-retired]
```

- `--apply` **requires** `--profile`; global purge is forbidden by code
  (`worker.ts:130`).
- `--purge-retired` is opt-in (`worker.ts:126`) and, when applied, plans a
  delete of the **original only** for a `retired` finding
  (`maintenance.ts:167-170`); the blurred derivative is not touched.
- Default (without the flag) skips retired versions with
  `retired sin regla de purga` (`maintenance.ts:171`).

## Lifecycle as written

### Replacement

`photo_set_derivative(p_version_id, p_blurred_path, p_blurred_bytes)`:

1. retires the previous `ready` version of the same profile (`state='retired'`,
   `retired_at=now()`);
2. promotes the new version from `processing` to `ready`.

### Grant invalidation on retirement

Trigger `photo_invalidate_on_version_retire`
(`PHOTO_P1_CANONICAL_CANDIDATE.sql:344`, QA copy `:502`):

```sql
if new.state = 'retired' and old.state is distinct from 'retired' then
  update public.photo_reveal_requests
     set state = 'invalidated',
         invalidated_reason = 'photo_replaced',
         decided_at = now(),
         revision = revision + 1
   where photo_version_id = new.id and state in ('pending','granted');
end if;
```

Audit trigger `photo_reveal_audit` writes an `invalidate` event with
`target_revision` = new revision.

### Old original authorization

`photo_authorize_original(p_photo_version_id, p_viewer_profile_id)`
(`V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql:822`) requires, in one predicate:

- version `state = 'ready'`;
- a request for **that version**, `state='granted'`;
- `expires_at is null or expires_at > now()`;
- no block in either direction;
- `is_eligible(viewer)` after the row is found.

A retired version fails the first predicate; the RPC raises `NOT_AUTHORIZED`.

### Old blurred presentation

`photo_operation_vm` returns `presentation.kind='blurred'` **only** when
`state='ready'`; otherwise `kind='none'`, `photoVersion=null`.
`person_card` selects the profile’s `state='ready'` row. There is no separate
"retired presentation" path.

### Grant expiry

`photo_respond_reveal` sets, on grant:

```sql
expires_at = coalesce(p_expires_at, now() + interval '7 days')
```

That 7-day value is the **only** TTL in the domain. It is enforced lazily by
`photo_authorize_original`. Nothing transitions a row to `expired`; the state
exists in the CHECK but has no code writer, and QA has never observed an
`expired` row (preflight: `revoked=8`, `invalidated=20`, `expired=0`).

### Physical cleanup

- Retired **DB rows**: never deleted by any contract.
- Retired **original object**: retained by default; deleted only under the
  explicit operator `--purge-retired` flag.
- Retired **blurred derivative**: never deleted by any contract, not even by
  `--purge-retired`.
- `failed` / stale `pending_upload` / stale `processing`: the maintenance
  planner may `mark_failed` and/or delete residuals for the authorised profile.
  This gate did not exercise those paths (no such synthetic rows).

## Contract facts that do NOT exist (and were not invented)

- No photo-version TTL or `expires_at`.
- No scheduled purge / retention worker / cron.
- No `DELETE` of `profile_photo_versions` rows on retirement.
- No deletion of the blurred derivative.
- No automatic transition of reveal requests to `expired`.
- No public/authenticated path to sign, list or read either bucket.

## Live QA baseline at recon time (read-only)

`PRECHECK_RAW.json`:

- RPCs: 53; required photo/onboarding RPCs present.
- `profile_photo_versions`: `ready=32`, `failed=3`, `retired=31`;
  all 31 `retired` rows have `retired_at`.
- `photo_reveal_requests`: `revoked=8`, `invalidated=20`; **0 `expired`**;
  0 current `granted` rows with `expires_at`.
- Buckets: `profile-original` and `profile-blurred` both `public=false`
  (10 MiB / 4 MiB limits).
- Counts: profiles 36, versions 66, requests 28, events 125, blocks 0,
  onboarding receipts 32, completions 30, notifications 23.
