# R2_4 — RPC confiables

Los tres RPC existen como SECURITY DEFINER, owner postgres, search_path `public, auth, pg_temp`, y toman el actor de `auth.uid()`.

`send_private_request`: valida target en profiles, self y block; crea pending idempotente y notifica. No aplica preferencias/visibilidad/actividad.

`respond_private_request`: exige destinatario y pending. Decline escribe `rejected` (23514); accept llama a `get_or_create_direct_conversation` antes de marcar accepted y reproduce 42702 (`conversation_id`).

`send_private_message`: valida miembro activo, block, contenido/media y deriva sender del actor, pero su ON CONFLICT no incluye el predicado del índice parcial y reproduce 42702 (`client_id`).

El modelo objetivo es RPC-only para escrituras, pero revocar DML antes de reparar y probar A/B dejaría el producto sin flujo confiable. No se invocaron RPC productivos.
