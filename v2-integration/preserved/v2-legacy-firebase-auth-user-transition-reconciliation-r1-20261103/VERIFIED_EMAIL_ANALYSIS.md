# Verified Email Analysis

```text
VERIFIED_EMAIL_PRESERVED = NOT_IMPLEMENTED
```

The foundation artifact records that the temporary Firebase Auth export contained the `emailVerified` field and measured `0` true / `1,518` false among the email/password records. The export was then deleted, so no per-user verified-email evidence is retained in the repo and no Supabase migration preserved that field.

The migration audit proposes recording a `legacy_email_verified` metadata value during a future controlled import, but that proposal was not executed. The current Supabase signup path does not consult Firebase `emailVerified`.

## Re-verification risk

For a historically verified user, the current evidence gives no continuity guarantee: the user is not recognized by Firebase status when using Supabase Auth. A fresh Supabase account may therefore follow the current confirmation policy. This is a policy/UX risk, not evidence that such a user exists in the preserved export summary. The owner must decide whether imported accounts use `email_confirm=true`, `email_confirm=emailVerified`, or recovery/re-registration.

No email was sent by this reconciliation.
