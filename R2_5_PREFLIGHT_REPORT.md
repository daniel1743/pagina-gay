# CHACTIVO V2 — R2_5 Preflight Report

## Resultado

**R2_5_BLOCKED_BY_PRODUCT_PRIVACY_DECISION.** Se obtuvo catálogo fresco read-only y se identificaron las superficies reales de perfiles, presencia y bloques. No se ejecutó DDL/DML/GRANT/REVOKE, RPC productivo, fixture, rollback ni cambio frontend.

La seguridad estructural de ownership de perfiles y bloques está parcialmente clara, pero la contención depende de decisiones no resueltas: si bloquear oculta perfiles/presencia/discovery, si se conserva visibilidad del historial existente y qué precisión debe tener `last_seen`. Además, la presencia tiene una policy authenticated amplia que invalida el filtro estricto y expone columnas sensibles.

## Evidencia

Proyecto `uvggszuvxdrdbaaedqyr`, captura `2026-10-23T15:57:33.51955Z`, catálogo SHA-256 `3153d2dae12f3ff613efbb66d130c1b232f40ca8002ba15463ab05991c9f5da`. Se preservaron R2_1, public.users P0, R2_2, R2_3, R2_4, B01 y profiles F1 dentro del alcance cotejado. La captura fue REPEATABLE READ READ ONLY con TLS `verify-full`; no se leyeron filas de negocio.

## Estado de QA

La matriz aislada específica R2_5 queda `NOT_EXECUTED`: no se fabricaron actores productivos ni se usó Auth/JWT real. Los entregables separan hechos de catálogo, callers del workspace y casos pendientes. No se emite runtime PASS.

## Próximo paso

Resolver las decisiones de privacidad y preparar un harness aislado R2_5 con actores sintéticos. Después recapturar, ensayar guards y diseñar un candidato ejecutable mínimo. No se inicia R3 ni se emite `R2_5_CONTAINMENT_DESIGN_READY`.

**Estado: `R2_5_BLOCKED_BY_PRODUCT_PRIVACY_DECISION`.**
