# R2_5 Stage B4 — Historical author hydration

Status: `IMPLEMENTED_LOCAL_ONLY`
Scope: browser services for public-room history and private-chat history.
Production touched: **no**.

## Contract

Messages keep the values they were stored with. `messages.author_id` is never
rewritten, no snapshot column is added and there is no retroactive backfill:
the historical author is resolved at render time from the current, safe,
viewer-scoped profile surface.

| Situation | Name | Avatar | Presence call | Row kept |
| --- | --- | --- | --- | --- |
| Profile currently visible to the viewer | `display_name` → `username` | `avatar_url` | none | yes |
| Profile hidden, blocked (either direction), inactive or unknown | `"Usuario no disponible"` | `null` | **none** | yes |
| Safe RPC error / failure | `"Usuario no disponible"` | `null` | none | yes |
| No `author_id` (legacy/deleted author) | `"Usuario no disponible"` | `null` | none | yes |
| Viewer unauthenticated | `"Usuario no disponible"` | `null` | none | yes |

`id` is always preserved from the stored `author_id`, independently of
availability, so message identity, edits and reactions continue to work.

## Implementation

- `src/services/r25SafeReadService.js`
  - `resolveHistoricalAuthor(client, viewerId, authorId)` → fail-closed single
    lookup. Any thrown error becomes the neutral placeholder.
  - `resolveHistoricalAuthors(client, viewerId, authorIds)` → deduplicated batch
    via `getSafeProfileMap`, which returns `null` for every refused id; the
    placeholder is produced for each `null`.
  - The placeholder is defined once as `HISTORICAL_AUTHOR_UNAVAILABLE_TEXT`.
- `src/services/supabaseChatService.js`
  - `selectMessage = '*'`; the message query no longer embeds `author:profiles(...)`.
  - `resolveHistoricalAuthors` hydrates list reads (`fetchMessages`, pagination,
    realtime payload lookups), `resolveHistoricalAuthor` hydrates single-message
    reads (`fetchMessageById`, send echo).
  - `normalizeMessage(row, author)` writes `username`, `avatar` and
    `authorAvailable`; `avatar` is forced to `null` when the author is not
    available.
  - Own sends resolve the author through the same safe surface (the viewer's
    own row is part of `r25_safe_profile_read`).
- `src/services/supabasePrivateChatService.js`
  - `safeProfileFor(userId, profile)` → `{ safe: false }` for missing profiles
    and the shared placeholder text.
  - `mapMessage` exposes `authorAvailable`; members, message pages and
    notification actors are hydrated through `getSafeProfileMap`.
  - No `from('profiles')` remains in the module.
- `src/components/chat/PrivateChatWindowV2.jsx` reads the peer through
  `getPublicProfileById` (safe surface) instead of the self-only
  `getSupabaseProfile`.

## Deliberate losses

- A hidden author's historical display name is not recoverable, by design: the
  migration refuses to keep a parallel copy of profile data and refuses to
  expose hidden profiles to satisfy history.
- Exact `age` is not part of the safe profile surface (`age_range` only). History
  rendering does not depend on it.

## Verification

- `tests/r25-stage-b4-contract.test.js` — placeholder, id preservation, no
  presence lookup, fail-closed on error.
- `tests/r25-stage-b4-local-e2e.test.js` — safe RPC only, hidden peer yields
  `null`/`false`, no raw table call.
- `scripts/r25-b4-negative-controls.mjs` — NC2 and NC3 attack the fallback and
  the presence path directly.
