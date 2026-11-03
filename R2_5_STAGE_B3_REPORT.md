# CHACTIVO V2 — R2_5 Stage B3 Remaining Caller Reconciliation

## Resultado

**R2_5_STAGE_B3_BLOCKED_BY_PRODUCT_RANKING_CONTRACT; R2_5_STAGE_B3_BLOCKED_BY_HISTORICAL_AUTHOR_CONTRACT; R2_5_STAGE_B3_BLOCKED_BY_REALTIME_PRODUCT_DEPENDENCY.** Se completó la forensia a nivel de símbolo y se migró localmente `getPublicProfileById` al RPC seguro, enlazando el viewer mediante `auth.getUser()` y sin fallback raw. El gateway de lista ya tenía QA aislada PASS.

## Decisiones pendientes

1. **Top participants:** raw `last_seen_at` y `is_online` determinan inclusión con umbral exacto de 2 minutos; no es una dependencia decorativa. Cambiarlo a estados derivados modifica el ranking.
2. **Histórico:** mensajes sólo guardan `author_id`; la UI obtiene nombre/avatar mediante `profiles`. Mantener el historial visible tras bloqueo requiere decidir entre estado unavailable o un snapshot histórico persistido.
3. **Realtime:** el ranking se actualiza con un canal raw de `room_presence`; no existe stream seguro equivalente certificado.

No se eligió una semántica silenciosamente. Producción no fue modificada, no se desplegó, no se retiraron lecturas raw, y no se creó persistencia nueva.

## Validación

`npm test`: 70/70 PASS. Tests focused: 5/5 PASS. Build: PASS con `NODE_OPTIONS=--max-old-space-size=8192`, 9.473 módulos transformados; la guarda de secretos pasó. Typecheck no está disponible en el paquete raíz.

## Estado

No se emiten `R2_5_STAGE_B_RAW_CALLER_DEPENDENCY_RESOLVED`, `R2_5_STAGE_B_CALLER_MIGRATION_CANDIDATE_CERTIFIED`, `R2_5_STAGE_B_DEPLOYED`, `READY_FOR_R2_5_STAGE_C_PREPARATION` o `PRODUCTION_READY`.

Se requiere decisión de Daniel sobre ranking, identidad histórica y dependencia Realtime antes de continuar la migración.
