# Identity Continuity

## Planned map versus implemented bridge

| Identity | Planned field / artifact | Current reality |
|---|---|---|
| Firebase UID | `firebase_uid` / `legacy_uid` in `public.user_migration_map` | DDL/design exists; no executed Firebase import |
| Supabase Auth UUID | `supabase_user_id` and `profiles.id` | Created only by normal Supabase signup or synthetic QA; no historical link proven |
| Profile | `profiles.id = auth.users.id` | Application bootstrap/trigger contracts exist; trigger not certified by preserved QA |
| Principal500 author | `author_id` plus `historical_author` | All 500 QA rows use `author_id=NULL`; snapshot-only and non-clickable |

## Principal500 and OPIN

The frozen Principal500/OPIN adapter evidence explicitly reports no authoritative Firebase UID → Supabase UUID map, `PENDING_MAPPING` sentinels in source exports, `0` mapped registered rows, `500` legacy-unowned messages, `201` distinct legacy authors, `0` fake accounts, and `0` fabricated UUIDs. The import therefore preserves historical attribution without creating accounts or claiming identities.

This is the correct current boundary: historical content can exist without account continuity. It must not be reinterpreted as a Firebase Auth migration.

## Continuity risks

Without a verified map, old Firebase credentials cannot be resolved to a Supabase UUID, and old authors cannot safely become clickable profiles. Matching by email alone, UID alone, name, or alias is explicitly unsupported by the preserved audit.
