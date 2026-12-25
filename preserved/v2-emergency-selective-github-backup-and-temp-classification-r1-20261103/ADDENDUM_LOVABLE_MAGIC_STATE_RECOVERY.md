# ADDENDUM — Lovable + Magic integrated state recovery

Gate: `V2_LOVABLE_MAGIC_INTEGRATED_STATE_RECOVERY_ADDENDUM_R1`
Date: 2026-11-03 (America/Santiago)
Mode: read-only recovery search. **No implementation, no rebuild, no delete.**

The historical architecture is confirmed by the artifacts:

```text
LOVABLE            = functional base / architecture / frontend behaviour
MAGIC PATTERNS     = visual / UX authority
SUPABASE + V2      = backend / security / real data
```

## 1. Lovable base

| Evidence | Value |
|---|---|
| `v2-integration/approved/.lovable/project.json` | template `tanstack_start_ts_current`, revision `tanstack_start_ts_current-3341755609d5`, dated **2026-10-22 14:19** |
| `approved/package.json` | name `chactivo-v2-presentation`, version `2.0.0-design.1-presentation.5`, `@lovable.dev/vite-tanstack-config@2.26.5` |
| `approved/vite.config.ts` | imports `defineConfig` from `@lovable.dev/vite-tanstack-config` |
| `approved/src/lib/lovable-error-reporting.ts` | Lovable runtime hook |
| `approved/src/routes/__root.tsx` | references the Lovable error reporting |
| `CHACTIVO_V2_LOVABLE_HANDOFF_AND_INTEGRATION_CONTRACT.md` | 2026-10-20 contract: Lovable builds the V2 frontend, `incoming/` receives the delivery, `approved/` holds the approved copy |

The Lovable delivery therefore landed in `approved/` on **2026-10-22**. `incoming/` is empty
(`.gitkeep` only) and no Lovable export ZIP exists in the repo; `reference/magic-approved.zip`
is the Magic prototype, not Lovable.

### Snapshot of the base at the Chat-port boundary

`v2-integration/.chat-before-codex-r1` — full project copy, 304 source files, mtime
**2026-10-29 22:31**, immediately before `V2_CHAT_MAGIC_CODEX_IMPLEMENTATION_R1`
started at 22:32.

Proven identical to the certified pre-port capture: for all six Chat files the
SHA-256 of `.chat-before-codex-r1` matches `approved/evidence/codex-magic-chat-r1/before/source/*.txt`
exactly (`chat-room-mark`, `ChatParts`, `ChatShell`, `EmojiPicker`, `PresenceControls`,
`routes/_app/chat/salas/$threadId`).

Caveat: this snapshot is **Lovable base + Magic Phase 1** (Personas grid, Ahora
fallback, Notificaciones filters), not a pristine Lovable-only export. No pristine
Lovable-only snapshot exists in the repository, git history, reflog, patches or
worktrees — `approved/src` first entered Git in `e50ea74f` (2026-11-03).

## 2. Magic visual port on top of Lovable

| Area | Location | Date |
|---|---|---|
| Phase 1 (Personas, Ahora, Notificaciones) | `approved/V2_MAGIC_PATTERNS_PHASE1_VISUAL_RECOVERY_R1.md` + `_CLOSEOUT_R1.md`, evidence in `V2_MAGIC_PATTERNS_PHASE1_EVIDENCE_R1/` | 2026-10-30 |
| Chat (full port) | `approved/evidence/codex-magic-chat-r1/` | 2026-10-29 |
| Perfil | `V2_MAGIC_PHASE2_PROFILE_OWNER_VISUAL_PROOF_R1_EVIDENCE/` | 2026-10-30 |
| Perfil · settings | `V2_MAGIC_PHASE2_PROFILE_SETTINGS_OWNER_VISUAL_PROOF_R1_EVIDENCE/` | 2026-10-30 |
| Ahora R2 | `V2_MAGIC_CIAN_AHORA_R2_OWNER_VISUAL_CERTIFICATION_R1_EVIDENCE/` (`R2CERT`, captured 2026-10-31T00:59Z) | 2026-10-31 |
| Personas / Solicitudes / SSR consolidated | `V2_MAGIC_CIAN_CONSOLIDATED_VISUAL_PROOF_R1_EVIDENCE/` | — |
| Magic authority source | `.magic-reference-codex-r1/src` (125 files; `magic-patterns-vite-template`), plus `reference/magic-approved.zip` | 2026-10-27 → 2026-10-29 |

## 3. Chat — Owner-tested integrated state

`approved/evidence/codex-magic-chat-r1/result.json`, 2026-10-29 23:20:

```text
DESKTOP_PRESENTATION_FIDELITY = PASS      RIGHT_PANEL        = PASS
MOBILE_PRESENTATION_FIDELITY  = PASS      MESSAGE_GEOMETRY   = PASS
THREE_COLUMN_LAYOUT           = PASS      COMPOSER           = PASS
TABS                          = PASS      OWNER_REPRODUCIBLE = YES
THREAD_HEADER                 = PASS      STICKERS/REACTIONS = BLOCKED_BY_CONTRACT
```

with a reproducible Owner URL (`127.0.0.1:4390/__review?...`), `PRODUCTION_CHANGED = NO`,
`DEPLOY = NO`. Global verdict was PARTIAL only because the full suite had 42 failures in
assistant tests unrelated to presentation.

Recoverable source: `after/` snapshots + `source-manifest.json` (12 files with SHA-256).
`before/` holds the six pre-port files. Current `approved/src` matches **4 of 12**
manifest hashes; 8 have since changed (subsequent Chat work, including the stickers/
interactions gates). So the tested source is recoverable exactly, but the live working
copy has moved past it.

## 4. Perfil

Owner description: bio, location, availability, interests/chips, Fotos, Comentarios,
Mis OPIN, Relaciones, gallery, settings.

Found: `V2_MAGIC_PHASE2_PROFILE_OWNER_VISUAL_PROOF_R1_EVIDENCE/` — Magic vs V2 `/perfil`
at 1280×800, 1440×900, 390×844, 430×932, 768×1024, with computed typography and box
geometry (`profile-captures.json`, captured 2026-10-30T17:25Z). Settings separately in
`V2_MAGIC_PHASE2_PROFILE_SETTINGS_OWNER_VISUAL_PROOF_R1_EVIDENCE/`.

No source snapshot of the profile at that state exists — evidence is visual only.
`CHACTIVO_PROFILE_MAGIC_VISUAL_RESTORATION_EVIDENCE/` is dated **2026-09-27** and belongs
to the V1 Magic restoration, not to the Lovable+Magic V2 state; it must not be mistaken
for the target.

## 5. Ahora

`V2_MAGIC_CIAN_AHORA_R2_OWNER_VISUAL_CERTIFICATION_R1_EVIDENCE/` is the
`AHORA_R2 / OWNER_VISUAL_PARITY_GOOD` cut: Magic vs V2 captures at 1440×900 and 390×844,
plus `R2CERT_blocks.json` with per-block geometry and text for both sides, captured
2026-10-31. `V2_AHORA_R2_EVIDENCE/` holds the 2026-11-02/03 re-captures with
`chat-magic-*` and `v2-*` pairs.

Current state approximates R2 but there is no source snapshot tied to the certified
capture, so equality with the historical Ahora cannot be proven — only compared visually.

## 6. OPIN

The addendum rule is already the implemented behaviour:

- `src/routes/_app/opin/index.tsx`, `$opinId.tsx`, `new.tsx` return `HiddenSurface`
  ("OPIN todavía no está abierto.") unless `devReviewActive()`.
- Review implementations come from `virtual:chactivo-review`
  (`ReviewOpinFeed`, `ReviewOpinDetail`, `ReviewOpinCreate`), supplied by
  `src/review/HiddenSurfacesReview.tsx`.
- The review feed implements: feed with filters (Todos, Esencias, Siguiendo, **Mis OPIN**,
  Conversar, Amistad, Planes, Esta noche, Deporte, Cultura), Esencias strip, cards with
  comments/likes/favorites actions (`OpinActions`, `CommentActions`), report and block
  dialogs, detail and create screens, historical-detail fixture.
- The historical design authority is `.magic-reference-codex-r1/src`: `pages/OpinFeed.tsx`,
  `pages/OpinDetail.tsx`, `components/opin/OPINCard.tsx`, `OPINComposer.tsx`,
  `hooks/social/useOpinStore.ts`, `data/opins.ts`.
- Legacy V1 OPIN build assets also exist in `dist/assets/OpinFeedPage-*.js`,
  `OpinComposerPage-*.js`, `opinService-*.js` (reference only).

No `OPIN_PUBLIC_UNLOCK`, `OPIN_BACKEND_ENABLE` or `OPIN_MUTATIONS_ENABLE` flag exists in
the codebase; public routes are fail-closed by construction.

```text
OPIN_PUBLIC_UNLOCK      = NO
OPIN_BACKEND_ENABLE     = NO
OPIN_MUTATIONS_ENABLE   = NO
OPIN_VISUAL_RECOVERABLE = YES — LOCAL / REVIEW / FIXTURE only
```

## 7. Divergence of the current working copy

`.chat-before-codex-r1/src` (304 files) vs `approved/src` (347 files):

| Relation | Files |
|---|---:|
| identical | 221 |
| modified | 83 |
| removed | 0 |
| added | 43 |

Largest divergence areas: `components/v2` (27 changed), `routes/_app` (15 changed), plus
new `server/profile`, `server/people`, `server/photo` handlers. The current tree is a
direct descendant of the Lovable base — nothing was removed — which means any historical
area can be restored by taking the snapshot file for that path rather than rebuilding it.

## 8. Hash set

`lovable-base-hash-manifest.tsv` (429 rows) lists every source file of both authoritative
trees with bytes and SHA-256:

```text
LOVABLE_BASE_SNAPSHOT  304 files  digest 11d3eeccccba8930a34d8c36b18ef8943159269b9e70e61384416db82fab1d2b
MAGIC_REFERENCE        125 files  digest 2b148b7997435af1f5089bf633ad0267cda2ce6188efe50f7b43f18585bf7410
CURRENT_APPROVED_SRC   347 files  digest 0d8b1d12308d3f0145b7882f5d6f4ad10aa8ceb46f6d116d5358ee7ad3039d31
```

Digest = SHA-256 over sorted `path + file_sha256` pairs.

## 9. Backup status of the recovered material

| Tree | In Git | In GitHub |
|---|---|---|
| `approved/src` + `approved/evidence` (partial) | `e50ea74f` → pushed (`ad960839`) | YES for source; evidence excluded by policy |
| `.chat-before-codex-r1` | **NO** | **NO** |
| `.magic-reference-codex-r1` | **NO** | **NO** |

Both snapshots are untracked working-copy directories in a non-backed-up state. They
carry `node_modules` and `.vite-cache`/`.npm-cache`, so they cannot be committed as-is;
a textual-source-only commit (`src/`, manifests) is the safe preservation step if the
Owner wants the Lovable base and Magic reference protected.

## 10. Limits

- No pristine Lovable-only export was found; the earliest recoverable base already
  includes Magic Phase 1.
- Perfil and Ahora are recoverable as visual evidence and current source, not as a
  certified source snapshot of the Owner-tested cut.
- `.magic-reference-codex-r1` has a directory mtime of 2026-11-03 21:40 while its newest
  internal file is 2026-10-29 22:36; the mtime change is unexplained and was not caused
  by this gate. Content was hashed as found.
- Nothing was implemented, rebuilt, deployed or deleted.
