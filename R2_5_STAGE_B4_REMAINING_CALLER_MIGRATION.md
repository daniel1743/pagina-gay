# R2_5 Stage B4 — Remaining caller migration

Status: `CALLERS_MIGRATED_LOCAL`
Production touched: **no**.

Every supported browser caller of cross-user `profiles` / `room_presence` data
now goes through the `r25_safe_*` surface. The only direct references left are
self-only (`profile_getOwn` and the caller's own presence heartbeat), which the
owner contract keeps.

## Migrated callers

| Module | Cross-user need | Safe mechanism |
| --- | --- | --- |
| `src/services/topParticipantsService.js` | Top Participants ranking | `r25_safe_top_participants`, 30 s safe polling, server-side 2-minute threshold |
| `src/services/supabasePresenceService.js` | Room users, one peer | `r25_safe_presence_read` + `r25_safe_profile_read`, 30 s polling |
| `src/services/analyticsService.js` | Active users counter | derived `ACTIVE_NOW` count, 30 s polling |
| `src/services/eventosService.js` | Active connections metric | derived `ACTIVE_RECENTLY`/`ACTIVE_NOW` states (no room dimension) |
| `src/services/userService.js` | Search, batch hydration, username availability | `r25_safe_profile_list` / `r25_safe_profile_read` |
| `src/services/chatStatesService.js` | State author profiles | `r25_safe_profile_read` map |
| `src/services/supabaseBaulService.js` | Card author profiles, online flag | safe profile map + derived presence |
| `src/services/supabaseOpinService.js` | Author profiles | safe profile map |
| `src/services/esenciasService.js` | Author profiles (no more embedding) | safe profile map after row fetch |
| `src/services/badgeService.js` | Profile badge | no cross-user read; legacy badge read retired |
| `src/services/supabaseChatService.js` | Historical authors | `resolveHistoricalAuthor(s)` fail-closed |
| `src/services/supabasePrivateChatService.js` | Peers, senders, notification actors | safe profile map + placeholder profile |
| `src/services/supabaseProfileService.js` | Own profile only | raw `profiles` retained behind `assertSelfProfileAccess` + allowlisted columns |
| `src/components/baul/BaulPromoCard.jsx` | Online card flag | derived `ACTIVE_NOW` count |
| `src/components/chat/PrivateChatWindowV2.jsx` | Peer profile | `getPublicProfileById` |

## Remaining direct references (all self-only)

From `R2_5_STAGE_B4_RAW_DEPENDENCY_SCAN_AFTER.json` (8 references, 0 cross-user):

| File | Surface | Why it is allowed |
| --- | --- | --- |
| `supabaseProfileService.js:158,188,226` | `profiles` read/insert/update | `profile_getOwn`: auth-bound self row, `assertSelfProfileAccess`, explicit column allowlist, no cross-user access |
| `supabasePresenceService.js:61,77,93,100` | `room_presence` upsert/update | Caller's own heartbeat; every statement filters `user_id = actor.id` |
| `supabaseBaulService.js:266` | `room_presence` upsert | Caller's own heartbeat while creating an automatic card |

No `table: 'profiles'` or `table: 'room_presence'` Realtime subscription exists in
`src/`; `rawRealtimeSubscriptions = 0`.

## New backend delta

Only the two expected additions are referenced by browser code:

- `r25_safe_profile_list` — new
- `r25_safe_top_participants` — new
- `r25_safe_profile_read` — already in production
- `r25_safe_presence_read` — already in production

No other RPC was introduced by the migration.

## Known semantic losses (accepted, documented)

| Retired capability | Safe behaviour |
| --- | --- |
| Raw `is_online` / `last_seen_at` | derived `presence_state` only; timestamps always `null` |
| `in_private_with` | never exposed to browser callers |
| Per-room online counts (`subscribeToMultipleRoomCounts`) | explicit `0`; no safe RPC exists, R7 owns the replacement |
| Room-scoped presence for analytics | viewer-visible peer states, no room dimension |
| Exact `age` | `age_range` only |
| `available_for_chat` | proxied by `ACTIVE_NOW` |
| Hidden profiles in searches | unobservable; username uniqueness relies on the DB unique index |
| Raw `profiles.badge` | returned as `'Nuevo'`; column not part of the current schema and no caller depends on it |
