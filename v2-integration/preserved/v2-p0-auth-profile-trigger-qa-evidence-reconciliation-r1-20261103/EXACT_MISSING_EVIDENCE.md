# Exact missing evidence

No test was executed by this audit.

## Minimum future MORADO QA gate

1. Use a disposable QA actor only; create one `auth.users` row through the authorized QA Auth path. After email configuration is fixed, include the public `signUp` path; a direct Admin API creation may be used as a trigger smoke test because it still inserts into `auth.users`.
2. Before creation, record a sentinel profile count or a bounded set of unrelated profile IDs. Do not use real users.
3. Record the created `auth.uid`.
4. Assert that `on_auth_user_created_profile` exists and is enabled in QA, and that its function is `public.handle_new_user_profile()`.
5. Assert exactly one `public.profiles` row with `profiles.id = auth.uid` immediately after Auth user creation, before any application bootstrap call.
6. Assert expected defaults/derived fields: username fallback or metadata, lowercased email, `is_guest=false`, and auxiliary rows if included in the contract.
7. Repeat only the allowed idempotence check and assert no duplicate profile.
8. Assert the sentinel/unrelated profile set is unchanged.
9. Delete the disposable Auth user and record cascade/cleanup results for the profile and auxiliary rows.
10. Preserve the exact QA project ref, run timestamps, check results, trigger catalog proof, cleanup results, and SHA-256 manifest. Production must remain untouched.

## Closure criterion

The master blocker can be removed only when the evidence distinguishes trigger-created rows from `/api/profile/bootstrap` rows and all required assertions pass. A green Auth/session or Profile CRUD suite alone is insufficient.

