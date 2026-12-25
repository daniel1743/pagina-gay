# V2.1 deferred current state

The following remain deferred rather than being treated as MVP Production blockers, unless their entrypoints leak into MVP navigation:

- Private chat operations and requests backend surfaces: capabilities unavailable; direct destinations fail closed.
- OPIN live operations and migration continuation.
- Reveal/original-photo request domain.
- Esencias, Premium, advanced notifications, private realtime tables, and other non-MVP realtime tables.
- Deferred `message_reactions`/private-chat delivery domains where the current gate does not certify them.

The visible `Privados` and `Solicitudes` tabs are not classified as harmless deferred behavior: they are current MVP entrypoint exposure and are already recorded as `REOPEN_REQUIRED` in the Anti Gravity gates. They must be repaired before freeze.

