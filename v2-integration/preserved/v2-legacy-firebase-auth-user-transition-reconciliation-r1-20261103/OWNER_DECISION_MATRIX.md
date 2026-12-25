# Owner Decision Matrix

These are options supported by the evidence. This gate does not choose for the Owner.

| Option | Effort | Risk | UX impact | Security impact | Production dependencies |
|---|---|---|---|---|---|
| A. Re-register / recover in Supabase | Low–medium | Lost automatic continuity; support collisions | High for historical users; clear new-account path | Safer: no hash/export or email claim | V2 Auth/profile/onboarding ready; recovery policy and support owner |
| B. Lazy bridge on first Firebase login | High | Dual-authority, token exchange, race and rollback complexity | Potentially smooth | High design burden; must never trust UID/email alone | Firebase runtime/service availability, secure server bridge, map authority, cutover policy, extensive QA |
| C. Controlled Auth migration | High | Import/schema/hash/duplicate/verification failures | Best continuity for eligible accounts | Requires secret custody, quarantine and rollback | Correct Firebase export + four hash parameters, live map constraints, profile/onboarding schema, owner GO |
| D. Historical attribution only | Low–medium | No account continuity; authors remain unowned | Historical content visible but profiles not clickable | Safest attribution boundary; no identity claims | Preserve snapshot schema and product copy; no Auth import |

The prior foundation recommends A for launch. C remains technically possible for eligible email/password records but is currently `NO-GO`. B is not implemented and is not a current fallback. D is already the Principal500/OPIN policy for historical content.
