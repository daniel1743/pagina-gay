# R2_5 Stage B4 — Safe polling implementation

Status: `IMPLEMENTED_LOCAL_ONLY`
Scope: every browser view that previously relied on a raw `room_presence`
Realtime subscription for Top Participants or live presence.
Production touched: **no**.

## Why polling

A raw `room_presence` Realtime channel is forbidden to browser callers, and
`r25_safe_presence_read` / `r25_safe_top_participants` are request/response RPCs.
Until R7 certifies a safe realtime stream, the approved strategy is safe
polling every **30 seconds**. R7 replaces this layer; it does not extend it.

## The shared registry

`subscribeSafePolling(key, load, listener, options)` in
`src/services/r25SafeReadService.js:240`:

- **One timer per key.** A second subscriber joins the existing entry and receives
  the last snapshot in a microtask instead of issuing another request.
- **30 s default cadence**; the interval is floored at 1 s so a malformed option
  cannot produce a hot loop.
- **No overlapping ticks.** `entry.running` skips a tick while the previous load
  is still in flight.
- **Fail-closed errors.** A rejected load reaches `onError`; the entry stays alive
  and recovers on the next tick. Callers render the empty value.
- **Idempotent teardown.** The last unsubscribe clears the timer and removes the
  registry entry; repeated unsubscribes are no-ops.
- `getSafePollingRegistrySnapshot()` / `resetSafePollingRegistryForTests()` expose
  timer health for tests without leaking loaders.

## Keys in use

| Key | Loader | Cadence | Consumer |
| --- | --- | --- | --- |
| `r25-top-participants:{viewerId}:{roomId}` | `r25_safe_top_participants` | 30 s | `subscribeTopParticipantsPublic`, `subscribeRealtimeTopParticipants` (same key, so both entry points share one timer) |
| `r25-room-users:{viewerId}:{roomKey}` | `r25_safe_presence_read` + `r25_safe_profile_read` | 30 s | `subscribeToRoomUsers` |
| `r25-active-users:{viewerId}:{roomId}` | derived `ACTIVE_NOW` count | 30 s | `subscribeToActiveUsers` |
| `r25-self-profile:{viewerId}` | self-only `profile_getOwn` | 30 s | `subscribeToSupabaseProfile` |

## Presence semantics after migration

- `presence_state` is derived server-side from `is_online` + `last_seen_at`
  (`ACTIVE_NOW` ≤ 5 min, `ACTIVE_RECENTLY` ≤ 15 min, otherwise `NO_STATUS`).
- Adapters map `ACTIVE_NOW` → `isOnline: true`; `lastSeen` / `lastSeenAt` are
  always `null` because the browser never receives a timestamp.
- `getSafePresenceList` keeps the strongest state per user and rejects unknown
  states as `NO_STATUS`.
- `getRoomPresenceUser` returns `null` for self, hidden, blocked or unknown users.
- `availableForChat` is **proxied** by `ACTIVE_NOW`: the raw availability column is
  not part of the safe surface.
- `subscribeToMultipleRoomCounts` returns zeros: no safe RPC can produce a
  per-room online count, and a raw count is not an acceptable fallback.

## Verification

- `tests/r25-safe-polling-registry.test.js` — one timer per key, late snapshot,
  no overlap, idempotent teardown, error recovery, strongest-state merge.
- `tests/r25-stage-b4-local-e2e.test.js` — Top Participants public/realtime share
  one timer; room-user presence is served without a realtime channel; the fake
  client throws if any raw table or channel is touched.
- `tests/r25-stage-b4-caller-migration-contract.test.js` — no `table:
  'room_presence'`/`'profiles'` subscription anywhere in `src/`.
- `scripts/r25-b4-negative-controls.mjs` — NC6 repeats the channel scan, NC1/NC5
  attack the response surface.
