# CHACTIVO V2 — AF2-R1 · Owner SQL Catalog Packet Report

Owner: Daniel. Encargo `CHACTIVO-V2-AF2-R1-OWNER-SQL-CATALOG-PACKET` 1.0. Fase `V2-AF2-R1`, **PREPARE_ONLY_NO_REMOTE_EXECUTION**. Fecha: 20-10-2026, America/Santiago. Referencia de diseño: AF1 `2.0.0-design`.

## 1. Veredicto

**`CHACTIVO_V2_AF2_R1_PACKET_READY`**  
**`READY_FOR_OWNER_READONLY_SQL_CAPTURE`**

Se preparó, revisó por AST y congeló un único paquete SQL para ejecución manual del owner. No se ejecutó el SQL, ni siquiera contra una base local. Estos veredictos acreditan preparación del artefacto, **no captura remota ni corrección funcional del backend**.

El estado anterior `CHACTIVO_V2_AF2_BLOCKED_NO_READONLY_SQL_CHANNEL` permanece como historia del intento AF2. Este paquete habilita una vía de aportación de evidencia por el owner; **G-CATALOG continúa OPEN** hasta recibir y verificar su resultado. No se emiten `CHACTIVO_V2_AF2_SUPABASE_CATALOG_PASS`, `V2_PHYSICAL_BACKEND_TRUTH_CAPTURED` o readiness funcional de Lovable.

## 2. Entregables y congelación

| Archivo | Función |
| --- | --- |
| [CHACTIVO_V2_AF2_READONLY_CATALOG_CAPTURE.sql](CHACTIVO_V2_AF2_READONLY_CATALOG_CAPTURE.sql) | Único paquete SQL, completo y congelado. |
| [CHACTIVO_V2_AF2_OWNER_SQL_EXECUTION_INSTRUCTIONS.md](CHACTIVO_V2_AF2_OWNER_SQL_EXECUTION_INSTRUCTIONS.md) | Pasos de Daniel, validación de salida y manejo de errores. |
| Este informe | Cobertura, prueba estática, límites y plan de ingestión. |

**SQL: 43.029 bytes. SHA-256: `756d168560e218acf086b8317656b6f40f523ce66e995d45a56a623c663cf706`.** Hash de los bytes exactos, no de una representación del AST. Normalización: UTF-8 sin BOM, LF, newline final. No contiene rutas específicas de máquina, timestamps generados al construirlo, contraseñas, keys o tokens. El project_ref es un identificador de destino, no una credencial.

Una modificación posterior requiere un nuevo hash y una nueva revisión; no editar el packet congelado para resolver un error de transporte. El generador y el validador son auxiliares temporales externos al repo; los tres archivos anteriores son los únicos entregables nuevos del workspace.

## 3. Transacción y guardas

Secuencia exacta de **7 sentencias superiores**:

| Clase | Cantidad | Uso |
| --- | --- | --- |
| BEGIN TRANSACTION | 1 | `ISOLATION LEVEL REPEATABLE READ READ ONLY`. |
| SHOW | 2 | `transaction_read_only` y `transaction_isolation`. |
| SELECT | 3 | Encabezado de sesión, guarda previa y captura estructurada. |
| ROLLBACK | 1 | Cierre explícito sin COMMIT. |

La guarda exige read-only ON, aislamiento repeatable read y versión numérica >=120000. Si el servidor publica `app.settings.project_ref`, su valor no vacío debe coincidir con `uvggszuvxdrdbaaedqyr`; si no existe, la comprobación de destino recae en la URL y atestación del owner. No se usa un project_ref literal como prueba de conexión. `current_database()` tampoco basta para distinguir proyectos.

La división entre un denominador calculado de 1 o 0 produce aborto cuando falla una condición; no se llama una función de negocio para lanzar el error. Se repite la guarda en el SELECT de captura mediante CTE MATERIALIZED y su valor forma parte de header/footer. El preflight no sustituye la guarda dentro de la captura.

La comprobación antes de continuar con los catálogos es automática en **una misma solicitud**. No se instruye al owner a repartir BEGIN, SHOW y SELECT entre solicitudes, porque no se presupone persistencia de conexión del SQL Editor. Si el transporte abre previamente una transacción incompatible, rechaza la secuencia o no conserva el resultado final, el intento se detiene; no hay fallback de escritura. PostgreSQL documenta que BEGIN dentro de una transacción existente no cambia sus características, razón por la cual se comprueban explícitamente. [Referencia BEGIN](https://www.postgresql.org/docs/17/sql-begin.html).

## 4. Cobertura y formato de salida

El SELECT final devuelve filas con `section_order`, `section`, `object_key`, `payload` JSONB. Orden total por sección y clave, con collation C en textos. Cada agregado JSON ordena sus elementos; no hay selección arbitraria de sobrecargas. Una cabecera `00_capture_header` y un footer `99_footer` rodean **30 secciones de catálogo**.

| Sección | Evidencia prevista |
| --- | --- |
| 10_schema_scope | Namespaces, owner, cobertura/exclusión y motivos; ACL explícita/default resuelta y USAGE/CREATE efectivos. |
| 11_relations | Todas las relaciones del alcance, relkind/owner/RLS/FORCE/options/persistencia/replica identity, claves/bounds de partición y ACL. |
| 12_columns | No dropped; ordinal, tipo completo, nullability de atributo y dominio separadas, default/identity/generated, collation, enum y attacl. |
| 13_types | Tipos base/domain/array/resultados/argumentos, enums ordenados, rangos y ACL. Cierre por tipos elemento/base, incluidos argumentos OUT. |
| 14_constraints | PK/FK/unique/check/exclude/domain, validación, deferrability, definición, origen/destino/columnas y acciones FK. |
| 15_indexes | Unique/primary/exclusion/valid/ready/live, predicados, expresiones, atributos key/include y definiciones de catálogo/vista. |
| 16_views | Vistas y materializadas, owner, definición, reloptions, security_invoker/barrier, poblada y ACL. |
| 17_functions | Cada sobrecarga, argumentos/retorno/owner/lenguaje/security/volatility/config/search_path/ACL y definición decompilada. |
| 18_policies | Comando, roles, permissive, USING/WITH CHECK, RLS/FORCE; flags de dos policies públicas y referencia a membership helper. |
| 19_triggers | Sólo no internos; estado, definición, función enlazada y metadata de constraints/parent. |
| 20_roles | Atributos de pg_roles necesarios para privilegios/BYPASSRLS; no password ni hashes. |
| 21_role_memberships | pg_auth_members, grantor/admin e inherit/set options cuando existan. |
| 22_effective_role_paths | Caminos recursivos sin ciclos para anon/authenticated/service_role; MEMBER/USAGE y SET cuando esté soportado. |
| 23_default_acl | Defaults globales/por esquema, owner/tipo de objeto y ACL expandida. |
| 24_effective_relation_privileges | SELECT/INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER y MAINTAIN condicional; no confundir con autorización RLS. |
| 25_effective_column_privileges | SELECT/INSERT/UPDATE/REFERENCES efectivos por columna y rol. |
| 26_effective_function_privileges | EXECUTE y grant option por firma/rol. |
| 27_sequences | Parámetros de pg_sequence y USAGE/SELECT/UPDATE efectivos; sin consultar valor actual ni nextval. |
| 28_effective_type_privileges | USAGE efectivo de los tipos incluidos. |
| 29_database_privileges | ACL de la base actual y CONNECT/CREATE/TEMPORARY efectivos. |
| 30_publications | Owner, all-tables, insert/update/delete/truncate y campos nuevos opcionales. |
| 31_publication_tables | Membresía expandida, columnas/filtros cuando existan, sin suscripciones. |
| 32_inheritance_partitions | Relaciones parent/child, orden y detach pendiente si está disponible. |
| 33_storage_buckets | Sólo id/name/public-private/file_size_limit/allowed_mime_types. |
| 34_dependencies | Dependencias de entrada/salida de objetos del alcance, incluidas columnas, policies, rewrites, triggers y funciones. |
| 35_shared_dependencies | Dependencias compartidas de los objetos de esta base, sin consultar pg_authid. |
| 36_extensions | Nombre/versión/esquema/owner, para interpretar objetos de extensión. |
| 37_targeted_rpc_inventory | Inventario explícito por nombre y todas las sobrecargas de los siete helpers/RPC exigidos; array vacío hace visible ausencia observada. |
| 38_role_search_path_settings | Sólo search_path, row_security y default_transaction_read_only de pg_db_role_setting; otros settings no se exportan. |
| 39_public_acl_baseline | Grants de pseudo-rol PUBLIC, defaults aplicables incluidos; no se intenta usar PUBLIC como rol de login en has_*_privilege. |

El footer incluye conteos de las **30 secciones incluso si están vacías**, número total de objetos y `total_export_rows` incluyendo header/footer. Permite detectar truncamiento y omisiones al ingerir; no acredita por sí solo visibilidad completa del rol. Una sección con cero objetos se distingue de una sección ausente. Los SHOW y SELECT de preflight no forman parte del export del SELECT final.

El resultado incorpora la fecha UTC de inicio en el header de procedencia; esa fecha no se mezcla con los objetos cuyo contenido se hasheará. No se generó ninguna fecha dinámica al congelar el texto SQL.

## 5. Alcance y compatibilidad

Se incluyen todos los esquemas no-system distintos de auth: public/storage obligatorios y cualquier otro esquema de aplicación/plataforma presente. No se limita el inventario a las 30 tablas de OpenAPI. Se declaran los namespaces excluidos (`information_schema`, `pg_*`) en la sección de cobertura; sus tipos o identidades referenciadas pueden aparecer.

Auth se limita a metadata relacional vecina por FK/dependencias de objetos no-system y definiciones de helpers de seguridad de auth. No se ejecuta `SELECT` sobre auth.users u otra tabla de datos Auth. Se capturan constraints que cruzan el alcance aunque su relación de origen esté fuera; el mapa de dependencias conserva identidades externas.

Objetivo de compatibilidad por construcción: PostgreSQL 12 o posterior. No se certifica aún la versión real. Campos nuevos se leen mediante `to_jsonb(fila)->campo` sin referenciar columnas inexistentes: nulls-not-distinct, opciones de membership, metadata de publicación y parent/detach. MAINTAIN sólo se consulta para >=17; SET de pg_has_role para >=16; security_invoker de vista para >=15. NULL de soporte anterior se conserva y no se convierte en false.

La definición de agregados **no** se pasa a pg_get_functiondef; se marca explícitamente. Funciones/procedimientos/window se decompilan como evidencia textual. No se invoca ninguna de ellas. Los metadatos de ACL por defecto y los has_*_privilege se basan en las [funciones de información de PostgreSQL](https://www.postgresql.org/docs/17/functions-info.html); la expansión de publicaciones y columnas/filtros se apoya en [pg_publication_tables](https://www.postgresql.org/docs/17/view-pg-publication-tables.html).

## 6. Prueba estática de solo lectura

Se parsearon los **bytes exactos del archivo** con pglast 8.7, sin abrir una conexión ni ejecutar consultas. Resultado: PASS de sintaxis y recorrido AST; únicamente TransactionStmt, VariableShowStmt y SelectStmt. Se comprobó también que todos los CTE son SELECT, sin SELECT INTO ni cláusulas de bloqueo de filas.

Todas las funciones ejecutables del AST están calificadas con `pg_catalog` y se contrastaron con una allowlist explícita de helpers de catálogo, consulta de privilegios y agregación/formato. No se resuelven helpers de aplicación por search_path. Los únicos RangeVar persistentes están en pg_catalog o son **storage.buckets**; los restantes nombres son CTE del paquete. No hay fuente pg_authid/pg_shadow ni selección de passwords, settings arbitrarios, Auth/product rows o storage.objects como filas de archivos.

No hay CREATE/ALTER/DROP/TRUNCATE/INSERT/UPDATE/DELETE/MERGE/COPY/CALL/DO/GRANT/REVOKE, SET ROLE/SET CONFIG, funciones dinámicas, mutating CTE, nextval/setval, suscripción ni función de negocio como sentencia ejecutable. Palabras como CREATE o UPDATE pueden aparecer como **texto de definición devuelto**, nombre de privilegio o metadata: no se confunden con sentencias ejecutadas.

La función JSON de mayor aridad tiene **48 argumentos**, por debajo de 100. Se verificaron encoding, LF, ausencia de BOM, newline final, hash y descriptores de todas las secciones; no se hallaron patrones de JWT, PAT o private key en el paquete. No se buscaron ni extrajeron credenciales del entorno para esa comprobación.

Esta revisión no sustituye resolución semántica por el servidor, permisos de la sesión, comportamiento del transporte, carga real o éxito de ejecución. Se respeta la prohibición de ejecutar el SQL incluso para probarlo localmente. Si el owner encuentra una incompatibilidad, devuelve el error y se prepara una revisión; no se afirma captura PASS anticipada.

## 7. Uso por el owner

Daniel abre el proyecto exacto en SQL Editor, pega el archivo íntegro, conserva BEGIN/guardas/ROLLBACK y lo ejecuta una sola vez. Exporta el SELECT completo con `00_capture_header` y `99_footer`, comprueba read-only/isolation/guard y devuelve el resultado intacto con atestación de destino/rol/cierre. Los pasos completos y condiciones de STOP están en [las instrucciones del owner](CHACTIVO_V2_AF2_OWNER_SQL_EXECUTION_INSTRUCTIONS.md).

No se pide compartir contraseña, PAT o service_role, ni ejecutar una migración o conceder un permiso. No se usa QA. Si el Editor no permite la transacción o la exportación completa, se informa esa limitación sin degradar guardas ni ensamblar resultados de capturas distintas.

## 8. Plan de ingestión preparado, no ejecutado

1. Conservar el archivo recibido inmutable y calcular su SHA-256 bruto. Registrar export, rol, hora, atestación del owner y URL/proyecto declarado; contrastar cualquier project_ref real no vacío. No aceptar expected_project_ref literal como prueba. Rechazar destino discrepante.
2. Parsear CSV con un lector real que conserve celdas JSON multilínea/quotes, o JSON sin edición manual. Comprobar los cuatro campos, formatos, una cabecera y un footer, read-only ON, repeatable read, guard 1 y cierre ROLLBACK informado.
3. Recalcular número total de filas y conteos por las 30 secciones. Rechazar truncamiento, claves duplicadas, faltantes, payload inválido o mezcla de intentos. Revisar roles presentes, public/storage, objetos esperados y capacidad del ejecutor para leer metadata de buckets; RLS podría limitar filas aun con SELECT. No completar ausencias con evidencia antigua.
4. Mantener evidencia bruta protegida. Revisar definiciones/defaults/config buscando secretos hardcodeados o datos personales; producir una copia sanitizada separada con registro de rutas/razones de redacción, sin copiar valores secretos al informe. Ninguna detección de secretos autoriza usarlos.
5. Normalizar copia sanitizada: UTF-8/LF, claves JSON recursivamente ordenadas, arrays preservados según orden del packet, objetos por `(section_order,section,object_key)`. Preservar texto de definiciones, salvo normalización de saltos documentada; no hacer sustituciones ciegas de espacios dentro de literales. `00_capture_header` y `99_footer` quedan en envelope de procedencia/verificación, fuera del hash crítico de catálogo. Calcular SHA-256 por objeto y conjunto estable, algoritmo/versión registrados, además del hash bruto original.
6. Comparar las firmas/cuerpos/ACL/owner/search_path contra CH-01 y el packet B01 congelado; separar archivo SQL local de definición decompilada. Un archivo con comentarios/transaction wrappers no debe compararse byte a byte con pg_get_functiondef para decidir aplicabilidad. Verificar contrato, firma y guardas, y reportar hashes de cada representación sin equivalencia falsa.
7. Contrastar AF1, clasificar discrepancias como EXPECTED_VISIBILITY_EXPANSION, REAL_REMOTE_DRIFT, DOCUMENTATION_STALE o V2_REQUIRED_DELTA; si la evidencia no alcanza, mantener el punto sin clasificar con motivo. Completar el informe AF2 con matriz física, dependencias, plan mínimo y preguntas OPIN/foto/consentimiento, sin ejecutar ese plan.

No se preparó un parser de resultados que asuma que el output ya existe. El contrato de export y los criterios anteriores quedan listos para procesar el archivo cuando Daniel lo devuelva.

## 9. Preguntas que se resolverán con el resultado

| Área | Evidencia reunida y análisis pendiente |
| --- | --- |
| B01 | Firma uuid,uuid y overloads, mode/owner/config/ACL/definition; calcular hash y determinar aplicabilidad del hotfix sin aplicarlo. |
| OPIN histórico | NOT NULL de atributo/dominio, FK/CHECK/index/policies/functions y dependencias; identificar equivalentes origin/snapshot/ledger y delta físico mínimo. |
| Foto/reveal | policies/grants/funciones de Storage y media_objects, equivalentes de versiones/derivados/reveal. El catálogo puede descubrir exposición; no certifica un pipeline o revocación runtime. |
| Consentimiento | DML/RPC/triggers/membership/keys y definers para mapear creación/edición; análisis de cuerpos y callers posterior, sin invocar RPC de negocio. |

pg_depend no descubre todos los callers textuales, SQL dinámico o consultas cliente; será necesario contrastar también cuerpos de funciones y referencias locales. Un catálogo completo no certifica A/B/C/anon, consentimiento, foto o Realtime por comportamiento. Tampoco prueba que un bucket privado impida toda entrega alternativa. Estos límites se mantienen explícitos al terminar AF2.

## 10. Estado preservado y cierre

Se conservan: V2 nueva paralela y Supabase único; histórico interactivo FROZEN sin reclaim obligatorio; login/foto obligatorios; blur servidor; reveal por viewer/versión; solicitud aceptada antes de privado. Step2 está aceptado; B01/B03 no se ejecutan por preparar este paquete. No se modificaron AF1 ni el informe AF2 bloqueado para aparentar un catálogo obtenido.

**Ejecuciones del paquete por el agente=0; conexiones SQL=0; lecturas remotas del proyecto=0; escrituras remotas=0; DDL=0; DML=0; RPC de negocio=0.** Sin Auth/buckets/uploads/import OPIN, cambios de V1/config/deps, build, commit, push, deploy, DNS o envío a Lovable. Se consultó documentación pública y se instaló un parser exclusivamente en temporal; eso no abrió conexión al proyecto ni ejecutó SQL.

Comprobación final: **1.065 archivos preexistentes sin diferencias de hash y exactamente los tres entregables autorizados nuevos**. El SHA-256 del SQL coincide con ambos documentos; los enlaces locales resuelven y los tres archivos son UTF-8 sin BOM, con LF y newline final. Evidencia auxiliar de preparación conservada en temporal privado: baseline, metadata de hash y validación AST; no contiene catálogo remoto.

**Siguiente paso: Daniel ejecuta el paquete y devuelve el resultado completo e intacto.** La siguiente operación del agente sobre el catálogo comienza después de recibirlo; no se aplica ninguna reparación por anticipado.
