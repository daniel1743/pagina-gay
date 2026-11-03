# Historical author contract forensics

The message schema and current services retain `author_id`, message content and timestamps. They do not contain a stored immutable display name/avatar snapshot. `supabaseChatService` embeds `author:profiles`; private chat fetches profiles by sender IDs. Therefore history currently depends on live profile hydration for author name/avatar.

After a block, live profile and presence hydration is forbidden. The safe single-profile RPC can return unavailable, but then the existing UI loses the author display. Adding persisted author snapshots would be a new product/data contract and is not introduced here. Status: **R2_5_STAGE_B3_BLOCKED_BY_HISTORICAL_AUTHOR_CONTRACT**.
