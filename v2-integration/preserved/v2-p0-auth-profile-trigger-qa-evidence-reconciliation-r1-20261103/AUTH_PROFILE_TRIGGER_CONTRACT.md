# Auth → Profile trigger contract

## Canonical contract

```text
AUTH_USER_CREATED
  → AFTER INSERT trigger on auth.users
  → public.handle_new_user_profile()
  → public.profiles row + auxiliary defaults
```

| Field | Reconciled value |
|---|---|
| `TRIGGER_NAME` | `on_auth_user_created_profile` |
| `EVENT` | `AFTER INSERT ON auth.users FOR EACH ROW` |
| `FUNCTION_NAME` | `public.handle_new_user_profile()` |
| `SOURCE` | `supabase/migrations/202608270001_identity_profiles.sql:98-141,168-171` |
| `PRODUCTION_CANDIDATE` | `v2-integration/preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` |
| `SECURITY DEFINER` | Yes, function line 101 in the canonical migration and candidate function body |
| `SEARCH_PATH` | `public` at migration line 102 / candidate line 32; no `pg_temp` entry is declared |
| `PROFILE_ID` | `new.id` |
| `PROFILE_FIELDS` | `id`, `username`, `email`, `display_name`, `profile_role`, `is_guest`, `community_policy_accepted_at`, `community_policy_version` |
| `AUXILIARY_ROWS` | `profile_private_settings(user_id)` and `user_preferences(user_id)` |
| `DUPLICATE_BEHAVIOR` | `ON CONFLICT (id) DO NOTHING`; auxiliary inserts also ignore duplicate keys |
| `IDENTITY_DERIVATION` | UUID from `auth.users`; username/display metadata from `raw_user_meta_data`; email lowercased |
| `FAILURE_BEHAVIOR` | No exception handler is defined. A non-conflict insert error propagates through the trigger and aborts the enclosing `auth.users` insert transaction. |
| `EXECUTE_PRIVILEGE` | `202608270029_security_definer_grants.sql:5` revokes public execute on the function. Trigger execution is not equivalent to client RPC access. |

The candidate also contains a postcondition block checking that the trigger exists, is enabled, and points to `handle_new_user_profile`; that block is a candidate verifier, not QA evidence that it was executed.

