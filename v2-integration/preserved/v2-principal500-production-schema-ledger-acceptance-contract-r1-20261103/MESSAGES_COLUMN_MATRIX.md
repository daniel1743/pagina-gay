# MESSAGES COLUMN MATRIX

**Table:** `public.messages` · **Target:** Production `uvggszuvxdrdbaaedqyr`
**Required set:** `PRODUCTION_CONTRACT.mjs` → `requiredColumns` (14)
**Probe:** `probeSchema()` reads each required column with
`GET /messages?select=<col>&limit=1`; `PGRST204` ⇒ missing. It probes
**existence only**, not type, nullability, constraints or indexes. Those are
catalog prechecks (see `ACCEPTANCE_CONTRACT.md`).

**Production baseline:** `MESSAGES_RECON.md` (2026-11-02) — 27 exposed columns,
0 rows. Columns below marked "absent" are absent from that inventory.

**Column meanings**

- `RUN1_WRITE` — value sent in the INSERT (no `id`; DB default).
- `RUN2_WRITE` — RUN2 PATCHes the **full batch row** (all 13 writable columns),
  then PATCHes `reply_to_id` for the 33 replies. It never inserts or deletes.
- `VERIFIER_DEPENDENCY` — check numbers from `PRODUCTION_VERIFIER_CHECKS.mjs`.
- `CURRENT_CANDIDATE_COVERAGE` — existing Production candidate (`M02`), not
  deployed state.

| COLUMN | REQUIRED_BY | EXPECTED_TYPE | NULLABILITY | UNIQUE | INDEX | RUN1_WRITE | RUN2_WRITE | VERIFIER_DEPENDENCY | CURRENT_CANDIDATE_COVERAGE |
|---|---|---|---|---|---|---|---|---|---|
| `id` | contract `requiredColumns`; executor select; verifier | `uuid` | NOT NULL, default `gen_random_uuid()` | **PK** | PK | DB default (not sent) | not in patch; PATCH filter `id=eq.<uuid>` | 2–5, 16–18 (identity, replies, ledger `target_id`) | **PRESENT** (artifact 002) |
| `room_id` | contract; executor `validateBatchRowForTransport` | `text` | NOT NULL; FK `rooms(id)` ON DELETE CASCADE | no | `messages_room_created_idx (room_id, created_at desc)` recommended | `'principal'` | `'principal'` + PATCH filter | 2, 3, 20, 21 | **PRESENT** |
| `content` | contract; executor | `text` | NOT NULL; check `char_length 1..2000` | no | no | frozen content | frozen content | indirect: ledger `payload_hash = sha256(content)` | **PRESENT** |
| `message_type` | contract; executor (`text` only) | `text` | NOT NULL, default `'text'`; check in `text,image,system` | no | no | `'text'` | `'text'` | — | **PRESENT** |
| `created_at` | contract; executor; verifier | `timestamptz` | NOT NULL, default `now()` | no | `(room_id, created_at desc)` | frozen timestamp | frozen timestamp | 8, 9 | **PRESENT** |
| `author_id` | contract; executor; verifier | `uuid`; FK `profiles(id)` | **MUST BE NULLABLE** (500/500 rows null) | no | `messages_author_created_idx` recommended | `null` | `null` | 12, 13 | **COLUMN PRESENT · NULLABILITY UNKNOWN_REQUIRES_CATALOG** — artifact 002 says `not null`; OpenAPI required list omits it. MUST be NULL-compatible. |
| `historical_author` | contract; executor; verifier | `jsonb` (object) | NULL allowed; **non-null on every imported row** | no | no | frozen snapshot, `identity_status='LEGACY_UNOWNED'` | same snapshot | 10, 11 | **ABSENT · M02 PARTIALLY_COVERED** (adds `jsonb`) |
| `legacy_source` | contract; executor; verifier | `text` | NULL allowed; `'firebase'` on every row | composite with `legacy_message_id` | partial unique below | `'firebase'` | `'firebase'` | 6 | **ABSENT · M02 PARTIALLY_COVERED** (adds `text`) |
| `legacy_message_id` | contract; executor; verifier; idempotency | `text` | NULL allowed; non-null on every row; pattern `^[A-Za-z0-9_-]{1,128}$` | `(legacy_source, legacy_message_id)` **partial UNIQUE** | `messages_legacy_identity_uidx` | frozen legacy id | frozen legacy id | 4, 5 | **MISSING_CANDIDATE** |
| `import_batch` | contract; executor; verifier; precheck | `text` | NULL allowed; batch id on every row and every ledger row | no | `(import_batch)` recommended | batch id | batch id | batch select; precheck `LEDGER_BATCH_CONSISTENT` | **MISSING_CANDIDATE** |
| `imported_at` | contract; executor; verifier | `timestamptz` | NULL allowed; set on every row | no | no | execution UTC timestamp | same timestamp | 7 | **MISSING_CANDIDATE** |
| `reply_to_id` | contract; executor (post-insert); verifier | `uuid`; FK `messages(id)` | NULL allowed; 33 non-null after replies | no | `messages_reply_to_idx` recommended | `null` | 33 reply PATCHes set target UUID; other 467 stay `null` | 16, 17, 18 | **COLUMN PRESENT · FK/trigger UNKNOWN_REQUIRES_CATALOG** |
| `client_id` | contract; executor (sends `null`); verifier | `text` | NULL allowed; check `null or char_length 8..160` | partial unique `(room_id, author_id, client_id)` — **not exercised** | existing legacy index; leave untouched | `null` (or certified plan value) | `null` | 14 | **PRESENT** |
| `edited_at` | contract; verifier | `timestamptz` | NULL allowed; must stay null | no | no | `null` | `null` | 15 | **PRESENT** |

## Compatibility rows (not in `requiredColumns`, but required for the insert to succeed)

| COLUMN | REQUIRED_BY | EXPECTED_TYPE | NULLABILITY | UNIQUE | INDEX | RUN1_WRITE | RUN2_WRITE | VERIFIER_DEPENDENCY | CURRENT_CANDIDATE_COVERAGE |
|---|---|---|---|---|---|---|---|---|---|
| `username` | **Production legacy schema** (OpenAPI marks it required); not written by the executor | `text` | MUST accept NULL (or a non-identity server default) for historical rows | no | no | not sent | not sent | — | **LEGACY_WRITE_BLOCKER**: M02 trigger exists but **incompatible** — raises `M02_USERNAME_UNAVAILABLE` when `author_id` has no profile (all 500 rows). Repair required. |
| `is_historical` | **forbidden** for `messages` (`contract.forbiddenColumns`) | — | — | — | — | not sent | not sent | must be absent (`SCHEMA_IS_HISTORICAL_ABSENT`) | **ABSENT = correct. Do NOT add.** |

## Columns that must NOT be touched

`user_id`, `type`, `timestamp`, `_unauthenticated`, `sender_uid`, `status`,
`is_guest`, `media`, `username_snapshot`, `avatar_url_snapshot`,
`city_snapshot`, `media_path`, `media_bucket`, `media_mime`, `media_size`,
`deleted_at`, `updated_at`. They are neither written nor read by the import
contract. Renaming, dropping or backfilling them is outside the boundary.

## Required constraints/indexes (beyond column existence)

| OBJECT | DEFINITION | REQUIRED_FOR_IMPORT | CURRENT CANDIDATE |
|---|---|---|---|
| PK | `messages.id` | YES (exists) | artifact 002 |
| FK room | `room_id → rooms(id) on delete cascade` | YES; `principal` room must exist | artifact 002; room presence is precheck |
| FK author | `author_id → profiles(id)` | YES; null passes | artifact 002 |
| FK reply | `reply_to_id → messages(id)` | **YES** for the 33 reply edges | **UNKNOWN_REQUIRES_CATALOG** |
| same-room reply trigger | reject reply whose target is in another room | **YES** (server-side parity with QA) | **UNKNOWN_REQUIRES_CATALOG** |
| legacy identity unique | `unique index on (legacy_source, legacy_message_id) where both not null` | **YES** — RUN2 classification and duplicate safety | **MISSING_CANDIDATE** |
| content check | `char_length(content) between 1 and 2000` | YES (already declared) | artifact 002 |
| media consistency check | non-image ⇒ media columns null | YES (text import passes) | artifact 002 |
| `client_id` check + partial unique | length 8..160; unique `(room_id, author_id, client_id)` | NO — all imported `client_id` are null | present in Production; leave as is |

## Coverage summary

```text
REQUIRED CONTRACT COLUMNS          = 14
PRESENT IN PRODUCTION (inventory)  = 9   (id, room_id, content, message_type,
                                          created_at, author_id, reply_to_id,
                                          client_id, edited_at)
ABSENT IN PRODUCTION               = 5   (historical_author, legacy_source,
                                          legacy_message_id, import_batch,
                                          imported_at)
M02 COVERS ABSENT COLUMNS          = 2/5 (historical_author, legacy_source)
M02 STARTS FROM A STALE CONTRACT   = YES (explicitly excludes the other three)
COMPATIBILITY REPAIRS REQUIRED     = 2   (author_id nullable, username NULL-compatible)
CANDIDATE FOR 5/5 COLUMNS          = NO
```

`SCHEMA_COLUMNS_REQUIRED` in the precheck will FAIL until all 14 exist. It
cannot detect the nullability, `username`, index or FK gaps — those are
explicit catalog prechecks in `ACCEPTANCE_CONTRACT.md`.
