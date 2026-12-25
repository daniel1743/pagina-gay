# V2_PHOTO_RETIREMENT_EXPIRY_CLEANUP_QA_CERTIFICATION_R1

- **Gate:** `V2_PHOTO_RETIREMENT_EXPIRY_CLEANUP_QA_CERTIFICATION_R1`
- **Agent:** SCOTTX / AGENTE 3
- **Date:** 2026-11-03
- **QA target:** `lbabocnkvdxjuddbaarn` (exact URL `https://lbabocnkvdxjuddbaarn.supabase.co`)
- **Production:** `uvggszuvxdrdbaaedqyr` — **NEVER contacted, never changed**
- **Verdict:** `PHOTO_RETIREMENT_EXPIRY_CLEANUP_QA_CERTIFIED`

## Objective

Certify **only** what happens to a photo version when it stops being the active
photo:

1. replacement by a new version;
2. the previous version being retired;
3. the previous grants being invalidated;
4. the previous original no longer being authorizable;
5. the previous blurred derivative no longer being presented;
6. cleanup/expiry behaviour **exactly as the canonical contract defines it** —
   no invented TTL, no invented purge, no assumed physical deletion.

Reveal product design is out of scope. Reveal remains `V2.1 / DEFERRED`.

## What was executed

Synthetic actors, through the **real** code paths, against QA only:

- `OWNER_A = 8e18f79e-b2d7-460d-ac83-bdbc5c514228`
- `VIEWER_B = ca216473-e826-4187-a8f5-8fe611bed93b`
- deterministic JPEG fixture `synthetic_input.jpg`
  (`sha256 c272c01b17a2bca1582a3d8b2a7e05a58323c20c189476f6bf7644b0f92c58b6`, 960×720, 458 386 bytes)

Pipeline (real, not mocked):

- `photo_begin_upload` → authenticated client upload **without `x-upsert`**
  (the certified client-upload path) → `photo_activate` →
  **one** `processPhotoJob` run per version (no queue draining);
- `photo_request_reveal` / `photo_respond_reveal` / `photo_authorize_original`;
- `person_card` and `photo_get_operation` (presentation data plane);
- the real server handler `approved/src/server/photo/handler.ts`
  (`/api/photo/blur`, `/api/photo/original`), invoked locally with a counting
  `fetch` wrapper — nothing was deployed;
- the real worker `approved/tools/photo-worker/worker.ts` in `--sweep` mode
  (read-only report), then `--sweep --apply --profile <A>` with and without
  `--purge-retired`.

The sweep was always **profile-scoped to OWNER_A**; a global purge was never
run and the processing queue was never drained.

## Verdict summary

| Case | Result |
|---|---|
| 1. Replacement state | **PASS** — V2 `ready`, V1 `retired`, exactly one active, `retired_at` set |
| 2. Old original access | **PASS** — DENIED (RPC + real handler + direct Storage); no new signature; pre-issued URL bounded by its own 30 s TTL |
| 3. Old blurred presentation | **PASS** — `person_card` and operation VM present V2; handler serves V2, 404 for V1 |
| 4. Replacement grants | **PASS** — V1 grant `invalidated` / `photo_replaced`; V2 does **not** inherit |
| 5. Expiry contract | **PASS** — no photo-version expiry exists (`NO_CERTIFIED_EXPIRY_CONTRACT`); grant TTL is real: 604 800 s, lazy |
| 6. Cleanup / sweep | **PASS** — default sweep deletes nothing; `--purge-retired` deletes only the retired **original** (opt-in, operator-only) |
| 7. Idempotency | **PASS** — re-run: 0 actions, no duplicate events, no resurrection, states intact |
| 8. Unrelated data | **PASS** — every non-synthetic table hash and storage listing identical |
| Cleanup | **PASS** — 0 synthetic DB rows, 0 synthetic objects, 0 synthetic auth users |

41/41 assertions passed. `UNRELATED_DATA_CHANGED = NO`. `CLEANUP = PASS`.

## Package contents

| File | Purpose |
|---|---|
| `README.md` | this file |
| `LIFECYCLE_CONTRACT_RECON.md` | Phase 1: what the canonical contract actually says |
| `VERSION_STATE_MATRIX.md` | states, presentation, authorization, cleanup per state |
| `REPLACEMENT_RESULTS.md` | Case 1 |
| `OLD_ACCESS_INVALIDATION.md` | Case 2 |
| `OLD_BLURRED_PRESENTATION.md` | Case 3 |
| `GRANT_INHERITANCE_AUDIT.md` | Case 4 |
| `EXPIRY_CONTRACT.md` | Case 5 |
| `CLEANUP_SWEEP_RESULTS.md` | Case 6 |
| `IDEMPOTENCY_RESULTS.md` | Case 7 |
| `UNRELATED_DATA_AUDIT.md` | Case 8 |
| `CLEANUP_PROOF.md` | synthetic-fixture teardown proof |
| `STATUS.json` | machine-readable status |
| `SHA256SUMS.txt` | hashes of this package |
| `RETIREMENT_RUN.json` | full evidence (41 checks, every call) |
| `PRECHECK_RAW.json` | read-only preflight (RPC surface, columns, live counts) |
| `RUN_CONSOLE.log` | console transcript |
| `qa_retirement_lifecycle.ts` | executable gate |
| `qa_preflight_readonly.mjs` | read-only preflight |
| `photo_job_runner.ts` | single-job processor (never drains the queue) |
| `synthetic_input.jpg` | deterministic fixture |

## Reproduction

From this directory, with a QA environment file at
`v2-integration/.env.qa-temp.local` (exact QA URL + QA service role; the
harness aborts before any write otherwise):

```bash
bun qa_preflight_readonly.mjs          # read-only
bun qa_retirement_lifecycle.ts         # executable gate (QA only)
```

Guards hard-abort unless the URL is exactly
`https://lbabocnkvdxjuddbaarn.supabase.co`, the service JWT has
`ref=lbabocnkvdxjuddbaarn` and `role=service_role`, and the anon JWT has the QA
ref. Production refs abort before any network write.

## Named limitations (see the dedicated files)

1. **No photo-version expiry exists.** There is no expiry column, TTL, purge
   RPC or scheduled cleanup daemon. `retired` is terminal until an operator
   acts. This gate certifies that absence; it does not invent one.
2. **Retired objects are retained by default.** The only physical deletion is
   the explicit operator flag `--purge-retired`, which deletes the retired
   **original** and **retains the blurred derivative**. The DB row remains
   `retired`, and after the purge its `original_path` points at a missing
   object (reported by the orphan scan, never auto-repaired).
3. **Storage deletion visibility lags.** After a successful object DELETE, a
   direct service-role GET kept returning the old bytes for ~37 s before
   turning 400. DB retirement is immediate; storage deletion is asynchronous.
   User-facing paths cannot obtain new bytes after retirement; only a signed
   URL issued **before** retirement can still serve, bounded by its 30 s TTL.
4. **Grant expiry is lazy.** `expires_at` is enforced at authorization time;
   no worker flips a row to `expired`. A row whose grant expired still reads
   `granted` in the table, and the declared `expired` state is unused in QA
   (0 rows ever observed).
5. The `photo_set_derivative` step is executed by the real processor; the
   public RPC surface cannot reach it directly (service_role only).

## Safety statement

- QA synthetic fixtures only. No real user, photo, grant, block or object was
  created, modified or deleted.
- `PRODUCTION_CONTACTED = NO`, `PRODUCTION_CHANGED = NO`.
- `DEPLOY = NO`, `PUSH = NO`.
- Nothing outside the photo lifecycle was touched (Principal, Principal500,
  Realtime, OPIN, Norms, Anti Gravity frontend, MORADO realtime gate, CODEX
  audit, CIAN verifier, worker host, systemd, legal).
