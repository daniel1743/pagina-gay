# Migration Reality

## Classification

```text
FIREBASE_AUTH_MIGRATION = PARTIAL
FIREBASE_UID_MAPPING = DESIGN_ONLY / AUTHORITY_SELECTED / LIVE_NOT_CERTIFIED
LAZY_LOGIN_BRIDGE = ABSENT
PASSWORD_MIGRATION = PARTIAL / SYNTHETIC_QA_ONLY
VERIFIED_EMAIL_PRESERVED = NOT_IMPLEMENTED / FIELD OBSERVED BUT NOT RETAINED
```

## By identity class

| Class | Evidence | State |
|---|---|---|
| Anonymous users | Foundation export summary records 16,225; policy says 0 migrate, no UUID, no profile, no historical authorship | `NO_MIGRATION / REGISTRATION_REQUIRED` |
| Email/password users | 1,518 historical records in the 2026-10-31 artifact; synthetic `$fbscrypt$` login passed in QA; no real import | `PARTIAL / TRANSPARENT_PATH_BLOCKED` |
| Email-verified users | Preserved export summary records `0` with `emailVerified=true`; field was inspected in a temporary export, but no retained per-user export or live migrated state exists | `NOT_OBSERVED / NOT_PRESERVED` |

## Password evidence

The QA evidence proves only that a synthetic Firebase scrypt-compatible hash can be accepted by GoTrue v2.197.0 and authenticate with the original synthetic password. No real Firebase password hash was retained or imported. The four project-level hash parameters (`base64_signer_key`, `base64_salt_separator`, `rounds`, `mem_cost`) remain unavailable. No temporary-password or runtime password-reset bridge exists.

## Mapping evidence

`supabase/migrations/202608270001_identity_profiles.sql` defines a local `user_migration_map` keyed by `firebase_uid` with a unique `supabase_user_id`; the audit foundation selects it as the only future write authority. The local disposable PostgreSQL test passed `19/19`, but QA had no map table and live Production constraints were not certified. The map therefore remains a design/foundation, not an executed identity migration.

## Historical content

Principal500 QA deliberately imported all `500` messages with `author_id = NULL`, `LEGACY_UNOWNED` historical snapshots, `0` mapped registered rows, `0` fabricated UUIDs, and `0` fake accounts. This preserves attribution as a non-clickable snapshot and does not establish account continuity.
