# RUNTIME IMPORT GRAPH

**Gate:** `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1`
**Scope:** Principal message reads, writes, pagination/history, reply mapping,
reaction hydration, reconstructed from a production V2 entrypoint.

## 1. Answers

```text
V2_RUNTIME_CONSUMPTION_FILE =
  C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\approved\src\v2\rooms-ports.ts

ROOT_SRC_SUPABASE_CHAT_SERVICE_USED_BY_V2 = NO

IMPORT_CHAIN_CERTIFIED = YES (V2 chain is complete and physically bounded to approved/src)
```

## 2. Entrypoints

The production Principal thread is the TanStack Start route:

```text
C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\approved\src\routes\_app\chat\salas\$threadId.tsx
```

The list route is:

```text
C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\approved\src\routes\_app\chat\salas\index.tsx
```

Both live under the V2 canonical project whose `package.json` is
`chactivo-v2-presentation`. The alias `@/*` is mapped to `./src/*` inside
`approved` by `approved/tsconfig.json` and by the TanStack/Lovable Vite config;
`approved/tsconfig.json` includes only `src/**/*.ts` and `src/**/*.tsx` from
that project.

## 3. Read chain

```text
approved/src/routes/_app/chat/salas/$threadId.tsx
  RoomBody()
    useOp('rooms.listMessages', { roomId, cursor: null, limit })
      -> approved/src/v2/runtime.tsx
           useOp() -> useOpRaw() -> resources.get()
             -> approved/src/v2/resources.ts
                  adapter.invoke(op, input, { scopeRevision, signal })
                    -> ports.invoke(...)
                       ports = gatePorts(
                         attachRoomsPorts(
                           attachProfilePeopleSafetyPorts(
                             attachOnboardingPorts(
                               attachPhotoRuntimePorts(
                                 attachAuthSessionPorts(createUnavailablePorts(), authSession),
                                 ...),
                               ...),
                             ...),
                           { rest, accessToken: authSession.getAccessToken }),
                       )
                         -> approved/src/v2/availability.ts  gatePorts (manifest gate)
                         -> approved/src/v2/rooms-ports.ts  attachRoomsPorts.invoke
                              case 'rooms.listMessages': listMessages(...)
                                -> eligible()        RPC is_eligible
                                -> activeRoom()      GET /rest/v1/rooms
                                -> GET /rest/v1/messages
                                     select: id, room_id, author_id, content,
                                             message_type, media_path, created_at,
                                             deleted_at, reply_to_id,
                                             legacy_source, historical_author
                                     room_id=eq.<room>
                                     deleted_at=is.null
                                     order=created_at.asc,id.asc
                                     limit=<limit+1>
                                -> authorFor()       RPC person_card
                                -> replyFor()        GET /rest/v1/messages?id=eq.<reply>
                                -> mapMessage()      builds MessageVM
```

`rooms.listMessages` is certified `CERTIFIED_AVAILABLE` in
`approved/src/contracts/capabilities.json`. The gate therefore delegates to the
implementation above rather than failing closed.

## 4. Write chain

```text
approved/src/routes/_app/chat/salas/$threadId.tsx
  <Composer onSend={...}>
    -> approved/src/components/v2/ChatParts.tsx  Composer
         onSend({ content, clientId, clientMutationId, replyToMessageId })
    -> route handler:
         ports.invoke('rooms.send', {
           roomId, content, clientId, clientMutationId,
           mediaObjectId: null, replyToMessageId,
         }, { scopeRevision })
           -> gatePorts
           -> approved/src/v2/rooms-ports.ts  send()
                -> eligible()                 RPC is_eligible
                -> activeRoom()               GET /rest/v1/rooms
                -> reply target validation    GET /rest/v1/messages?id=eq.<reply>&room_id=eq.<room>
                -> POST /rest/v1/messages
                     body: {
                       id: clientId,
                       room_id: roomId,
                       author_id: viewer,
                       content,
                       message_type: 'text',
                       reply_to_id: replyToMessageId,
                     }
```

The write body has **no** `reply_to` key. `rooms.send` is certified
`CERTIFIED_AVAILABLE`.

## 5. Pagination / history

Implementation: `approved/src/v2/rooms-ports.ts`

- Input cursor type: `{ cursor?: unknown, limit?: unknown }`.
- `messageCursorOf(value)` parses `"<createdAt>|<uuid>"`; malformed input is
  `INVALID_INPUT`.
- Page size is validated 1..100 (`HARD_LIMIT_MAX = 100`).
- Query orders `created_at.asc,id.asc` and requests `limit + 1`.
- Continuation filter:
  `or=(created_at.gt."<time>",and(created_at.eq."<time>",id.gt."<id>"))`.
- `nextCursor` is `"<last.createdAt>|<last.id>"` when the extra row exists,
  otherwise `null`.
- The UI consumes the cursor through `useOp('rooms.listMessages', ...)`; the
  read is not a single fixed-size request.

## 6. Reply mapping

Read side:

- `MESSAGE_SELECT` includes `reply_to_id`, `historical_author`,
  `legacy_source`.
- `mapMessage()` calls `replyFor()`, which reads the target row by `id`,
  rejects deleted targets, resolves the target author, and returns
  `{ messageId, authorName, preview, unavailable }`.
- `MessageVM.reply` is rendered by `ChatParts.tsx` (`m.reply` block, line ~359).

Write side:

- `Composer` supplies `replyToMessageId` from the selected `MessageVM.id`.
- `send()` validates that the target exists in the same room and is not deleted.
- The inserted column is `reply_to_id`; `reply_to` does not exist in the V2
  write payload.

## 7. Reaction hydration

```text
REACTION_HYDRATION_PATH_IN_V2 = NONE
MESSAGE_REACTIONS_READS_IN_V2_RUNTIME = 0
```

The V2 contract (`approved/src/contracts/ports.ts`) exposes no reaction
operation for room messages. `approved/src/components/v2/ChatParts.tsx` has no
reaction control. No file under `approved/src` reads `message_reactions`; the
matches for the word "reaction" are OPIN reactions, review fixtures, or product
rules.

GAP-01 is therefore not a failure mode in V2: base messages cannot be discarded
by a reaction-hydration throw because no reaction hydration is performed. The
same corpus still renders with all base messages.

## 8. Proof that root `src/services/supabaseChatService.js` is not in the V2 chain

1. Full-text search of `approved/src`, `approved/scripts`, and `approved/tools`
   for `supabaseChatService`: **0 matches**.
2. No relative import from `approved/src` escapes to the repository root `src/`;
   no `@/services/*` import exists.
3. `approved/tsconfig.json` includes only `src/**/*.ts` and `src/**/*.tsx` of
   the approved project; `@/*` resolves to `approved/src/*`.
4. No symlink exists under `approved/src`.
5. The prepared verifier, run with `--source-root approved`, cannot find
   `src/services/supabaseChatService.js` and returns
   `0/4 NOT_RUN (SOURCE_SERVICE_NOT_FOUND)`.
6. The same verifier run at the repository root loads exactly
   `gay chat/src/services/supabaseChatService.js`
   (`sha256 0453aa9f24b8985397e0a6d00256e03ff76579b9527560fa47709251f193b79b`).

Conclusion:

```text
ROOT_SRC_SUPABASE_CHAT_SERVICE_USED_BY_V2 = NO
```
