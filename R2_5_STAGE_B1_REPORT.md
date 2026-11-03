# CHACTIVO V2 — R2_5 Stage B1 Safe Caller Adapter Implementation

## Resultado

**R2_5_STAGE_B1_BLOCKED_BY_SAFE_LIST_CONTRACT; CENTRAL_ADAPTER_IMPLEMENTED_LOCAL.** Se añadió un adapter central para `r25_safe_profile_read` y `r25_safe_presence_read`. El adapter sólo consume las superficies aprobadas, elimina campos sensibles y falla cerrado ante errores; no tiene fallback a `profiles` o `room_presence`.

La migración completa queda bloqueada porque `r25_safe_profile_read(uuid,uuid)` sólo permite leer un sujeto por llamada. No existe un RPC seguro de lista/búsqueda/paginación para `people.list`, discovery o top participants. Esos callers no pueden migrarse sin inventar una fuente o reintroducir SELECT raw. Los callers privados/históricos también mantienen hidratación raw y requieren una decisión/adaptador de autor histórico.

## Cambios locales

- `src/services/r25SafeReadService.js`: adapter central de perfil/presencia, normalización allowlist y fail-closed.
- `tests/r25-safe-read-adapter.test.js`: tres pruebas focused del adapter.

No se modificó producción, Stage A, Stage C, policies raw, frontend desplegado, commit, push o deploy.

## Validación

Las pruebas focused pasan **3/3**. La suite baseline existente pasa **70/70**. El paquete raíz no tiene script `typecheck`. `npm run build` pasó la guarda de secretos pero no completó la transformación, por lo que no se declara PASS. La scan posterior conserva callers raw en `userService`, `supabasePresenceService`, `supabasePrivateChatService`, `supabaseChatService` y `topParticipantsService`.

## Estado

No se emiten `R2_5_STAGE_B_RAW_CALLER_DEPENDENCY_RESOLVED`, `R2_5_STAGE_B_CALLER_MIGRATION_CANDIDATE_CERTIFIED`, `R2_5_STAGE_B_LOCAL_QA_PASS` ni autorización de deployment. Stage C, retiro raw, rollback, deploy y R3 siguen prohibidos.

Siguiente decisión de producto/backend: añadir una superficie segura server-side de lista/búsqueda/paginación o aceptar que esos callers no forman parte del contrato Stage B. Después deberá repetirse la migración y QA completa.
