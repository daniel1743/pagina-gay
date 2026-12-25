# Launch Blocker Decision

```text
LEGACY_FIREBASE_AUTH_TRANSITION = OWNER_DECISION_REQUIRED
BLOCKS_PUBLIC_SWITCH = CONDITIONAL
```

## Interpretation

The legacy transition **blocks a transparent Firebase→Supabase account migration** until the owner resolves the missing hash parameters, duplicate-email quarantine, email-verification policy, live map constraints, schema readiness, and profile-trigger dependency.

It does **not** independently block a public switch that explicitly chooses re-registration/recovery and historical snapshot-only attribution. The earlier foundation artifact records `FALLBACK_AVAILABLE_WITHOUT_BLOCKING_LAUNCH: YES`, while also recording `NO-GO` for transparent migration.

The decision is therefore owner-level, not already resolved:

- choose re-registration/recovery and communicate the continuity impact;
- or authorize a new controlled migration gate after all named prerequisites are certified.

No Production contact, account migration, email, password reset, Firebase write, Supabase write, or login was performed by this reconciliation.
