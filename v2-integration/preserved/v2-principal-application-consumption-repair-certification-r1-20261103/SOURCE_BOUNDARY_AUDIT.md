# SOURCE BOUNDARY AUDIT

**Gate:** `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1`
**Mode:** read-only. No file listed here was modified by this gate.

## 1. How the changed set was established

- The repository root is a Git worktree; `src/services/supabaseChatService.js`
  is tracked and appears in `git diff` with `152 insertions, 34 deletions`.
- `v2-integration/` is untracked as a whole (`git status --porcelain -- v2-integration`
  reports `?? v2-integration/`), so approved-project files have no tracked diff.
  Their change window was established from filesystem mtimes. All relevant
  approved files changed inside the same 15-minute repair window
  (2026-11-03 14:05–14:20).
- No file was written during this audit; hashes below are the post-repair values
  and remained stable through the gate.

## 2. Changed files

| File (physical path from `gay chat/`) | mtime | SHA-256 | Classification |
|---|---|---|---|
| `src/services/supabaseChatService.js` | 2026-11-03 14:05:33 | `0453aa9f24b8985397e0a6d00256e03ff76579b9527560fa47709251f193b79b` | `LEGACY_V1` |
| `v2-integration/approved/src/components/v2/ChatParts.tsx` | 2026-11-03 14:06:08 | `d7d001b325259b6f3b4f1f381afccc66bd0b3526e378cc2db2a66b28fc66ed97` | `CANONICAL_V2` |
| `v2-integration/approved/src/components/v2/ChatShell.tsx` | 2026-11-03 14:06:35 | `77cba63c9e3d26a2959dd7aaee97510a8e81bdf3c2afc9006668b62b56c3947b` | `CANONICAL_V2` |
| `v2-integration/approved/src/test/chat-magic-fidelity-recovery.test.tsx` | 2026-11-03 14:13:18 | `3bbd95ce4c3d47690c43b9602ebf9ef065622af7b924477661ec31e5ca570d76` | `TEST_ONLY` |
| `v2-integration/approved/src/test/principal-consumption-nav-repair.test.tsx` | 2026-11-03 14:20:00 | `9ca676518946cab5c5e8c00b00808fc6f986aa3fa88f19797dd9a44178a47aa2` | `TEST_ONLY` |

## 3. Files in the consumption path, not changed in the repair window

| File | mtime | SHA-256 | Classification |
|---|---|---|---|
| `v2-integration/approved/src/v2/rooms-ports.ts` | 2026-11-02 18:53:54 | `8f0eb2d7beb7b55e8343273c0b3c7835dc4cbe2cd6d904a64ca9795d3016dbe0` | `CANONICAL_V2` |
| `v2-integration/approved/src/v2/runtime.tsx` | 2026-11-02 18:13:04 | `5d51caddc2cdab6e5c384725c2d41cd086768fb0c5ec7e6396bd0dbfc73ff654` | `CANONICAL_V2` |
| `v2-integration/approved/src/contracts/ports.ts` | 2026-10-22 16:28:00 | `393e1e9a94352bde08afe254d8723c5c9f058d96ea7f0ae237930212f5da1701` | `CANONICAL_V2` |
| `v2-integration/approved/src/contracts/capabilities.json` | 2026-11-02 18:33:46 | `aa97172fd2ca504a025edca5ad337e1a178fb53163fe1ed18504480d22a472a8` | `CANONICAL_V2` |
| `v2-integration/approved/src/routes/_app/chat/salas/$threadId.tsx` | 2026-11-02 14:42:22 | `6973a8b6550f9339e3d366bb42b7ba17bb45dd8068a300c93d43a7278e02b4dc` | `CANONICAL_V2` |

## 4. What the root legacy change contains

The tracked diff of `src/services/supabaseChatService.js` implements exactly
the four named repairs:

| Gap | Change in root legacy file | Runtime use in V2 |
|---|---|---|
| GAP-01 reactions fail-soft | `hydrateMessageReactions` wraps the `message_reactions` read in `try/catch` and returns neutral reaction counts on error | None — V2 never reads reactions |
| GAP-02 pagination | `getRoomMessages(roomId, limit, cursor)` accepts a cursor, uses `lt('created_at', cursor)`, raises the cap to 500, returns continuation data | None — V2 paginates in `rooms-ports.ts` |
| GAP-03 reply write | `validateMessagePayload` emits `reply_to_id` instead of `reply_to` | None — V2 writes `reply_to_id` in `rooms-ports.ts` |
| GAP-04 reply read | `normalizeMessage` reads `reply_to_id`, `resolveReplyTargets` resolves targets, select joins `reply_messages` | None — V2 maps replies in `rooms-ports.ts` |

The changes are coherent within that file. They are simply not reachable from
the canonical V2 frontend.

## 5. Classification result

```text
CANONICAL_V2 =
  approved/src/components/v2/ChatParts.tsx
  approved/src/components/v2/ChatShell.tsx
  approved/src/v2/rooms-ports.ts
  approved/src/v2/runtime.tsx
  approved/src/contracts/ports.ts
  approved/src/contracts/capabilities.json
  approved/src/routes/_app/chat/salas/$threadId.tsx

LEGACY_V1 =
  src/services/supabaseChatService.js
  src/services/chatService.js            (facade; unchanged, loaded optionally by verifier)
  src/pages/ChatPage.jsx                 (V1 page; unchanged, loaded optionally by verifier)
  src/components/chat/*                  (V1 chat components; unchanged, loaded optionally by verifier)

TEST_ONLY =
  approved/src/test/principal-consumption-nav-repair.test.tsx
  approved/src/test/chat-magic-fidelity-recovery.test.tsx

SHARED_RUNTIME_DEPENDENCY = NONE

UNKNOWN = NONE
```

## 6. Why the legacy change cannot be certified as the V2 repair

The prepared verifier is not implementation-agnostic in its source binding. It
loads a fixed list:

```text
src/services/supabaseChatService.js   (required)
src/services/chatService.js
src/pages/ChatPage.jsx
src/components/chat/ChatMessages.jsx
src/components/chat/MessageQuote.jsx
src/components/chat/ChatInput.jsx
```

All six are root V1 paths. None exists under `approved/`. The verifier's
`candidateRoots` also tries `<root>/approved` and `<root>/v2-integration`, but
the relative path is still `src/services/...`, which does not exist in the
approved project.

Consequence:

```text
VERIFIER_DEFAULT_RUN = 4/4 PASS on root legacy source
VERIFIER_APPROVED_RUN = 0/4 NOT_RUN (SOURCE_SERVICE_NOT_FOUND)
V2_RUNTIME_REPAIR_CERTIFICATION = NOT_ISSUED
```

ANTI GRAVITY owns the next correction. The correction must target the canonical
runtime (`approved/src/v2/rooms-ports.ts` or its callers), or the verifier must
be rebound to that runtime by its owner. This gate does neither.
