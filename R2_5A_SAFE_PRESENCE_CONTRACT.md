# R2_5A — Contrato de presencia segura

`r25_safe_presence_read(viewer_id)` devuelve sólo `user_id` y `presence_state`. El estado se deriva server-side de `last_seen_at`; no devuelve timestamp exacto, `in_private_with` ni columnas raw. Bloqueos en cualquier dirección producen ausencia. La escritura queda propia y el timestamp autoritativo debe venir del servidor.
