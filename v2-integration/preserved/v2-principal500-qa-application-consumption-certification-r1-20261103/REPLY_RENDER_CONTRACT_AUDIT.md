# Reply render contract audit

## Data layer

| Item | Value |
|---|---|
| Rows with `reply_to_id` | **33** |
| Targets resolved by `id` | **33 / 33** |
| Targets in `principal` | 33 / 33 |
| Targets in the same batch | 33 / 33 |
| Targets outside the batch | **0** |
| Target timestamp ≤ reply timestamp | **33 / 33** |
| Self replies | **0** |
| Raw `reply_to` column present | **NO** |
| Raw `reply_to_id` column present | **YES** |

The reply graph itself is intact and internally consistent.

## Browser mapper

`normalizeMessage` line 73:

```js
replyTo: normalizeReplyTo(row.reply_to || row.replyTo),
```

`normalizeReplyTo` expects an object shaped like:

```js
{ messageId | id, username, content, type }
```

The QA rows have no `reply_to` column (a request for it returns HTTP 400 /
PostgreSQL `42703`, hinting at `reply_to_id`). They do have `reply_to_id`.
The mapper never reads `reply_to_id`.

Therefore:

- `row.reply_to` → `undefined`
- `row.replyTo` → `undefined`
- `normalizeReplyTo(undefined)` → `null`

Observed over the real 500-row corpus:

| Item | Value |
|---|---|
| `vm_reply_to_non_null` | **0** |
| `app_quote_rendered` | **0** |
| `app_quote_lost` | **33 / 33** |
| Render crashes | **0** |

## UI behavior

`ChatMessages.jsx:1077`:

```jsx
{message.replyTo && (
  <MessageQuote replyTo={message.replyTo} onJumpToMessage={handleJumpToMessage} />
)}
```

A null `replyTo` simply omits the quote block. The message body, author
placeholder, timestamp and reactions path continue normally. This is why the
defect is a content/context loss, not a crash.

## Named gap

**`HISTORICAL_REPLY_TO_ID_NOT_MAPPED_TO_REPLY_TO_OBJECT`** (MEDIUM)

The 33 imported replies render without their quoted target. Fixing it would
require either a mapper that resolves `reply_to_id` to a quote object or a
schema/view that exposes `reply_to`. Neither is done in this gate.

## Related write-path gap

The same column mismatch affects new writes:
`validateMessagePayload` always includes `reply_to` in the insert payload, but
the schema has no such column. See `MESSAGE_SHAPE_AUDIT.md` and
`NAMED_GAPS.md` (`APP_WRITE_PATH_USES_NONEXISTENT_REPLY_TO_COLUMN`).
