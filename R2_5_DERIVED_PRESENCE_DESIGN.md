# R2_5 — Derived Presence Design

La policy amplia `room_presence_select_public` debe quedar fuera de la futura superficie cliente. Un RPC/vista trusted derivará sólo `user_id` y `ACTIVE_NOW | ACTIVE_RECENTLY | NO_STATUS`, aplicando profile visibility y bloqueo bilateral.

`last_seen_at`, `in_private_with` y columnas raw no se devuelven cross-user. El timestamp exacto puede almacenarse internamente; el cliente no puede suministrarlo como autoridad ni escribir presencia ajena. Los umbrales de presentación quedan diferidos sin afectar la regla de no exponer exactitud.
