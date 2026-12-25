# CHACTIVO V2 — R2_5 Stage B Caller Migration Preparation

## Resultado

**R2_5_STAGE_B_BLOCKED_BY_RAW_CALLER_DEPENDENCY.** Stage A está aplicado y sus dos RPC seguras existen en producción, pero los callers soportados todavía consumen `profiles` y `room_presence` directamente. También dependen de `last_seen_at`, `in_private_with` y `comuna` de presencia. Sin adaptar esos callers no se puede congelar ni certificar un candidato Stage B.

La recaptura productiva fue read-only, con TLS `verify-full`, proyecto `uvggszuvxdrdbaaedqyr`, funciones Stage A presentes y gates R2_1, users P0, R2_2, R2_3, R2_4, B01 y PROFILES_F1 preservados. Mutaciones productivas y filas de negocio leídas: 0.

## Callers bloqueantes

- `people.list` y `profile.get`: `src/services/userService.js`, SELECT raw de `profiles`.
- `profile.getOwn`: `src/services/supabaseProfileService.js`, ruta propia separada; requiere comprobar campos privados antes de migrar.
- `ahora.getSummary` y presencia de sala: `src/services/supabasePresenceService.js`, SELECT raw de `room_presence`, timestamps y campos sensibles.
- `privateChat.list`: `src/services/supabasePrivateChatService.js`, hidratación raw de perfiles.
- Author adapter histórico y discovery/top participants: relaciones raw y fallback a perfiles/presencia.

La regla del packet bloquea cualquier caller soportado desconocido o que requiera campos raw. No se añadió fallback raw, no se retiraron políticas raw y no se desplegó frontend.

## Validación

`npm test` pasó 70 tests en 7 archivos. El paquete raíz no define `npm run typecheck`; por ello typecheck queda no disponible. `npm run build` inició y pasó la guarda de secretos, pero se detuvo durante la fase de transformación y no se certifica como PASS. No se creó un candidato de código exacto ni un hash agregado.

## Estado y siguiente gate

No se emiten `R2_5_STAGE_B_CALLER_MIGRATION_CANDIDATE_CERTIFIED`, `R2_5_STAGE_B_LOCAL_QA_PASS`, `R2_5_STAGE_B_DEPLOYMENT_RUNBOOK_READY` o autorización de despliegue. Stage C, retiro raw, rollback de Stage A, deploy, commit, push y R3 siguen fuera de alcance.

El siguiente paso es implementar adapters RPC seguros y migrar cada caller dentro de un worktree controlado; después repetir QA de payloads, filtros, paginación, errores, histórico y presencia.
