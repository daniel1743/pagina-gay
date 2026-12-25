# CHACTIVO V2 — CLAIMS REMOVED & RECONCILED
## V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1`
- **Worktree**: `v2-integration/approved`

---

## 1. Inventory of Removed & Reconciled Misleading Claims

The following claims were identified as inconsistent with the certified technical capabilities of the MVP V2.0 and have been formally replaced with factual statements:

### A. Private Chat Claims (`privateChat.*` is OFF)
1. `"Salas en vivo, chat privado y personas reales."` (`src/routes/index.tsx:84`)
   - *Issue*: Private chat is a deferred V2.1 feature.
   - *Replacement*: `"Conversación en vivo y personas reales."`
2. `"Entra en Chactivo para acceder a las salas, al chat privado y a las personas."` (`src/routes/entrar.tsx:6`)
   - *Issue*: Misleading login SEO metadata promising direct private chat access.
   - *Replacement*: `"Entra en Chactivo para acceder a la conversación en vivo y a las personas."`
3. `"Chactivo: salas en vivo, chat privado y personas reales."` (`src/v2/public-routes.json:8`)
   - *Issue*: Misleading root page metadata in search engines.
   - *Replacement*: `"Chactivo: conversación en vivo y personas reales. Sólo para mayores de 18 años."`
4. `"Chactivo concentra chat, publicaciones y continuidad privada..."` (`src/v2/preserved-content.ts:76`)
   - *Issue*: Claims private continuity and publications.
   - *Replacement*: `"Chactivo concentra conversación en vivo y personas reales..."`
5. `"decide con calma si pasas a privado"` (`src/v2/preserved-content.ts:128`)
   - *Issue*: Encourages switching to unreleased private chat.
   - *Replacement*: `"decide con calma qué información compartes."`
6. `"Si conectas con alguien, usa el privado..."` (`src/v2/preserved-content.ts:169`)
   - *Issue*: Explicit prompt to open private chat.
   - *Replacement*: `"Si conectas con alguien, decide con calma qué información compartir."`

### B. Photo Reveal Social Mechanism Claims (`reveal.*` is OFF)
7. `"Tu foto se ve desenfocada. Tú decides a quién mostrarla."` (`src/routes/index.tsx:26`)
   - *Issue*: Implies dynamic per-user unblur/reveal flow in MVP.
   - *Replacement*: `"Tu foto se ve desenfocada. Tu imagen original es privada."`

### C. OPIN Publication Claims (OPIN deferred / closed)
8. `"revisar OPIN para leer publicaciones de la comunidad."` (`src/v2/preserved-content.ts:41`)
   - *Replacement*: `"Puedes ir al chat para conversar con personas reales de la comunidad."`
9. Active link `{ href: '/opin', label: 'OPIN' }` (`src/v2/preserved-content.ts:85`)
   - *Replacement*: Excised from navigation links array in `/global`.
10. `"Puedes revisar OPIN, volver más tarde o iniciar una conversación..."` (`src/v2/preserved-content.ts:174`)
    - *Replacement*: `"Puedes volver más tarde o iniciar una conversación..."`
11. `"puedes revisar OPIN, volver más tarde o publicar una intención..."` (`src/v2/preserved-content.ts:189`)
    - *Replacement*: `"puedes volver más tarde o iniciar una conversación con un saludo."`
12. Multi-regional OPIN references in `/mx`, `/ar`, `/br`, `/es/madrid`, and `/br/sao-paulo` (Lines 240, 267, 293, 301, 413, 448)
    - *Replacement*: Replaced with references to the people directory (`Personas`) or community participation.

### D. Plurality of Live Rooms Claims
13. Shortcut label `"Salas en vivo"` (`src/routes/index.tsx:19`)
    - *Issue*: Implies multiple concurrent themed public rooms when only single canonical `Principal` room is operational in MVP.
    - *Replacement*: `"Sala principal"`

### E. Premium Tier Claims
14. `"Las funciones Premium, si están habilitadas, son opcionales..."` (`src/v2/preserved-content.ts:480`)
    - *Issue*: Aludes to a commercial Premium subscription that does not exist in MVP.
    - *Replacement*: `"El chat público está disponible sin costo. El registro y la participación en la sala principal son gratuitos."`

---

## 2. Incompatible Claims Confirmed Absent (Zero Occurrences)

The following claims were audited and verified **ABSENT** across all surfaces:
- **No uncertified auto-purge / photo expiration promises**: No claims that original photos are automatically deleted after N hours.
- **No biometrics or facial recognition claims**: No claims of automated identity deduplication, facial scanning, or biometric proof.
- **No message retention or ephemeral promises**: No claims that messages are auto-deleted after 7 days or capped at 500 messages.
- **No 24/7 human moderation guarantees**: Moderation is described honestly as automated filters and reporting tools without guaranteed real-time human response.
