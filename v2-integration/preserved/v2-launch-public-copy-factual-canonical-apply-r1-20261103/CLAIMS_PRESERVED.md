# CHACTIVO V2 — CLAIMS PRESERVED & CERTIFIED FACTUAL
## V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1`
- **Worktree**: `v2-integration/approved`

---

## 1. Truthful Technical Facts Preserved in Public Copy

All public claims preserved across MVP surfaces are backed by working code, certified gates, and runtime availability:

1. **Mandatory Registration**:
   - Claim: *"Aquí se conversa con personas, no con perfiles inventados. Por eso cada cuenta tiene una foto."*
   - Reality: Fully enforced by `EligibilityGate` and `/incorporacion`. Unregistered visitors cannot participate in rooms or browse people.
2. **Main Profile Photo Mandatory**:
   - Claim: *"Es obligatoria para entrar."* (`/incorporacion/foto`)
   - Reality: Onboarding stage `photo` must be satisfied before entering the main application.
3. **Blurred Presentation & Private Original**:
   - Claim: *"Tu foto se ve desenfocada. Tu imagen original es privada."*
   - Reality: Public endpoints and UI components only display the blurred derivative (`profile-blurred`). The original is restricted to internal safety operations.
4. **Single Canonical Sala Principal**:
   - Claim: *"Sala principal"* / *"Conversación en vivo y personas reales"*
   - Reality: `RoomsList` routes to the certified `sala-principal` thread.
5. **Message Send & Realtime Conversation**:
   - Claim: Textarea composer with emoji support, optimistic updates, and delivery confirmation.
   - Reality: Handled via `rooms.send` RPC and realtime subscription.
6. **People Directory**:
   - Claim: Public listing of active profiles with search, filter chips (`Todos`, `En línea`), and pagination.
   - Reality: Powered by `people.list`.
7. **Public Profile**:
   - Claim: Nickname, city, and biography display on `/u/$personId`.
   - Reality: Read via `people.get`.
8. **Safety Controls (Block & Report)**:
   - Claim: Block user and report profile options.
   - Reality: Backed by `safety.block` and `safety.report` RPCs and dedicated dialogs.
9. **Age Restriction (18+)**:
   - Claim: *"Sólo para mayores de 18 años."*
   - Reality: Explicit age attestation requirement in `/incorporacion` before account activation.
10. **Free Participation**:
    - Claim: *"El chat público está disponible sin costo. El registro y la participación en la sala principal son gratuitos."*
    - Reality: Complete absence of paywalls, subscription gates, or fake coin systems in MVP.
