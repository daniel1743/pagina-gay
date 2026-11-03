# Top participants contract forensics

`fetchSupabaseTopParticipants` currently reads messages, raw profiles and `room_presence.is_online,last_seen_at`. Presence determines inclusion: only users online and seen within **2 minutes** enter the active set. `activityScore` is the message count; display ordering then uses activity score, message count, exact `lastMessageAtMs`/`lastPresenceAtMs` in the general path, and username tie-breaks. Raw Realtime room presence triggers reloads.

This is not presentation-only. Replacing the two-minute exact threshold with the approved `ACTIVE_NOW`/`ACTIVE_RECENTLY` states changes inclusion and potentially ordering. The approved presence RPC also does not provide a room-scoped stream. Status: **R2_5_STAGE_B3_BLOCKED_BY_PRODUCT_RANKING_CONTRACT**. Daniel must choose whether to accept derived-state ranking, define a safe aggregate, or remove presence from ranking.
