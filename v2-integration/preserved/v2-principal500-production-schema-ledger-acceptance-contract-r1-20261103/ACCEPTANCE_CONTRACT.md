# ACCEPTANCE CONTRACT

**Status:** prepared, **not executed**.
**Applies to:** a future verification gate, after MORADO's repair is applied and
before any import authorization. Nothing here contacts Production.

---

## 0. Two stages

| Stage | When | Nature |
|---|---|---|
| **S — structural** | after schema repair, before import | read-only catalog + executor precheck |
| **R — runtime** | after RUN1 / RUN2 | read-only verifier, 31 checks |

The import is accepted only if both stages pass. A structural pass does not
authorize a run; the dependency certificates and Owner authorization remain
separate.

## 1. Acceptance matrix

| # | Criterion | Method | Expected | Evidence |
|---|---|---|---|---|
| 1 | required messages columns exist | PostgREST column probe + `information_schema.columns` | all 14 present; `PGRST204` = 0 | probe output + catalog capture |
| 2 | types compatible | `information_schema` / `pg_catalog` type comparison | `uuid,text,text,text,timestamptz,uuid,jsonb,text,text,text,timestamptz,uuid,text,timestamptz` in contract order; no implicit-cast dependency | catalog diff |
| 3 | import_ledger exists | `to_regclass('public.import_ledger')` + probe | table present and exposed to `service_role` | catalog capture |
| 4 | keys/constraints correct | `pg_constraint`, `pg_indexes`, `pg_trigger` | PK; unique `(source_system, entity_type, legacy_id)`; hash/status checks; legacy identity unique; reply FK/trigger; nullable `author_id`; NULL-compatible `username` | catalog diff |
| 5 | executor precheck passes | `PRINCIPAL500_PRODUCTION_PRECHECK_READONLY.mjs` (read-only) | `verdict=PASS`, `zero_state_assumed=false`, classification `FIRST_AUTHORIZED_RUN` or `AUTHORIZED_IDEMPOTENCY_RERUN`, writes 0 | precheck JSON |
| 6 | Principal isolated | pre/post counts and fingerprints by room | all 500 batch rows in `principal`; 0 rows in other rooms; pre-existing principal rows unchanged | verifier 2, 3, 20, 21 |
| 7 | no OPIN writes | batch counts + totals before/after | `opin_posts` batch = 0, `opin_comments` batch = 0; totals unchanged | verifier 24, 25; precheck `OPIN_BATCH_ZERO` |
| 8 | no fake users | profile count and ID fingerprint; author map | profiles count and fingerprint unchanged; non-null `author_id` only from a certified map; map is empty for this corpus | verifier 12, 13, 22, 23 |
| 9 | RUN1 expectations valid | executor receipt + verifier | classification `FIRST_AUTHORIZED_RUN`; no prior receipt; 500 inserts; 0 batch updates; 33 replies; 500 ledger rows; 0 OPIN | receipt + verifier 1–29 |
| 10 | RUN2 idempotence valid | executor receipt + verifier | classification `AUTHORIZED_IDEMPOTENCY_RERUN`; valid RUN1 receipt; 0 inserts; 500 updates; 33 replies; ledger stays 500 (never 1,000) | receipt + verifier 1–29; `THIRD_RUN_FORBIDDEN` on any third run |
| 11 | unrelated tables unchanged | pre/post snapshots | profiles unchanged; other rooms unchanged; total messages excluding batch unchanged; OPIN totals unchanged | verifier 19–25, 30, 31 |

## 2. Structural detail

### 2.1 Messages

```text
REQUIRED_COLUMNS_PRESENT      = 14/14
ABSENT_AFTER_REPAIR           = 0
COLUMN_TYPES_MATCH_CONTRACT   = 14/14
author_id NULLABLE            = YES
username NULL_COMPATIBLE      = YES
is_historical ABSENT          = YES
messages_legacy_identity_uidx = EXISTS (exact predicate)
reply FK                       = EXISTS
same-room reply trigger        = EXISTS
```

A type mismatch is a failure even if PostgREST would implicitly cast. The
executor probes only existence; this catalog check closes that gap.

### 2.2 Ledger

```text
TABLE_EXISTS                  = YES
COLUMN_COUNT                  = 11
IDENTITY_PK                   = YES
UNIQUE(source_system, entity_type, legacy_id) = YES
PAYLOAD_HASH_CHECK            = EXISTS
STATUS_CHECK                  = EXISTS
RLS_ENABLED                   = YES
service_role INSERT/UPDATE/SELECT = YES
anon/authenticated revoked    = YES
POSTGREST_EXPOSED             = YES
```

### 2.3 Precheck

```text
SCHEMA_COLUMNS_REQUIRED       = PASS
SCHEMA_CLIENT_ID_PRESENT      = PASS
SCHEMA_EDITED_AT_PRESENT      = PASS
SCHEMA_IS_HISTORICAL_ABSENT   = PASS
MESSAGES_TABLE_READABLE       = PASS
IMPORT_LEDGER_READABLE        = PASS
PROFILES_READABLE             = PASS
OPIN_READABLE                 = PASS
OPIN_BATCH_ZERO               = PASS
PRINCIPAL500_STATE_CLASSIFICATION = FIRST_AUTHORIZED_RUN (or AUTHORIZED_IDEMPOTENCY_RERUN)
LEDGER_BATCH_CONSISTENT       = PASS
ZERO_STATE_ASSUMED            = false
writes                        = 0
```

## 3. Runtime detail

### RUN1

| Quantity | Expected |
|---|---:|
| Source / importable rows | 500 / 500 |
| Inserts | 500 |
| Batch message updates before replies | 0 |
| Reply PATCHes | 33 |
| Ledger rows after | 500 |
| OPIN rows | 0 |
| Profiles created | 0 |
| Non-null `author_id` | 0 |
| `client_id` non-null | 0 |
| `edited_at` non-null | 0 |

### RUN2

| Quantity | Expected |
|---|---:|
| Inserts | 0 |
| Full-row PATCHes | 500 |
| Reply PATCHes | 33 |
| Ledger rows after | 500 (upserted, not 1,000) |
| Deletes | 0 |
| Third run | forbidden |

### Verifier

All 31 checks `PASS`. Any `FAIL` means the import is not accepted, regardless
of the receipt.

## 4. What this contract does not authorize

```text
SQL_EXECUTED         = NO
IMPORT_EXECUTED      = NO
PRODUCTION_CONTACTED = NO
PRODUCTION_CHANGED   = NO
RUN1/RUN2            = NOT AUTHORIZED
```

Acceptance is a checklist, not an authorization. The run still requires the
certified dependency file, the Owner authorization file, the real batch id and
the operator's explicit CLI authorization.
