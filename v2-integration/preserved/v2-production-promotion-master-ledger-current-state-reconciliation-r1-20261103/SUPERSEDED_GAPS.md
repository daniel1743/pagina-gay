# Superseded gaps and artifacts

The historical master listed three superseded Production artifacts. They remain historical and were not edited or executed:

| Historical artifact | Current successor | Classification | Action |
|---|---|---|---|
| `v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql` | `v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_CANONICAL_CANDIDATE.sql` | `SUPERSEDED` | Do not execute historical artifact |
| `v2-photo-production-promotion-preflight-r1-20261102/WORKER_PRODUCTION_PATCH.diff` | `v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff` | `SUPERSEDED` | Use reviewed successor only |
| `p0-canonical-backend-sql-r1/V2_P0_ART03_PHOTO_RULES_R1.sql` | Photo P1 canonical package | `SUPERSEDED` | Do not execute duplicate photo-rules artifact |

## Resolved but not promoted

RLS/grants and Realtime candidates now exist in `v2-production-rls-grants-realtime-candidate-prep-r1-20261103`. Their historical “candidate missing” gaps are resolved as packaging gaps, but both remain `READY_NOT_EXECUTED`; Realtime QA remains partial because `public.messages` is not in `supabase_realtime`.

## False-positive correction

The prior Photo client-upload RLS failure was caused by the QA harness sending `x-upsert`, which exercised an intentionally absent client UPDATE policy. The real-client insert passed. This is `FALSE_POSITIVE_HARNESS_INDUCED / CLOSED`, not a Production promotion clearance.

