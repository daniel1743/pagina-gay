# R2_4 ‚Äî Dise√±o del candidato combinado

El candidato instala en una sola transacci√≥n las dos definiciones R2_4A reparadas y despu√©s revoca exactamente `INSERT, UPDATE, DELETE` de `private_requests` y `INSERT` de `private_messages` para `anon` y `authenticated`. Conserva SELECT, UPDATE/DELETE de mensajes, `postgres`, `service_role`, R2_1, users P0, R2_2, R2_3, B01 y profiles F1.

Las guardas comprueban destino, versi√≥n, OID de las relaciones, hashes MD5 de los prestates/de las reparaciones (con hashes SHA-256 del packet), privilegios previos y privilegios preservados. Los asserts posteriores comprueban hashes reparados, denegaci√≥n DML y privilegios trusted. El rollback restaura primero DML y luego las funciones originales; reabre vulnerabilidades y requiere autorizaci√≥n separada.

El archivo est√° ligado a la captura del 23-10-2026 y no debe editarse despu√©s de emitir su hash.

La QA aislada utilizÛ una copia vinculada ˙nicamente a sus OID, base, versiÛn y fingerprint de deparser locales. El archivo de producciÛn exacto aborta ante un destino local incorrecto; no se presenta esa copia vinculada como ejecuciÛn productiva.
