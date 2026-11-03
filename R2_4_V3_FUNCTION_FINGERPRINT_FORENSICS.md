# R2_4 V3 — Forensics de fingerprints de funciones

## Veredicto

Los MD5 históricos no son un fingerprint estable para guards de ejecución. La recaptura PostgreSQL read-only muestra que el mismo estado funcional puede producir representaciones distintas entre texto API y `pg_get_functiondef`/deparser. No se observó drift funcional demostrado.

| Función | MD5 deparser normalizado | MD5 de captura textual | Fingerprint V3 catálogo |
|---|---|---|---|
| `send_private_request(uuid,text)` | `2f38cca3d325652846ab94a4aee513ed` | `fe6118766be17a39e064f728d140366c` | `955e1e7186fbb55078c042392821f01b9334acde8dab0d583f0ac572ac9011ad` |
| `respond_private_request(uuid,boolean)` | `597f750a610b812122fc5ecc7b2fe966` | `59747d84c027785adc7b07119515aca6` | `7368c225bb0ead5a5c8b6ca079fd91afa19d40c8243849bf23d5bde0c66e15cc` |
| `send_private_message(...)` | `dfe81bf1ae5f2b09abf41e4ebe17d173` | igual en la captura | `7e073354a47c1af5277f03ae6da56ce76866d269d311d838f34e068fc920cbba` |

Las pruebas de CRLF/LF, terminador final, whitespace y encoding no explican por sí solas la divergencia: el valor distinto aparece en la fuente de representación (deparser/API). No se sustituyeron constantes a ciegas.

## Causa y corrección

El deparser agrega formato de salida que no forma parte del contrato semántico de la función y la captura API conserva otra representación. V3 abandona MD5 de `pg_get_functiondef` y calcula SHA-256 sobre una cadena determinista construida dentro de PostgreSQL desde `pg_proc`, `pg_namespace`, `pg_language`, owner, flags de seguridad/volatilidad, `proconfig`, `prosrc` con CRLF→LF, ACL cruda y EXECUTE efectivo de `anon`, `authenticated`, `service_role` y `postgres`, con separadores unitarios y orden de roles fijo.

La misma expresión está embebida en los guards de preestado y postestado del candidato y en el SQL usado para certificar los hashes. Así detecta cambios de cuerpo, firma, owner, SECURITY DEFINER, search_path, lenguaje, flags y ACL; ignora únicamente saltos de línea normalizados dentro de `prosrc`.
