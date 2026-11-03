# CHACTIVO V2 — R2_5A Caller Migration Harness Report

## Resultado

**R2_5A_BLOCKED_BY_APPLICATION_CONTRACT.** SAFE_READ_GATEWAY fue aprobado y se prepararon las superficies locales y el plan de adapters. Producción no fue modificada. Los callers raw están identificados, pero la QA end-to-end aún no puede certificarse sin ejecutar el harness local y validar payloads reales de los adapters.

## Alcance realizado

- Contratos de perfil seguro y presencia derivada documentados.
- SQL de superficies safe-read generado exclusivamente para el cluster temporal.
- Inventario de callers y matriz de minimización preparados.
- Secuencia backend-add → caller-deploy → retiro raw definida.
- R2_1, public.users P0, R2_2, R2_3, R2_4, B01 y F1 preservados.

## Límites

No se ejecutó SQL en producción, no se modificó frontend, no se crearon fixtures productivos y no se invocaron RPC de negocio. La matriz local queda pendiente de ejecución completa; por ello no se emite `R2_5_SAFE_READ_ISOLATED_QA_PASS` ni `R2_5_CONTAINMENT_DESIGN_READY`.

**Estado: `R2_5A_BLOCKED_BY_APPLICATION_CONTRACT`.**
