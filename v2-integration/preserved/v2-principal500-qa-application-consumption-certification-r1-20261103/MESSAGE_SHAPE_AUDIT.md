# Message shape audit

## Historical corpus through the real mapper

The audit runs a faithful local replica of `supabaseChatService.normalizeMessage`
on each of the 500 real rows, with a null author.

| Item | Value |
|---|---|
| Rows evaluated | **500** |
| VM errors | **0** |
| Required VM keys | **26** |
| Exact key-set match | **500 / 500** |
| Type distribution | `text: 500` |
| Empty content | **0** |
| Media rows | 0 |
| `client_id` rows | 0 |
| `edited_at` rows | 0 |

VM key set:

```
id, clientId, client_id, roomId, room_id, userId, user_id,
senderUid, sender_uid, username, avatar, authorAvailable,
content, type, messageType,
mediaPath, mediaBucket, mediaMime, mediaSize,
timestamp, timestampMs, createdAt, editedAt, deletedAt,
replyTo, reactions
```

Every row produces finite `timestampMs`, a 5-key `reactions` object with zeros,
`type = "text"`, `roomId = "principal"`, and the null-author placeholder.

## New vs historical shape

A synthetic "new" row was normalized with an available author and a
`reply_to` object. No insert was performed.

| Property | Historical | New (simulated) |
|---|---|---|
| VM key set | 26 keys | **identical** |
| `userId` | null | UUID |
| `username` | `Usuario no disponible` | `Usuario` |
| `authorAvailable` | false | true |
| `avatar` | null | null |
| `clientId` | null | `client-1` |
| `replyTo` | **null** (reads `reply_to_id`) | **object** (reads `reply_to`) |

The normalizer is shape-stable: both paths produce the same VM key set. The
difference is entirely in the source columns.

## Schema compatibility finding

| Probe | Result |
|---|---|
| `messages.reply_to_id` | present |
| `messages.reply_to` | **absent** (`42703`) |
| `sendMessage` / `validateMessagePayload` insert payload | always includes `reply_to` (null or object) |
| Predicted write compatibility | **`REPLY_TO_COLUMN_MISSING`** |

A new message written through the Supabase chat path would include a `reply_to`
key that the audited schema does not have. PostgREST rejects unknown columns on
insert, so that path is predicted to fail until the app or schema is
reconciled. This gate did **not** attempt a write, so the finding is based on
the column probe plus the static payload shape.

Named gap: **`APP_WRITE_PATH_USES_NONEXISTENT_REPLY_TO_COLUMN`** (HIGH, new
message write compatibility).

## Note on the null `replyTo` in historical rows

This is not a shape error: `replyTo` is a nullable VM field and the UI guards
it. It is recorded separately as the reply-context gap in
`REPLY_RENDER_CONTRACT_AUDIT.md`.
