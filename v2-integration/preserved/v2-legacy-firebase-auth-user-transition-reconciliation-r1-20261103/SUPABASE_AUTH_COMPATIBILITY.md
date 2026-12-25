# Supabase Auth Compatibility

## Current V2 flow

The Supabase path recognizes:

- `signUp({ email, password, options.data })`;
- `signInWithPassword({ email, password })`;
- `signInAnonymously({ options.data })`;
- session restore through `supabase.auth.onAuthStateChange`;
- password reset through `resetPasswordForEmail`;
- profile hydration through `ensureSupabaseProfile`, with an application bootstrap insert if no profile exists.

Evidence: `src/services/supabaseAuthService.js`, `src/contexts/SupabaseAuthProvider.jsx`, and `src/services/supabaseProfileService.js`.

The provider is configuration-selected. `src/config/authProvider.js` defaults to `firebase`; `src/config/supabase.js` enables Supabase Auth only when `VITE_AUTH_PROVIDER=supabase` and Supabase is configured. The configuration contract says the actual Vercel value was not verified. Therefore “Supabase is the target authority” is true architecturally, but the current runtime authority is not proven to be Supabase in every environment.

## Firebase compatibility boundary

`src/config/firebase.js` preserves a historical Firebase client and explicitly says new writes must not use it. `src/bridges/chat2/authBridge.js` rejects a user whose provenance is not `_authProvider === 'supabase'`; it normalizes session state but does not exchange Firebase credentials, query a UID map, or migrate a user.

No source evidence was found for:

- Firebase credential verification from the Supabase login path;
- a Firebase token exchange;
- first-login lazy migration;
- an email-based automatic claim of a Firebase identity;
- an anonymous Firebase-to-Supabase identity link.

## Profile and trigger boundary

The canonical local migration defines `public.user_migration_map` and `on_auth_user_created_profile`, but the root QA evidence says the trigger was not certified. The application bootstrap path can create a profile explicitly. Neither path creates a Firebase continuity bridge.
