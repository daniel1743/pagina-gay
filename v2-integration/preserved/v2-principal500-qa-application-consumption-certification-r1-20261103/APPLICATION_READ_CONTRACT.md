# Application read contract

## Browser path

```
ChatPage.jsx
  → chatService.subscribeToRoomMessages(roomId, callback, messageLimit)   // 160 registered / 80 guest
    → supabaseChatService.subscribeToRoomMessages(roomId, callback)       // messageLimit ignored
      → getRoomMessages(roomId, 100)                                      // hard-coded 100
```

`chatService.js:694-695` forwards the third argument, but
`supabaseChatService.subscribeToRoomMessages` (line 270) takes only two
parameters and calls `getRoomMessages(roomId, 100)`.

## Exact request reproduced

`supabaseChatService.getRoomMessages` (lines 248-268) issues:

```
GET /rest/v1/messages
  ?select=*
  &room_id=eq.principal
  &deleted_at=is.null
  &order=created_at.desc
  &limit=100
```

`selectMessage = '*'` (line 153). The audit reproduces this request verbatim
with the service-role key for the data plane.

**Result:** HTTP 200, 100 rows, latest 100 of 500, reverse-ordered to ascending
by the app (`hydrated.reverse()`), 203 ms.

## Post-query pipeline

1. `resolveAuthorsForRows(rows)` → `getSafeViewerId` + `resolveHistoricalAuthors`.
   All 500 rows have `author_id = null`, so the id set is empty and no
   `r25_safe_profile_read` RPC is issued.
2. `normalizeMessage(row, author)` → explicit 26-key VM. Null author becomes
   `{ name: 'Usuario no disponible', avatar: null, available: false }`.
3. `hydrateMessageMediaUrl` — no media rows, no Storage call.
4. `hydrateMessageReactions(messages)` → queries `message_reactions` for the
   returned ids.
5. `reactions` hydration, then `messages.reverse()`.

## Effective outcome in QA

Step 4 fails:

```
GET /rest/v1/message_reactions?select=message_id,reaction&message_id=in.(…)
→ HTTP 404
→ { "code": "PGRST205",
    "message": "Could not find the table 'public.message_reactions' in the schema cache" }
```

`hydrateMessageReactions` throws on the error. `getRoomMessages` catches it and
returns `{ messages: [], error }` (lines 248-268). `subscribeToRoomMessages`
publishes `[]` to the room.

**Messages delivered to the subscriber: 0.**

The failure is fail-closed and silent at the UI level: the room appears empty,
not broken. The 500 rows are readable at the data layer; the application read
path cannot surface them while the reactions dependency is missing.

## Authentication boundary

- The browser uses the anon key plus a Supabase **user session**; RLS applies.
- An unauthenticated anon `GET /messages` returns **401 / 42501**
  (`permission denied for table messages`).
- No QA end-user session is available to this gate, so the audit uses the
  service-role key for the data plane and reproduces the exact request shape.
- The authenticated RLS grant path is therefore **not independently exercised**
  (`AUTHENTICATED_RLS_PATH_NOT_EXERCISED`, informational limitation).

This does not change the outcome above: the reactions table is absent from the
schema cache for every role, and the failure occurs after the messages query
already succeeded.

## Contract conclusion

| Layer | Result |
|---|---|
| PostgREST data plane (`messages`) | PASS · 500 rows readable |
| Query shape (`select=*`, filters, order, limit) | PASS · identical request |
| Ordering after reverse | PASS · ascending |
| Author resolution | PASS · null-safe |
| VM normalization | PASS · 26/26 keys |
| Reactions hydration | **FAIL · `PGRST205`, table missing** |
| End-to-end room delivery | **0 messages** |
