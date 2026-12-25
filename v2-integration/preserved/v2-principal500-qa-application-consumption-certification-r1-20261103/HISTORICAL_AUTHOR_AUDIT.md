# Historical author audit

## Contract

`supabaseChatService.resolveAuthorsForRows` calls
`resolveHistoricalAuthors(client, viewerId, authorIds)`.

`r25SafeReadService` is deliberate:

- no raw `profiles` fallback;
- a missing, hidden, blocked or failed profile resolves to the neutral
  placeholder;
- `resolveHistoricalAuthor(null authorId)` returns
  `{ id: null, name: 'Usuario no disponible', avatar: null, available: false }`
  without any network call.

`normalizeMessage(row, author)` then maps:

- `username = safeAuthor.name`
- `avatar = safeAuthor.available ? safeAuthor.avatar : null`
- `authorAvailable = safeAuthor.available === true`

## Observed

| Item | Value |
|---|---|
| Rows | 500 |
| `author_id = null` | **500** |
| `author_id` non-null | 0 |
| VM `username = "Usuario no disponible"` | **500 / 500** |
| `authorAvailable = true` | 0 |
| `avatar` non-null | 0 |
| Crashes | **0** |
| Safe RPC calls triggered by null authors | **0** |

The author id set is empty after filtering falsy values, so
`resolveHistoricalAuthors` returns an empty map and issues no
`r25_safe_profile_read` call. `normalizeMessage` receives `undefined` and
applies the placeholder. This is the null-author-safe path the gate requires.

**Result: NULL_AUTHOR_SAFE = YES.**

## Historical snapshot boundary

All 500 rows also carry `historical_author`, with these keys present across the
corpus:

```
identity_status
legacy_avatar_blurred
legacy_avatar_variant
legacy_display_name
profile_available
```

- `historical_author` is **not** read by `normalizeMessage`.
- `snapshot_rendered = false`: the UI never shows the legacy display name.
- The snapshot is transported to the client because the app selects `*`.
- Values are deliberately **not** recorded in this evidence (no PII).

The snapshot therefore does not leak into the message VM, but it is present in
the REST response. If data minimization is required at the transport layer, a
narrower `select` or a projection would be needed. That is a privacy
observation for the schema/API owner, not a change made by this gate.

## Why every author is null

The QA import ran with the null-author policy: no certified Production identity
map was applied, so `author_id` was set to `null` for all 500 rows and the
legacy snapshot was preserved. No QA profiles were created or modified by this
gate.
