# HISTORICAL AUTHOR RESULTS

**Gate:** `V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1`
**Runtime path:** `rooms-ports.ts` → `authorFor()` → `historicalAuthor()`

## 1. Result

```text
HISTORICAL_AUTHORS_SAFE = YES
QA HISTORICAL ROWS      = 500/500
MAPPED                  = 500
FAKE_USERS_CREATED      = NO
CANONICAL AUTHORS       = 0
```

## 2. QA corpus shape

Independent read-only counts:

```text
Principal live rows                     = 500
Rows with author_id IS NULL             = 500
Rows with author_id NOT NULL (sampled)  = 0
```

Every live Principal message in QA is an historical-import row. There are no
real-account authors in this corpus, so the historical path is exercised for
all 500 rows, not a subset.

## 3. Runtime behavior

`authorFor()` checks `author_id` first. When it is null it calls
`historicalAuthor(row['historical_author'])`, which returns:

```text
authorDisplayName        = snapshot username/display name, else "Anónimo histórico"
authorAvatarPresentation = { kind: 'none', alt }
authorProfileId          = null
attribution              = 'historical_snapshot'
canOpenAuthorProfile     = false
canRequestPrivateChat    = false
canStartPrivateChat      = false
```

No profile lookup, no `person_card` RPC, no user fabrication. The traversal
counted 500 items whose author satisfied
`attribution === 'historical_snapshot' && authorProfileId === null`.

## 4. No creation

Read-only profile count before and after:

```text
profiles_before = 36
profiles_after  = 36
user_creations  = 0
profile_creations = 0
auth_writes     = 0
```

The viewer used by `rooms-ports.uidOf` is an existing eligible profile, not a
historical author and not a newly created account. Its identity is recorded
only as SHA-256/16 `ca3ed7ced1c5efd4`.

## 5. Privacy

Historical snapshots may contain usernames. The harness discarded every
`AuthorVM`; it recorded only booleans and counters. No name, photo, bio or
profile id appears in this package.

Raw evidence: `QA_RUNTIME_TRAVERSAL_RAW.json` (`historical_authors` block).
