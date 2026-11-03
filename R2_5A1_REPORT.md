# CHACTIVO V2 — R2_5A1 City Reconciliation and E2E

Owner Daniel · Proyecto `uvggszuvxdrdbaaedqyr` · Fecha 2026-10-23 · Modo `AUTHORIZED_LOCAL_ONLY_CONTRACT_RECONCILIATION_AND_E2E`.

## Resultado

**R2_5A_APPLICATION_CONTRACT_RESOLVED; R2_5A_CALLER_MIGRATION_CERTIFIED_LOCAL; R2_5_SAFE_READ_ISOLATED_QA_PASS; R2_5_CONTAINMENT_DESIGN_READY; READY_FOR_R2_5_STAGE_A_EXECUTABLE_PREPARATION.** Daniel aprobó `city` como campo opcional, declarado por el usuario y de ubicación aproximada. Se añadió únicamente al payload local seguro y al adapter. `comuna`, ubicación exacta, GPS, presencia y campos raw continúan excluidos.

La matriz aislada completa pasó perfiles, ciudad nullable, búsqueda/orden/paginación, presencia derivada, filtros `profile_visible`, bloqueo bilateral, histórico, solicitudes, mensajes y regresiones R2_4.

## Evidencia

Producción permaneció sólo en lectura; referencia `uvggszuvxdrdbaaedqyr`, catálogo `3153d2dae12f3ff613efbb66d130c1b232f40ca8002ba15463ab05991c9f5da`, captura previa 2026-10-23T17:31:43.876526+00:00, TLS verify-full. Mutaciones productivas, RPC productivos, fixtures productivos y deploy: 0.

El cluster PostgreSQL throwaway instaló la superficie local revisada, ejecutó A/B/C/D en transacciones revertidas, verificó `city` disponible y nullable, mantuvo `comuna` fuera de presencia y confirmó bloqueos en ambas direcciones. El cluster quedó detenido y sin fixtures.

`npm test` pasó 8/8; `npm run typecheck` pasó; tests del adapter pasaron 4/4. Los controles negativos detectaron reintroducción de raw profiles/presence, `comuna`, `last_seen_at`, `in_private_with`, eliminación de filtros y drift R2_4.

## Límites

La certificación es local/aislada. No autoriza Stage A, despliegue frontend ni retiro de raw reads. La QA HTTP/Auth/JWT productiva y Realtime delivery siguen pendientes.

**Estados finales:** `R2_5A_APPLICATION_CONTRACT_RESOLVED`; `R2_5A_CALLER_MIGRATION_CERTIFIED_LOCAL`; `R2_5_SAFE_READ_ISOLATED_QA_PASS`; `R2_5_CONTAINMENT_DESIGN_READY`; `READY_FOR_R2_5_STAGE_A_EXECUTABLE_PREPARATION`.
