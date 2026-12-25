# R2_4A — Root cause of SQLSTATE 42702

La reproducción aislada vinculó cada ambigüedad a una sentencia concreta.

`respond_private_request` fallaba al asignar el resultado de `get_or_create_direct_conversation` a `conversation_row`; el campo `conversation_id` quedaba ambiguo entre la variable/retorno PL/pgSQL y la referencia de la consulta. El error ocurría antes de actualizar la solicitud, crear membresías o insertar la notificación.

`send_private_message` fallaba en el `ON CONFLICT (conversation_id, sender_id, client_id)`: los nombres se resolvían también contra variables de salida PL/pgSQL. Además, el índice es parcial, por lo que la forma original no expresaba su predicado. La reparación usa un bloque de inserción con captura de `unique_violation` y una lectura cualificada del mensaje existente, eliminando la ambigüedad y conservando idempotencia.

La reparación también escribe `author_id = auth.uid()`, necesario porque la columna es NOT NULL y no tiene un valor predeterminado confiable. No se cambian firmas, RLS, grants, constraints ni otras funciones. Los controles confirmaron que un actor no miembro y un miembro retirado reciben `USER_NOT_CHAT_PARTICIPANT`.

El candidato local fue compilado y ejecutado en PostgreSQL 17.11 aislado. No se envió SQL a producción.
