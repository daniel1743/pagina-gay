# CHACTIVO V2 — AF2 Supabase Physical Catalog Report

Owner: Daniel. Encargo `CHACTIVO-V2-AF2-SUPABASE-PHYSICAL-CATALOG` 1.0. Fase `V2-AF2`, `REMOTE_READ_ONLY_CATALOG_AUDIT`. Diseño de referencia: `2.0.0-design`. Fecha: 20-10-2026, America/Santiago. Único informe de esta fase.

## 1. Executive verdict

**`CHACTIVO_V2_AF2_BLOCKED_NO_READONLY_SQL_CHANNEL`**

No se pudo capturar el catálogo físico remoto. La inspección del entorno encontró el proyecto correcto en la configuración local, clientes psql/Supabase instalados y credenciales de API para PostgREST, pero **ninguna conexión PostgreSQL utilizable ni PAT configurado para consultas SQL del destino**. La contraseña de base encontrada pertenece a QA y se excluyó. No se extrajeron secretos del Credential Manager ni se intentaron contraseñas.

Se detuvo la captura antes de abrir una conexión SQL, conforme al STOP explícito del pedido. No se sustituyó el catálogo por OpenAPI, archivos SQL locales o el manifiesto acotado CH-01. **G-CATALOG continúa abierto.** Este informe documenta qué falta y qué no puede afirmarse; no es una nueva fuente de verdad física remota.

También se registra el alias de STOP de la sección de conexión del pedido: `V2_AF2_BLOCKED_NO_READONLY_SQL_CHANNEL`. Ambos identifican el mismo bloqueo; el veredicto principal conserva el prefijo CHACTIVO de la sección final del encargo.

| Indicador requerido | Resultado AF2 |
| --- | --- |
| Proyecto solicitado | `uvggszuvxdrdbaaedqyr` |
| Proyecto en URL local y enlace CLI | Coincide; confirmación **local**, no SQL remoto |
| Captura SQL completa/consistente | **NO OBTENIDA** |
| Lecturas remotas del proyecto en AF2 | **0** |
| Escrituras remotas | **0** |
| DDL / DML | **0 / 0** |
| Invocaciones de RPC de negocio | **0** |
| Sesiones/cuentas Auth creadas | **0** |
| Operaciones Storage: upload/signed URL/original | **0 / 0 / 0** |
| BEGIN READ ONLY iniciado/verificado | **NO / NO**; sin sesión SQL |
| SHA-256 del catálogo físico | **NO DISPONIBLE: el artefacto no existe** |
| Drift remoto inesperado | **NO DETERMINABLE**, no es cero |

No se emiten `CHACTIVO_V2_AF2_SUPABASE_CATALOG_PASS`, `V2_PHYSICAL_BACKEND_TRUTH_CAPTURED` ni `READY_FOR_V2_BACKEND_RECONCILIATION_PLAN_REVIEW`. Tampoco se emite un fallo de proyecto equivocado, drift o violación read-only: no hubo conexión y no hay evidencia nueva para esos fallos.

## 2. Exact target and read-only proof

### Comprobación de acceso realizada

Inspección local: **2026-10-20T20:37:14.849766+00:00**, 17:37:14 Chile. Se leyeron nombres/presencia de variables y coincidencia del destino; no se imprimieron valores de claves o contraseñas. Se registraron hashes de las fuentes locales antes de escribir este informe.

| Canal o configuración comprobada | Hallazgo | Consecuencia |
| --- | --- | --- |
| Herramienta dedicada SQL/Supabase/PostgreSQL expuesta al agente | Ninguna en el inventario de herramientas de esta fase | No hay conector de catálogo disponible. |
| `.env`: VITE_SUPABASE_URL | Apunta al project_ref solicitado | Identifica destino HTTP configurado; no abre SQL. |
| `.env` / `.env.local`: claves anon/service_role | Presentes | Son claves API; no contraseña de PostgreSQL ni PAT de Management API. No se usaron para probar RPC de negocio. |
| Variables de proceso relevantes | No hay SUPABASE_ACCESS_TOKEN, contraseña/DSN/PG* de conexión disponibles | No hay conexión SQL ya configurada por este mecanismo. |
| Archivos `.env*` de workspace | Sin PAT o conexión productiva utilizable | No se rellenaron o alteraron. |
| `.env.qa.local` | Contiene SUPABASE_DB_PASSWORD, pero su URL corresponde a otro proyecto | Se excluyó completamente como credencial de destino; no hubo intento de login. |
| psql.exe | Instalado en `C:/Users/Lenovo/PostgreSQL/17/bin/psql.exe` | Tener binario no acredita sesión ni contraseña; su ruta no determina versión remota. |
| supabase.exe | Instalado | La autenticación CLI histórica no se interpreta como canal SQL arbitrario disponible. |
| `supabase/.temp/project-ref` | Coincide con `uvggszuvxdrdbaaedqyr` | Enlace local, sin conexión de base utilizable. |
| `supabase/.temp/pooler-url` | No existe | Sin DSN de pooler en ese archivo. |
| Configuración libpq estándar | No existen pgpass/service revisados bajo APPDATA/postgresql o perfil de usuario | Sin conexión reutilizable por estos archivos. |
| Credential Manager | No inspeccionado ni extraído | Se respeta la prohibición expresa. |
| Credenciales qa-gay-page | No utilizadas | No pertenecen a esta operación. |

Los archivos libpq comprobados fueron `APPDATA/postgresql/pgpass.conf`, `APPDATA/postgresql/pg_service.conf`, `APPDATA/postgresql/.pg_service.conf`, y `.pgpass`/`.pg_service.conf` del perfil. Esto describe los lugares revisados; no afirma que no exista una sesión de administrador en otra aplicación del owner. No se recorrió el equipo buscando secretos ni se inspeccionaron sesiones interactivas del owner para obtenerlos.

### Qué canal falta y acceso mínimo requerido

Hace falta **una de estas alternativas**, asociada inequívocamente al destino:

1. Conexión PostgreSQL existente y autorizada, preferiblemente con rol lector: host/puerto/database/usuario y autenticación disponible mediante configuración segura. Debe permitir leer catálogos de public, dependencias Auth, metadata de buckets/policies de Storage y evaluar privilegios. No requiere consultar filas de usuarios, passwords o mensajes, ni conceder DDL/DML al agente.
2. Capacidad SQL de Supabase/Management API ya autorizada y utilizable para ese proyecto, con PAT configurado por un canal seguro. La operación enviada se limita a la captura de catálogo y debe aplicar/verificar la transacción read-only que soporte el canal. Un PAT puede tener autoridad mayor: no se convierte por eso en permiso para usarla.

Otra vía de aportación de evidencia es una captura completa ejecutada por el owner en su SQL Editor con identidad de destino, transacción, metadatos y resultados verificables. Si se aporta, se debe registrar su procedencia como ejecución del owner; este informe no afirma haberla realizado. No hace falta ejecutar el packet B01 para obtener el catálogo. No se solicita publicar secretos en el chat o incluirlos en el MD.

Cuando exista el canal, verificar primero el destino por configuración de conexión/proyecto y corroborar la sesión. `current_database()` por sí solo puede tener el mismo nombre en proyectos distintos. Abrir una transacción `REPEATABLE READ READ ONLY` cuando esté soportada y comprobar `transaction_read_only=on` antes de los SELECT del catálogo. Una sola captura debe incluir todos los resultados; no combinar respuestas de momentos distintos como snapshot único.

En esta fase **no** se ejecutaron BEGIN, SET, SELECT remotos, probes de login ni comprobaciones `has_*_privilege`. La prueba de read-only alcanzable aquí es la ausencia de operaciones remotas, no una transacción certificada que nunca se abrió.

### Por qué PostgREST/OpenAPI no cierra G-CATALOG

Las credenciales disponibles no ofrecen en el entorno una conexión SQL genérica al catálogo. OpenAPI describe recursos y tipos expuestos por la API; no aporta todos los objetos privados, nulabilidad SQL/constraints completos, cuerpos y sobrecargas de funciones, defaults de ACL, herencia, todas las policies de Storage o seguridad efectiva de vistas. service_role en una lectura API tampoco acredita permisos de un miembro.

No se repitieron GET OpenAPI o conteos para aparentar progreso de catálogo. No se llamaron funciones de producto para deducir sus definiciones. Tampoco se usaron db push, db pull, migraciones o restauraciones como sustituto de una consulta de catálogo.

## 3. PostgreSQL version and covered schemas

**Versión remota: NO VERIFICADA EN AF2. Esquemas cubiertos por captura SQL nueva: ninguno.** La instalación local de psql bajo una carpeta 17 y el ensayo local PostgreSQL previo no determinan la versión del proyecto.

Al reanudar, cobertura requerida: public completo; referencias/dependencias Auth usadas por objetos de producto; estructura, roles y policies relevantes de storage.buckets/storage.objects; funciones, tipos y secuencias dependientes aunque crucen esquema. Declarar exclusiones y sus motivos. No consultar pg_authid o hashes de password.

La evidencia heredada de AF1 es OpenAPI de 30 tablas/9 nombres RPC y un bucket privado; se fecha por separado. **No se renombra esa cobertura como SQL completo en AF2.**

## 4. Complete relation catalog

**NO CAPTURADO.** Faltan pg_namespace/pg_class remotos para relación, esquema, relkind, owner, relrowsecurity, relforcerowsecurity, reloptions y particiones. No se determina si existen relaciones adicionales a las expuestas por OpenAPI ni si cambiaron desde CH-01.

No presentar una lista de las 30 tablas antiguas como inventario físico completo nuevo. La lista observada y su fecha permanecen en [AF1](CHACTIVO_V2_ARCHITECTURE_FREEZE_AND_LOVABLE_READINESS_V2.md).

## 5. Complete columns/types/defaults/nullability

**NO CAPTURADO.** Faltan pg_attribute/pg_attrdef/pg_type/pg_enum remotos, tipos completos, NOT NULL real, defaults, identity/generated, enums y attacl. Los 320 campos OpenAPI de AF1 no son verificación nueva de constraints o nulabilidad.

Por tanto, `opin_posts.author_id` y `opin_comments.author_id` required en API siguen siendo una señal heredada a contrastar; no se certifica aquí el DDL exacto que los hace obligatorios ni todas sus dependencias.

## 6. Constraints and foreign keys

**NO CAPTURADO.** No se relevaron todas las PK/FK/UNIQUE/CHECK/EXCLUDE, validación, acciones ON UPDATE/DELETE o definiciones pg_get_constraintdef. Las tres FK del manifiesto CH-01 son evidencia acotada anterior.

No modificar author_id ni identidad basada en profiles/users hasta conocer estas restricciones y las dependencias cruzadas reales. No autorizar import de histórico usando NULL contra una estructura aún no reconciliada.

## 7. Indexes

**NO CAPTURADO.** Los diez índices de CH-01 no cubren un catálogo completo actual. Faltan unique/valid/ready, predicados, columnas incluidas, expresiones y pg_get_indexdef de todo el alcance.

No proponer índices gemelos para clientId/direct_key/requests ni dar por demostrada unicidad bidireccional por recordar un índice de otra generación. Cotejar las definiciones reales antes de cualquier propuesta física exacta.

## 8. Views/materialized views

**NO CAPTURADO; cantidad desconocida, no cero.** No se verificaron pg_views/pg_matviews, definición, owner, reloptions security_invoker/security_barrier y ACL. No se puede afirmar que no haya una vista que eluda la audiencia prevista o una proyección reutilizable para Personas/perfiles.

La ausencia de vistas en la lista OpenAPI usada por AF1 no prueba ausencia de vistas SQL privadas o dependencias.

## 9. Functions/RPCs and overloads

**NO CAPTURADO.** No hay nuevos cuerpos, hashes normalizados, firmas exactas, modos de seguridad, owners, lenguajes, volatility, search_path/proconfig o ACL. Los nueve nombres RPC expuestos en AF1 no son todas las funciones SQL ni un inventario de sobrecargas.

Reanudación requiere cada firma por separado, incluido is_conversation_member de uno/dos argumentos y las generaciones de send_private_message; no asumir su existencia sólo por un caller local. pg_get_functiondef se usa para funciones/procedimientos compatibles, excluyendo agregados de esa operación; ninguna función de producto debe invocarse por comportamiento.

## 10. Grants/default ACL/role inheritance

**NO CAPTURADO.** Faltan relacl/proacl/nspacl/attacl, defaults pg_default_acl, roles sin hashes, herencia pg_auth_members y privilegios efectivos sobre esquemas/tablas/columnas/secuencias/funciones para anon/authenticated/service_role y roles relevantes.

Deuda heredada a verificar: TRUNCATE/MAINTAIN donde soporte la versión remota, PUBLIC/anon EXECUTE, grants de secuencias y defaults amplios. NULL ACL no equivale a denegación. No calcular privilegios efectivos sólo desde el texto de una policy o desde un grant aislado.

No se comprobó privilegio de ningún rol por SQL en AF2, ni se modificó un grant/default. Los grants mencionados por CH-01 se conservan como antecedentes, sin elevación de certeza.

## 11. RLS policies

**NO CAPTURADO.** No se obtuvieron tabla/comando/roles, permissive/restrictive, USING/WITH CHECK, enabled/FORCE para todo el modelo.

`messages_select_public` y `message_reactions_select_public` incluían anon en el set CH-01 capturado anteriormente. Eso sigue siendo un hallazgo pendiente de contraste con V2 members-only, no una comprobación nueva de acceso efectivo. AF2 no puede declarar corregida la exposición ni certificar que siga exactamente igual.

No se crearon actores/sesiones ni se hicieron probes de producto para resolver esta falta de visibilidad. La certificación funcional por A/B/C/anon pertenece a otra fase.

## 12. Triggers

**NO CAPTURADO.** No se relevaron todos los triggers no internos, pg_get_triggerdef, estados y funciones enlazadas. El trigger profiles_protect_system_fields del manifiesto anterior no prueba protección integral de onboarding/foto/atribución histórica.

No se ejecutó ni recreó ningún trigger; falta determinar si hay otros que condicionen imports, membresías, métricas o campos de sistema.

## 13. Realtime

**NO CAPTURADO.** Las seis tablas publicadas en evidencia CH-01 son antecedentes. Faltan publicación real completa, operaciones, columnas/filtros y comportamiento de particiones.

No se abrió ninguna suscripción. Publicación o ausencia de una tabla en OpenAPI no certifica autorización/delivery. No añadir OPIN, typing o tablas nuevas a Realtime en esta fase.

## 14. Storage/buckets/policies

**NO CAPTURADO POR SQL EN AF2.** AF1 observó user-media privado, sin límites MIME/tamaño declarados. Aquí no se consultaron buckets ni se listaron objetos.

Faltan RLS/policies/ACL efectivas de storage.objects y storage.buckets, ownership y contratos de paths, SELECT/INSERT/UPDATE/DELETE y dependencias relevantes. Un bucket privado no prueba que cada original esté protegido contra otros miembros o contra otra ruta de autorización.

No se ejecutaron uploads, borrados, signed URL tests ni recuperación de originales. No se crean buckets. La reutilización segura de user-media para originales+derivados y la preferencia por prefixes frente a buckets separados no se pueden concluir físicamente sin esas policies.

## 15. B01 current physical state

**Estado físico actual: NO RECAPTURADO.** Último estado documental releído: preparado/no aplicado, autorización histórica registrada, ejecución detenida por falta de canal DDL. Esto no es una nueva prueba SQL de que el cuerpo remoto siga idéntico.

| Artefacto local congelado | SHA-256 comprobado en AF2 |
| --- | --- |
| CH01_B01_RLS_RECURSION_HOTFIX.sql | `75E4F669936D020185976909721D60B1629BB547A66ECD18322083CB88696E65` |
| CH01_B01_RLS_RECURSION_HOTFIX_ROLLBACK.sql | `A8C76FD0644C9BC01FF5D88348A13E74BB49C41D55C87DE38B5B90D75EFA4FD7` |

Pendiente para `public.is_conversation_member(uuid,uuid)`: cuerpo/hash remoto, SECURITY INVOKER/DEFINER, owner, search_path y EXECUTE efectivos, además de la versión de un argumento y callers SQL. El hash local de un hotfix no es hash del cuerpo remoto actual.

**Aplicación B01=0; reproducción parcial=0; reescritura de artefactos=0.** Tampoco se reejecutó Step2/Window A/rollback. El cierre Step2 sigue aceptado conforme al informe histórico, sin una recertificación nueva hecha por AF2.

## 16. Historical OPIN physical feasibility

El contrato de producto continúa **FROZEN**: históricos sin cuenta actual pueden conservarse con snapshot, sin perfil/request/chat, y recibir interacciones de miembros actuales. **Reclaim no es requisito del MVP ni vuelve a abrirse aquí.**

No se pudo determinar la modificación física exacta. Para la representación ya elegida por AF1 —author_id nullable sólo para contenido histórico y snapshot/provenance seguros en objetos canónicos— falta capturar:

- NOT NULL/FK/CHECK/índices y todas las policies que dependen de author_id.
- Funciones/triggers/vistas/métricas/moderación/reportes que supongan autor siempre presente, incluyendo dependencias de ambos opin_posts/opin_comments.
- Existencia de estructuras equivalentes para origin/attribution_mode, ledger privado y referencias de replies.
- Grants que permitan al cliente alterar autor/origen/snapshot, y restricciones que deban proteger esos campos.

Además de dependencias catalogadas, una futura revisión debe buscar referencias dentro de cuerpos SQL/dynamic SQL y queries cliente: pg_depend por sí solo no prueba cobertura de referencias textuales. Esta fase bloqueada no declara un inventario exhaustivo de todos esos callers.

Diseño heredado, **no delta físico confirmado**: reutilizar opin_posts/comments, body como autoridad V2, procedencia/ledger privados, autor canónico obligatorio para live y nullable condicionado para historical, respuestas con padre real del mismo post. Sin fake Auth/profile ni v2_opin. No ejecutar ALTER, crear ledger o importar filas hasta reconciliación autorizada.

## 17. Photo/reveal physical feasibility

**NO DETERMINADA físicamente.** AF1 propone reutilizar media_objects y Storage privado, extender versiones/processing/variantes y crear dominio reveal sólo si no existe equivalente. No se puede confirmar la inexistencia de ese equivalente con el acceso disponible.

| Decisión por resolver | Evidencia SQL requerida |
| --- | --- |
| Reusar user-media con paths o separar buckets | Todas las policies/ACL/rutas de acceso a originales/derivados y límites efectivos. |
| Campos reutilizables de media_objects | Tipos/constraints/FK/índices/triggers/funciones y dependencias reales. |
| Relación perfil→foto vigente | Estructura existente, ownership, versión, estado y protección de activación. |
| Dominio reveal justificado | Búsqueda de tablas/vistas/funciones/grants equivalentes en el catálogo completo. |
| Forma FK/index/RLS de request/grant | Claves reales de perfil/media, unicidad por par/versión, roles y acceso efectivo. |
| Posible fuga de original | Policies, vistas, funciones y paths capaces de entregarlo; revisión estructural, sin descargar fotos. |

El contrato de seguridad AF1 permanece: blur servidor, original privado, permiso por viewer+versión y endpoint autenticado de bytes con lookup por solicitud; no CSS blur de original o URL reusable como sustituto silencioso. Ese contrato no acredita un pipeline implementado. Sin upload, signed URL test o descarga en AF2.

## 18. Private-consent/B03 physical feasibility

**NO DETERMINADA exhaustivamente.** Aceptación de solicitud previa obligatoria sigue siendo la regla de producto. La documentación anterior señalaba creación directa sin verificar aceptación; AF2 no invocó get_or_create_direct_conversation ni reprodujo el bypass.

Para identificar todos los caminos actuales faltan cuerpos y dependencias de get_or_create_direct_conversation/send_private_request/respond_private_request/send_private_message, grants/DML de conversaciones y conversation_members, policies, triggers, claves actualizables y funciones alternativas. Revisar también roles heredados, SECURITY DEFINER y ejecución PUBLIC/anon.

El mínimo cambio no puede fijarse como un único RPC hasta cerrar ese mapa: proteger sólo un botón o una función dejando DML/cambio de claves abierto no garantiza consentimiento. La propuesta de AF1 es serializar por par y hacer aceptación+membresías atómicas, con bloqueo/privacidad revalidados. **Es una invariante destino, no una reparación B03 ejecutada o diseñada físicamente con evidencia completa en AF2.**

## 19. V2 reuse/fix/extend/rebuild matrix

La columna de clase siguiente reproduce la **dirección de diseño AF1**, no una clasificación física recertificada. En todas las filas, estado de seguridad física actual, dependencias exactas y objeto completo se mantienen **NO VERIFICADOS EN AF2**. No asignar REUSE_AS_IS a un flujo completo sin evidencia. Los objetos nombrados proceden de observaciones anteriores y deben cotejarse con el catálogo nuevo.

| Dominio | Objetos conocidos por evidencia previa | Clase de diseño heredada | Delta objetivo / impacto de datos y de Lovable a validar |
| --- | --- | --- | --- |
| Auth/bootstrap | Auth, profiles y configuración cliente | REBUILD cliente + EXTEND bootstrap | Provider puro Supabase y elegibilidad protegida; no nueva identidad ni migración de cuentas obligatoria. UI necesita estado real. |
| profiles | profiles | REUSE_AFTER_FIX | Fields/proyección/foto propios; FKs/consumidores desconocidos. No email público ni privilegios en patch. |
| profile_private_settings | Tabla del mismo nombre | EXTEND | Edad/política/onboarding; confirmar constraints/grants antes de recibos/estado. |
| user_preferences | Tabla del mismo nombre | REUSE_AFTER_FIX | Columnas explícitas y enforcement; no JSON demo como privacidad. |
| Foto obligatoria | profiles/media_objects | EXTEND | Relación foto vigente y estado servidor; no complete por avatar_url. |
| Procesamiento foto | media_objects/user-media | REBUILD pipeline + EXTEND metadata | Variantes/estado/receta; sin uploads en esta fase. |
| Reveal | Equivalente no confirmado | EXTEND sólo si no existe | Owner/viewer/versión y revocación; no otro usuario/perfil fake. |
| OPIN live | opin_posts | REUSE_AFTER_FIX | body/estados/actor; no doble corpus. UI espera Result/capabilities. |
| OPIN histórico | opin_posts + procedencia/ledger por determinar | EXTEND | Snapshot/author nullable condicionado; import aún no autorizado, sin reclaim obligatorio. |
| Comentarios/replies | opin_comments | EXTEND | body, autor histórico y padre del mismo post; conservar IDs/fechas legítimos. |
| Likes/reactions/saves | opin_likes/opin_reactions/opin_saves | REUSE_AFTER_FIX + EXTEND recorrido | Actor real/unicidad y métricas históricas separadas; guardar no es follow persona. |
| Personas/discovery | profiles/preferences y proyecciones por determinar | EXTEND | Audiencia/foto/blocks; no copiar Baúl completo ni crear directorio fixture. |
| Blocks | blocks | EXTEND | Cascada de requests/reveal y filtrado; impacto transaccional pendiente. |
| Private requests | private_requests y RPC conocidas | EXTEND | Ciclo/listado/cancel/accept real; no estado reconstruido por campana. |
| Conversations | conversations/conversation_members | REUSE_AFTER_FIX | Consentimiento y mínimo privilegio; revisar todos los writers antes del delta. |
| Private messages | private_messages/send_private_message | REUSE_AFTER_FIX | Actor/clientId/reply/media y block; no duplicar mensaje por retry. |
| Receipts | private_message_receipts/message_receipts | REUSE_AFTER_FIX | Contexto/actor/monotonicidad; no marcar leído por timer. |
| Rooms/public chat | rooms/messages/message_reactions | REUSE_AFTER_FIX | Members-only y catálogo; no 10 salas por contar 10 filas. |
| Presence | room_presence | EXTEND | Vigencia/privacidad/cleanup; no inferir online de histórico. |
| Notifications | notifications y emisión servidor | REUSE_AFTER_FIX | is_read/targets/listener único y transiciones confirmadas. |
| Reports/moderation | reports/moderation_actions/audit_events | REUSE_AFTER_FIX + EXTEND | Targets tipados/permisos/atomicidad; no sanción por estado local. |
| Productos excluidos del MVP | Tarot/forum/eventos/rewards/gaming/ads | NOT_NEEDED_MVP | No bloquear AF2/V2 por reconstrucción exhaustiva ni borrar datos legacy. |

Breaking dependencies y migración por dominio **no son determinables exactamente** hasta la captura. La matriz especifica qué contrastar, sin transformar un target de diseño en evidencia remota o una lista ejecutable de cambios.

## 20. Exact proposed backend deltas — NOT EXECUTED

**No hay un plan físico exacto certificado en esta fase bloqueada.** Nombrar ALTER/RPC/policy concretos sin catálogo contradiría el objetivo de reemplazar supuestos por evidencia. No se genera ni ejecuta SQL de implementación.

| Área candidata ya definida por AF1 | Qué debe determinar el catálogo antes del delta exacto | Estado de ejecución |
| --- | --- | --- |
| B01 helper de membresía | Cuerpo/hash/mode/owner/search_path/ACL remotos de cada firma y diferencia contra packet congelado | No aplicado ni reescrito. |
| Login/onboarding y grants | Todas las rutas de SELECT/DML/RPC/vistas/Storage/realtime y defaults efectivos | Ningún REVOKE/GRANT/policy ejecutado. |
| Autor histórico | NOT NULL/FK/CHECK/RLS/funciones/índices y callers de author_id | Ninguna columna alterada. |
| Origin/snapshot/ledger/reply | Equivalentes reales, claves y restricciones de destino | Ninguna tabla/índice/función creada. |
| Foto/reveal | Storage policies, metadata reutilizable, versión y permisos de bytes | Ningún bucket/objeto/grant creado. |
| Consentimiento privado | Todos los paths de creación/UPDATE de conversaciones, miembros y envíos | B03 no aplicado. |
| Fields de adapters | Contrato remoto real y dependencias de body/content, preferencias, reportes y notificaciones | Ningún servicio/código cambiado. |

Al reanudar, clasificar cada discrepancia contra AF1 y CH-01 como EXPECTED_VISIBILITY_EXPANSION, REAL_REMOTE_DRIFT, DOCUMENTATION_STALE o V2_REQUIRED_DELTA. Una columna omitida por OpenAPI puede ser expansión de visibilidad, no drift. Una diferencia nueva respecto a una definición física previa exacta requiere análisis antes de elegir clasificación. Una exigencia V2 no es automáticamente drift.

Ahora mismo **no se asignan conteos a esas cuatro clases**: no hay snapshot nuevo para comparar. Los hashes locales de CH-01 intactos no prueban ausencia de cambios en el servidor.

## 21. Lovable impact

No enviar el borrador ni declarar wiring funcional listo. Se mantiene el contrato documental AF1 2.0.0-design, sin modificarlo. La futura entrega de puertos debe incluir endpoints/campos reales, errores, requisitos de sesión, disponibilidad y evidencia por vertical; los nombres propuestos no prueban endpoints existentes.

Lovable puede preparar presentación en una fase autorizada delimitada, pero este encargo AF2 no inicia frontend o integración. Sin backend certificado, las acciones afectadas conservan capability false/estado honesto. No solucionar G-CATALOG creando tablas duplicadas, devolviendo éxito local o conectando Firebase.

Se conservan las decisiones que sí están fijadas: V2 nueva y separada, Supabase exclusivo, histórico interactivo sin reclaim obligatorio, autor histórico sin vínculo sin perfil/request/chat, foto obligatoria/blur servidor y consentimiento privado de servidor. Este bloqueo de acceso no las revierte.

## 22. Remaining blockers

**Bloqueador inmediato:** falta canal SQL de lectura utilizable del proyecto exacto. Es un bloqueo de acceso/evidencia, no una solicitud de permiso para mutar y no el antiguo bloqueo de identidad OPIN.

| Gate | Estado tras AF2 |
| --- | --- |
| G-CATALOG | ABIERTO; snapshot SQL no capturado. |
| G-SECURITY | ABIERTO, sin nueva certificación de grants/RLS/Storage; B01 separado y no ejecutado. |
| G-OPIN-SCHEMA | ABIERTO físicamente; contrato histórico permanece congelado. |
| G-PHOTO / G-REVEAL | ABIERTOS; factibilidad estructural y pipeline no certificados. |
| G-CONSENT | ABIERTO; paths de bypass no inventariados íntegramente por catálogo actual. |
| G-AUTH-ONBOARDING / G-RULES / G-CALLABLES | Permanecen según AF1, sin avances de implementación en AF2. |
| Reclaim de autores históricos | NOT_BLOCKING_MVP; no se reabre. |
| Todo el inventario Firebase legacy | No es gate global del MVP; limitar a migración/seguridad/retención necesarias. |

### Evidencia y hashes

No se creó raw_catalog ni un manifiesto que finja contener catálogo. El artefacto sanitizado creado en temporal es **un diagnóstico de acceso**, con capture_status=NOT_CAPTURED_NO_READONLY_SQL_CHANNEL, sin contraseñas/keys/JWT y con contadores de AF2. Su hash no sustituye el del catálogo solicitado.

| Artefacto | Ubicación / SHA-256 |
| --- | --- |
| Catálogo físico SQL bruto/sanitizado | **NO EXISTE; SHA-256 NO DISPONIBLE** |
| Diagnóstico sanitizado de canal | `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-af2-20261020/channel-manifest.sanitized.json` |
| SHA-256 diagnóstico | `660da810e03e4caf6d813c3997bdcbb15f31c1ceed1ecc1285765eb1fdbe5bad` |
| Metadata temporal separada | `channel-manifest.metadata.json`, mismo directorio; fecha fuera del payload hasheado |
| Fuente AF1 intacta | `e22ab168f9b35044670fedef33dcbd2c52d9fd0d118393bef935c3b92718e6b9` |
| Fuente `_post_close2.json` intacta | `60e4e5e3e3764357c113386d0339009d2524257ea64f5da80359e5361aef6512` |
| Informe B01 releído | `a016436647adf66a5f9c678d4e64e945eb6fe10549a7f9b8aebebdd0021cacb0` |
| Cierre Step2 releído | `5321a9b99dfcce7a12cad41f92c1e1b84b63de6c22209ae9b4b217d54553ffd0` |

Normalización del diagnóstico: UTF-8, LF, claves ordenadas recursivamente, JSON compacto y LF final; sin timestamp de captura dentro del payload. La fecha del chequeo se conserva en envelope separado. La comparación física contra CH-01/AF1 queda pendiente, no PASS.

Fuentes de continuidad: [contrato AF1](CHACTIVO_V2_ARCHITECTURE_FREEZE_AND_LOVABLE_READINESS_V2.md), [cierre Step2](CH01_A5_2_WINDOW_A_FINAL_CLOSURE_REPORT.md), [estado B01](CH01_B01_RLS_HOTFIX_EXECUTION_BLOCKED.md). Se distingue su evidencia heredada de los chequeos locales nuevos. El árbol ya tenía cambios ajenos; no se reseteó, limpió, revirtió ni guardó en stash.

## 23. Recommended next bounded implementation phase

**La siguiente fase recomendada es completar AF2 mediante captura SQL read-only; todavía no una implementación de backend.** Alcance propuesto `AF2-R1`: habilitar por configuración segura uno de los canales de la sección 2 para el proyecto exacto, confirmar destino, abrir/verificar transacción read-only consistente, capturar metadatos y cerrar sesión sin writes.

Después de obtener la evidencia: normalizar/hashing por objeto y payload estable, comparar con CH-01 y AF1, identificar sobrecargas/ACL/Storage/dependencias, clasificar diferencias y producir el plan físico mínimo con impacto, orden, guardas y aceptación. Sólo entonces se puede revisar una fase posterior de reconciliación implementable y reversible. La captura no aplicará ese plan, B01 o B03.

No se necesita volver a autorizar la lectura ya solicitada: falta **acceso técnico utilizable**, no permiso para consultar el catálogo. Si el owner proporciona un export externo, registrar fecha, transacción, proyecto y cobertura antes de aceptarlo como evidencia. No utilizar credenciales QA, extraer secretos del Credential Manager, llamar RPC de negocio o lanzar db push para evitar el bloqueo.

### Cierre de esta operación

AF2 termina con `CHACTIVO_V2_AF2_BLOCKED_NO_READONLY_SQL_CHANNEL`, G-CATALOG abierto, **remote reads=0, remote writes=0, DDL=0, DML=0 y business RPC invocations=0**. No hubo uploads, buckets, cambios Auth, import OPIN, hotfix, código, configuración, dependencias, build, deploy, commit, push o DNS. No se envió nada a Lovable. Único entregable de workspace: este informe; evidencia diagnóstica adicional sólo en temporal privado. Comprobación final: **1.064 archivos preexistentes sin diferencias de hash, un único archivo nuevo**, las 23 secciones exigidas y ningún valor de credencial local copiado al informe. Esta validación documental no certifica catálogo ni permisos remotos.
