# CH-01 A5.2 — CLASIFICACIÓN EXACTA DEL DELTA (93/93)

```
source:    CH01_A52_PRE_STEP2_MANIFEST.json (owner-provided)
manifest:  id CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE · pre_step2 · uvggszuvxdrdbaaedqyr
objects:   93
unresolved: 0
```

| # | Sección | Objeto | pre.exists | Clase |
|---|---|---|---|---|
| 1 | tables | `public.private_message_receipts` | false | **CREATED** |
| 2 | columns | `public.messages.client_id` | true | **PRE_EXISTING_NOOP** |
| 3 | columns | `public.messages.deleted_at` | false | **CREATED** |
| 4 | columns | `public.messages.edited_at` | false | **CREATED** |
| 5 | columns | `public.messages.media_path` | false | **CREATED** |
| 6 | columns | `public.messages.media_bucket` | false | **CREATED** |
| 7 | columns | `public.messages.media_mime` | false | **CREATED** |
| 8 | columns | `public.messages.media_size` | false | **CREATED** |
| 9 | columns | `public.profiles.is_premium` | false | **CREATED** |
| 10 | columns | `public.profiles.verified` | false | **CREATED** |
| 11 | columns | `public.profiles.role` | false | **CREATED** |
| 12 | columns | `public.profiles.profile_visible` | false | **CREATED** |
| 13 | columns | `public.conversations.kind` | false | **CREATED** |
| 14 | columns | `public.conversations.direct_key` | false | **CREATED** |
| 15 | columns | `public.conversations.last_message_id` | false | **CREATED** |
| 16 | columns | `public.conversations.last_message_at` | false | **CREATED** |
| 17 | columns | `public.conversations.last_message_preview` | false | **CREATED** |
| 18 | columns | `public.conversations.last_message_type` | false | **CREATED** |
| 19 | columns | `public.conversations.last_message_sender_id` | false | **CREATED** |
| 20 | columns | `public.conversation_members.left_at` | false | **CREATED** |
| 21 | columns | `public.conversation_members.muted` | false | **CREATED** |
| 22 | columns | `public.private_messages.sender_id` | false | **CREATED** |
| 23 | columns | `public.private_messages.client_id` | false | **CREATED** |
| 24 | columns | `public.private_messages.reply_to` | false | **CREATED** |
| 25 | columns | `public.private_messages.deleted_at` | false | **CREATED** |
| 26 | columns | `public.private_messages.edited_at` | false | **CREATED** |
| 27 | columns | `public.private_messages.media_path` | false | **CREATED** |
| 28 | columns | `public.private_messages.media_bucket` | false | **CREATED** |
| 29 | columns | `public.private_messages.media_mime` | false | **CREATED** |
| 30 | columns | `public.private_messages.media_size` | false | **CREATED** |
| 31 | columns | `public.private_requests.conversation_id` | false | **CREATED** |
| 32 | constraints | `public.messages.messages_author_id_fkey` | false | **CREATED** |
| 33 | constraints | `public.private_messages.private_messages_sender_id_fkey` | false | **CREATED** |
| 34 | constraints | `public.conversations.conversations_last_message_sender_id_fkey` | false | **CREATED** |
| 35 | indexes | `public.messages_room_created_idx` | true | **PRE_EXISTING_NOOP** |
| 36 | indexes | `public.messages_author_created_idx` | true | **PRE_EXISTING_NOOP** |
| 37 | indexes | `public.private_messages_conversation_created_idx` | true | **PRE_EXISTING_NOOP** |
| 38 | indexes | `public.private_messages_sender_created_idx` | false | **CREATED** |
| 39 | indexes | `public.conversation_members_user_idx` | true | **PRE_EXISTING_NOOP** |
| 40 | indexes | `public.private_message_receipts_user_idx` | false | **CREATED** |
| 41 | indexes | `public.messages_room_author_client_uidx` | false | **CREATED** |
| 42 | indexes | `public.private_messages_conversation_sender_client_uidx` | false | **CREATED** |
| 43 | indexes | `public.conversations_direct_key_uidx` | false | **CREATED** |
| 44 | indexes | `public.private_requests_open_pair_idx` | false | **CREATED** |
| 45 | functions | `public.is_conversation_member(uuid, uuid)` | false | **CREATED** |
| 46 | functions | `public.get_or_create_direct_conversation(uuid)` | false | **CREATED** |
| 47 | functions | `public.mark_private_message_receipts(uuid, uuid[], boolean)` | false | **CREATED** |
| 48 | functions | `public.mark_private_conversation_read(uuid)` | false | **CREATED** |
| 49 | functions | `public.send_private_message(uuid, text, text, text, text, text, text, integer, jsonb)` | false | **CREATED** |
| 50 | functions | `public.send_private_message(uuid, text, text, text, text, text, text, integer)` | false | **PRE_EXISTING_NOOP** |
| 51 | functions | `public.send_private_request(uuid, text)` | false | **CREATED** |
| 52 | functions | `public.respond_private_request(uuid, boolean)` | false | **CREATED** |
| 53 | functions | `public.protect_profile_system_fields()` | false | **CREATED** |
| 54 | policies | `public.messages.messages_select_public` | false | **CREATED** |
| 55 | policies | `public.messages.messages_insert_self` | false | **CREATED** |
| 56 | policies | `public.messages.messages_update_self` | false | **CREATED** |
| 57 | policies | `public.messages.messages_delete_self` | false | **CREATED** |
| 58 | policies | `public.message_reactions.message_reactions_select_public` | false | **CREATED** |
| 59 | policies | `public.message_reactions.message_reactions_owner` | false | **CREATED** |
| 60 | policies | `public.conversations.conversations_member_select` | false | **CREATED** |
| 61 | policies | `public.conversations.conversations_create_self` | false | **CREATED** |
| 62 | policies | `public.conversations.conversations_owner_update` | true | **REPLACED** |
| 63 | policies | `public.conversation_members.conversation_members_member_select` | false | **CREATED** |
| 64 | policies | `public.conversation_members.conversation_members_self_insert` | true | **REPLACED** |
| 65 | policies | `public.conversation_members.conversation_members_self_update` | true | **REPLACED** |
| 66 | policies | `public.private_messages.private_messages_member_select` | false | **CREATED** |
| 67 | policies | `public.private_messages.private_messages_member_insert` | true | **REPLACED** |
| 68 | policies | `public.private_messages.private_messages_sender_update` | false | **CREATED** |
| 69 | policies | `public.private_messages.private_messages_sender_delete` | false | **CREATED** |
| 70 | policies | `public.private_message_receipts.private_message_receipts_member_select` | false | **CREATED** |
| 71 | policies | `public.room_presence.room_presence_select_public` | false | **CREATED** |
| 72 | policies | `public.room_presence.room_presence_owner` | false | **CREATED** |
| 73 | policies | `public.notifications.notifications_owner_select` | false | **CREATED** |
| 74 | policies | `public.notifications.notifications_owner_update` | false | **CREATED** |
| 75 | rls | `public.messages` | true | **PRE_EXISTING_NOOP** |
| 76 | rls | `public.message_reactions` | true | **PRE_EXISTING_NOOP** |
| 77 | rls | `public.conversations` | true | **PRE_EXISTING_NOOP** |
| 78 | rls | `public.conversation_members` | true | **PRE_EXISTING_NOOP** |
| 79 | rls | `public.private_messages` | true | **PRE_EXISTING_NOOP** |
| 80 | rls | `public.private_message_receipts` | false | **CREATED** |
| 81 | rls | `public.room_presence` | true | **PRE_EXISTING_NOOP** |
| 82 | rls | `public.notifications` | true | **PRE_EXISTING_NOOP** |
| 83 | realtime | `public.messages` | true | **PRE_EXISTING_NOOP** |
| 84 | realtime | `public.message_reactions` | false | **CREATED** |
| 85 | realtime | `public.private_messages` | true | **PRE_EXISTING_NOOP** |
| 86 | realtime | `public.private_message_receipts` | false | **CREATED** |
| 87 | realtime | `public.room_presence` | false | **CREATED** |
| 88 | realtime | `public.notifications` | false | **CREATED** |
| 89 | tableGrants | `public.messages` | true | **PRE_EXISTING_NOOP** |
| 90 | tableGrants | `public.conversations` | true | **REPLACED** |
| 91 | tableGrants | `public.conversation_members` | true | **REPLACED** |
| 92 | tableGrants | `public.private_message_receipts` | false | **CREATED** |
| 93 | triggers | `public.profiles.profiles_protect_system_fields` | false | **CREATED** |

## Recuento

- CREATED: **71**
- REPLACED: **6**
- PRE_EXISTING_NOOP: **16**
- DROPPED_BY_STEP2: **0**

> Derivada exclusivamente del manifiesto exacto y del delta declarativo.
