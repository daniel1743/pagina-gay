# VERIFIER SPEC

**Tool:** `tools/verify-schema-ledger-candidate.mjs`
**Modes:** `--candidate`, `--catalog`, `--self-test`
**Rule:** any `FAIL` is a hard stop. The tool fails closed: missing or
unparseable evidence is a failure, never a pass.

---

## 1. Static candidate checks — 29

The candidate is parsed as text after SQL comments are stripped. It is never
executed. `CATALOG_CONFIRMED: <token>` comments can declare facts that only the
catalog can know; they are read from the raw file. They do not replace the
catalog mode.

### 1.1 Target

| ID | Check | PASS |
|---|---|---|
| `TARGET-01` | Production ref declared, QA ref absent | file contains `uvggszuvxdrdbaaedqyr`, not `lbabocnkvdxjuddbaaarn` |

### 1.2 Messages — 12

| ID | Check | Expected |
|---|---|---|
| `MSG-01` | add `historical_author` | `jsonb` |
| `MSG-02` | add `legacy_source` | `text` |
| `MSG-03` | add `legacy_message_id` | `text` |
| `MSG-04` | add `import_batch` | `text` |
| `MSG-05` | add `imported_at` | `timestamptz` |
| `MSG-06` | `author_id` nullable-compatible | `alter column author_id drop not null`, or `CATALOG_CONFIRMED: author_id_nullable`; `set not null` fails |
| `MSG-07` | `username` historical-compatible | `drop not null` or `set default`, or `CATALOG_CONFIRMED: username_compatible`; any `M02_USERNAME_UNAVAILABLE` or recreated M02 trigger fails |
| `MSG-08` | legacy identity unique index | unique index on `(legacy_source, legacy_message_id)` with `where` both `is not null`, or `CATALOG_CONFIRMED: legacy_identity_index` |
| `MSG-09` | reply FK | `foreign key (reply_to_id) references messages(id)`, or `CATALOG_CONFIRMED: reply_to_id_fk` |
| `MSG-10` | same-room reply trigger | trigger on `messages` whose name matches `reply|room`, or `CATALOG_CONFIRMED: same_room_reply_trigger` |
| `MSG-11` | `is_historical` absent | no `add column ... is_historical` |
| `MSG-12` | no destructive messages statement | no `drop table`, `drop column`, `truncate`, `delete from`, `drop constraint`, `drop policy`, `set not null`, rename, or unexpected `drop index/trigger/function` |

The 9 already-present columns (`id`, `room_id`, `content`, `message_type`,
`created_at`, `author_id`, `reply_to_id`, `client_id`, `edited_at`) are not
re-added. The candidate must not drop them (`MSG-12`).

### 1.3 Scope — 4

| ID | Check | PASS |
|---|---|---|
| `SCOPE-01` | only `messages` and `import_ledger` are DDL targets | no other table, policy or trigger target |
| `SCOPE-02` | no forbidden dependency | no `opin_posts`, `opin_comments`, `profiles`, `auth.users`, `rooms` mutation, `message_reactions`, `private_messages`, `conversations` |
| `SCOPE-03` | no DML | no `insert`, `update ... set`, `delete from` anywhere |
| `SCOPE-04` | only reply/room helper functions | created functions must match `reply|room|m02` |

The candidate is **DDL only**. It creates no users, profiles, messages or
ledger rows.

### 1.4 import_ledger — 12

| ID | Check | Expected |
|---|---|---|
| `LED-01` | table created | `create table ... public.import_ledger` |
| `LED-02` | exact 11 columns, no invented columns | see table below |
| `LED-03` | types and NOT NULL | see table below; nullable only where specified |
| `LED-04` | PK | `id bigint generated ... as identity primary key` |
| `LED-05` | idempotency unique | `unique (source_system, entity_type, legacy_id)` |
| `LED-06` | hash check | `payload_hash` + `^[0-9a-f]{64}$` |
| `LED-07` | status check | `imported`, `skipped`, `quarantined`, `failed` |
| `LED-08` | defaults | `status default 'imported'`; `imported_at default now()` |
| `LED-09` | RLS | `enable row level security` |
| `LED-10` | revoke | `revoke all ... from public, anon, authenticated` |
| `LED-11` | grant | `grant ... to service_role` |
| `LED-12` | PostgREST | `notify pgrst, 'reload schema'` |

Exact ledger columns:

| COLUMN | TYPE | NULL | DEFAULT |
|---|---|---|---|
| `id` | `bigint` | NOT NULL | identity, PK |
| `source_system` | `text` | NOT NULL | — |
| `source_project` | `text` | NULL | — |
| `entity_type` | `text` | NOT NULL | — |
| `legacy_id` | `text` | NOT NULL | — |
| `target_table` | `text` | NOT NULL | — |
| `target_id` | `uuid` | NULL | — |
| `payload_hash` | `text` | NOT NULL | — |
| `import_batch` | `text` | NOT NULL | — |
| `status` | `text` | NOT NULL | `'imported'` |
| `imported_at` | `timestamptz` | NOT NULL | `now()` |

Any extra column is `invented` and fails. Any missing column fails. The
`on_conflict` target must be the exact three-column unique contract.

---

## 2. Catalog snapshot checks — 20

Input shape: `CATALOG_SNAPSHOT_CONTRACT.md`. The snapshot is produced by a
separate authorized read-only capture; this tool only reads the JSON.

| ID | Check | Expected |
|---|---|---|
| `CAT-01` | target | `uvggszuvxdrdbaaedqyr` |
| `CAT-02` | capture integrity | `capture_mode="READ_ONLY"`, parseable `captured_at` |
| `CAT-03` | 14 messages columns | all present |
| `CAT-04` | types | exact table below |
| `CAT-05` | `author_id` | `nullable: true` |
| `CAT-06` | `username` | absent, or nullable, or has a default |
| `CAT-07` | `is_historical` | absent |
| `CAT-08` | legacy unique index | unique on both columns + partial NOT NULL predicate |
| `CAT-09` | reply FK | FK on `reply_to_id` referencing `messages(id)` (references required) |
| `CAT-10` | same-room trigger | trigger name/definition matches `reply|room` |
| `CAT-11` | ledger exists | `exists: true` |
| `CAT-12` | ledger columns | exactly 11, no extras |
| `CAT-13` | ledger types/nullability/defaults | exact contract |
| `CAT-14` | ledger PK | PK `(id)`, identity |
| `CAT-15` | ledger unique | `(source_system, entity_type, legacy_id)` |
| `CAT-16` | ledger checks | hash + status constraints present |
| `CAT-17` | ledger RLS | `rls_enabled: true` |
| `CAT-18` | ledger grants | `service_role` SELECT/INSERT/UPDATE; anon/authenticated none |
| `CAT-19` | PostgREST | `postgrest_exposed: true`, `schema_cache_reloaded: true` |
| `CAT-20` | `on_conflict` | unique target exists and table is exposed |

Expected messages types:

```text
id                 uuid
room_id            text
content            text
message_type       text
created_at         timestamptz
author_id          uuid
historical_author  jsonb
legacy_source      text
legacy_message_id  text
import_batch       text
imported_at        timestamptz
reply_to_id        uuid
client_id          text
edited_at          timestamptz
```

`CAT-05` and `CAT-06` are the nullability checks the executor probe cannot make.
`CAT-19` and `CAT-20` are the PostgREST checks the static mode cannot make.

---

## 3. What the verifier deliberately cannot prove

| Question | Why | Where it is resolved |
|---|---|---|
| Do the 9 existing messages columns still exist? | static mode sees only the candidate text | `CAT-03` |
| Are the types actually correct? | static mode sees ADD types only | `CAT-04`, `CAT-13` |
| Is `author_id` really nullable? | catalog fact | `CAT-05` |
| Is `username` really compatible? | catalog fact | `CAT-06` |
| Does the reply FK/trigger already exist? | catalog fact; a marker can declare it | `CAT-09`, `CAT-10` |
| Is the table exposed by PostgREST? | runtime fact | `CAT-19` |
| Does `on_conflict` work? | requires the real unique constraint and exposure | `CAT-15`, `CAT-19`, `CAT-20` |

No write probe is ever performed. `on_conflict` compatibility is inferred from
the catalog unique constraint plus exposure, never by writing a test row.

## 4. Verdict semantics

```text
PASS  = every check in the selected mode passed
FAIL  = at least one check failed; hard stop
```

A static `PASS` is necessary, not sufficient: the catalog snapshot is required
before the executor precheck may be considered accepted. A catalog `PASS` is
still not an authorization to import.
