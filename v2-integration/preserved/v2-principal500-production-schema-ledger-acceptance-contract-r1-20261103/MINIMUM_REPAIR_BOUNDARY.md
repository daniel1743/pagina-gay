# MINIMUM REPAIR BOUNDARY

**Rule:** only what the frozen executor, verifier and precheck actually touch.
Every entry below is traced to one of those artifacts. Items from other domains
are excluded unless a direct, demonstrated dependency exists.

---

## A. MUST_EXIST_BEFORE_IMPORT

### A.1 `public.messages` columns (5 absent)

| # | Item | Contract |
|---|---|---|
| M1 | `historical_author` | `jsonb`, nullable, required on each imported row; frozen snapshot with `identity_status='LEGACY_UNOWNED'` |
| M2 | `legacy_source` | `text`, nullable; `'firebase'` on each row |
| M3 | `legacy_message_id` | `text`, nullable; frozen legacy id, pattern `^[A-Za-z0-9_-]{1,128}$` |
| M4 | `import_batch` | `text`, nullable; the single authorized batch id |
| M5 | `imported_at` | `timestamptz`, nullable; execution timestamp |

Derived from `PRODUCTION_CONTRACT.requiredColumns` (14) minus the 9 already
present, and from the INSERT row built in `PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs`.
The probe is existence-only, so types are a catalog precheck.

### A.2 `public.messages` compatibility repairs (2)

| # | Item | Why it blocks |
|---|---|---|
| M6 | `author_id` must be NULL-compatible (drop NOT NULL if present) | Dry run: `authors_null=500`, `authors_mapped=0`. Artifact `202608270002` declares `author_id uuid not null`. A single NOT NULL row rejects all 500 inserts. |
| M7 | `username` must be NULL-compatible; the M02 username trigger must be removed or rewritten so it does not look up `profiles` / raise `M02_USERNAME_UNAVAILABLE` for historical rows | Production OpenAPI marks `username` required. The executor never sends it. M02 raises whenever `author_id` has no profile — all 500 rows. The repair must **not** create profiles and must **not** invent an identity label. Preferred: `alter column username drop not null`, keep the column for V1. |

### A.3 `public.messages` integrity objects (2 + 1 catalog-confirmed)

| # | Item | Status |
|---|---|---|
| M8 | `messages_legacy_identity_uidx` — partial UNIQUE `(legacy_source, legacy_message_id) where both not null` | **MISSING_CANDIDATE**. Required by `classifyRemoteState` (duplicate/other-batch detection) and RUN2 idempotency. The executor probe will not detect its absence. |
| M9 | `reply_to_id → messages(id)` FK | **UNKNOWN_REQUIRES_CATALOG**. Column is present; FK not read in the 2026-11-02 recon. Required for the 33 reply edges. |
| M10 | same-room reply trigger (reject a reply whose target is in another room) | **UNKNOWN_REQUIRES_CATALOG**. Server-side parity with the QA-certified schema; the verifier checks the outcome (checks 16–18), not the trigger. |

### A.4 `public.import_ledger` (entire substrate)

| # | Item |
|---|---|
| L1 | Table with 11 columns, identity PK, exact types/nullability per `IMPORT_LEDGER_CONTRACT.md` |
| L2 | `UNIQUE (source_system, entity_type, legacy_id)` — required by the `on_conflict` upsert |
| L3 | `payload_hash` 64-hex check and `status` value check (canonical QA DDL parity) |
| L4 | RLS enabled; `revoke all` from `public, anon, authenticated`; `grant all` to `service_role` |
| L5 | PostgREST schema-cache reload after DDL |

### A.5 Operational preconditions (no DDL)

| # | Item |
|---|---|
| O1 | Production catalog capture (`PRODUCTION_CATALOG_CAPTURED`) and the five dependency certificates certified |
| O2 | `principal` room exists and is operational (`PRINCIPAL_PRODUCTION_OPERATIONAL_CERTIFIED`) |
| O3 | `service_role` can read `messages`, `import_ledger`, `profiles` and OPIN counts for the precheck/verifier |
| O4 | No expected legacy id is bound to another batch / duplicate / partial prior batch |
| O5 | The batch id is generated only in the future authorized window and matches `^principal500-prod-r1-\d{8}-\d{4}$` |

---

## B. NOT_NEEDED_FOR_IMPORT

These must **not** be changed as part of this repair.

| Item | Reason |
|---|---|
| `client_id` check and partial unique `(room_id, author_id, client_id)` | Every imported row sends `client_id=null`; the verifier requires 0 non-null. The index is not exercised. Leave Production's legacy index untouched. |
| media columns and media-consistency check | All 500 rows are `message_type='text'` with no media. The check passes as-is. Do not alter. |
| `deleted_at`, `updated_at`, `status`, `is_guest`, `user_id`, `type`, `timestamp`, `_unauthenticated`, `sender_uid`, `media` | Not read or written by the import. Leave untouched. |
| legacy snapshot columns (`username_snapshot`, `avatar_url_snapshot`, `city_snapshot`) | Not used by the contract. Do not drop, rename or backfill. |
| content length check, `message_type` default/check, room/author FKs | Already declared and compatible. Do not recreate. |
| `(room_id, created_at desc)` and `(author_id, created_at desc)` indexes | Performance only; not a write gate. |
| `messages_reply_to_idx` | Performance only; not a write gate. |
| end-user read RLS policies for `messages` | The import uses `service_role`; read visibility for the V2 app is a separate concern. |
| author map / author mapping | `AUTHOR_MAP_TEMPLATE.map` is empty and uncertified. The contract imports 500 historical rows with `author_id=null`. No mapping is required or authorized. |
| `is_historical` on `messages` | Forbidden by `contract.forbiddenColumns`; the verifier does not use it. Do not add. |
| V1 write-path behavior other than `username` NULL compatibility | Out of the import boundary. |

---

## C. V2_1_OR_POSTLAUNCH

Explicitly **not** part of the Principal500 import repair. Each needs its own
gate and none may be bundled into the MORADO candidate.

| Domain | Excluded item |
|---|---|
| OPIN | `opin_posts` / `opin_comments` import, columns, indexes, counters |
| Photo | media promotion, storage buckets, media columns beyond the existing null checks |
| Auth | onboarding, eligibility, user/profile creation, sessions |
| Realtime | publication, replication slots, websocket delivery (already certified separately for QA; not reopened) |
| Premium / Reveal | entitlement columns and RPCs |
| privateChat | conversations, members, requests, badges |
| Notifications | tables, triggers, delivery |
| Reactions | `message_reactions` (must remain absent/not depended on) |
| Performance | additional indexes, partitioning, archival |

No item in C has a demonstrated direct dependency in the executor, verifier or
precheck. None is authorized by this contract.

---

## D. Boundary summary

```text
MUST_EXIST_BEFORE_IMPORT  = messages (5 columns + 2 compat + 3 integrity objects)
                            + import_ledger (table + keys + checks + grants)
                            + operational preconditions
NOT_NEEDED_FOR_IMPORT     = legacy/read/media/index/RLS items listed in B
V2_1_OR_POSTLAUNCH        = all other domains listed in C
MIXED_SCOPE_ITEMS         = 0
UNTRACED_ITEMS            = 0
```
