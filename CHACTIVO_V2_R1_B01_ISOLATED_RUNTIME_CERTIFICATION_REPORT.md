# CHACTIVO V2 — R1 B01 Isolated Runtime Certification

Owner: Daniel. Encargo `CHACTIVO_V2_R1_B01_ISOLATED_RUNTIME_CERTIFICATION`, fase `R1_B01`, modo `LOCAL_ISOLATED_RUNTIME_QA`. Fecha: **22-10-2026, America/Santiago**. Producción de referencia: **uvggszuvxdrdbaaedqyr**. Entorno ejecutado: PostgreSQL local independiente, sin conexión productiva en los procesos de reproducción o pruebas.

## 1. Resultado y decisión del gate

**B01_ISOLATED_RUNTIME_PASS; B01_LOGIC_AND_RLS_MATRIX_CERTIFIED**, limitados a la lógica del helper de dos UUID y la composición SQL/RLS reproducida. Pasaron la matriz positiva/negativa completa, target NULL, conversación NULL, denegación real de anon y los cuatro caminos SELECT. Los actores ejecutaron con `current_user=authenticated`, sin superuser ni BYPASSRLS. No se modificó el helper o las policies para obtener estos resultados.

**NON_BLOCKING_PRODUCTION_RUNTIME_RESIDUAL; READY_FOR_R2_REVIEW_WITH_DEFERRED_PRODUCTION_ACTOR_QA.** La ausencia de pruebas positivas con actores productivos deja de bloquear exclusivamente la revisión de R2. La razón técnica es la combinación de: postestado productivo comprobado, nueve controles SQL productivos históricos sin fallos inesperados, cuatro caminos RLS productivos previamente completados sin recursión, reproducción de las definiciones relevantes y matriz local completa bajo roles cliente reales de PostgreSQL. La revisión de R2 no habilita por sí misma privados, nuevos permisos o flujos de producto y no requiere fabricar identidades productivas.

**Producción conserva runtime PARTIAL.** El transporte HTTP/Auth/JWT local no se ejecutó; tampoco se ejecutaron actores positivos en producción. Esas comprobaciones quedan pendientes antes de habilitar los flujos afectados. No se emiten `B01_RUNTIME_PASS`, `R1_B01_COMPLETE`, `PRIVATE_CHAT_READY`, `V2_BACKEND_CONTRACTS_READY`, `LOVABLE_FUNCTIONAL_WIRING_READY` o `PRODUCTION_READY`. **R2 no se inició.** La deuda de la sobrecarga legacy permanece demostrada y abierta.

## 2. Entorno aislado y límites de equivalencia

Se utilizó PostgreSQL **17.11** ya instalado en `C:/Users/Lenovo/PostgreSQL/17/bin/`; producción capturada es **17.6 / 170006**. No se descargó ni instaló otro motor. La diferencia de patch version queda explícita: la reproducción es PostgreSQL 17 compatible, no un clon binario del servidor Supabase.

| Control local | Resultado |
| --- | --- |
| Cluster exclusivo | `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r1-b01-isolated-runtime-20261022/pgdata/` |
| Conexión | **127.0.0.1:55281**, base `b01_isolated`; listen_addresses sólo loopback |
| Acceso de conexión | pg_hba permite únicamente bootstrap local; rechaza otras conexiones/roles. Sin servicio global nuevo. |
| Bootstrap | b01_qa_bootstrap, superuser sólo para preparar el cluster y las filas locales; no es actor de runtime. |
| Roles reproducidos | postgres, anon, authenticated, service_role, supabase_auth_admin, dashboard_user |
| postgres reproducido | **NOSUPERUSER, BYPASSRLS**, como el owner productivo capturado |
| authenticated / anon | NOSUPERUSER, NOBYPASSRLS, sin membresías que eleven permisos |
| Transporte de comandos | psql con host/puerto/base/usuario locales explícitos, sin psqlrc y sin heredar variables PG de conexión |
| Locale | C; no se afirma equivalencia de ordenación lingüística. Los tests de membresía usan UUID. |
| Fin del ensayo | Filas de prueba retiradas por ROLLBACK; servidor local **apagado**. Cluster y logs conservados como evidencia privada. |

El primer launcher quedó esperando una tubería heredada después de que PostgreSQL ya estuviera ready. Se detuvo únicamente ese proceso Python propio, se conservó el servidor local y se cambió la captura de subprocess a archivos. No se reinicializó ni se reutilizó otro cluster. También se corrigió un literal Python del generador antes de que pudiera enviar SQL de fixtures. Ambos ajustes son del harness local; no cambiaron funciones, policies o resultados esperados. Los incidentes se conservan en `launcher-recovery.json` y `harness-adjustments.json`.

No había Docker/local Supabase operativo entre las herramientas comprobadas. No se instaló Auth/PostgREST ni se emitieron JWT. El resultado de transporte local se registra **NOT_EXECUTED**, sin convertir claims SQL en una sesión Auth real.

## 3. Fuentes, reproducción y hashes

La autoridad principal es la captura fresca del **22-10-2026 19:13:34.801099Z** de la fase anterior, junto con el catálogo post-apply. Se utilizaron las definiciones capturadas, sin sustituir policies por versiones simplificadas. El nombre `CHACTIVO_V2_R1_B01_RUNTIME_FIXTURE_PREFLIGHT.md` mencionado en el pedido se resolvió al informe existente [Runtime Fixture Preflight](CHACTIVO_V2_R1_B01_RUNTIME_COMPLETION_REPORT.md), sin crear un documento histórico ficticio.

Se reprodujeron las seis relaciones del cierre FK: **auth.users**, **profiles** y las cuatro tablas solicitadas. Se incluyeron las **101 columnas capturadas** —35 Auth, 23 profiles y 43 de las cuatro tablas—, generated/defaults, NOT NULL, PK, FK inmediatas validadas, CHECK e índices. Se conservaron owner, ACL de tabla y RLS/FORCE. No se deshabilitaron constraints para introducir las identidades sintéticas.

Funciones reproducidas: `auth.uid()`, ambos `is_conversation_member`, `set_updated_at`, `protect_profile_system_fields` y `handle_new_user_profile`. Se crearon desde el UTF-8 capturado codificado en hexadecimal y decodificado dentro de PostgreSQL: así psql no cambia los CRLF internos. Luego se fijaron owner y ACL de función exactos. Se reprodujeron los cinco triggers de aplicación adjuntos a esas seis tablas; PostgreSQL creó sus triggers internos de FK.

| Comprobación fuente → aislado | Resultado |
| --- | --- |
| Seis funciones: definición/prosrc, owner, lenguaje, modo, volatilidad, search_path, ACL y EXECUTE cliente | MATCH |
| Seis tablas: columnas, defaults/generated, constraints, índices, owner, ACL, RLS/FORCE y reglas | MATCH en las propiedades comparadas |
| 17 policies actuales de las cuatro tablas: comando, roles, permissive, USING y CHECK | MATCH |
| Cinco triggers de aplicación: definición y habilitación | MATCH |
| Atributos de los seis roles reproducidos y USAGE/CREATE de public | MATCH en los atributos capturados |
| Catálogo local antes/después del runtime | Sin diferencias en los metadatos capturados |

**34 objetos relevantes** tienen hash canónico fuente/aislado coincidente en `reproduced-object-hashes.json`. Se excluyen OIDs propios de cada instancia; se preservan cadenas SQL y sus literales. Además se guardan los hashes crudos de las definiciones de función:

| Función | SHA-256 definición UTF-8 exacta |
| --- | --- |
| is_conversation_member(uuid,uuid) | `10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc` |
| Su prosrc | `5fef916d3975694a092bfd2335833fb3164562213c31c7142e487d55d938e5f6` |
| is_conversation_member(uuid) | `1b0f6afb7d8e078d870e8a6249469807cf9eb566268ebcc54952d0e05ae394da` |

**Límites explícitos:** no se replicó toda la plataforma Supabase, roles/servicios ajenos, Realtime o tablas de producto fuera del cierre. Las FK entrantes desde tablas no reproducidas y sus triggers de UPDATE/DELETE no se presentan como equivalentes; los tests son SELECT y creación de filas nuevas, sin tocar esos caminos. No se certifica la ACL completa de schemas de plataforma.

Las **tres policies de profiles** se copiaron exactamente de AF2, con procedencia histórica 20-10 documentada y comparación local independiente. No se afirma que hayan sido recapturadas como actuales. Son auxiliares: ningún camino SELECT probado consulta profiles, y el trigger de creación de perfil usa su owner postgres con BYPASSRLS. La certificación actual de las lecturas se basa en las **17 policies frescas de las cuatro tablas raíz**; no se oculta esa distinción de fuentes.

## 4. Identidades y matriz directa ejecutada

Se generaron UUID aleatorios nuevos para **A/B/C/L/X**, **H/H2**, conversación inexistente y dos mensajes. Los cinco auth.users y sus perfiles existieron **sólo en el cluster local**. El trigger exacto de alta creó los perfiles; no hubo nombres, emails, mensajes o IDs copiados de producción.

Dentro de **una transacción de fixtures**, H tuvo A/B activos y L retirado; H2 tuvo C activo; X tuvo identidad/perfil sin membresía. Se insertaron dos mensajes sintéticos y dos receipts, con todas sus FK satisfechas. No se usaron RPC de negocio ni productores de notificaciones.

| Caso del helper de dos UUID | Resultado real |
| --- | --- |
| A→A en H; A→B en H; B→A en H | true en los tres |
| A→L en H; A→X en H | false en ambos |
| C→A/B en H | false en ambos |
| L→A/B en H | false en ambos |
| A→C en H2 | false |
| A en conversación inexistente | false |
| target NULL en H: A/B | true |
| target NULL en H: C/L/X | false |
| target NULL en H2: C | true |
| conversación NULL, target propio, cinco actores | false en los cinco |
| Sub escalar vacío + sub de A en JSON claims | auth.uid()=A; target NULL en H=true |
| anon ejecuta helper | **Error real 42501**, permission denied for function is_conversation_member |

Cobertura: **11 casos directos**, **6 target NULL**, **5 conversación NULL**, **1 fallback de claims** y **1 denegación anon**; todos con el resultado esperado. La denegación se capturó en una subtransacción mediante SQLSTATE/SQLERRM, sin convertirla en false/empty ni abortar la captura de los demás resultados.

Se comprobó para cada uno de los cinco actores: `current_user=authenticated`, auth.uid igual al UUID previsto, ambos inputs de claims coherentes, superuser=false, BYPASSRLS=false, row_security=on y `row_security_active=true` en las cuatro tablas. El session_user de conexión siguió siendo el bootstrap; se registra porque **SET ROLE SQL no es autenticación HTTP/JWT**. Los permisos efectivos de los comandos se evalúan como el current_user elegido. [PostgreSQL 17: SET ROLE](https://www.postgresql.org/docs/17/sql-set-role.html).

No se utilizó service_role o postgres como actor de los tests. El owner postgres sólo interviene en los helpers SECURITY DEFINER tal como ocurre en la definición productiva.

## 5. Lecturas RLS y deuda legacy demostrada

Se ejecutaron **24 lecturas**: las cuatro tablas para A/B/C/L/X y para anon. No hubo timeout, recursión infinita, error de recursión o fallo inesperado. Cada lectura comparó los IDs exactos visibles con el conjunto esperado, no sólo un contador.

| Actor | conversation_members | conversations | private_messages | private_message_receipts |
| --- | --- | --- | --- | --- |
| A/B activos en H | Tres filas de H, incluida la fila retirada de L | H | Mensaje H | Receipt H |
| C activo en H2 | Una fila de H2 | H2 | Mensaje H2 | Receipt H2 |
| X sin membresía | Ninguna | Ninguna | Ninguno | Ninguno |
| anon | Ninguna | Ninguna | Ninguno | Ninguno |
| **L retirado de H** | **Tres filas de H** | **H** | **Mensaje H** | Ninguno |

El helper de dos UUID niega a C y L la consulta de participantes activos en H. C recibe false tanto para targets activos como ausentes/retirados en el grafo probado; A no obtiene membresía de C en H2. No se promete indistinguibilidad temporal o de todos los canales laterales.

La sobrecarga de un UUID se probó aparte en **cinco contextos**: A/B/L obtienen true para H; C obtiene true sólo para H2; X obtiene false en ambos. **La visibilidad más amplia de L se conserva exactamente como deuda de producción.** La composición permisiva permite leer H y su mensaje pese a que el helper corregido niega membresía activa a L. No se atribuye ese resultado al fallo del hotfix de dos UUID ni se corrige dentro de este ensayo.

Una SELECT permitida no demuestra qué rama OR concreta ejecutó el optimizador. Se certifican por separado los resultados directos de cada helper y el conjunto visible de la composición completa, con las expresiones fuente intactas. [PostgreSQL 17: RLS y combinación de policies](https://www.postgresql.org/docs/17/ddl-rowsecurity.html).

## 6. Rollback local y recheck productivo

La matriz de fixtures se ejecutó una vez después de corregir el generador local. Hubo BEGIN, timeouts, inserciones, cambios locales de actor, captura de resultados y **ROLLBACK; nunca COMMIT de fixtures**. Los conteos iniciales y los posteriores son cero en las seis tablas:

| Objeto local | Durante la prueba | Después de ROLLBACK |
| --- | --- | --- |
| auth.users / profiles | 5 / 5 | 0 / 0 |
| conversations / conversation_members | 2 / 4 | 0 / 0 |
| private_messages / private_message_receipts | 2 / 2 | 0 / 0 |

Una captura posterior independiente confirmó las definiciones locales sin delta. El servidor fue apagado con pg_ctl usando exclusivamente el data directory propio. No se detuvieron otros servidores PostgreSQL del equipo ni se borraron archivos ajenos.

Después del runtime se consultó producción **sólo en lectura**: GET de metadata del proyecto exacto, seguido de un SELECT acotado de catálogo por el endpoint dedicado read-only. **Timestamp PostgreSQL: 2026-10-22T19:40:32.566570Z**, 16:40:32.566570 Chile; HTTP 201; execution_role=supabase_read_only_user; transaction_read_only=on.

El recheck confirma definición y prosrc B01 con los hashes de sección 3, SECURITY DEFINER, owner postgres NOSUPERUSER/BYPASSRLS, search_path public,pg_temp, ACL exacta postgres/authenticated/service_role y permisos efectivos anon=false, authenticated=true, service_role=true. **Sobrecarga de un UUID sin cambios**. No se consultaron filas de negocio ni se crearon fixtures o cuentas productivas.

## 7. Evaluación del pendiente productivo

La reproducción y los resultados distinguen tres asuntos:

- **Lógica y SQL/RLS de B01:** comprobados localmente con casos positivos y negativos y definiciones relevantes coincidentes; postestado productivo sigue intacto.
- **Actores positivos y transporte en producción:** pendientes. Las nueve comprobaciones del apply son antecedentes SQL acotados, no sesiones HTTP reales ni evidencia positiva de membresías existentes. Se mantienen separados de esta ejecución local.
- **Deuda de seguridad fuera de B01:** overload de un UUID, policies permisivas, consentimiento/B03, DML directo y demás gates continúan abiertos. La prueba local los caracteriza, no los cierra.

Por ello el pendiente productivo es **NON_BLOCKING únicamente para comenzar una revisión de R2**. No hay evidencia de un fallo de lógica pendiente que obligue a fabricar datos productivos antes de revisar el siguiente packet. Las verificaciones positivas deberán completarse en entorno y actores autorizados antes de activar consumidores afectados, junto con sus comprobaciones HTTP/Auth y de integración. Si aparece drift o un resultado inesperado, corresponde reevaluar ese gate; este informe no anticipa un PASS futuro.

`READY_FOR_R2_REVIEW_WITH_DEFERRED_PRODUCTION_ACTOR_QA` no autoriza apply R2, apertura de privados ni corrección de overload/policies. **No se inicia R2 y R1 no se etiqueta como runtime productivo completo.** G-CATALOG conserva su cierre AF2; no se cambia disponibilidad del frontend o del contrato.

## 8. Evidencia, preservación y cierre

Directorio privado: **C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r1-b01-isolated-runtime-20261022/**.

Se entregan los once artefactos solicitados: `isolated-environment-manifest.json`, `reproduced-object-hashes.json`, `production-vs-isolated-definition-comparison.json`, `synthetic-fixture-manifest.json`, `actor-context-results.json`, `helper-runtime-matrix.json`, `rls-runtime-results.json`, `legacy-overload-results.json`, `optional-local-auth-transport-results.json`, `production-poststate-readonly-recheck.json` y **B01_ISOLATED_RUNTIME_CERTIFICATION_REPORT.md**, copia de este informe.

También se conservan SQL de reproducción y pruebas, resultados crudos, logs completos stdout/stderr, exit codes, comparación de roles, invariantes locales, rollback, procedencia de las tres policies auxiliares históricas, metadata productiva posterior, evaluación del gate, incidencias del harness, inventarios y hashes de evidencia. Los scripts locales de reproducción contienen exclusivamente datos sintéticos y definiciones; el cliente de recheck usa la autenticación existente sólo en memoria. No se exportaron credenciales.

Se inventariaron **1.780 archivos preexistentes** del workspace, excluyendo .git, dependencias y salidas declaradas de build. Se observaron cambios concurrentes bajo `v2-integration/`, incluidos capabilities, delivery y documentos del árbol approved: **esta tarea no los escribió ni los revirtió**. `workspace-preservation-result.json` enumera los paths y hashes anteriores/actuales en su corte final; no se afirma invariancia total de un carril que evoluciona en paralelo. Los documentos históricos B01 y artefactos de esta reproducción se preservan. **Único archivo de workspace escrito por esta tarea: este informe.** No hubo reset, stash, cambios de fuente por este harness, build/test frontend, commit, push, deploy o envío a Lovable.

Contadores: **cluster PostgreSQL local nuevo=1; filas Auth/perfiles locales=5/5; conversaciones/membresías locales=2/4; mensajes/receipts locales=2/2; COMMIT fixtures=0; ROLLBACK fixtures=1; GET productivo de metadata=1; SELECT productivo de catálogo read-only=1; DML/DDL/fixtures/Auth/JWT/servicio o RPC de negocio productivos=0; reapply/rollback B01=0; cambios helper/policies=0; transporte HTTP/Auth local=NOT_EXECUTED; R2 iniciado=0.** Las filas locales fueron deshechas y la instancia quedó apagada.

**Estados finales: B01_ISOLATED_RUNTIME_PASS; B01_LOGIC_AND_RLS_MATRIX_CERTIFIED; NON_BLOCKING_PRODUCTION_RUNTIME_RESIDUAL; READY_FOR_R2_REVIEW_WITH_DEFERRED_PRODUCTION_ACTOR_QA.** Producción permanece `B01_APPLIED`, `B01_POSTSTATE_PASS`, `B01_RUNTIME_PARTIAL`, con QA positiva y transporte real pendientes.
