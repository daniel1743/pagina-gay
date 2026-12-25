# Named gaps

Four failures are named. None was fixed in this gate.

---

## 1 · `QA_MESSAGE_REACTIONS_TABLE_MISSING_BREAKS_PRINCIPAL_READ`

**Severity:** CRITICAL
**Scope:** application room read

**Evidence**

```
GET /rest/v1/message_reactions?select=message_id&limit=1
→ HTTP 404
→ { "code": "PGRST205",
    "message": "Could not find the table 'public.message_reactions' in the schema cache" }
```

The same 404 occurs on the 100-id reactions follow-up issued by
`hydrateMessageReactions`.

**Code path**

```js
// supabaseChatService.js
hydrateMessageReactions(...)      // throws when the table query errors
  ← getRoomMessages(...)          // catch → { messages: [], error }
    ← subscribeToRoomMessages     // publishes [] to the room callback
```

**User impact**

In QA, the principal room renders **0 messages** through the Supabase chat
path, even though all 500 rows are present and readable at the data layer.

**Owner action**

The QA schema owner must decide whether `public.message_reactions` (and its
grants/RLS) belongs in QA. This gate does not create it and does not modify the
schema.

---

## 2 · `PRINCIPAL_PUBLIC_HISTORY_WINDOW_LATEST_100_NO_CURSOR`

**Severity:** HIGH
**Scope:** historical consumption coverage

**Evidence**

- `getRoomMessages` clamps `limit` to 100 (`Math.min(Number(limit) || 50, 100)`).
- The principal path has no cursor, `beforeIso`, offset or load-more.
- `ChatPage` passes 160 (registered) or 80 (guest), but
  `supabaseChatService.subscribeToRoomMessages(roomId, callback)` ignores that
  third argument and calls `getRoomMessages(roomId, 100)`.
- Observed: 100 batch rows in the window, 400 outside, 20.0 % coverage.

**User impact**

400 of the 500 imported historical messages cannot be reached from the
principal room UI.

**Owner action**

A cursor/offset contract or a different read surface is required to consume the
full corpus. Not implemented here.

---

## 3 · `APP_WRITE_PATH_USES_NONEXISTENT_REPLY_TO_COLUMN`

**Severity:** HIGH
**Scope:** new-message write compatibility

**Evidence**

- `messages.reply_to` is absent: a direct select returns HTTP 400 /
  PostgreSQL `42703`, hinting at `messages.reply_to_id`.
- `messages.reply_to_id` is present.
- `validateMessagePayload` always returns a `reply_to` key (null or object);
  `sendMessage` inserts that payload.
- The new-vs-historical simulation predicts `REPLY_TO_COLUMN_MISSING`.

**User impact**

A new message sent through the Supabase chat path is predicted to fail with a
PostgREST missing-column error. This gate did **not** attempt a write, so the
finding is static plus schema-probe evidence, not an observed insert failure.

**Owner action**

Reconcile the app payload with the canonical schema (`reply_to_id`) or add the
column. Not changed here.

---

## 4 · `HISTORICAL_REPLY_TO_ID_NOT_MAPPED_TO_REPLY_TO_OBJECT`

**Severity:** MEDIUM
**Scope:** historical reply rendering

**Evidence**

- 33 rows carry `reply_to_id`; all 33 targets resolve, in the same room and
  batch, with a valid chronology, 0 outside batch, 0 self replies.
- `normalizeMessage` reads only `row.reply_to || row.replyTo`.
- The schema has no `reply_to` column, so `replyTo` is null for all 33.
- `ChatMessages` skips `MessageQuote` when `replyTo` is null.

**User impact**

The 33 imported replies render without their quoted target. The message body
and author placeholder still render; there is no crash.

**Owner action**

Map `reply_to_id` to a quote object (or expose a compatible `reply_to`) in a
separate frontend/contract change. Not done here.

---

## Not a named gap

| Observation | Classification |
|---|---|
| Null authors → `Usuario no disponible` | Expected contract behavior, crash-free |
| `historical_author` transported but not rendered | Transport data-minimization observation |
| Gate literal ref has an extra `a` | Verification limitation |
| Anon read denied (401 / 42501) | Expected RLS; authenticated path not exercised |
| External QA writes during repeated runs | Environment-stability observation |
