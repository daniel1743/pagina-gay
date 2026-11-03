# R2_5 — Privacy contract approval

Daniel aprobó explícitamente `CHACTIVO_V2_R2_5_PRIVACY_CONTRACT`. Este contrato es normativo para el diseño aislado:

- bloqueos con efecto mutuo sobre perfil normal, presencia, discovery y recomendaciones;
- historial y autoría preservados, sin borrar conversación, mensajes o membresías;
- nuevas solicitudes y mensajes denegados en ambas direcciones;
- perfiles autenticados, edición propia allowlisted e identidad/campos de seguridad server-managed;
- presencia externa sólo derivada (`ACTIVE_NOW`, `ACTIVE_RECENTLY`, `NO_STATUS`), sin timestamp exacto ni filas raw amplias;
- blocker derivado de `auth.uid()`, sin self-block, unblock sólo por el owner y duplicados idempotentes.

La aprobación habilita el harness aislado. No autoriza DDL, DML, GRANT, REVOKE, RPC productivo ni apply.
