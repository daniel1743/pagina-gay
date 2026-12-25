# Auth Evidence Reconciliation

## Current state

`V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` remains:

`ACCEPTED_PARTIAL / CODE_AND_RUNTIME_CLOSED / EMAIL_CONFIG_PENDING`

The preserved Auth package contains runtime QA receipts for actors, onboarding functions, eligibility and cleanup. It does not certify the Auth→Profile database trigger.

## Split contract

| Contract | Evidence | Reconciled result |
|---|---|---|
| Signup/session/runtime | `v2-integration/preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/REPORT.md` and `QA_EVIDENCE.json` | `QA_PARTIAL`; bounded runtime/code closure exists, while public signup was rate-limited for some actors and fallback was used |
| Eligibility | Same package; actor checks for eligible/ineligible cases | `QA_CERTIFIED` for bounded QA actors |
| Email confirmation | Auth closure status and report | `QA_PARTIAL / EMAIL_CONFIG_PENDING` |
| Auth→Profile trigger | No preserved trigger execution receipt | `REAL / STILL_OPEN / QA_EVIDENCE_MISSING` |

## Trigger contract source

`supabase/migrations/202608270001_identity_profiles.sql` (`9540ebafe5f6fe38825086bd59384aacf290608c53639ae7faa015136ec63ecc`) defines `public.handle_new_user_profile()`, `security definer`, `set search_path = public`, trigger `on_auth_user_created_profile AFTER INSERT ON auth.users`, and inserts into `public.profiles` the fields `id`, `username`, `email`, `display_name`, `profile_role`, `is_guest`, `community_policy_accepted_at`, and `community_policy_version`. It also creates auxiliary `profile_private_settings` and `user_preferences` rows conflict-safely.

`supabase/migrations/202608270029_security_definer_grants.sql` (`715848418c222d2c2967f4be94453a9a7a4c536fdc96e9ddb284c004aaafc463`) restricts public execute on the function.

The Auth QA report used `POST /api/profile/bootstrap`: profile creation was observed, IDs matched, count was one and cleanup left zero rows. That proves the application bootstrap path, not the database trigger path.

## Exact missing evidence

Preserved evidence is missing a synthetic Auth user creation that proves trigger execution, matching `public.profiles` linkage, no duplicate, unrelated-row preservation, and cleanup/deletion behavior. A future gate must use synthetic QA users only; this audit did not execute it.
