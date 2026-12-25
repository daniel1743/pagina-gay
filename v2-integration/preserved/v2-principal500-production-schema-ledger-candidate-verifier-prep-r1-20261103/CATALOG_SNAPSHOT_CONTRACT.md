# CATALOG SNAPSHOT CONTRACT

**Consumer:** `tools/verify-schema-ledger-candidate.mjs --catalog`
**Producer:** a separate authorized read-only capture gate (not this one).
**This gate contacts nothing.** The snapshot is a future input.

---

## 1. Rules

- Capture is strictly read-only: `information_schema`, `pg_catalog`, PostgREST
  OpenAPI/`GET`. No writes, no write probes, no `on_conflict` test insert.
- `capture_mode` must be exactly `READ_ONLY`.
- `target_ref` must be `uvggszuvxdrdbaaedqyr`.
- `captured_at` must be a parseable ISO timestamp.
- Do not include credentials, tokens, message content or personal data.
- The snapshot must describe the **actual** catalog, not the candidate text.

## 2. Shape

```json
{
  "target_ref": "uvggszuvxdrdbaaedqyr",
  "capture_mode": "READ_ONLY",
  "captured_at": "2026-11-03T00:00:00Z",
  "messages": {
    "columns": {
      "id": { "type": "uuid", "nullable": false, "default": "gen_random_uuid()" },
      "room_id": { "type": "text", "nullable": false },
      "content": { "type": "text", "nullable": false },
      "message_type": { "type": "text", "nullable": false },
      "created_at": { "type": "timestamptz", "nullable": false },
      "author_id": { "type": "uuid", "nullable": true },
      "historical_author": { "type": "jsonb", "nullable": true },
      "legacy_source": { "type": "text", "nullable": true },
      "legacy_message_id": { "type": "text", "nullable": true },
      "import_batch": { "type": "text", "nullable": true },
      "imported_at": { "type": "timestamptz", "nullable": true },
      "reply_to_id": { "type": "uuid", "nullable": true },
      "client_id": { "type": "text", "nullable": true },
      "edited_at": { "type": "timestamptz", "nullable": true },
      "username": { "type": "text", "nullable": true }
    },
    "indexes": [
      {
        "name": "messages_legacy_identity_uidx",
        "unique": true,
        "columns": ["legacy_source", "legacy_message_id"],
        "predicate": "legacy_source IS NOT NULL AND legacy_message_id IS NOT NULL"
      }
    ],
    "constraints": [
      {
        "name": "messages_reply_to_id_fkey",
        "type": "FOREIGN KEY",
        "columns": ["reply_to_id"],
        "references": { "table": "messages", "columns": ["id"] }
      }
    ],
    "triggers": [
      {
        "name": "r1_messages_reply_same_room",
        "table": "messages",
        "definition": "rejects a reply whose target room differs from the row room"
      }
    ]
  },
  "ledger": {
    "exists": true,
    "columns": {
      "id": { "type": "bigint", "nullable": false, "identity": true },
      "source_system": { "type": "text", "nullable": false },
      "source_project": { "type": "text", "nullable": true },
      "entity_type": { "type": "text", "nullable": false },
      "legacy_id": { "type": "text", "nullable": false },
      "target_table": { "type": "text", "nullable": false },
      "target_id": { "type": "uuid", "nullable": true },
      "payload_hash": { "type": "text", "nullable": false },
      "import_batch": { "type": "text", "nullable": false },
      "status": { "type": "text", "nullable": false, "default": "'imported'" },
      "imported_at": { "type": "timestamptz", "nullable": false, "default": "now()" }
    },
    "constraints": [
      { "name": "import_ledger_pkey", "type": "PRIMARY KEY", "columns": ["id"] },
      { "name": "import_ledger_identity_uk", "type": "UNIQUE", "columns": ["source_system", "entity_type", "legacy_id"] },
      { "name": "import_ledger_hash_ck", "type": "CHECK", "definition": "payload_hash ~ '^[0-9a-f]{64}$'" },
      { "name": "import_ledger_status_ck", "type": "CHECK", "definition": "status in ('imported','skipped','quarantined','failed')" }
    ],
    "rls_enabled": true,
    "grants": {
      "service_role": ["SELECT", "INSERT", "UPDATE"],
      "anon": [],
      "authenticated": []
    },
    "postgrest_exposed": true,
    "schema_cache_reloaded": true
  }
}
```

## 3. Field semantics

| Field | Meaning | Verification |
|---|---|---|
| `messages.columns` | object keyed by column name | names are lowercased; `type` normalized (`timestamp with time zone` → `timestamptz`) |
| `nullable` | `true` if the catalog allows NULL | omit ⇒ treated as `true`; be explicit |
| `default` | catalog default expression as text | checked for `status` and `imported_at` |
| `identity` | `true` if identity/serial | required for `ledger.id` |
| `indexes` | unique/partial indexes on messages | the legacy identity index must carry `unique: true` and a predicate naming both columns with `IS NOT NULL` |
| `constraints` | PK/UNIQUE/CHECK/FK | check constraints must include their `definition` |
| `triggers` | triggers on messages | name/definition must mention `reply` or `room` |
| `ledger.exists` | `to_regclass` is not null | `true` |
| `ledger.grants` | effective privileges | `service_role` must have SELECT/INSERT/UPDATE; anon/authenticated must be empty |
| `postgrest_exposed` | table is in the PostgREST OpenAPI/read surface | `true` |
| `schema_cache_reloaded` | cache reload was confirmed after DDL | `true` |

## 4. Capture guidance (future, read-only)

- Columns/types/nullability: `information_schema.columns` or `pg_attribute`.
- PK/unique/check/FK: `pg_constraint` (include `pg_get_constraintdef`).
- Indexes: `pg_indexes` / `pg_index` with the predicate.
- Triggers: `pg_trigger` + `pg_get_triggerdef`.
- RLS: `pg_class.relrowsecurity`.
- Grants: `information_schema.role_table_grants` or `has_table_privilege`.
- Exposure: PostgREST OpenAPI root (`GET /rest/v1/`) — **read-only**.
- No `INSERT`, `UPDATE`, `DELETE`, DDL, RPC or write probe.

## 5. Failure behavior

Missing fields, wrong types, extra ledger columns, a non-unique or
predicate-less legacy index, non-nullable `author_id`, a NOT NULL `username`
without default, missing ledger, missing grants, or missing exposure all fail
closed. There is no "assume correct" path.
