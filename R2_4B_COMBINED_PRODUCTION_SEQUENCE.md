# R2_4B — Secuencia futura combinada

La ventana productiva futura debe ser una sola transacción, precedida por captura REPEATABLE READ READ ONLY, confirmación HTTPS del proyecto, TLS `verify-full`, hash de cada artefacto y ausencia de DDL concurrente relevante:

1. Instalar exactamente las funciones R2_4A reparadas (`respond_private_request` y `send_private_message`) y verificar sus hashes, firma, owner, SECURITY DEFINER y `search_path`.
2. Revocar INSERT/UPDATE/DELETE de `private_requests` y INSERT de `private_messages` para `anon` y `authenticated`.
3. Verificar en la misma transacción las ACL, privilegios efectivos, R2_1, users P0, R2_2, R2_3, B01, profiles y ausencia de delta ajeno.
4. Ejecutar COMMIT sólo si todas las guardas pasan; después usar una conexión independiente para comprobar persistencia y probar los RPC autorizados.

No debe existir una ventana donde DML esté cerrado y los RPC sigan rotos. El rollback futuro debe restaurar primero la superficie DML y luego las definiciones RPC anteriores; reabre deliberadamente vulnerabilidades y requiere autorización nueva de Daniel.
