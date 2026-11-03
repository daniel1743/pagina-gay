# R2_5 Stage B1 — Safe adapter implementation

Added `src/services/r25SafeReadService.js` with centralized `r25_safe_profile_read` and `r25_safe_presence_read` calls. It maps only approved fields/states and throws on RPC errors; there is no raw relation fallback. The adapter is locally tested but cannot certify full caller migration because the production profile RPC has no list/search/pagination operation.
