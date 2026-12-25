# Current User Experience Reconstruction

No real login was executed. The following is source/evidence-based behavior.

## Case A — historical Firebase email/password user tries old credentials in V2

**CURRENT_EXPECTED_BEHAVIOR:** If the runtime is Firebase-selected, the legacy Firebase path may authenticate. If the runtime is Supabase-selected, `signInWithPassword` checks Supabase Auth only; the Firebase password is unknown there unless the account was separately imported or re-registered. No lazy bridge changes this.

**EVIDENCE:** `src/config/authProvider.js` defaults to Firebase; `src/services/supabaseAuthService.js` calls Supabase `signInWithPassword`; migration audit says no runtime bridge and no real import.

**RISK:** `P1 / ACCOUNT_CONTINUITY`; a public Supabase cutover without an owner-approved recovery path surprises historical users.

## Case B — historical Firebase user registers in Supabase with the same email

**CURRENT_EXPECTED_BEHAVIOR:** Supabase signup creates a new Supabase identity if that email is not already in Supabase Auth. If it is already present, the normal Supabase duplicate-user error applies. Firebase history and Firebase `emailVerified` are not consulted; no automatic claim or link occurs.

**EVIDENCE:** `signUpWithEmail` calls Supabase `auth.signUp`; no Firebase lookup or map lookup exists in the Supabase provider. The foundation artifact records `6` duplicate historical email groups / `18` accounts and `4` pre-existing Supabase users in the earlier measured state.

**RISK:** `P1 / DUPLICATE_IDENTITY_AND_SUPPORT_RECOVERY`; ownership is ambiguous for historical duplicate groups. Automatic takeover was not reproduced.

## Case C — Firebase anonymous user returns after the switch

**CURRENT_EXPECTED_BEHAVIOR:** No historical anonymous Firebase identity is migrated or reserved. On a Supabase-selected runtime, guest entry uses `supabase.auth.signInAnonymously` and creates a new anonymous Supabase identity. Historical Firebase anonymous content is not automatically attached.

**EVIDENCE:** foundation policy records `16,225` anonymous and `0` to migrate; `SupabaseAuthProvider` uses Supabase anonymous auth; no bridge/map lookup exists.

**RISK:** `P1 / LOSS_OF_ACCOUNT_CONTINUITY`; historical anonymous identity and private state may not follow the person.

## Case D — new Supabase account with an email matching Firebase history

**CURRENT_EXPECTED_BEHAVIOR:** A normal Supabase account is created if the email is free in Supabase. It is not linked to Firebase history. A later transparent import would treat the existing Supabase email as a collision and require recovery/quarantine rather than adoption.

**EVIDENCE:** migration runbook explicitly quarantines email collisions; no email-based claim bridge exists.

**RISK:** `P1 / DUPLICATE_IDENTITY`; `ACCOUNT_TAKEOVER = LOW / NOT_REPRODUCED` because automatic claiming is absent, but support confusion and orphaned historical attribution remain.
