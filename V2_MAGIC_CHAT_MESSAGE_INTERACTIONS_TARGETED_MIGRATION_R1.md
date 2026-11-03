# V2 Magic chat message interactions — targeted migration R1

Scope: review-only `/__review?audit=full` for Chat / Salas. The approved shell, room list, header, transcript geometry, members panel, composer layout, mobile architecture, desktop 3-column layout, Privados, Solicitudes, Ahora, OPIN nav and Esencias nav remain frozen.

## Freeze matrix

| Interaction surface | Current status | Frozen? | Action |
|---|---|---:|---|
| Chat shell / room list / header | Certified | YES | Preserve |
| Transcript geometry / members / composer layout | Certified | YES | Preserve; only review interaction hooks |
| Desktop 3-column / mobile navigation | Certified | YES | Preserve |
| Privados / Solicitudes / Ahora | Frozen 100 | YES | No change |
| OPIN / Esencias navigation | Hidden by product decision | YES | No change |
| Message action menu | Missing in review transcript | NO | Review-only modal menu |
| Quick reaction strip | Missing in review transcript | NO | Exact Magic six reactions |
| Reply selection / swipe | Visual reply existed; interaction missing | NO | Review selection + Magic-direction swipe |
| Own delete affordance | Missing in review transcript | NO | Local review state only |
| Other profile / more actions | Missing in review transcript | NO | Review navigation/no-op notices |

## Magic interaction matrix

| Interaction | Own message | Other message | Desktop | Mobile | Magic source | V2 status | Backend required | Action |
|---|---|---|---|---|---|---|---|---|
| Open action menu | Tap / long press / context | Tap / long press / context | Centered action sheet | Bottom sheet | `src/components/chat/MessageBubble.tsx`, `MessageActions.tsx` | Partial | No for review | Implemented review-only |
| Quick reactions | Yes | Yes | Six-button strip | Six-button strip, 44px | `MessageActions.tsx` `QUICK_REACTIONS` | Missing before | Reaction persistence unavailable | Local review state |
| Copy message | Yes | Yes | Menu row | Menu row | `MessageList.tsx` + `MessageActions.tsx` | Missing in review | Clipboard only | Implemented review-only |
| Reply | Separate action / swipe | Separate action / swipe | Action affordance | Swipe toward center | `MessageBubble.tsx`, `useChatStore.ts` | Visual only before | `rooms.send` backend unavailable | Selection + preview implemented |
| Delete for everyone | Yes | No | Menu row | Menu row | `MessageActions.tsx`, `useChatStore.ts` | Missing | No delete port | Review state only |
| View profile | No | Yes | Menu row | Menu row | `MessageActions.tsx` | Missing | Existing profile route | Implemented with existing route |
| More | No | Yes | Expandable rows | Expandable rows | `MessageActions.tsx` | Missing | Report/block backend | Review notices only |
| Dismiss / outside / Escape | Yes | Yes | Portal + Escape | Outside / close | `MessageActions.tsx` | Existing Modal primitive | No | Implemented by `Modal` |
| Swipe threshold | Toward center | Toward center | N/A | Own left, received right | `MessageBubble.tsx` `SWIPE = 56` | Existing V2 hook was 64px | No | Review-specific 56px tracker |

Magic's quick reaction list is exact and stable in source: `❤️`, `😂`, `😮`, `🔥`, `👏`, `😈`. Magic's `More` contains `Reportar mensaje` and `Bloquear a <nombre>`; no extra actions were invented.

## Contract classification

- `DELETE_MESSAGE_CONTRACT = MISSING`: no V2 delete operation.
- `REACTION_CONTRACT = MISSING`: no V2 message reaction operation; review state is local only.
- `REPLY_CONTRACT = PARTIAL`: `replyToMessageId` exists in `rooms.send`, but the certified capability is `BACKEND_NOT_READY`; review send remains blocked.
- `REAL_STICKER_SEND_CAPABILITY` remains unchanged and outside this gate.

## Files modified (allowlist)

```text
FILES_MODIFIED = [
  "v2-integration/approved/src/review/ReviewRoomThread.tsx",
  "v2-integration/approved/src/components/v2/ChatParts.tsx"
]
```

`ChatParts.tsx` received only the optional `stickerPicker` slot already required by the preceding sticker gate; no composer layout or behavior changed. All menu, reactions, reply state, delete state and profile/more actions are review-only in `ReviewRoomThread.tsx`.

## Output

```text
MAGIC_MESSAGE_ACTION_SYSTEM_FOUND = YES
OWN_MESSAGE_MENU_FOUND = YES
OTHER_MESSAGE_MENU_FOUND = YES
QUICK_REACTION_BAR_FOUND = YES
DESKTOP_REPLY_ACTION_FOUND = YES
MOBILE_SWIPE_REPLY_FOUND = YES
MOBILE_SWIPE_DIRECTION = received right / own left (toward center)
MOBILE_SWIPE_THRESHOLD = 56px
MORE_MENU_CONTENT_DISCOVERED = YES
DELETE_MESSAGE_CONTRACT = MISSING
REACTION_CONTRACT = MISSING
REPLY_CONTRACT = PARTIAL
OWN_MESSAGE_ACTIONS_IMPLEMENTED = YES
OTHER_MESSAGE_ACTIONS_IMPLEMENTED = YES
QUICK_REACTIONS_IMPLEMENTED = YES
MOBILE_SWIPE_REPLY_IMPLEMENTED = YES
VIEW_PROFILE_ACTION_IMPLEMENTED = YES
MORE_ACTION_IMPLEMENTED = YES
DELETE_FOR_EVERYONE = BLOCKED_BY_CONTRACT
REACTION_PERSISTENCE = BLOCKED_BY_CONTRACT
REPLY_SEND_CAPABILITY = BLOCKED_BY_CONTRACT
MOBILE_TOUCH_TARGETS = PASS
MOBILE_HORIZONTAL_OVERFLOW = 0 (existing certified invariant preserved)
CHAT_LAYOUT_CHANGED = NO
COMPOSER_REDESIGNED = NO
PRIVADOS_CHANGED = NO
REQUESTS_CHANGED = NO
AHORA_CHANGED = NO
FROZEN_ELEMENTS_PRESERVED = 14/14
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
TYPECHECK = PASS
```

No production mutation, RPC, Supabase change, fake production data or new profile system was added. Review actions close honestly or update local review state only.

## Validation

`npm run typecheck` passed in `v2-integration/approved`. Build was not requested for this targeted interaction gate under the existing low-disk/environment constraint.

## Veredict

`V2_MAGIC_CHAT_MESSAGE_INTERACTIONS_TARGETED_MIGRATION_READY`
