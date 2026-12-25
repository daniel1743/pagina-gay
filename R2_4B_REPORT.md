# CHACTIVO V2 — R2_4B Direct DML Containment Design

## Resultado

**R2_4B_DIRECT_DML_CONTAINMENT_CERTIFIED; R2_4_RPC_AND_DML_DESIGN_COMPLETE; READY_FOR_R2_4_COMBINED_EXECUTABLE_CANDIDATE_PREPARATION.** Se obtuvo una captura productiva nueva de solo lectura, se refrescó el inventario de callers y se comprobó en PostgreSQL aislado que el camino R2_4A reparado sigue funcionando después de cerrar los cuatro privilegios DML inseguros.

Producción no fue modificada. No se ejecutó REVOKE, GRANT, DDL, DML ni RPC productivo. R2_4A continúa sin apply productivo; R2_1, public.users P0, R2_2, R2_3 y B01 permanecen preservados.

## Delta certificado

El mínimo demostrado es revocar INSERT/UPDATE/DELETE de `private_requests` y INSERT de `private_messages` para `anon` y `authenticated`. Los intentos directos locales recibieron `42501`. El escaneo del workspace no encontró callers directos; los escritores soportados usan RPC SECURITY DEFINER. `postgres` y `service_role` no se tocaron.

La QA local instaló primero el candidato R2_4A (`0655fece18b0f050fdd16649040d83110633bb3d7cec64e1bf543056d3384112`) y después el delta de privilegios. Aceptación, declinación, creación de solicitudes, envío de mensajes, idempotencia y notificaciones compatibles con profiles pasaron. Las fixtures se revirtieron y el cluster quedó apagado.

## Límites

Esto es diseño y certificación aislada, no una autorización de producción. No se preparó todavía un SQL productivo combinado. Debe hacerse una nueva captura y revisión antes de generar ese candidato, incluyendo la decisión separada sobre UPDATE/DELETE de `private_messages`. No se emiten `R2_4_APPLIED`, `R2_4_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY` ni `PRODUCTION_READY`.
