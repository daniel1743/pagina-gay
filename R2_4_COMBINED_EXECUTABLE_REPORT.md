# CHACTIVO V2 — R2_4 Combined Executable Candidate

## Resultado

**R2_4_COMBINED_EXECUTABLE_CANDIDATE_CERTIFIED; READY_FOR_EXPLICIT_R2_4_PRODUCTION_APPLY_AUTHORIZATION.** La captura productiva nueva coincide con el preestado certificado. El candidato combinado fue ejecutado y revertido en un PostgreSQL aislado: los RPC reparados funcionan con DML cliente cerrado y el rollback restaura la superficie anterior.

Producción no fue modificada. No se ejecutaron CREATE OR REPLACE, REVOKE, GRANT, DDL, DML o RPC productivos. No se emiten `R2_4_APPLIED`, `R2_4_POSTSTATE_PASS`, `R2_4_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY` o `PRODUCTION_READY`.

## Alcance

El apply instala exactamente dos funciones R2_4A y revoca INSERT/UPDATE/DELETE de `private_requests` e INSERT de `private_messages` para `anon` y `authenticated`. UPDATE/DELETE de `private_messages` se preservan por decisión de compatibilidad. Todos los gates R2_1, users P0, R2_2, R2_3, B01 y profiles F1 quedan bajo invariantes.

## Validación

La QA local pasó creación/aceptación/declinación de solicitudes, idempotencia, membresía exacta, mensajería activa, rechazo de miembros retirados/no miembros, notificaciones compatibles con profiles y los cuatro ataques DML con SQLSTATE `42501`. El candidato original ligado a producción aborta correctamente ante un destino local incorrecto; la copia local vinculada pasó apply. El rollback local restauró grants y funciones originales.

La siguiente decisión es exclusivamente autorizar o no el apply productivo de los hashes indicados en el packet. La autorización no incluye rollback.

La copia de QA se vincul� expl�citamente a los OID/base/versi�n locales; el candidato original ligado a producci�n abort� ante destino incorrecto.
