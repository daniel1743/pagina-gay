# SELECTIVE SECRET SCAN

`SELECTIVE_SECRET_SCAN = PASS`

No secret value was printed, copied or written into this package. Only paths, categories and masked shapes are recorded.

## Sets scanned

| Set | Files | Result |
|---|---:|---|
| Commit `e50ea74` (already remote-backed at `ad960839`) | 1,648 paths | PASS |
| Staged backup `31a1bc80` (today's preserved artifacts) | 769 files | PASS |
| Local ignored secret files (excluded from every commit) | n/a | EXCLUDED, not read into Git |

## Patterns

- PEM private keys (`BEGIN ... PRIVATE KEY`)
- AWS access keys (`AKIA...`)
- GitHub PATs (`ghp_`, `github_pat_`)
- Provider tokens (`sk-ant-`, `sk-proj-`, `sk_live_`)
- Google API keys (`AIza...`)
- Slack tokens (`xox...`)
- JWT-shaped values (`eyJ...`)
- `SUPABASE_SERVICE_ROLE_KEY` assignments

## Findings in the backup set

- Private keys: **0**
- AWS keys: **0**
- GitHub PATs: **0**
- Provider/sk tokens: **0**
- Google API keys: **0**
- Slack tokens: **0**
- `SUPABASE_SERVICE_ROLE_KEY` literal values: **0**

### JWT-shaped matches (4 files) — synthetic fixtures

| File | Count | Classification |
|---|---:|---|
| `V2_PRECOMMIT_VERIFIER/verify-precommit.mjs` | 1 | synthetic HS256, only `sub`, 52 chars |
| `tests/e2e/ch01-a5/debug-realtime-supabase.mjs` | 1 | test fixture, 178 chars |
| `tests/e2e/ch01-a5/fixture-selftest.mjs` | 1 | test fixture, 178 chars |
| `v2-integration/approved/src/test/assistant-server-truth-guards.test.ts` | 2 | synthetic HS256, only `sub`, 49 chars |

Hash comparison against every JWT-shaped value in `.env`, `.env.local`, `.env.qa-temp.local` and `.env.qa.local.LEGACY_QA_DO_NOT_USE` produced **zero overlap**. The committed fixtures are not the live anon/service keys.

### High-entropy assignment review (preserved set)

14 matches were reviewed. All are code references or placeholders:

- `senderActor.access_token` (3)
- `crypto.randomUUID` (1)
- `env.SUPABASE_SERVICE_ROLE_KEY` (9)
- `not-a-real-token` placeholder (1)

## Exclusions enforced

`.env*` (except sanitized `.env.example`), Firebase Admin SDK JSON, private keys/certificates, `node_modules`, `dist`, `build`, `.next`, `coverage`, `.output`, browser profiles, raw captures, `.log` files, `.jpg/.png` binaries.
