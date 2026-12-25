# Current open gaps

## Product and certification gaps

- Principal application consumption is reopened with four active failures: missing `message_reactions` fail-soft handling, missing history pagination, `reply_to` write/schema mismatch, and missing `reply_to_id` → reply object mapping. Anti Gravity is repairing them.
- Auth→Profile trigger evidence is real and still open. QA proved application bootstrap, not database trigger execution.
- Realtime QA is partial: `public.messages` is not a member of `supabase_realtime`; a Production candidate exists but is unexecuted.
- P0 auth/onboarding/profile substrates remain design-only or not Production-certified.
- Norms remain unapproved and non-recordable; onboarding capability is certified but the flow is blocked.

## Production preparation gaps

- Production catalog capture is pending.
- Production authorization/window is pending.
- RLS/grants, Realtime, Auth/Profile, P0 substrate, and Photo candidates are not applied or Production-verified.
- Photo Production substrate is absent in the preflight; Photo host is not assigned.
- Photo retirement/expiry cleanup remains active and not yet certified.
- Email confirmation configuration remains pending.

## G0 protection gaps

- Active writers are not all closed.
- Canonical tree protection and backup are not confirmed.
- Capabilities still have named metadata/stale-copy/tab repairs.
- Final G0 suite is not measured in the current state.

