# R2_5 — Safe Read Containment Design

## Cambios requeridos

1. Safe profile view/RPC con allowlist, `profile_visible`, block bilateral y ruta propia separada.
2. Derived presence RPC/view sin raw SELECT cross-user, timestamp exacto ni `in_private_with`.
3. Predicado mutual-block reutilizable, estable y sin recursión.
4. Discovery migrado a las mismas superficies.
5. Adapters/callers actualizados antes de revocar lecturas raw.

## Compatibilidad

Los callers actuales de perfiles, presencia y discovery requieren adapter change. Hasta probar esa migración, revocar raw reads bloquearía funcionalidad soportada. R2_4, R2_2, R2_3, B01 y F1 no deben modificarse.

No se genera SQL ejecutable ni rollback. La siguiente fase debe construir el harness con las vistas/RPC aisladas y ejecutar la matriz completa.
