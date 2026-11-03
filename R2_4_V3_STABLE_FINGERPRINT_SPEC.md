# R2_4 V3 — Especificación de fingerprint estable

La expresión de fingerprint V3 concatena, en este orden, con separador `U+001F`: schema, nombre, argumentos de identidad, tipo de retorno, lenguaje, owner, `prosecdef`, `provolatile`, `proparallel`, `proisstrict`, `proleakproof`, `proretset`, `proconfig`, `prosrc` normalizado a LF, ACL de función y una lista ordenada de permisos EXECUTE efectivos para `anon`, `authenticated`, `service_role` y `postgres`. La cadena se convierte a UTF-8 y se aplica `encode(sha256(...),'hex')`.

La consulta usa joins explícitos a `pg_namespace`, `pg_language` y `pg_roles`; la lista de roles se ordena por nombre. No depende de `pg_get_functiondef`, OID, formato de deparser, orden incidental de JSON ni serialización del cliente.

La misma expresión, byte por byte, se usa al calcular el preestado fresco, al generar el candidato y en los bloques `DO` de guardas. Los valores frescos son:

- `send_private_request`: `955e1e7186fbb55078c042392821f01b9334acde8dab0d583f0ac572ac9011ad`
- `respond_private_request`: `7368c225bb0ead5a5c8b6ca079fd91afa19d40c8243849bf23d5bde0c66e15cc`
- `send_private_message`: `7e073354a47c1af5277f03ae6da56ce76866d269d311d838f34e068fc920cbba`

Una modificación material de cuerpo, firma, owner, seguridad, configuración o ACL cambia el fingerprint. CRLF/LF en `prosrc` se trata como representación equivalente explícita; ningún otro colapso de whitespace se aplica.
