# MORADO HANDOFF

**Recipient:** MORADO (Production SQL owner)
**Scope:** prepare, review and (in a separate authorized window) apply the
minimum schema repair that unblocks `Principal500 Production import`.
**CIAN writes/applies no Production SQL.** This document is specification only.

---

## 1. WHAT_MUST_BE_CREATED_OR_REPAIRED

### 1.1 `public.messages` — add 5 columns

| Column | Type | Nullability |
|---|---|---|
| `historical_author` | `jsonb` | NULL allowed |
| `legacy_source` | `text` | NULL allowed |
| `legacy_message_id` | `text` | NULL allowed |
| `import_batch` | `text` | NULL allowed |
| `imported_at` | `timestamptz` | NULL allowed |

Additive only, `if not exists`. No default, no backfill, no update of existing
rows.

### 1.2 `public.messages` — 2 compatibility repairs

1. `author_id` NULL-compatible. If the catalog says `NOT NULL`, drop the NOT
   NULL. The FK to `profiles(id)` stays; NULL passes it.
2. `username` NULL-compatible. If the catalog says `NOT NULL` (OpenAPI marks it
   required), make it nullable. Keep the column so V1 keeps working.
   - If any M02 username trigger was applied, remove it or rewrite it so it
     does not query `profiles` and does not raise for `author_id IS NULL`.
   - Do **not** populate `username` with a fabricated identity; do **not**
     create profiles.
   - A neutral non-identity default is acceptable only if dropping NOT NULL is
     impossible, and must be documented and reviewed.

### 1.3 `public.messages` — integrity objects

1. Create the partial unique index:

   ```sql
   create unique index if not exists messages_legacy_identity_uidx
     on public.messages (legacy_source, legacy_message_id)
     where legacy_source is not null and legacy_message_id is not null;
   ```

2. Catalog-confirm `reply_to_id → messages(id)` FK and the same-room reply
   trigger. If absent, add them (QA-certified shape). If present, record their
   definitions in the postcheck evidence.

### 1.4 `public.import_ledger` — create the full substrate

Columns, types, PK, unique, checks, RLS and grants exactly as
`IMPORT_LEDGER_CONTRACT.md` §2/§5. The unique constraint
`(source_system, entity_type, legacy_id)` is non-negotiable: it is the
`on_conflict` target.

### 1.5 PostgREST

Reload the schema cache after all DDL (`notify pgrst, 'reload schema'` or the
project's equivalent). Confirm the executor's column probe returns no
`PGRST204` for any of the 14 required columns and that `/import_ledger` is
exposed to `service_role`.

## 2. WHAT_MUST_NOT_CHANGE

- Do not create, update or delete users, profiles, auth users or sessions.
- Do not import OPIN rows; do not touch `opin_posts` / `opin_comments`.
- Do not touch photo/media/storage, premium/reveal, privateChat, notifications
  or realtime publication.
- Do not drop, rename or backfill `username`, `user_id`, `type`, `timestamp`,
  `_unauthenticated`, `sender_uid`, `status`, `is_guest`, `media`,
  `username_snapshot`, `avatar_url_snapshot`, `city_snapshot`, `deleted_at`,
  `updated_at`, `client_id`, `edited_at`, `media_*`.
- Do not add `is_historical` to `messages`.
- Do not remove or weaken the `client_id` legacy unique index; it is simply not
  exercised by this import.
- Do not write to `messages` or `import_ledger` in this repair. The tables stay
  data-empty for this batch.
- Do not change RLS on unrelated tables.
- Do not alter the frozen executor, verifier, contract, batch pattern or
  write boundary.

## 3. PRECHECKS (read-only, before preparing the candidate)

Run against the Production catalog and attach the output to the candidate:

```text
P1  confirm target ref = uvggszuvxdrdbaaedqyr
P2  information_schema.columns for public.messages:
      types + is_nullable + column_default for all 14 required columns
P3  confirm username nullability and default
P4  confirm author_id nullability
P5  pg_constraint / pg_indexes:
      PK messages, FK room, FK author, FK reply, messages_legacy_identity_uidx
P6  pg_trigger: same-room reply trigger
P7  to_regclass('public.import_ledger') must be NULL before creation
P8  confirm service_role has SELECT on messages/profiles and on the OPIN count path
P9  confirm principal room exists
P10 confirm 0 rows in messages match the 500 expected legacy ids
      (no other-batch collision, no duplicate, no partial prior batch)
P11 confirm no dependency certificate is expired
P12 confirm the batch id matches ^principal500-prod-r1-\d{8}-\d{4}$
```

Anything that contradicts this contract stops the candidate before it is
written.

## 4. POSTCHECKS (after apply, before any import authorization)

```text
Q1  all 14 messages columns exist with the contracted types
Q2  author_id is nullable; username is nullable or has a documented neutral default
Q3  messages_legacy_identity_uidx exists with the exact predicate
Q4  reply FK and same-room trigger exist (or their existing definitions are recorded)
Q5  import_ledger exists; 11 columns; identity PK
Q6  unique (source_system, entity_type, legacy_id) exists
Q7  hash check and status check exist
Q8  RLS enabled; service_role has INSERT/UPDATE/SELECT; anon/authenticated revoked
Q9  PostgREST exposes /messages (14 columns) and /import_ledger
Q10 executor precheck (read-only) returns PASS and the expected classification
Q11 messages and import_ledger still have 0 rows for this batch
```

Q10 is `PRINCIPAL500_PRODUCTION_PRECHECK_READONLY.mjs` run by the authorized
operator; it is read-only and does not authorize a run.

## 5. ROLLBACK_EXPECTATION

The repair is additive and data-free, so rollback is structural **only before
the first import write**:

1. `drop table if exists public.import_ledger;`
2. `drop index if exists public.messages_legacy_identity_uidx;`
3. Drop the reply FK / trigger only if they were added by this repair.
4. Drop the five added columns **only if they contain no data**. If any row
   exists, do not drop; stop and escalate.
5. Restore `username` / `author_id` NOT NULL **only if** no row requires NULL
   and V1 writes remain valid. Otherwise leave nullable and record the decision.
6. Reload the PostgREST schema cache.

After RUN1, rollback is **not** a structural drop. It requires a separate
authorized batch-cleanup gate. No DELETE or truncate is authorized by this
contract.

## 6. HARD_STOPS

Stop immediately and escalate if any of these is observed:

```text
HS1  target ref is not uvggszuvxdrdbaaedqyr
HS2  any expected legacy id already exists in another batch / duplicate / partial state
HS3  username cannot be made NULL-compatible without inventing an identity
HS4  author_id still NOT NULL after the repair
HS5  import_ledger unique constraint cannot be created (existing duplicates)
HS6  the repair would require touching any table other than messages/import_ledger
HS7  the repair would require creating users, profiles, auth records or OPIN rows
HS8  any dependency certificate is missing, uncertified or expired
HS9  PostgREST still returns PGRST204 for a required column
HS10 the candidate would write data; this window authorizes DDL only
HS11 a third import run is proposed
HS12 the batch id does not match the frozen pattern
```

CIAN does not execute the candidate. MORADO owns the SQL, the review and the
apply decision in the authorized window.
