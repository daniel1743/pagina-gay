# CHACTIVO V2 — AF2-R1 · Instrucciones para Daniel

El paquete está preparado para una **captura de catálogo de solo lectura**. El agente no lo ejecutó. No aplica B01, migraciones ni cambios de permisos. G-CATALOG seguirá abierto hasta recibir y validar el resultado completo.

## Archivo que debes ejecutar

[CHACTIVO_V2_AF2_READONLY_CATALOG_CAPTURE.sql](CHACTIVO_V2_AF2_READONLY_CATALOG_CAPTURE.sql)

- Tamaño exacto: **43.029 bytes**.
- SHA-256: `756d168560e218acf086b8317656b6f40f523ce66e995d45a56a623c663cf706`.
- UTF-8 sin BOM, saltos LF y newline final. No editar ni reformatear el archivo.

## Pasos en Supabase

1. Abre [el SQL Editor del proyecto destino](https://supabase.com/dashboard/project/uvggszuvxdrdbaaedqyr/sql/new). Comprueba que la barra de dirección contiene exactamente `/project/uvggszuvxdrdbaaedqyr/`. Si aparece otro proyecto, detente. El nombre de base `postgres` por sí solo no identifica el proyecto.
2. Usa la base primaria del proyecto y la sesión administrativa habitual del owner que permita leer los catálogos. No cambies grants, roles, RLS ni credenciales para ejecutar el paquete. Abre una consulta nueva, sin otro SQL añadido.
3. Abre el archivo SQL indicado, copia **todo su contenido** y pégalo. Debe empezar con los comentarios del paquete y `BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;`, y terminar con `ROLLBACK;`.
4. Revisa que siguen presentes `SHOW transaction_read_only`, `SHOW transaction_isolation` y las dos guardas. La comprobación de `transaction_read_only=on` ocurre **automáticamente antes de la consulta de catálogo**, en la misma ejecución. Si no está en `on`, o el aislamiento no es `repeatable read`, la guarda aborta. No ejecutes BEGIN y captura por separado: el Editor puede usar conexiones diferentes entre solicitudes.
5. Configura la salida del Editor para conservar **todas las filas**, sin límite de resultados, si ofrece ese control. Ejecuta el archivo completo **una sola vez**, sin seleccionar fragmentos. No uses EXPLAIN ANALYZE ni lo ejecutes como una migración.
6. Comprueba que no hubo errores y que terminó `ROLLBACK`. En el resultado de catálogo, la primera fila es `00_capture_header`: exige `transaction_read_only="on"`, `transaction_isolation="repeatable read"` y `guard_proof=1`. La última es `99_footer`. Exporta **todas** las filas de ese resultado a CSV o JSON, sin editarlo; no exportes solamente el SHOW o el preflight. Las columnas son `section_order`, `section`, `object_key` y `payload`. Si el Editor muestra varios resultados, elige el SELECT grande inmediatamente anterior a ROLLBACK.
7. Devuelve al agente el archivo exportado intacto. Añade por texto: «Ejecutado en `uvggszuvxdrdbaaedqyr`, base primaria, archivo completo una vez; ROLLBACK terminó», y el rol que muestre el encabezado. No hace falta enviar capturas de otras pantallas ni datos de acceso.

El SELECT final incluye conteos por sección y `total_export_rows`. El número de filas **de datos**, sin contar la cabecera CSV, debe coincidir con ese total. El footer contiene las 30 secciones, incluso las que tengan cero objetos; no añadas filas vacías a mano. Un resultado truncado, sin footer o con un error **no es una captura completa**.

## Si algo falla

Si aparece `transaction_read_only=off`, aislamiento diferente, error de guarda/división por cero, permisos insuficientes, timeout, incompatibilidad de versión o rechazo de varias sentencias: **detente y devuelve el mensaje de error exacto**. No quites guardas, no cambies a READ WRITE, no concedas permisos y no repitas el paquete para completar fragmentos. La compatibilidad con esta sesión del Editor todavía no se ha probado.

Si el Editor deja una transacción explícitamente abierta o abortada, ciérrala con **sólo `ROLLBACK;`**, usando esa misma sesión si el Editor lo permite; esa limpieza no es una segunda captura. Si la sesión ya se cerró, informa ese hecho. No uses COMMIT. No se considerará terminado el intento sin aclarar su cierre.

Si el Editor no permite recuperar el SELECT completo porque sólo muestra el estado final de ROLLBACK, informa esa limitación y conserva lo que devolvió. No retires el ROLLBACK del archivo congelado ni ejecutes la consulta de catálogo suelta. Se revisará el transporte antes de otro intento.

## Qué contiene el resultado

Incluye estructura, funciones como **texto**, políticas, ACL, herencia de roles, Realtime y metadata permitida de buckets. No consulta filas de Auth, perfiles, mensajes u OPIN; tampoco lista archivos de usuarios, descarga fotos o genera URLs firmadas. Las secciones de Storage quedan dentro del mismo resultado y transacción.

No pegues contraseñas, PAT, service_role, JWT o API keys. El paquete no los pide ni consulta almacenes de credenciales. Una definición SQL preexistente podría contener un secreto hardcodeado: guarda el export en privado; si sabes que incluye uno, avisa antes de adjuntarlo y conserva el original intacto. La sanitización y sus hashes se harán por separado, sin sobrescribir la evidencia bruta ni publicar secretos en el informe.

La referencia `expected_project_ref` del resultado es una declaración del paquete, **no una prueba del servidor**. Por eso tu comprobación de la URL y la procedencia del export forman parte de la evidencia. `server_project_ref_if_configured` puede ser NULL; no se rellena manualmente.

## Qué ocurrirá después

El agente validará destino, read-only, aislamiento, todas las secciones y sus conteos; normalizará y calculará hashes del catálogo sanitizado; contrastará CH-01 y AF1; y actualizará AF2 con hallazgos físicos. Esa revisión no aplica automáticamente B01, B03, cambios de schema o importaciones.

La sintaxis de transacción se apoya en [BEGIN de PostgreSQL](https://www.postgresql.org/docs/17/sql-begin.html). El paquete se entrega preparado y revisado estáticamente; su ejecución y el resultado siguen pendientes del owner.
