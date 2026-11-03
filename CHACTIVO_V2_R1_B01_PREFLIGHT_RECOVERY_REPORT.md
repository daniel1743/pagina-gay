# CHACTIVO V2 — R1 B01 Preflight Recovery

Owner: Daniel. Encargo `CHACTIVO_V2_R1_B01_PREFLIGHT_RECOVERY`, fase `R1_B01`. Fecha: **22-10-2026, America/Santiago**. Modo: **READ_ONLY_PREFLIGHT**. Proyecto: `uvggszuvxdrdbaaedqyr`. Único objeto de cambio evaluado: `public.is_conversation_member(uuid,uuid)`.

## 1. Resultado

**B01_PREFLIGHT_PASS; B01_READY_FOR_EXPLICIT_APPLY_AUTHORIZATION.** Se obtuvo catálogo fresco mediante el endpoint oficial de consultas de solo lectura. El proyecto quedó confirmado y la definición objetivo coincide byte a byte con AF2. La regla anti-oráculo actual de Daniel permite consultar participantes activos del propio hilo y prohíbe hacerlo desde fuera: el hotfix congelado satisface esa semántica por lectura de su cuerpo.

Se preparó y revisó localmente un **rollback nuevo desde el preestado fresco**, con definición/prosrc exactos, owner y ACL completos. El hotfix y el rollback histórico permanecen intactos. También queda una envoltura de revisión con guardas antes y después del hotfix, sin ejecutarla.

**B01 no se aplicó. Rollback no se ejecutó. Pruebas runtime de actores=0.** El PASS es del preflight, no de la corrección desplegada, contratos backend V2 o producción. El permiso vigente termina antes del apply y exige pedir autorización explícita de Daniel.

El [informe anterior](CHACTIVO_V2_R1_B01_PREFLIGHT_REVIEW_REPORT.md) conserva su FAIL histórico. Esta tarea resuelve sus dos impedimentos: captura actual obtenida y criterio A→B sustituido expresamente por el owner. No se reescribe el historial ni se modifica el hotfix para satisfacer el criterio descartado.

## 2. Canal legítimo y captura actual

Se utilizó `POST /v1/projects/uvggszuvxdrdbaaedqyr/database/query/read-only`, que ejecuta consultas con `supabase_read_only_user`. Es el endpoint específico de lectura, sin pasar por la resolución de conexión vinculada de la CLI que fallaba en IPv6. [Referencia oficial de Supabase](https://supabase.com/docs/reference/api/v1-read-only-query).

Se reutilizó la autenticación existente del perfil predeterminado de Supabase CLI mediante la lectura puntual de su registro nativo de credenciales, exclusivamente en memoria del proceso. No se enumeraron otras credenciales, imprimieron valores, exportaron tokens, escribieron secretos a archivos o cambiaron variables persistentes. Esta vía usa el vínculo autenticado autorizado en el pedido actual; no adivina contraseñas de base de datos. TLS permaneció validado y el cliente rechazaba redirects.

Antes del SELECT se consultó por HTTPS el recurso exacto del proyecto: GET devolvió HTTP 200, con `id=ref=uvggszuvxdrdbaaedqyr`, host `db.uvggszuvxdrdbaaedqyr.supabase.co` y estado `ACTIVE_HEALTHY`. Después, el POST de lectura al mismo ref devolvió **HTTP 201**. No se invocó creación de roles ni se cambió configuración de red/base de datos.

| Control observado | Resultado |
| --- | --- |
| Timestamp PostgreSQL | **2026-10-22T18:00:41.041664Z**, 15:00:41.041664 Chile |
| Database / versión | postgres / server_version_num=170006 |
| execution_role / session_user | supabase_read_only_user / supabase_read_only_user |
| transaction_read_only | **on** |
| Aislamiento | **read committed**; un único SELECT reúne toda la captura en su snapshot de statement |
| Identidad objetivo | OID 25784, public.is_conversation_member(uuid,uuid), existente |
| Respuesta íntegra | 69.586 bytes; JSON válido; footer completed=true |
| Alcance | 5 funciones, 17 policies, 4 relaciones, 7 columnas de membresía, 31 roles, 25 membresías de roles y 62 aristas distintas |
| Filas de negocio / RPC de producto | **0 / 0** |

`server_project_ref_if_configured` sigue siendo NULL; `expected_project_ref` sigue siendo una etiqueta. La confirmación nueva se basa en el recurso HTTPS del proyecto y el endpoint de consulta del mismo ref, no en esa etiqueta o en `current_database()`. No se presenta como una captura REPEATABLE READ ni como una lectura con postgres/BYPASSRLS.

SHA-256 del SELECT enviado: `92f905b2e035d246056b8a89ec06f1bc79929d7ceb2bdf715027eb3caa23c58b`. SHA-256 de la respuesta API cruda: `545123cb9bb775b7de9db12fadea1b082ae09338542b02dd7b165a02ca7cc312`. Los tiempos de solicitudes, HTTP y hashes se conservan en evidencia privada, sin headers de autorización.

## 3. Estado fresco y comparación AF2

**Clasificación: EXACT_MATCH para las propiedades y el grafo semántico cotejados.** No se detectó MATERIAL_DRIFT en ese alcance. No se afirma drift global cero ni se usa AF2 como sustituto de observación actual.

| Propiedad objetivo actual | Resultado |
| --- | --- |
| Firma / argumentos | public.is_conversation_member(target_conversation_id uuid, target_user_id uuid) |
| Retorno / lenguaje / volatilidad | boolean / SQL / STABLE |
| Seguridad / owner | **INVOKER / postgres** |
| Owner superuser / BYPASSRLS | false / **true** |
| search_path | public |
| strict / leakproof / parallel | false / false / unsafe |
| Definición UTF-8 exacta | SHA-256 **525c43ba965b0efca424f0fc7aa02ec594a780664b2e64a6ca1878fa323685c4** |
| prosrc UTF-8 exacto | SHA-256 **01ba67f08e1aa097079c4cfe104e88af7a03a4af809dde97f144d9d37ce5734c** |

ACL explícita completa del objetivo: **EXECUTE para PUBLIC, postgres, anon, authenticated y service_role**; grantor postgres en las cinco entradas, **sin grant option explícito**. EXECUTE efectivo actual=true para anon/authenticated/service_role; grant option efectivo=false para esos tres. El owner conserva su autoridad implícita de concesión, distinta de los flags explícitos de la ACL. Los 31 roles y las 25 membresías se capturaron; anon y authenticated no tienen rutas de herencia o SET ROLE hacia roles superiores en ese grafo.

Las cinco definiciones cotejadas son el objetivo, su sobrecarga de un UUID, `auth.uid()`, `send_private_message` y `mark_private_message_receipts`. Coinciden firma, argumentos, retorno, lenguaje, owner, modo, volatilidad, strict/leakproof/parallel, configuración, definición y ACL explícita/resuelta con AF2. Se preservaron fuente y permisos efectivos actuales por rol.

Las 17 policies de las cuatro tablas coinciden en identidad, comando, roles, permissive, USING y WITH CHECK. Las cuatro relaciones coinciden en owner, RLS/FORCE y ACL cruda. En los 31 roles coinciden los atributos cotejados —OID/nombre, superuser, inherit, BYPASSRLS y login—; las 25 membresías coinciden incluidos grantor y opciones admin/inherit/set. No se extrapola esta comparación a atributos no capturados.

Las **62 aristas distintas** coinciden con el conjunto semántico AF2 del mismo grafo recursivo y funciones inventariadas. La consulta actual usa DISTINCT: no compara multiplicidad de filas duplicadas de AF2 ni diferencias de presentación de `pg_describe_object` como drift remoto. Las siete policies directas del objetivo contienen ocho referencias de expresión, porque `private_messages_sender_update` lo usa en USING y CHECK.

## 4. Recursión, semántica aprobada y deuda separada

La evidencia actual confirma las premisas de la reparación: conversation_members pertenece a postgres, tiene RLS=true y FORCE=false; postgres tiene BYPASSRLS=true. El helper INVOKER lee la misma tabla cuyas policies lo llaman. El hotfix cambia sólo esa firma a DEFINER, bajo el owner observado, y corta ese recorrido recursivo. `auth.uid()` actual lee settings de request; no vuelve a consultar membresías. Es una conclusión estructural, con ensayo runtime todavía pendiente. [PostgreSQL 17: RLS](https://www.postgresql.org/docs/17/ddl-rowsecurity.html).

Para UID autenticado A y target B distinto, el cuerpo congelado calcula `M(H,B) AND M(H,A)`, donde M exige `left_at IS NULL`. A activo puede ver si B está activo en el mismo H: **visibilidad de participantes aprobada**. C ajeno y L retirado obtienen false tanto si B está activo como si está ausente o retirado. A tampoco obtiene esa facultad sobre otro hilo. Target NULL resuelve al propio actor. Conversación inexistente no produce membresía positiva. Anon pierde EXECUTE y debe recibir error real, sin convertirlo en false/empty.

El hotfix conserva una distinción de lógica ternaria: service_role sin UID, con target explícito activo, obtiene **SQL NULL**; con target ausente o NULL, false. Ese control privilegiado no acredita acceso cliente. No se promete tiempo constante, indistinguibilidad de errores o elegibilidad de cuentas Auth anónimas por este análisis. Esa elegibilidad sigue siendo un gate distinto.

Dependientes directos registrados, sin cambiar sus definiciones:

- conversation_members: member_select y self_insert.
- conversations: member_select.
- private_messages: member_select, member_insert y sender_update.
- private_message_receipts: member_select.

Los nombres anteriores usan los prefijos de tabla completos en la evidencia. `send_private_message` y `mark_private_message_receipts` contienen llamadas al helper en sus cuerpos: se inventariaron como consumidores textuales, **no se ejecutaron** porque escriben datos. pg_depend y la búsqueda de cuerpos no acreditan ausencia de SQL dinámico o consumidores externos.

**SEPARATE_DEBT:** `public.is_conversation_member(uuid)` sigue DEFINER, search_path public y sin comprobar left_at. Su definición actual coincide con AF2, SHA-256 `1b0f6afb7d8e078d870e8a6249469807cf9eb566268ebcc54952d0e05ae394da`. Cuatro policies la usan y sus ramas OR pueden mantener lecturas más amplias. No se modifica en B01. Authenticated conserva DML de private_messages; Step2 no se vuelve a ejecutar ni se le atribuye una revocación que no realizó.

## 5. Hotfix intacto y rollback del estado actual

| Artefacto | SHA-256 |
| --- | --- |
| Hotfix congelado, 1.113 bytes intactos | `75e4f669936d020185976909721d60b1629bb547a66ecd18322083cb88696e65` |
| Rollback histórico intacto, referencia | `a8c76fd0644c9bc01ff5d88348a13e74bb49c41d55c87de38b5b90d75efa4fd7` |
| B01_APPLY_REVIEW_DRAFT.sql, envoltura futura | `c6dbd9e97db6ec1b1bb6f723ae02cd6fe074a616b3e4ceb8ca283af168e63851` |
| B01_CURRENT_STATE_ROLLBACK_DRAFT.sql, nuevo | `e896661ae96d7ab0dc0c3fa854a65caa5c026cc38bb1752ee687074fed94f812` |

Los dos borradores nuevos están en el directorio privado de sección 7. La envoltura incorpora **los bytes exactos del hotfix**, sin editarlo. Antes de la transacción futura se debe confirmar nuevamente el destino; sus guardas requieren postgres, la definición/owner/ACL/roles frescos y las invariantes capturadas. Después comprueban fuente exacta del hotfix, modo/path, ACL completa esperada, permisos cliente y ausencia de delta de catálogo en los consumidores capturados. Cualquier diferencia aborta, sin retirar guardas para forzar un PASS.

El rollback nuevo deriva de la definición fresca, no del archivo histórico LF. Guarda su UTF-8 como hexadecimal y lo decodifica al restaurar; así una conversión de saltos de línea del editor no cambia los CRLF internos. El roundtrip local reproduce exactamente los bytes capturados, sin recortar ni añadir LF dentro del cuerpo. El terminador SQL se agrega fuera de éste.

La definición normalizada sólo a LF tiene SHA-256 `98e16cb704ae67e3ba3500aed695aea05564284a5a1f8babe8437b5981032f9a`; el prosrc LF, `fba387ef6cefbee4d36af9e534b6e3df74b46c84d91213dde5d52b2ac307643f`. Son diagnósticos separados de los hashes exactos de sección 3. No se usa colapso de whitespace como equivalencia general de SQL.

El borrador exige owner postgres y lo conserva mediante CREATE OR REPLACE. Rechaza ACL inesperada antes de restaurar las cinco entradas frescas, con grantor postgres y sus grant options false, y verifica definición/prosrc/owner/ACL después. No elimina concesiones ajenas sobre otros objetos ni sobrescribe drift admitiéndolo silenciosamente. PostgreSQL conserva owner y permisos al reemplazar una función; el owner mantiene grant options implícitos incluso si revoca su EXECUTE ordinario. [CREATE FUNCTION](https://www.postgresql.org/docs/17/sql-createfunction.html), [privilegios](https://www.postgresql.org/docs/17/ddl-priv.html).

**Validación local, no restauración ejecutada:** hashes, roundtrip, incorporación exacta del hotfix, ACL completa, alcance y balance léxico revisados. Los borradores no se compilaron ni ensayaron contra PostgreSQL. Un fallo de sintaxis o guarda en una ventana autorizada debe abortar la transacción. El advisory lock sólo coordina packets que lo respetan; requiere ventana sin DDL concurrente, no prueba exclusión universal. El rollback restaura también la deuda previa INVOKER/PUBLIC/anon; no es rollback de Step2 o frontend.

## 6. Gate y plan de actores

| Guarda exigida | Estado |
| --- | --- |
| Catálogo fresco / proyecto / identidad | PASS, evidencia actual de sección 2 |
| Definición / owner / ACL completos | PASS, estado y bytes actuales capturados |
| Dependencias / consumidores / overload | PASS para el inventario y límites declarados |
| Hotfix aplicable sin cambios ajenos | PASS por revisión del delta; congelado intacto |
| Premisas de corte de recursión | PASS estructural con owner/BYPASS/RLS actuales |
| Anti-oráculo según regla actual | PASS semántico; participantes del mismo hilo permitidos |
| Helper un UUID intacto | PASS; deuda separada inventariada |
| Rollback del preestado actual | PASS de preparación/revisión local; no ejecutado |

`actor-test-plan.md` prepara las pruebas futuras: A/B activos, C no miembro, L retirado, X sin fila y anon. A→A/B=true; A→X/L=false; C/L→B y demás targets=false; H inexistente=false; anon=EXECUTE denegado. Incluye hilo ajeno, target NULL, lecturas vía policies, distinción error/false/NULL y control privilegiado sin UID. Deben usarse identidades/entorno previamente autorizados: **no se crearon fixtures ni se comprobó disponibilidad de actores actuales**.

Las pruebas reales se harán después de una aplicación autorizada: otras sesiones no observan DDL sin commit. No invocar send/receipts como prueba de lectura. Si faltan actores, registrar pendiente; no sustituirlos por service_role ni emitir runtime PASS. Una reversión posterior al commit requiere su criterio/autorización de ventana y la guarda del postestado esperado; antes del commit corresponde abortar la transacción fallida.

## 7. Evidencia y preservación

Directorio privado: `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r1-b01-recovery-20261022/`.

Evidencia: respuesta cruda y catálogo JSON; confirmación de proyecto y recibos API; SELECT exacto; definición/prosrc frescos con hashes; owner-acl-security.json; dependency-graph.json; policy-dependency-report.md; overload-inventory.md; frozen-hotfix.sha256; frozen-rollback.sha256; semantic-diff.md; actor-test-plan.md; rollback-verification.md. La comparación completa está en `fresh-vs-af2-comparison.json`; rutas efectivas en `effective-client-role-paths.json`.

Paquete concreto para revisión: **B01_EXECUTION_REVIEW.md**, **B01_APPLY_REVIEW_DRAFT.sql** y **B01_CURRENT_STATE_ROLLBACK_DRAFT.sql**. Se conservan asimismo hashes de paquetes/representaciones, revisión léxica, validaciones locales, escaneo de patrones, review-result.json e inventarios/manifiesto de evidencia. No contienen credenciales exportadas. El escaneo inicial de 27 archivos de evidencia no detectó candidatos de los patrones conocidos comprobados; no es garantía matemática de ausencia de cualquier secreto.

Los **1.742 archivos preexistentes inventariados conservan hash y ubicación**. Durante la tarea aparecieron cinco archivos bajo `v2-integration/push-architecture/`, ajenos a esta operación; se registraron por hash y se preservaron. **Único archivo de workspace creado por esta tarea: este informe.** No se alteraron frontend aprobado, receptor, capabilities, documentos históricos o artefactos B01 congelados. Sin reset, stash, limpieza destructiva, commit o push. No se repitieron builds/tests frontend por este trabajo de catálogo.

## 8. Cierre y siguiente autorización

Contadores: **SELECT remoto de catálogo=1; GET de metadata de proyecto=1; B01 apply=0; rollback=0; DDL/DML/GRANT/REVOKE ejecutados=0; RPC negocio=0; filas negocio leídas=0; roles/cuentas/sesiones Auth creados=0; cambios Auth/Storage/Realtime/OPIN/Esencias/frontend=0; importaciones=0; deploy/DNS/cutover/commit/push=0; pruebas runtime actores=0.** Los SQL de mutación sólo existen como borradores locales.

G-CATALOG conserva su cierre AF2 y esta evidencia agrega un preflight B01 actual acotado. No se certifican B03, privacidad global, members-only, onboarding, foto/reveal, privados V2 o producción. No se emiten V2_BACKEND_CONTRACTS_READY, LOVABLE_FUNCTIONAL_WIRING_READY o PRODUCTION_READY.

**La siguiente decisión corresponde exclusivamente a autorizar o no el apply B01 identificado, con recaptura y guardas de destino/preestado/postestado.** Quedan excluidos helper un UUID, policies/tablas, Step2/Window A, B03, R2 y restantes dominios. La instrucción final del pedido actual exige detenerse y solicitar autorización explícita; este PASS no la sustituye ni autoriza rollback posterior por sí solo.

**Estados emitidos: B01_PREFLIGHT_PASS; B01_READY_FOR_EXPLICIT_APPLY_AUTHORIZATION.**
