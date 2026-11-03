# Realtime dependency review

The top-participants Supabase path subscribes to `postgres_changes` on `messages` and raw `room_presence` and reloads the ranking callback. The presence callback is therefore part of current refresh behavior, while delivery itself remains uncertified. Replacing it with the safe derived presence RPC requires a safe server-side stream or polling contract. Status: **R2_5_STAGE_B3_BLOCKED_BY_REALTIME_PRODUCT_DEPENDENCY** for any claim of equivalent live ranking; deferred for non-core views.
