# CHACTIVO V2 — R2_4 Combined V2 Recertification Report

Owner: Daniel · Proyecto `uvggszuvxdrdbaaedqyr` · Fecha 23-10-2026 · modo `READ_ONLY_RECERTIFICATION_PLUS_ISOLATED_QA`.

## Resultado

**R2_4_COMBINED_V2_EXECUTABLE_CANDIDATE_CERTIFIED; READY_FOR_NEW_EXPLICIT_R2_4_PRODUCTION_APPLY_AUTHORIZATION.** La detención anterior ocurrió antes de enviar SQL y dejó producción intacta. Se investigaron las dos discrepancias, se obtuvo una captura fresca, se regeneraron artefactos LF deterministas desde el mismo SQL, y se completó QA únicamente en un PostgreSQL aislado. **Apply productivo=0; rollback productivo=0; mutaciones productivas=0.**

No se emiten `R2_4_APPLIED`, `R2_4_POSTSTATE_PASS`, `R2_4_COMPLETE`, `PRIVATE_CHAT_READY` ni `PRODUCTION_READY`.

## Discrepancias resueltas

La discrepancia de bytes era CRLF frente a LF: el archivo anterior observado medía 12.087 bytes (`ae761051263910826eb8d3fd0a7123ae74a31dbae15a152f2d43c8eebee03835`) y el tamaño packetizado 11.942 correspondía a su normalización LF. V2 fija una única representación UTF-8 LF-only y conserva la semántica.

La discrepancia MD5 de `respond_private_request` no demuestra drift: `59747d84c027785adc7b07119515aca6` es el texto de función normalizado de la captura API; `597f750a610b812122fc5ecc7b2fe966` procede de la representación deparser `pg_get_functiondef` usada por la guard local. Se documentó la diferencia de canonicalización y se mantuvieron guards estrictas. La definición de `send_private_message` coincide; `send_private_request` conserva el MD5 fresco de producción (`fe611...`).

## Captura y artefactos

La captura fresca read-only del 2026-10-23T15:24:45.856604Z confirmó el ref/host, PostgreSQL 17.6/170006, OID 18082 para `private_requests`, OID 18054 para `private_messages`, TLS `verify-full` y catálogo SHA-256 `01971c420fd848c8b1081e66566b517582736361ad50d7839d4efef9a303b197`.

Candidato congelado: `R2_4_COMBINED_RPC_DML_EXECUTABLE_V2.sql`, 11.942 bytes, SHA-256 `598f386bd68b7bcce396bb821853a722e7044210f4baf89ba7f962d9d2336537`. Rollback: `R2_4_COMBINED_RPC_DML_EXECUTABLE_V2_ROLLBACK.sql`, 8.996 bytes, SHA-256 `d72d5fc5186962305176a79e88ddb31a95459dcd23e44483ed925f403fa3ec48`.

El alcance sigue siendo dos funciones R2_4A y revocar INSERT/UPDATE/DELETE cliente de `private_requests` e INSERT cliente de `private_messages`; no cambia B01, R2_1, users P0, R2_2, R2_3 ni otro dominio.

## QA aislada

La copia local vinculada explícitamente a base/OIDs/versión del cluster pasó el apply y rollback. La matriz comprobó solicitudes, aceptación/declinación, idempotencia, membresía exacta, mensajería, miembros retirados/no miembros y notificaciones. Los cuatro intentos DML cliente terminaron con SQLSTATE 42501. Fixtures terminaron en ROLLBACK y el cluster fue apagado. El candidato productivo sin binding local abortó por destino incorrecto, como exige la defensa.

La QA no es transporte HTTP/Auth/JWT productivo y no certifica journeys en producción. Los errores de callers históricos permanecen delimitados por la evidencia previa; no se ocultaron ni se corrigieron fuera del alcance.

## Siguiente decisión

La única decisión pendiente es autorizar explícitamente el apply productivo del archivo V2 y su hash exacto. Esa autorización debe ser nueva; la anterior no fue consumida. Requiere recaptura inmediata y conexión TLS `verify-full`, envío único sin wrapper ni transformación y verificación independiente postcommit. El rollback requiere autorización separada posterior.

**Estados finales:** `R2_4_COMBINED_V2_EXECUTABLE_CANDIDATE_CERTIFIED`; `READY_FOR_NEW_EXPLICIT_R2_4_PRODUCTION_APPLY_AUTHORIZATION`; producción `NOT_APPLIED`.
