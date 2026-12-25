# V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1

**Owner:** CIAN / AGENTE 1
**Date:** 2026-11-03
**Mode:** STRICT QA READ ONLY / CANONICAL V2 RUNTIME
**QA target:** `lbabocnkvdxjuddbaarn`
**Production:** `uvggszuvxdrdbaaedqyr` — HARD REJECTED, never contacted

## 1. Source of truth

```text
Canonical runtime: v2-integration/approved/src/v2/rooms-ports.ts
Transport:         v2-integration/approved/src/v2/supabase-rest.ts
Composition:       v2-integration/approved/src/v2/runtime.tsx
```

`src/services/supabaseChatService.js` (repository root) is **legacy /
non-runtime for V2** and was not used to certify V2.

## 2. Final verdict

```text
PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFIED
```

The real `attachRoomsPorts` implementation, using the real
`createSupabaseRest` transport, traversed the live QA Principal room:

```text
QA_ROWS_REACHABLE = 500
QA_ROWS_UNIQUE    = 500
QA_DUPLICATES     = 0
QA_MISSING        = 0
QA_REPLY_ROWS     = 33
QA_REPLIES_RENDERABLE = 33/33
HISTORICAL_AUTHORS_SAFE = YES
FAKE_USERS_CREATED = NO
BASE_MESSAGES_PRESERVED_WITHOUT_REACTIONS = YES
```

## 3. Read-only credential disclosure (required reading)

The gate prohibits Auth writes. No QA user bearer token with a UUID `sub`
exists in preserved evidence (the stored tokens expired on 2026-10-28/29 and
the refresh values are redacted), and obtaining one would require
`POST /auth/v1/token` or user creation — an Auth write.

Therefore the QA HTTP requests authenticated as QA `service_role`, injected at
the `fetch` layer **after** `createSupabaseRest` built the real request
envelope. The injection is guarded:

- `GET` / `HEAD` under `/rest/v1/` only.
- `POST` only for the non-mutating RPCs `is_eligible` and `person_card`.
- Any other method, path or RPC is rejected **before** the network call.
- No Auth endpoint, no Storage, no SQL, no user/profile/table creation.

The viewer supplied to `rooms-ports.uidOf` is an **existing eligible QA
profile**, discovered read-only (`profiles` id list + `is_eligible`; 2 checks,
hash `ca3ed7ced1c5efd4`). Its JWT-shaped claim string is never sent: the fetch
injection replaces `Authorization` with the read-only service credential. No
session was created and no token was issued.

Scope consequence: this certifies **consumption/rendering of live QA data**,
not user-scoped RLS visibility. The Principal room is public and every one of
the 500 rows is an historical-author row, so no `person_card` authorization
path is involved. See `CANONICAL_RUNTIME_PROOF.md` §4.

## 4. Package contents

| File | Content |
|---|---|
| `README.md` | This document |
| `CANONICAL_RUNTIME_PROOF.md` | Real-runtime binding, transport guard, viewer discovery |
| `QA_TRAVERSAL_RESULTS.md` | 500/500 pagination evidence |
| `REPLY_RESULTS.md` | 33/33 reply rendering evidence |
| `HISTORICAL_AUTHOR_RESULTS.md` | 500 historical authors, zero fake users |
| `REACTIONS_FAILSOFT_RESULTS.md` | No runtime `message_reactions` dependency |
| `NAV_RESULTS.md` | Salas-only nav, no badges, fail-closed deep routes |
| `REGRESSION_RESULTS.md` | Typecheck and canonical V2 suites |
| `STATUS.json` | Machine-readable status and required output |
| `SHA256SUMS.txt` | Package integrity manifest |
| `QA_PREFLIGHT_RAW.json` | Read-only counters/schema preflight |
| `ELIGIBLE_VIEWER_DISCOVERY_RAW.json` | Read-only eligible viewer discovery |
| `QA_RUNTIME_TRAVERSAL_RAW.json` | Raw runtime traversal result |
| `NAV_AND_REACTIONS_SOURCE_AUDIT_RAW.txt` | Source audit |
| `SOURCE_HASHES_BEFORE.txt` / `SOURCE_HASHES_AFTER.txt` | Stable source hashes |
| `TYPECHECK_RAW.txt` | Typecheck output |
| `TARGETED_SUITE_RAW.txt` | 41/41 targeted tests |
| `FULL_SUITE_RERUN_RAW.txt` | Default-parallel run (3 timeout flakes) |
| `FULL_SUITE_STABILIZED_RAW.txt` | 78/78 files, 1073/1073 tests |
| `ISOLATED_TIMEOUT_RERUN_RAW.txt` | Flaked files pass in isolation |
| `tools/` | Reproducible read-only harnesses |

## 5. Safety ledger

```text
SOURCE_CHANGED           = NO
TEST_FILES_MODIFIED      = 0
QA_CHANGED               = NO   (profiles 36 -> 36; messages 500 -> 500)
PRODUCTION_CONTACTED     = NO
PRODUCTION_CHANGED       = NO
AUTH_WRITES              = 0
USER_CREATIONS           = 0
PROFILE_CREATIONS        = 0
TABLE_CREATIONS          = 0
MESSAGE_WRITES           = 0
STORAGE_WRITES           = 0
SQL_EXECUTED             = NO
DEPLOY / PUSH            = NO
PII OR MESSAGE CONTENT IN EVIDENCE = NO
```

## 6. Interrupted gate

`V2_PRINCIPAL500_PRODUCTION_SCHEMA_LEDGER_ACCEPTANCE_CONTRACT_R1` remains
unstarted/unwritten (checkpointed in the previous certification package). It is
resumable after this package.
