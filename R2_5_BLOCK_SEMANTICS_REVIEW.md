# R2_5 — Revisión de semántica de bloques

`public.blocks` tiene `blocker_id`, `blocked_id`, `reason` y `created_at`. Las policies actuales permiten lectura a cualquiera de las dos partes y escritura sólo con `blocker_id = auth.uid()` y `blocker_id <> blocked_id`. La propiedad del bloqueo no puede fabricarse por el cliente bajo esa policy; no hay política de borrado separada, por lo que el comportamiento de DELETE debe probarse antes de una contención.

Productores RPC capturados: `get_or_create_direct_conversation`, `send_private_message` y `send_private_request`. R2_4 ya comprueba el bloqueo en el envío de mensajes y las funciones de solicitud, pero las policies SELECT de perfiles, presencia, conversaciones y mensajes no consultan `blocks`. Por tanto, el bloqueo no implica automáticamente ocultar perfil, presencia, historial o discovery.

No se debe asumir simetría, borrado de conversación, retirada de membresía o invisibilidad retroactiva. Antes de diseñar SQL hay que decidir si bloquear oculta perfiles, presencia, conversaciones existentes y discovery, y si `last_seen` es exacto o aproximado. Esta revisión no ejecutó RPC ni fixtures productivos.
