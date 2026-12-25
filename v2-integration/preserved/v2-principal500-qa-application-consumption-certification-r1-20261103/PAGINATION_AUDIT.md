# Pagination audit

## Application window

| Item | Value |
|---|---|
| Rows in batch | 500 |
| `getRoomMessages` hard cap | 100 |
| Caller limit requested by `ChatPage` | 160 registered / 80 guest |
| Effective limit in the Supabase path | **100** |
| Rows returned by the app request | **100** |
| Batch rows in the window | **100** |
| Batch rows outside the window | **400** |
| Batch coverage | **20.0 %** |
| Window is the latest room window | yes |
| Overlap with the latest 100 batch rows | 100 / 100 |

The app request returns the newest 100 rows (descending), then the app reverses
them. There is no cursor, `beforeIso`, offset or load-more in the public
principal path. `ChatPage` requests 80 or 160 messages, but
`supabaseChatService.subscribeToRoomMessages(roomId, callback)` ignores the
third argument and always calls `getRoomMessages(roomId, 100)`.

The private chat service does have a `beforeIso` cursor
(`getPrivateChatMessagesBefore`), but that contract is not used for
`principal`.

## Read-only traversal (audit, not app)

| Item | Value |
|---|---|
| Predicate | `room_id=eq.principal`, `deleted_at=is.null`, `import_batch=eq.<batch>` |
| Order | `created_at.asc,id.asc` |
| Page size | 100 |
| Pages | 5 |
| Server total | 500 |
| Rows seen | 500 |
| Unique ids | 500 |
| Duplicates | 0 |
| Missing | 0 |

Pages returned 100+100+100+100+100 rows. The first page carried
`Content-Range: 0-99/500` with `Prefer: count=exact`.

## Consequence

The 100-row window is structurally correct but covers only the newest fifth of
the imported corpus. Opening `principal` in the app cannot reach the 400 older
historical messages. This is the **`PRINCIPAL_PUBLIC_HISTORY_WINDOW_LATEST_100_NO_CURSOR`**
named gap.

Reaching the full corpus would require a cursor/offset contract or a different
read surface, which this gate does not implement.

## Interaction with the reactions failure

If the reactions table existed, the app would render the newest 100 and lose
400. In the audited QA state the reactions follow-up fails first, so the
delivered count is **0**, not 100. Both conditions are independent and both are
named.
