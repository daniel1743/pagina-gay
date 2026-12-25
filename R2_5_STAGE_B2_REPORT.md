# CHACTIVO V2 — R2_5 Stage B2 Safe List Local Implementation

## Resultado

**R2_5_STAGE_B2_SAFE_LIST_CONTRACT_CERTIFIED_LOCAL; R2_5_STAGE_B2_BLOCKED_BY_REMAINING_CALLER_MIGRATION.** El gateway `r25_safe_profile_list` se instaló y probó en un PostgreSQL throwaway loopback. Aplica `profile_visible`, bloqueo bilateral, allowlist de campos, búsqueda segura, ciudad opcional, orden determinista y cursor.

La matriz aislada confirmó exclusión de perfiles ocultos y bloqueados, búsqueda por ciudad, ciudad nula y ausencia de campos prohibidos. Las pruebas de adapters pasan 5/5 y la suite baseline 70/70. El cluster fue detenido y las fixtures no se conservaron.

## Bloqueos restantes

La aplicación aún contiene callers raw en `userService`, `supabasePresenceService`, `supabasePrivateChatService`, `supabaseChatService` y `topParticipantsService`. Top participants depende de `last_seen_at` y Realtime raw; el histórico hidrata autores desde `profiles`. Esos callers requieren migración adicional o un contrato de producto explícito. No se declara `R2_5_STAGE_B_RAW_CALLER_DEPENDENCY_RESOLVED`.

`npm run build` alcanzó 9.472 módulos y falló en rendering por falta de memoria (`JavaScript heap out of memory`, Windows `VirtualAlloc errno=1455`). El fallo no se atribuye a una regresión del gateway. El root no tiene script typecheck.

## Límites

Producción no fue modificada. No se ejecutó DDL productivo, deploy, Stage C, retiro raw, commit, push, rollback o R3. El SQL es local-only y no es candidato de apply.

**Estados:** `R2_5_STAGE_B2_SAFE_LIST_CONTRACT_CERTIFIED_LOCAL`; `R2_5_STAGE_B2_BLOCKED_BY_REMAINING_CALLER_MIGRATION`.
