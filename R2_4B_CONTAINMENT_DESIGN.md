# R2_4B — Diseño de contención DML directo

El delta mínimo seguro identificado es:

- `REVOKE INSERT, UPDATE, DELETE ON public.private_requests FROM anon, authenticated`.
- `REVOKE INSERT ON public.private_messages FROM anon, authenticated`.

Se preservan SELECT cliente, los privilegios de `postgres` y `service_role`, y las funciones SECURITY DEFINER. Conversations, conversation_members y receipts ya tienen escritura cliente denegada. No se cambian policies, constraints, índices, columnas ni funciones en este diseño.

El escaneo de callers no encontró `.insert/.update/.delete` directos sobre estas tablas. Los escritores soportados son `send_private_request`, `respond_private_request` y `send_private_message` vía RPC. La QA aislada instaló primero R2_4A y luego el delta: los tres RPC de solicitud y el RPC de mensaje continuaron pasando; los cuatro intentos DML recibieron `42501`.

Se conserva UPDATE/DELETE de `private_messages` por ahora como decisión de compatibilidad conservadora; no hubo caller directo revisado, pero eliminarlo requiere un packet explícito de edición/borrado y sus consumidores. El siguiente candidato debe recapturar y reevaluar esa superficie.
