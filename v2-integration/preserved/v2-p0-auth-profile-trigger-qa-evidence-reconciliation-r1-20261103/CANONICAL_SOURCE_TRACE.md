# Canonical source trace

## Migration and candidate

1. `supabase/migrations/202608270001_identity_profiles.sql` (`6765` bytes, SHA-256 `9540ebafe5f6fe38825086bd59384aacf290608c53639ae7faa015136ec63ecc`) defines the tables, `public.handle_new_user_profile()`, and `on_auth_user_created_profile`. The file itself says it was prepared locally and not executed by that task.
2. `supabase/migrations/202608270029_security_definer_grants.sql` (`8292` bytes, SHA-256 `715848418c222d2c2967f4be94453a9a7a4c536fdc96e9ddb284c004aaafc463`) revokes public execution on the security-definer function.
3. `v2-integration/preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` (`3691` bytes, SHA-256 `c279612ae45e82537c7ecd3ad942a7f735909897c830a5fb5dcf02048a4753aa`) is the explicit Production candidate. It was not applied.

## What QA actually used

The canonical QA path used `POST /api/profile/bootstrap`, not the database trigger:

- `v2-integration/approved/src/server/profile/handler.ts:2-17` states that the QA trigger is absent and describes the bootstrap as the compensating path.
- `handler.ts:77-87` validates the bearer, derives `uid` from `/auth/v1/user`, and returns idempotently when a profile already exists.
- `handler.ts:148-166` inserts `profiles.id = uid` with service-role server access and ignores duplicate IDs.
- `v2-integration/approved/scripts/qa-v2-auth-rules-eligibility.ts:122-145` wires that handler into the QA runner.
- `qa-v2-auth-rules-eligibility.ts:223-234` checks profile existence/count after the bootstrap path.

This is a valid application-bootstrap contract and a separate mechanism from `AUTH_USER_CREATED → trigger → profiles`.

