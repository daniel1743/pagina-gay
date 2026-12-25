# IMPORT LEDGER CONTRACT

**Table:** `public.import_ledger` · **Target:** Production `uvggszuvxdrdbaaedqyr`
**State:** absent from Production; no Production candidate exists.
**Derivation:** executor write path + verifier checks + the QA-certified canonical
DDL in `QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql` (lines 390–405).
Nothing is invented; every element is traced below.

---

## 1. Why it is mandatory

`PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs`:

- `preSnapshot()` calls `headCount('import_ledger')` **before RUN1** → the table
  must be readable before the first message write.
- `upsertLedger()` POSTs to
  `/import_ledger?on_conflict=source_system,entity_type,legacy_id` with
  `Prefer: resolution=merge-duplicates,return=minimal`.
- `selectLedger()` reads
  `legacy_id,payload_hash,import_batch,status,target_id` filtered by batch.
- RUN2 requires 500 ledger rows in the same batch; RUN1 expects 500. A missing
  table aborts the precheck (`IMPORT_LEDGER_READABLE`), not just the write.

## 2. Exact contract

| ELEMENT | TYPE / DEFINITION | NULL | KEY / CONSTRAINT | WRITTEN BY | CLASSIFICATION |
|---|---|---|---|---|---|
| table | `public.import_ledger` | — | — | — | **MISSING_CANDIDATE** |
| `id` | `bigint generated always as identity` | NOT NULL | **PRIMARY KEY** | DB only (never sent) | **MISSING_CANDIDATE** |
| `source_system` | `text` | NOT NULL | part of idempotency unique | `'firebase'` | **MISSING_CANDIDATE** |
| `source_project` | `text` | NULL allowed | — | `'chactivo-legacy'` | **MISSING_CANDIDATE** |
| `entity_type` | `text` | NOT NULL | part of idempotency unique | `'message'` | **MISSING_CANDIDATE** |
| `legacy_id` | `text` | NOT NULL; executor requires `^[A-Za-z0-9_-]{1,128}$` | part of idempotency unique | `messages.legacy_message_id` | **MISSING_CANDIDATE** |
| `target_table` | `text` | NOT NULL | — | `'messages'` | **MISSING_CANDIDATE** |
| `target_id` | `uuid` | NULL in canonical DDL; executor refuses to write a non-UUID | — | resolved `messages.id` | **MISSING_CANDIDATE** |
| `payload_hash` | `text` | NOT NULL; check `^[0-9a-f]{64}$` | — | `sha256(content)` lowercase hex | **PARTIALLY_COVERED** (executor pins the value; the check is canonical QA DDL) |
| `import_batch` | `text` | NOT NULL | indexed for batch reads (recommended) | batch id | **MISSING_CANDIDATE** |
| `status` | `text` | NOT NULL, default `'imported'`; check in `imported,skipped,quarantined,failed` | — | `'imported'` | **PARTIALLY_COVERED** (executor/verifier use only `imported`; value set from QA DDL) |
| `imported_at` | `timestamptz` | NOT NULL, default `now()` | — | same timestamp as `messages.imported_at` | **MISSING_CANDIDATE** |
| primary key | `id` | — | `PRIMARY KEY (id)` | — | **MISSING_CANDIDATE** |
| idempotency unique | `(source_system, entity_type, legacy_id)` | — | **UNIQUE constraint** — required by PostgREST `on_conflict` | — | **MISSING_CANDIDATE** |
| hash check | `payload_hash ~ '^[0-9a-f]{64}$'` | — | CHECK | — | **PARTIALLY_COVERED** (executor pre-validates; check is canonical) |
| RLS | enabled | — | — | — | **UNKNOWN_REQUIRES_CATALOG** (table does not exist yet; must be RLS-enabled) |
| grants | `revoke all from public, anon, authenticated`; `grant all to service_role` | — | — | — | **UNKNOWN_REQUIRES_CATALOG** (must be verified with `has_table_privilege`) |
| PostgREST exposure | schema cache reload after DDL (`notify pgrst, 'reload schema'`) | — | — | — | **UNKNOWN_REQUIRES_CATALOG** |

`ALREADY_COVERED` elements: **none**. There is no Production ledger candidate
and the table is absent.

## 3. Idempotency contract

```text
UNIQUE (source_system, entity_type, legacy_id)
ON CONFLICT source_system, entity_type, legacy_id
Prefer: resolution=merge-duplicates
```

- The unique target **must be a real unique constraint or unique index** in the
  Production catalog. A plain column set is not enough: PostgREST rejects the
  upsert otherwise.
- RUN1 writes 500 ledger rows, one per message.
- RUN2 upserts the **same 500 rows** (`import_batch`, `target_id`, `status`,
  `imported_at` are re-sent). Ledger row count stays 500 — never 1,000.
- A third run is forbidden by `validatePriorReceipt` (`THIRD_RUN_FORBIDDEN`).
- No DELETE, no truncate, no batch widening.

## 4. Identity binding

| Ledger field | Bound to |
|---|---|
| `source_system` | contract `sourceSystem = 'firebase'` |
| `source_project` | contract `sourceProject = 'chactivo-legacy'` |
| `entity_type` | contract `entityType = 'message'` |
| `legacy_id` | `messages.legacy_message_id` (frozen corpus) |
| `target_table` | contract `targetTable = 'messages'` |
| `target_id` | `messages.id` resolved after insert/select |
| `import_batch` | the single authorized `principal500-prod-r1-YYYYMMDD-HHMM` |
| `payload_hash` | `sha256(content)`, 64 lowercase hex |
| `status` | `'imported'` |
| `imported_at` | the execution timestamp written to `messages.imported_at` |

`target_id` is resolved from the post-insert select keyed by
`legacy_message_id`; it is never a fabricated UUID and never guessed.

## 5. Reference DDL (not a candidate; not applied by CIAN)

This is the already-QA-certified shape the Production contract must match.
MORADO prepares the actual candidate, adapts it to the Production catalog and
owns its review.

```sql
create table if not exists public.import_ledger (
  id             bigint generated always as identity primary key,
  source_system  text not null,
  source_project text,
  entity_type    text not null,
  legacy_id      text not null,
  target_table   text not null,
  target_id      uuid,
  payload_hash   text not null,
  import_batch   text not null,
  status         text not null default 'imported',
  imported_at    timestamptz not null default now(),
  constraint import_ledger_identity_uk
    unique (source_system, entity_type, legacy_id),
  constraint import_ledger_status_ck
    check (status in ('imported','skipped','quarantined','failed')),
  constraint import_ledger_hash_ck
    check (payload_hash ~ '^[0-9a-f]{64}$')
);
alter table public.import_ledger enable row level security;
revoke all on public.import_ledger from public, anon, authenticated;
grant all on public.import_ledger to service_role;
notify pgrst, 'reload schema';
```

Differences from QA (if the Production candidate cannot match exactly) must be
recorded and re-certified; silently widening `target_id`, dropping the unique
constraint or dropping the hash check is a hard stop.

## 6. Verifier and precheck dependency

| Check | Requires |
|---|---|
| precheck `IMPORT_LEDGER_READABLE` | table readable by `service_role` before RUN1 |
| precheck `LEDGER_BATCH_CONSISTENT` | 0 rows for first run; 500 for rerun |
| verifier 26 `LEDGER_ROWS` | 500 rows |
| verifier 27 `LEDGER_IDS_UNIQUE` | 500 distinct `legacy_id` |
| verifier 28 `LEDGER_HASHES_VALID` | 500 `^[0-9a-f]{64}$` |
| verifier 29 `LEDGER_BATCH_MATCH` | every row in the current batch |
| RUN2 classification | ledger and messages batches agree |

The verifier does **not** validate `status` values or `target_id` shape; those
are enforced by the executor before writing. This is why the table contract,
not the verifier, must pin them.
