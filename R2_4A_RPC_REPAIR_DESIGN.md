# R2_4A — Diseño de reparación RPC (sólo QA aislada)

Se modifican localmente sólo `respond_private_request` y `send_private_message`; `send_private_request` se conserva byte por byte porque su ruta válida, validación de perfil, identidad `auth.uid()` y duplicado pendiente ya pasan.

La respuesta bloquea la solicitud, limita la operación al destinatario y al estado `pending`, usa `declined` para rechazo, crea/reutiliza una conversación directa con clave determinista, reactiva únicamente las dos membresías de la nueva aceptación y actualiza la solicitud antes de producir la notificación, dentro de la misma transacción RPC. La segunda respuesta no crea efectos.

El mensaje deriva autor y sender del UID autenticado, exige la membresía activa de dos UUID, escribe `author_id`, captura el conflicto de la clave de idempotencia y vuelve a leer el mensaje existente. Conversation, receipt, metadata y notifications sólo se escriben cuando la inserción fue nueva. La notificación sigue apuntando a `profiles`, compatible con R2_3.

La QA cubrió aceptación, declinación, duplicados, miembros activos, retirados, no miembros, conversación ajena, autor efectivo e idempotencia de `client_id`. Las fixtures se deshicieron con ROLLBACK. No se revocaron privilegios DML ni se tocaron R2_1, R2_2, R2_3, B01 o `public.users`.

Los SQL entregados llevan la marca `LOCAL_QA_ONLY`; no son candidatos ejecutables en producción.
