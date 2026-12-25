# CHACTIVO V2 — AF2 Final Physical Reconciliation Report

Owner: Daniel. Encargo `CHACTIVO-V2-AF2-R2-CATALOG-INGESTION-AND-PHYSICAL-RECONCILIATION` 1.0. Fase `V2-AF2-R2`, `ANALYZE_AND_PLAN_ONLY`. Fecha: 20-10-2026, America/Santiago. Contrato destino: AF1 `2.0.0-design`. Único entregable de workspace. Captura ejecutada por el owner; el agente ingiere y analiza evidencia, sin ejecutar SQL o cambios remotos.

## 1. Executive verdict

**AF2 queda cerrado para la captura y reconciliación del catálogo físico dentro del alcance declarado. G-CATALOG pasa a CERRADO para ese corte.** Se emiten `CHACTIVO_V2_AF2_SUPABASE_CATALOG_PASS`, `V2_PHYSICAL_BACKEND_TRUTH_CAPTURED` y `READY_FOR_V2_BACKEND_RECONCILIATION_PLAN_REVIEW`. La verdad física capturada sustituye inferencias OpenAPI para los objetos cubiertos; no certifica comportamiento runtime ni configura Auth, Edge Functions o despliegues externos al catálogo.

La captura confirma B01 todavía sin aplicar, bypass estructural de consentimiento por `get_or_create_direct_conversation`, rechazo incompatible con el CHECK de solicitudes, lecturas públicas incompatibles con V2 y conflictos de privacidad. OPIN canónico es reutilizable, pero autoría histórica, archivo/discusión, ledger y replies requieren extensiones reales. `media_objects` es base aprovechable; el contrato físico de foto procesada/reveal no está implementado en este catálogo. No se crean usuarios o perfiles ficticios ni se exige reclaim antes del MVP.

La comparación contra CH-01 no encontró diferencias en el conjunto físico previamente certificado que pudo emparejarse: ocho funciones, 21 policies, tres constraints, diez índices, un trigger, 30 columnas, ocho estados RLS, cuatro ACL de tabla y seis membresías Realtime. Esto **no significa drift global cero**: lo que antes no se capturó es expansión de visibilidad. Las incompatibilidades hoy comprobadas no deben describirse como cambios recientes sin una baseline previa exacta.

**No se emiten** `V2_BACKEND_CONTRACTS_READY`, `LOVABLE_FUNCTIONAL_WIRING_READY` ni `PRODUCTION_READY`. El resultado es un plan revisable, sin migración ejecutable. Step2 sigue aplicado y aceptado: no repetir Window A, Step2 o su rollback. B01, B03, privacidad, miembros-only y foto/reveal conservan alcances independientes.

## 2. Owner capture integrity

Entrada: `C:/Users/Lenovo/Downloads/Supabase Snippet Untitled query.csv`. Procedencia: export de la ejecución de Daniel en SQL Editor, según el pedido actual. El agente no abrió sesión SQL ni reprodujo la captura. Fecha interna: **2026-10-20T21:39:55.328950Z**, 18:39:55.328950 Chile.

| Control | Resultado |
| --- | --- |
| Bytes y SHA-256 bruto | 3.271.486; coincidencia exacta con el pedido. |
| CSV / JSON | 6.473 filas de datos; cuatro columnas esperadas; todos los payload son JSON válidos. |
| Envelope | Exactamente un 00_capture_header y un 99_footer. |
| Catálogo / secciones | 6.471 ocurrencias; las 30 secciones del footer conciliadas por conteo, incluida particiones=0. |
| Sesión capturada | database=postgres; execution_role=session_user=postgres; PostgreSQL 17.6 / server_version_num=170006. |
| Guardas | transaction_read_only=on; transaction_isolation=repeatable read; guard_proof=1 en header/footer. |
| Alcance obligatorio | public=true, storage=true. |
| Destino | uvggszuvxdrdbaaedqyr por procedencia del owner y expected_project_ref; ver límite siguiente. |
| Completitud | Footer total_export_rows=6473 y catalog_row_count=6471; no evidencia de truncamiento. |

`expected_project_ref` es una etiqueta, no una prueba autónoma del servidor: el header lo declara y `server_project_ref_if_configured` es NULL. Se acepta el destino por la aportación explícita del owner para este proyecto, además de la continuidad física con CH-01. No se afirma verificación independiente de host por el agente. `current_database()=postgres` tampoco distingue proyectos.

El footer acredita finalización del SELECT de captura; no es un recibo independiente de ejecución del ROLLBACK posterior. No se inventa ese recibo ni se bloquea la aceptación del catálogo por ello: la transacción observada es read-only y los conteos están completos. No se exige rerun por la versión documental o los duplicados conocidos.

No contiene conteos actuales de usuarios/posts, filas de mensajes ni objetos Storage. Las cifras de datos de AF1 conservan su fecha anterior: no son lecturas nuevas de R2.

## 3. Raw and sanitized evidence hashes

| Artefacto | SHA-256 / alcance |
| --- | --- |
| CSV original, intacto | 79d3b72f1afbe07e62ebb8f9f6ec1468a976ccd987b31650139a190dbc54b244 |
| catalog.sanitized.canonical.json | 0b3a63591ab627693b69d682521ce014d92d58aeb795000ea6ca7f6f2597f5ed |
| object-hashes.json | b3d4caa022d837cb1605be202740b3a0f5fb9e7419c0b3f7e9b3e81e37cb6937 |
| evidence-manifest.json | cef9d58650c7938e0c97e2098e081300caed1538d128e3ee1304be9c7c474e3f |
| ch01-comparison.json | 1ba6fdb76ac6a757a2cf29aa3f2fe2d8810561c037699e780366e6262e111d4f |

Evidencia derivada en temporal privado: `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-af2-r2-20261020/`. No se incorporó el CSV ni un dump de funciones al repositorio. El manifiesto conserva header/footer, conteos, grupos duplicados, tamaño/hash y redacciones. El catálogo canónico ocupa **3.430.324 bytes**; `object-hashes.json` registra 6.471 hashes por ocurrencia, con sección, clave y ordinal.

Normalización `af2.canonical.multiset.v1`: JSON UTF-8 sin BOM, claves ordenadas recursivamente, separadores compactos y LF final; ordenar objetos por section_order/section/object_key/duplicate_ordinal. Payloads de la misma clave se ordenan por su JSON canónico y reciben ordinales desde 1. El payload de cada ocurrencia se conserva, incluidas cadenas SQL; no se recortan literales ni se “corrigen” CR internos. Header/footer quedan en el manifiesto, fuera del hash del núcleo de catálogo; la fecha no se inventa ni se elimina de los payloads que sí pertenecen a ese núcleo. Hash por objeto = SHA-256 del objeto canónico completo con ordinal y LF final. El hash de definición SQL citado más adelante usa los bytes UTF-8 exactos de la definición, sin normalizarlos como ese objeto.

Se escanearon cadenas de todos los payloads para JWT, Bearer, claves privadas, claves/PAT Supabase, patrones de proveedores, asignaciones de credenciales, URI con password y hashes de password. **0 candidatos, 0 redacciones**; las definiciones públicas revisadas no revelaron secretos hardcodeados. Es una comprobación de patrones y revisión, no una garantía matemática de ausencia de cualquier secreto. No se imprimieron valores de credenciales ni se consultó Credential Manager, Vault en ejecución o pg_authid.

## 4. Capture compatibility notes

`packet_version=1.0` en el header, frente a revisión ejecutada v1.2 indicada por Daniel: **DOCUMENT_METADATA_STALE**. Se preserva el original y se anota la procedencia; no se atribuye al packet local 1.0 el hash de una revisión v1.2 que no se aportó como archivo ejecutado. Las adaptaciones de compatibilidad no invalidan los resultados completos.

`34_dependencies`: 2.077 ocurrencias, 2.009 claves distintas; **68 grupos con multiplicidad 2 y payload idéntico**. El núcleo mantiene las 136 ocurrencias de esos grupos con ordinal 1/2. Todo el catálogo contiene 6.403 claves sección+objeto distintas y 6.471 ocurrencias. No es truncamiento ni se descarta evidencia silenciosamente.

Clasificación de reconciliación:

| Clase | Aplicación comprobada |
| --- | --- |
| EXPECTED_VISIBILITY_EXPANSION | Catálogo completo del alcance; 87 policies públicas, cuerpos/sobrecargas y Storage; publicación OPIN posts/comments fuera del anterior set de seis. |
| REAL_REMOTE_DRIFT | Ninguno detectado en las propiedades del conjunto CH-01 emparejado; no inferible para objetos sin baseline física. |
| DOCUMENTATION_STALE | Header 1.0 vs ejecución v1.2; AF2 bloqueado deja de ser estado actual; lista anterior de seis Realtime era acotada. |
| V2_REQUIRED_DELTA | Elegibilidad, privacidad, consentimiento, histórico, foto/reveal, grants y DTO: requisitos destino que el catálogo actual no satisface. |

No sumar estas categorías como si fueran objetos mutuamente excluyentes: un objeto recién visible puede necesitar un delta V2. La comparación de funciones usa definición exacta/hash, cuerpo tokenizado, modo, owner y ACL; la de policies conserva roles, comando, permissive, USING y WITH CHECK. Índices/constraints/triggers se cotejaron preservando literales e ignorando formato exterior. Los archivos históricos permanecen intactos.

## 5. Physical Supabase inventory

El alcance incluye metadata no sistémica de `public`, `storage`, `extensions`, `graphql`, `graphql_public`, `pgbouncer`, `realtime`, `supabase_migrations`, `vault`; Auth se limita a seguridad/helpers, `auth.users` y dependencias/FK necesarias. `pg_catalog`, information_schema, toast y temporales se declaran excluidos como objetos de aplicación. Leer definiciones de vistas de plataforma no significa consultar sus filas. Este informe no propone alterar internals de Supabase.

| Sección | Ocurrencias |
| --- | --- |
| 10_schema_scope | 57 |
| 11_relations | 171 |
| 12_columns | 745 |
| 13_types | 132 |
| 14_constraints | 192 |
| 15_indexes | 134 |
| 16_views | 3 |
| 17_functions | 119 |
| 18_policies | 88 |
| 19_triggers | 29 |
| 20_roles | 31 |
| 21_role_memberships | 25 |
| 22_effective_role_paths | 3 |
| 23_default_acl | 24 |
| 24_effective_relation_privileges | 47 |
| 25_effective_column_privileges | 520 |
| 26_effective_function_privileges | 119 |
| 27_sequences | 2 |
| 28_effective_type_privileges | 132 |
| 29_database_privileges | 1 |
| 30_publications | 1 |
| 31_publication_tables | 8 |
| 32_inheritance_partitions | 0 |
| 33_storage_buckets | 1 |
| 34_dependencies | 2077 |
| 35_shared_dependencies | 611 |
| 36_extensions | 5 |
| 37_targeted_rpc_inventory | 7 |
| 38_role_search_path_settings | 10 |
| 39_public_acl_baseline | 1177 |

Hay **30 tablas de negocio en public, 320 columnas de esas tablas, 90 índices públicos, 152 constraints públicos, 16 funciones públicas y 20 triggers públicos**, más el trigger de alta en auth.users. `12_columns` contiene 483 entradas de public porque también describe atributos de índices/secuencia; no son 483 columnas de tablas. En todo el alcance hay 171 relaciones, 745 atributos, 192 constraints, 134 índices, 119 funciones/procedimientos y 29 triggers. No confundir “relaciones” con “tablas de negocio”.

Las tres vistas son extensions.pg_stat_statements, extensions.pg_stat_statements_info y vault.decrypted_secrets. **No hay vista pública de producto ni materialized view en el conjunto capturado.** No existe una proyección segura de Personas certificada por encontrar esos objetos de plataforma.

Inventario de las 30 tablas: owner `postgres`, RLS habilitada y FORCE=false en todas. Columnas, índices y policies siguientes son conteos por tabla, no aceptación de flujo.

| Tabla public | Columnas | Índices | Policies |
| --- | --- | --- | --- |
| audit_events | 7 | 2 | 0 |
| auth_identity_links | 6 | 3 | 1 |
| blocks | 4 | 2 | 2 |
| conversation_members | 7 | 2 | 4 |
| conversations | 14 | 2 | 5 |
| media_objects | 11 | 3 | 4 |
| message_reactions | 4 | 2 | 3 |
| message_receipts | 4 | 1 | 1 |
| messages | 27 | 10 | 12 |
| moderation_actions | 11 | 2 | 0 |
| notifications | 13 | 3 | 8 |
| opin_actions | 5 | 2 | 2 |
| opin_comments | 9 | 2 | 4 |
| opin_follows | 3 | 3 | 2 |
| opin_likes | 3 | 1 | 2 |
| opin_posts | 33 | 6 | 4 |
| opin_reactions | 4 | 2 | 2 |
| opin_saves | 3 | 2 | 1 |
| private_message_receipts | 4 | 2 | 1 |
| private_messages | 18 | 5 | 7 |
| private_requests | 10 | 4 | 3 |
| profile_private_settings | 11 | 1 | 3 |
| profiles | 23 | 4 | 3 |
| reports | 13 | 3 | 2 |
| room_presence | 13 | 4 | 4 |
| rooms | 10 | 3 | 2 |
| tarot_cards | 23 | 6 | 1 |
| user_migration_map | 10 | 4 | 0 |
| user_preferences | 8 | 1 | 1 |
| users | 9 | 3 | 3 |

`anon` y `authenticated` no son superuser ni BYPASSRLS y no tienen rutas de herencia a roles superiores en el cierre efectivo capturado. `postgres` y `service_role` sí tienen BYPASSRLS; la lectura de catálogo como postgres no certifica el acceso del miembro. public permite USAGE a esos roles, no CREATE. No se propone quitar privilegios de plataforma indiscriminadamente.

Grants efectivos públicos: salvo auth_identity_links (sin permisos cliente), `anon` tiene SELECT/INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER/MAINTAIN en 29 tablas. `authenticated` también, **excepto** conversations, conversation_members y private_message_receipts, donde INSERT/UPDATE/DELETE=false pero los otros cinco privilegios siguen presentes. **private_messages sí conserva DML authenticated**, no está en esa excepción: sus ACL coinciden con CH-01 y no se debe atribuir a Step2 una revocación que no hizo. RLS todavía interviene en DML; un grant por sí solo no prueba una solicitud HTTP exitosa.

Defaults de objetos creados por postgres y supabase_admin en public conceden privilegios amplios de tablas, funciones y secuencias a anon/authenticated/service_role; deben corregirse para futuras extensiones y revisar permisos efectivos, no sólo ACL explícitas. audit_events_id_seq permite SELECT/UPDATE/USAGE a esos tres roles; no se leyó su valor actual. Las 520 entradas de privilegios por columna y 1177 filas PUBLIC baseline se preservan en evidencia; no hay una allowlist de actualización que proteja todos los campos sensibles. RLS no gobierna operaciones de tabla como TRUNCATE/REFERENCES; esa deuda SQL no equivale a afirmar que PostgREST exponga un endpoint TRUNCATE. [PostgreSQL 17, Row Security](https://www.postgresql.org/docs/17/ddl-rowsecurity.html).

## 6. B01 physical state and hotfix applicability

**B01 no está aplicado en el corte capturado.** `public.is_conversation_member(target_conversation_id uuid,target_user_id uuid)` es SQL STABLE, INVOKER, owner postgres, search_path public. Consulta conversation_members con left_at IS NULL y user_id=coalesce(target_user_id,auth.uid()). Se combina con policies que vuelven a llamar ese helper sobre la misma tabla: el riesgo de recursión sigue estructuralmente presente. No se provocó el error mediante una RPC o sesión nueva.

EXECUTE: PUBLIC, postgres, anon, authenticated, service_role. Definición remota exacta SHA-256: **525c43ba965b0efca424f0fc7aa02ec594a780664b2e64a6ca1878fa323685c4**, idéntica a `_post_close2.json`. No hay drift observado que obligue a reescribir el hotfix.

| Artefacto congelado, comprobado localmente | SHA-256 |
| --- | --- |
| CH01_B01_RLS_RECURSION_HOTFIX.sql | 75E4F669936D020185976909721D60B1629BB547A66ECD18322083CB88696E65 |
| CH01_B01_RLS_RECURSION_HOTFIX_ROLLBACK.sql | A8C76FD0644C9BC01FF5D88348A13E74BB49C41D55C87DE38B5B90D75EFA4FD7 |

El hotfix conserva firma/resultado y propone DEFINER con search_path public,pg_temp, retira EXECUTE PUBLIC/anon y restringe el uso de target ajeno mediante guard anti-oráculo. El rollback vuelve al contrato invoker observado. Sigue siendo **semánticamente aplicable a su alcance B01**, sujeto a preflight fresco de cuerpo/owner/ACL y sus guardas antes de una ejecución futura separada. No se aplica ni se modifica ahora. La autorización histórica no se usa como autorización de este encargo de análisis.

La sobrecarga `is_conversation_member(p_conversation_id uuid)` también existe: DEFINER, search_path public, sin comprobar left_at. Permite una lectura más amplia en las policies antiguas OR. Es una reparación adicional de membresía/retención que no debe meterse silenciosamente en el packet B01 congelado. Un miembro retirado no debe recuperar acceso activo por esa sobrecarga; el archivo retenido requiere autorización explícita distinta.

B01 sólo aborda recursión/anti-oráculo. No incorpora aceptación privada, status, protección DML, foto ni onboarding. Al quitar recursión puede hacer operables caminos hoy averiados: no anunciar privados V2 listos por el PASS de B01.

## 7. Members-only security gap matrix

**Las 88 policies capturadas son PERMISSIVE (87 public, una storage).** Añadir una SELECT más estricta no cancela otra permisiva que acepte la fila: se combinan por OR. USING/CHECK se ejecutan con sus dependencias y privilegios; falta de grant, recursión o un constraint pueden impedir una operación que una policy aislada parecía permitir. [Semántica oficial RLS](https://www.postgresql.org/docs/17/ddl-rowsecurity.html).

Matriz exhaustiva de policies capturadas. Se reproducen expresiones SQL como datos de auditoría, no DDL ejecutable. `—` significa expresión NULL/no aplicable; en UPDATE/ALL sin WITH CHECK explícito puede aplicarse la semántica de USING, no “write libre”. Clasificación de transición: **V1_ONLY** = superficie pública legacy, retirada final en corte; **REUSE_V2** = base útil que aún requiere elegibilidad/contexto; **UNSAFE_BOTH** = defecto de privacidad/integridad que debe reparar cualquier integración; **CUTOVER_ONLY** = retiro de identidad/superficie legacy sin equivalente V2. “Riesgo V1” describe callers locales potenciales; deployment/flags reales todavía no se observaron.

Fases referidas: R0 preparar/preflight; R1 B01; R2 contrato compartido/privacidad; R3 bootstrap/elegibilidad; R4 solicitudes/consentimiento/mensajes; R5 foto/reveal; R6 OPIN; R7 cierre members-only y puertos; R8 import/beta/corte. Un cambio R2/R4 exige primero compatibilidad V1 R0; no es permiso para aplicarlo ahora.

| Policy | Comando / roles | USING actual | WITH CHECK actual | Clase / riesgo V1 | Destino V2 | Fase recomendada |
| --- | --- | --- | --- | --- | --- | --- |
| public.auth_identity_links / auth_identity_links_no_client_access | ALL / anon, authenticated | false | false | V1_ONLY; Bajo: herramienta de identidad, no UI miembro. | Mantener denegado al cliente; validación de enlaces sólo servidor. | Conservar R2 |
| public.blocks / blocks_involved_read | SELECT / authenticated | ((blocker_id = auth.uid()) OR (blocked_id = auth.uid())) | — | REUSE_V2; Alto: social/private/blockService. | Actor propio + target válido; efectos bilaterales atómicos y sin auto-unblock grants. | R2/R4/R5 |
| public.blocks / blocks_own_write | ALL / authenticated | (blocker_id = auth.uid()) | ((blocker_id = auth.uid()) AND (blocker_id <> blocked_id)) | REUSE_V2; Alto: social/private/blockService. | Actor propio + target válido; efectos bilaterales atómicos y sin auto-unblock grants. | R2/R4/R5 |
| public.conversation_members / conversation_members_member_read | SELECT / authenticated | (is_conversation_member(conversation_id) OR (user_id = auth.uid())) | — | UNSAFE_BOTH; Alto: helper, privados, aceptación. DML auth retirado; no reabrir. | Membresía sólo servidor, claves inmutables; leer activo/archivo autorizado. | R1 helper; R4 policies |
| public.conversation_members / conversation_members_member_select | SELECT / authenticated | is_conversation_member(conversation_id, auth.uid()) | — | UNSAFE_BOTH; Alto: helper, privados, aceptación. DML auth retirado; no reabrir. | Membresía sólo servidor, claves inmutables; leer activo/archivo autorizado. | R1 helper; R4 policies |
| public.conversation_members / conversation_members_self_insert | INSERT / authenticated | — | ((user_id = auth.uid()) AND ((EXISTS ( SELECT 1  FROM conversations c  WHERE ((c.id = conversation_members.conversation_id) AND (c.created_by = auth.uid())))) OR is_conversation_member(conversation_id, auth.uid()))) | UNSAFE_BOTH; Alto: helper, privados, aceptación. DML auth retirado; no reabrir. | Membresía sólo servidor, claves inmutables; leer activo/archivo autorizado. | R1 helper; R4 policies |
| public.conversation_members / conversation_members_self_update | UPDATE / authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) | UNSAFE_BOTH; Alto: helper, privados, aceptación. DML auth retirado; no reabrir. | Membresía sólo servidor, claves inmutables; leer activo/archivo autorizado. | R1 helper; R4 policies |
| public.conversations / conversations_create_self | INSERT / authenticated | — | (created_by = auth.uid()) | UNSAFE_BOTH; Alto: get-or-create V1 y listado. DML auth retirado. | Creación sólo aceptación validada; unique direct_key existente. | R4 |
| public.conversations / conversations_member_read | SELECT / authenticated | (is_conversation_member(id) OR (created_by = auth.uid())) | — | UNSAFE_BOTH; Alto: get-or-create V1 y listado. DML auth retirado. | Creación sólo aceptación validada; unique direct_key existente. | R4 |
| public.conversations / conversations_member_select | SELECT / authenticated | is_conversation_member(id, auth.uid()) | — | UNSAFE_BOTH; Alto: get-or-create V1 y listado. DML auth retirado. | Creación sólo aceptación validada; unique direct_key existente. | R4 |
| public.conversations / conversations_owner_insert | INSERT / authenticated | — | (created_by = auth.uid()) | UNSAFE_BOTH; Alto: get-or-create V1 y listado. DML auth retirado. | Creación sólo aceptación validada; unique direct_key existente. | R4 |
| public.conversations / conversations_owner_update | UPDATE / authenticated | (created_by = auth.uid()) | (created_by = auth.uid()) | UNSAFE_BOTH; Alto: get-or-create V1 y listado. DML auth retirado. | Creación sólo aceptación validada; unique direct_key existente. | R4 |
| public.media_objects / media_objects_own_delete | DELETE / authenticated | (owner_id = auth.uid()) | — | UNSAFE_BOTH; Alto: uploads/helpers con formatos legacy. | Metadata servidor; no cliente que aprueba media/cambia path/público. | R2/R5 |
| public.media_objects / media_objects_own_insert | INSERT / authenticated | — | (owner_id = auth.uid()) | UNSAFE_BOTH; Alto: uploads/helpers con formatos legacy. | Metadata servidor; no cliente que aprueba media/cambia path/público. | R2/R5 |
| public.media_objects / media_objects_own_read | SELECT / authenticated | ((owner_id = auth.uid()) OR (visibility = 'public'::text)) | — | UNSAFE_BOTH; Alto: uploads/helpers con formatos legacy. | Metadata servidor; no cliente que aprueba media/cambia path/público. | R2/R5 |
| public.media_objects / media_objects_own_update | UPDATE / authenticated | (owner_id = auth.uid()) | (owner_id = auth.uid()) | UNSAFE_BOTH; Alto: uploads/helpers con formatos legacy. | Metadata servidor; no cliente que aprueba media/cambia path/público. | R2/R5 |
| public.message_reactions / message_reactions_member_all | ALL / authenticated | (user_id = auth.uid()) | ((user_id = auth.uid()) AND (COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) = false)) | UNSAFE_BOTH; Medio/alto: chat y realtime. | Actor no anónimo + mensaje visible + elegibilidad; sin policy OR más débil. | R2/R7 |
| public.message_reactions / message_reactions_owner | ALL / authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) | UNSAFE_BOTH; Medio/alto: chat y realtime. | Actor no anónimo + mensaje visible + elegibilidad; sin policy OR más débil. | R2/R7 |
| public.message_reactions / message_reactions_select_public | SELECT / anon, authenticated | (EXISTS ( SELECT 1  FROM messages m  WHERE ((m.id = message_reactions.message_id) AND (m.deleted_at IS NULL)))) | — | V1_ONLY; Medio/alto: chat y realtime. | Actor no anónimo + mensaje visible + elegibilidad; sin policy OR más débil. | R2/R7 |
| public.message_receipts / message_receipts_own_all | ALL / authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) | UNSAFE_BOTH; Medio: recorrido de receipts sala. | Sólo destinatario/contexto válido, timestamps servidor y rango real. | R2/R7 |
| public.messages / Anyone can read messages | SELECT / public | true | — | UNSAFE_BOTH; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.messages / Authenticated and anonymous can create messages | INSERT / public | — | true | UNSAFE_BOTH; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.messages / Users can delete own messages | DELETE / public | (((auth.uid())::text = sender_uid) OR (user_id = auth.uid())) | — | UNSAFE_BOTH; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.messages / Users can update own messages | UPDATE / public | (((auth.uid())::text = sender_uid) OR (user_id = auth.uid())) | — | UNSAFE_BOTH; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.messages / messages_auth_insert | INSERT / authenticated | — | (author_id = auth.uid()) | UNSAFE_BOTH; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.messages / messages_delete_self | DELETE / authenticated | (author_id = auth.uid()) | — | UNSAFE_BOTH; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.messages / messages_insert_self | INSERT / authenticated | — | (author_id = auth.uid()) | UNSAFE_BOTH; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.messages / messages_own_delete | DELETE / authenticated | (author_id = auth.uid()) | — | UNSAFE_BOTH; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.messages / messages_own_update | UPDATE / authenticated | (author_id = auth.uid()) | (author_id = auth.uid()) | UNSAFE_BOTH; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.messages / messages_public_read | SELECT / anon, authenticated | ((status <> 'deleted'::text) AND (EXISTS ( SELECT 1  FROM rooms r  WHERE ((r.id = messages.room_id) AND (r.is_active = true))))) | — | V1_ONLY; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.messages / messages_select_public | SELECT / anon, authenticated | (deleted_at IS NULL) | — | V1_ONLY; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.messages / messages_update_self | UPDATE / authenticated | (author_id = auth.uid()) | (author_id = auth.uid()) | UNSAFE_BOTH; Alto: supabaseChatService lee/escribe y realtime. | Actor canónico, audiencia de sala, no anon; proteger claves/counters/media. | R2 writers; R7 lecturas |
| public.notifications / Anyone can create notifications | INSERT / public | — | true | UNSAFE_BOTH; Alto: campana/chat/systemNotifications. | INSERT sólo servidor; SELECT propio; sólo is_read mutable; target seguro. | R2 con compatibilidad |
| public.notifications / Users can read own notifications | SELECT / public | (auth.uid() = user_id) | — | UNSAFE_BOTH; Alto: campana/chat/systemNotifications. | INSERT sólo servidor; SELECT propio; sólo is_read mutable; target seguro. | R2 con compatibilidad |
| public.notifications / Users can update own notifications | UPDATE / public | (auth.uid() = user_id) | — | UNSAFE_BOTH; Alto: campana/chat/systemNotifications. | INSERT sólo servidor; SELECT propio; sólo is_read mutable; target seguro. | R2 con compatibilidad |
| public.notifications / notifications_own_delete | DELETE / authenticated | (user_id = auth.uid()) | — | UNSAFE_BOTH; Alto: campana/chat/systemNotifications. | INSERT sólo servidor; SELECT propio; sólo is_read mutable; target seguro. | R2 con compatibilidad |
| public.notifications / notifications_own_read | SELECT / authenticated | (user_id = auth.uid()) | — | UNSAFE_BOTH; Alto: campana/chat/systemNotifications. | INSERT sólo servidor; SELECT propio; sólo is_read mutable; target seguro. | R2 con compatibilidad |
| public.notifications / notifications_own_update | UPDATE / authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) | UNSAFE_BOTH; Alto: campana/chat/systemNotifications. | INSERT sólo servidor; SELECT propio; sólo is_read mutable; target seguro. | R2 con compatibilidad |
| public.notifications / notifications_owner_select | SELECT / authenticated | (user_id = auth.uid()) | — | UNSAFE_BOTH; Alto: campana/chat/systemNotifications. | INSERT sólo servidor; SELECT propio; sólo is_read mutable; target seguro. | R2 con compatibilidad |
| public.notifications / notifications_owner_update | UPDATE / authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) | UNSAFE_BOTH; Alto: campana/chat/systemNotifications. | INSERT sólo servidor; SELECT propio; sólo is_read mutable; target seguro. | R2 con compatibilidad |
| public.opin_actions / opin_actions_own_insert | INSERT / authenticated | — | ((user_id = auth.uid()) AND (COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) = false)) | REUSE_V2; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_actions / opin_actions_own_read | SELECT / authenticated | (user_id = auth.uid()) | — | REUSE_V2; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_comments / opin_comments_auth_insert | INSERT / authenticated | — | ((author_id = auth.uid()) AND (status = 'visible'::text) AND (COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) = false)) | REUSE_V2; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_comments / opin_comments_own_delete | DELETE / authenticated | (author_id = auth.uid()) | — | UNSAFE_BOTH; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_comments / opin_comments_own_update | UPDATE / authenticated | (author_id = auth.uid()) | (author_id = auth.uid()) | UNSAFE_BOTH; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_comments / opin_comments_public_read | SELECT / anon, authenticated | ((status = 'visible'::text) AND (EXISTS ( SELECT 1  FROM opin_posts p  WHERE ((p.id = opin_comments.post_id) AND (p.is_active = true))))) | — | V1_ONLY; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_follows / opin_follows_own_read | SELECT / authenticated | (follower_id = auth.uid()) | — | REUSE_V2; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_follows / opin_follows_own_write | ALL / authenticated | (follower_id = auth.uid()) | ((follower_id = auth.uid()) AND (COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) = false)) | REUSE_V2; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_likes / opin_likes_own_write | ALL / authenticated | (user_id = auth.uid()) | ((user_id = auth.uid()) AND (COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) = false)) | REUSE_V2; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_likes / opin_likes_public_read | SELECT / anon, authenticated | true | — | V1_ONLY; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_posts / opin_posts_own_delete | DELETE / authenticated | (author_id = auth.uid()) | — | UNSAFE_BOTH; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_posts / opin_posts_own_insert | INSERT / authenticated | — | ((author_id = auth.uid()) AND (is_guest = false) AND (COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) = false) AND (is_active = true) AND ((char_length(body) >= 10) AND (char_length(body) <= 500))) | REUSE_V2; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_posts / opin_posts_own_update | UPDATE / authenticated | (author_id = auth.uid()) | (author_id = auth.uid()) | UNSAFE_BOTH; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_posts / opin_posts_public_read | SELECT / anon, authenticated | ((is_active = true) AND ((expires_at IS NULL) OR (expires_at > timezone('utc'::text, now())))) | — | V1_ONLY; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_reactions / opin_reactions_own_write | ALL / authenticated | (user_id = auth.uid()) | ((user_id = auth.uid()) AND (COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) = false)) | REUSE_V2; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_reactions / opin_reactions_public_read | SELECT / anon, authenticated | true | — | V1_ONLY; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.opin_saves / opin_saves_own_all | ALL / authenticated | (user_id = auth.uid()) | ((user_id = auth.uid()) AND (COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) = false)) | REUSE_V2; Alto potencial: supabaseOpinService; selector OPIN local apagado no acredita deployment. | Miembro elegible y contenido visible; actor/keys inmutables, histórico seguro; saves privados y métricas servidor. | R6; anon sólo R7/corte |
| public.private_message_receipts / private_message_receipts_member_select | SELECT / authenticated | ((user_id = auth.uid()) OR (EXISTS ( SELECT 1  FROM private_messages pm  WHERE ((pm.id = private_message_receipts.private_message_id) AND is_conversation_member(pm.conversation_id, auth.uid()))))) | — | REUSE_V2; Alto: chat/receipts. DML auth retirado. | Lectura en hilo autorizado; sólo RPC acotada para entrega/lectura propia. | R4 |
| public.private_messages / private_messages_member_insert | INSERT / authenticated | — | ((sender_id = auth.uid()) AND is_conversation_member(conversation_id, auth.uid())) | UNSAFE_BOTH; Alto: RPC y DML auth aún concedido. | Cerrar writes directos; autor=sender=actor, consentimiento y mismo hilo. | R4 |
| public.private_messages / private_messages_member_read | SELECT / authenticated | is_conversation_member(conversation_id) | — | UNSAFE_BOTH; Alto: RPC y DML auth aún concedido. | Cerrar writes directos; autor=sender=actor, consentimiento y mismo hilo. | R4 |
| public.private_messages / private_messages_member_select | SELECT / authenticated | (is_conversation_member(conversation_id, auth.uid()) AND (deleted_at IS NULL)) | — | UNSAFE_BOTH; Alto: RPC y DML auth aún concedido. | Cerrar writes directos; autor=sender=actor, consentimiento y mismo hilo. | R4 |
| public.private_messages / private_messages_own_delete | DELETE / authenticated | (author_id = auth.uid()) | — | UNSAFE_BOTH; Alto: RPC y DML auth aún concedido. | Cerrar writes directos; autor=sender=actor, consentimiento y mismo hilo. | R4 |
| public.private_messages / private_messages_own_update | UPDATE / authenticated | (author_id = auth.uid()) | ((author_id = auth.uid()) AND is_conversation_member(conversation_id)) | UNSAFE_BOTH; Alto: RPC y DML auth aún concedido. | Cerrar writes directos; autor=sender=actor, consentimiento y mismo hilo. | R4 |
| public.private_messages / private_messages_sender_delete | DELETE / authenticated | (sender_id = auth.uid()) | — | UNSAFE_BOTH; Alto: RPC y DML auth aún concedido. | Cerrar writes directos; autor=sender=actor, consentimiento y mismo hilo. | R4 |
| public.private_messages / private_messages_sender_update | UPDATE / authenticated | ((sender_id = auth.uid()) AND is_conversation_member(conversation_id, auth.uid())) | ((sender_id = auth.uid()) AND is_conversation_member(conversation_id, auth.uid())) | UNSAFE_BOTH; Alto: RPC y DML auth aún concedido. | Cerrar writes directos; autor=sender=actor, consentimiento y mismo hilo. | R4 |
| public.private_requests / private_requests_participant_read | SELECT / authenticated | ((from_user_id = auth.uid()) OR (to_user_id = auth.uid())) | — | UNSAFE_BOTH; Alto: service V1 RPC; DML aún posible. | Transiciones servidor, actor/targets inmutables, prefs y aceptación real. | R4 |
| public.private_requests / private_requests_participant_update | UPDATE / authenticated | ((from_user_id = auth.uid()) OR (to_user_id = auth.uid())) | ((from_user_id = auth.uid()) OR (to_user_id = auth.uid())) | UNSAFE_BOTH; Alto: service V1 RPC; DML aún posible. | Transiciones servidor, actor/targets inmutables, prefs y aceptación real. | R4 |
| public.private_requests / private_requests_sender_insert | INSERT / authenticated | — | (from_user_id = auth.uid()) | UNSAFE_BOTH; Alto: service V1 RPC; DML aún posible. | Transiciones servidor, actor/targets inmutables, prefs y aceptación real. | R4 |
| public.profile_private_settings / profile_private_settings_own_insert | INSERT / authenticated | — | (user_id = auth.uid()) | REUSE_V2; Medio: bootstrap/ajustes. | Lectura propia mínima; recibos/edad/versiones validados por servidor. | R3 |
| public.profile_private_settings / profile_private_settings_own_read | SELECT / authenticated | (user_id = auth.uid()) | — | REUSE_V2; Medio: bootstrap/ajustes. | Lectura propia mínima; recibos/edad/versiones validados por servidor. | R3 |
| public.profile_private_settings / profile_private_settings_own_update | UPDATE / authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) | REUSE_V2; Medio: bootstrap/ajustes. | Lectura propia mínima; recibos/edad/versiones validados por servidor. | R3 |
| public.profiles / profiles_insert_own | INSERT / authenticated | — | (id = auth.uid()) | UNSAFE_BOTH; Alto: supabaseProfile/PrivateChat/Baul y userService leen perfiles. | Proyección propia/tercero separada; profile_visible, blocks y foto segura; patch allowlist. | R2; anon sólo R7/corte |
| public.profiles / profiles_public_read | SELECT / anon, authenticated | (is_active = true) | — | UNSAFE_BOTH; Alto: supabaseProfile/PrivateChat/Baul y userService leen perfiles. | Proyección propia/tercero separada; profile_visible, blocks y foto segura; patch allowlist. | R2; anon sólo R7/corte |
| public.profiles / profiles_update_own | UPDATE / authenticated | (id = auth.uid()) | (id = auth.uid()) | UNSAFE_BOTH; Alto: supabaseProfile/PrivateChat/Baul y userService leen perfiles. | Proyección propia/tercero separada; profile_visible, blocks y foto segura; patch allowlist. | R2; anon sólo R7/corte |
| public.reports / reports_auth_insert | INSERT / authenticated | — | (reporter_id = auth.uid()) | REUSE_V2; Medio: reportService y moderación. | Target tipado visible/contexto permitido; resumen propio sin moderator_notes. | R2/R7 |
| public.reports / reports_own_read | SELECT / authenticated | (reporter_id = auth.uid()) | — | REUSE_V2; Medio: reportService y moderación. | Target tipado visible/contexto permitido; resumen propio sin moderator_notes. | R2/R7 |
| public.room_presence / room_presence_own_write | ALL / authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) | UNSAFE_BOTH; Alto: presencia/Baul/analytics/topParticipants. | Una audiencia segura, show_online_status/blocks/TTL; ocultar in_private_with. | R2/R7 |
| public.room_presence / room_presence_owner | ALL / authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) | UNSAFE_BOTH; Alto: presencia/Baul/analytics/topParticipants. | Una audiencia segura, show_online_status/blocks/TTL; ocultar in_private_with. | R2/R7 |
| public.room_presence / room_presence_public_read | SELECT / authenticated | ((is_online = true) AND (last_seen_at > (timezone('utc'::text, now()) - '00:15:00'::interval)) AND (EXISTS ( SELECT 1  FROM profiles p  WHERE ((p.id = room_presence.user_id) AND (p.is_active = true) AND (COALESCE(( SELECT up.show_online_status      FROM user_preferences up      WHERE (up.user_id = p.id)), true) = true))))) | — | UNSAFE_BOTH; Alto: presencia/Baul/analytics/topParticipants. | Una audiencia segura, show_online_status/blocks/TTL; ocultar in_private_with. | R2/R7 |
| public.room_presence / room_presence_select_public | SELECT / authenticated | (auth.uid() IS NOT NULL) | — | UNSAFE_BOTH; Alto: presencia/Baul/analytics/topParticipants. | Una audiencia segura, show_online_status/blocks/TTL; ocultar in_private_with. | R2/R7 |
| public.rooms / Anyone can read rooms | SELECT / public | true | — | REUSE_V2; Alto: chat/catálogo V1 potencial. | Sólo catálogo habilitado a miembro elegible. | R7/corte |
| public.rooms / rooms_public_read | SELECT / anon, authenticated | (is_active = true) | — | V1_ONLY; Alto: chat/catálogo V1 potencial. | Sólo catálogo habilitado a miembro elegible. | R7/corte |
| public.tarot_cards / tarot public read published | SELECT / anon, authenticated | ((status = 'published'::text) AND (published_at IS NOT NULL) AND (published_at <= now())) | — | V1_ONLY; Producto fuera MVP, uso legacy no recertificado. | Fuera MVP; no eliminar catálogo ajeno por lanzar V2. | Sin cambio obligatorio AF2 |
| public.user_preferences / user_preferences_own_all | ALL / authenticated | (user_id = auth.uid()) | (user_id = auth.uid()) | REUSE_V2; Alto: privacidad/tema; columnas explícitas. | Propias y patch allowlist; enforcement en todas las proyecciones/RPC. | R2/R3 |
| public.users / Anyone can create user | INSERT / public | — | true | CUTOVER_ONLY; Alto si callers legacy/FK activos; filas actuales no recapturadas. | NOT_NEEDED_V2; aislar email, resolver FK antes de retiro; sin segunda identidad. | R2 aislar; R7/corte retiro |
| public.users / Users can read all profiles | SELECT / public | true | — | UNSAFE_BOTH; Alto si callers legacy/FK activos; filas actuales no recapturadas. | NOT_NEEDED_V2; aislar email, resolver FK antes de retiro; sin segunda identidad. | R2 aislar; R7/corte retiro |
| public.users / Users can update own profile | UPDATE / public | ((auth.uid())::text = (id)::text) | — | UNSAFE_BOTH; Alto si callers legacy/FK activos; filas actuales no recapturadas. | NOT_NEEDED_V2; aislar email, resolver FK antes de retiro; sin segunda identidad. | R2 aislar; R7/corte retiro |
| storage.objects / opin_media_visible_read | SELECT / anon, authenticated | ((bucket_id = 'card-media'::text) AND (((storage.foldername(name))[1] = (auth.uid())::text) OR (EXISTS ( SELECT 1  FROM opin_posts p  WHERE ((p.is_active = true) AND (p.deleted_at IS NULL) AND (p.image_url = objects.name)))))) | — | V1_ONLY; Alto: helper legacy OPIN; card-media no existe en snapshot. | Sin acceso a user-media actual; no reutilizar para originales. Policies separadas por propósito/versión. | R5 nuevo contrato; R7/corte retiro legacy |

Exposición adicional por función: las 16 funciones public tienen grants EXECUTE amplios que deben evaluarse por firma; una función trigger no se vuelve por ello una RPC de negocio invocable con argumentos ordinarios. No revocar todas las funciones de extensions/storage/realtime porque compartan un patrón ACL. La tabla siguiente limita el plan al producto.

| Firma public | Modo / search_path | EXECUTE actual | Cambio / transición |
| --- | --- | --- | --- |
| get_or_create_direct_conversation(target_user_id uuid) | DEFINER / search_path=public, auth, pg_temp | PUBLIC, anon, authenticated, postgres, service_role | R4: mantener firma pública compatible sólo si verifica aceptación confiable; fábrica interna sin EXECUTE cliente. Caller V1 directo requiere adaptación antes de cierre. |
| handle_new_user_profile() | DEFINER / search_path=public | PUBLIC, anon, authenticated, postgres, service_role | R3: conservar trigger Auth; metadata no valida foto/edad/privilegios. No usar como puerto público. |
| is_conversation_member(p_conversation_id uuid) | DEFINER / search_path=public | PUBLIC, anon, authenticated, postgres, service_role | R1 sólo dos args congelado; R4 reconciliar un arg/left_at/archivo. Dependencia de policies/RPC; no revocación ciega. |
| is_conversation_member(target_conversation_id uuid, target_user_id uuid) | INVOKER / search_path=public | PUBLIC, anon, authenticated, postgres, service_role | R1 sólo dos args congelado; R4 reconciliar un arg/left_at/archivo. Dependencia de policies/RPC; no revocación ciega. |
| mark_private_conversation_read(target_conversation_id uuid) | DEFINER / search_path=public, auth, pg_temp | PUBLIC, anon, authenticated, postgres, service_role | R4: limitar a rango conocido; sólo pertenecer no acredita entrega de todos los mensajes. |
| mark_private_message_receipts(target_conversation_id uuid, target_message_ids uuid[], mark_read boolean) | DEFINER / search_path=public, auth, pg_temp | PUBLIC, anon, authenticated, postgres, service_role | R4: actor/contexto/rango real y monotonicidad; no lectura ficticia. Wrapper V1 por confirmar. |
| protect_profile_system_fields() | INVOKER / search_path=public | PUBLIC, anon, authenticated, postgres, service_role | R2/R3: ampliar protección/allowlist; no basta role/premium/verified. Conservar trigger. |
| record_opin_profile_click(p_post_id uuid) | DEFINER / search_path=public | PUBLIC, anon, authenticated, postgres, service_role | R6: auth.uid no basta; entidad visible y capacidad de perfil, sin perfil histórico ficticio. |
| record_opin_view(p_post_id uuid) | DEFINER / search_path=public | PUBLIC, anon, authenticated, postgres, service_role | R6: retirar mutación sin auth/audiencia; anon legacy sólo tras sustitución/corte. Hoy DEFINER sin comprobación auth. |
| respond_private_request(target_request_id uuid, accept_request boolean) | DEFINER / search_path=public, auth, pg_temp | PUBLIC, anon, authenticated, postgres, service_role | R4: CHECK canónico, atomicidad accept/membresía, revalidar prefs y carreras; no ampliar permiso por actor arbitrario. |
| send_private_message(target_conversation_id uuid, target_client_id text, target_content text, target_message_type text, target_media_path text, target_media_bucket text, target_media_mime text, target_media_size integer, target_reply_to jsonb) | DEFINER / search_path=public, auth, pg_temp | PUBLIC, anon, authenticated, postgres, service_role | R4: fijar author/sender, conflicto parcial, consentimiento/reply/media y payload idempotente; mantener firma de nueve args hasta adapter aprobado. |
| send_private_request(target_user_id uuid, request_message text) | DEFINER / search_path=public, auth, pg_temp | PUBLIC, anon, authenticated, postgres, service_role | R4: actor elegible, prefs/visibilidad/blocks/rate/pair lock; wrapper V1 consume resultado compatible. |
| set_updated_at() | INVOKER / search_path=public | PUBLIC, anon, authenticated, postgres, service_role | Reusar trigger; importador preserva fechas originales sin reescribirlas automáticamente. EXECUTE mínimo. |
| set_user_migration_map_updated_at() | INVOKER / search_path=public | PUBLIC, anon, authenticated, postgres, service_role | Reusar para mapping real; no ledger histórico ni reclaim obligatorio. EXECUTE mínimo. |
| sync_opin_comment_counters() | DEFINER / search_path=public | PUBLIC, anon, authenticated, postgres, service_role | R6: moderación/histórico/origen y orden temporal; conservar función como trigger servidor, no mutación cliente. |
| sync_opin_like_counter() | DEFINER / search_path=public | PUBLIC, anon, authenticated, postgres, service_role | R6: coherencia con filas actuales + agregado histórico separado; no doble conteo. |

## 8. Privacy enforcement findings

**PROFILE_VISIBILITY_NOT_ENFORCED_BY_CURRENT_READ_POLICY**: profiles_public_read permite anon/authenticated cuando is_active=true, sin profile_visible, block o hidden_from_discovery. El campo existe, pero no controla esa lectura. No resolver sólo con `.eq(profile_visible,true)` en React. Proponer proyección autorizada de terceros que aplique profile_visible y blocks; discovery además hidden_from_discovery. Gestión propia y bootstrap son una audiencia distinta.

**ONLINE_PRIVACY_ENFORCEMENT_CONFLICT**: room_presence_public_read contiene is_online, last_seen_at > now()-15 minutes, perfil activo y coalesce(show_online_status,true), pero room_presence_select_public acepta cualquier auth.uid() no NULL. Son OR, por tanto la segunda no impone ocultamiento ni TTL. Además, la subconsulta a user_preferences opera bajo policies propias: puede no ver la preferencia del tercero y caer en coalesce(true). Quitar sólo la policy amplia no acredita reparación. Sustituir por una proyección/helper servidor de decisión que lea únicamente los flags necesarios con privilegio acotado y no exponga preferencias crudas. No devolver in_private_with; TTL y presencia sólo servidor, sin inferir online desde un histórico.

**PRIVATE_REQUEST_PREFERENCE_NOT_ENFORCED_BY_RPC**: send_private_request comprueba actor, target y block, pero no allow_private_requests. respond_private_request tampoco revalida ese ajuste al aceptar. Extender ambos y el único writer de transiciones; impedir que INSERT/UPDATE directo eluda lo corregido. allow_private_requests=false cierra nuevas solicitudes y aceptación pendiente, no elimina por sí solo conversaciones ya consentidas.

Blocks hoy tienen políticas de actor, sin trigger o ruta que invalide pending/reveal de forma atómica ni filtro general sobre perfiles/OPIN/presencia. Añadir una operación servidor coherente; no permite “bloquear” UIDs históricos sin cuenta. Las respuestas/reply previews no deben revelar contenido de un autor bloqueado. Reports own_read tampoco redacta columnas por sí sola: entregar resumen propio sin notas de moderación.

La corrección de privacidad es previa a exponer nuevas vistas V2; el retiro de lectura anon global requiere cierre de compatibilidad V1. No se comprobó esta privacidad desde una segunda sesión en R2.

## 9. Private request status defect

**REMOTE_CONTRACT_MISMATCH_CONFIRMED**. `private_requests_status_check` acepta exactamente pending, accepted, declined, cancelled, blocked. La rama `accept_request=false` de respond_private_request escribe rejected. Contra ese CHECK validado, alcanzarla intenta una transición no admitida; no se ejecutó la función para producir una incidencia. La rama no inserta notificación de rechazo; no prometer que existe.

**Vocabulario canónico elegido para V2:** pending, accepted, **rejected**, cancelled, invalidated; expired queda reservado y sólo se habilita cuando ProductRules publique una expiración real. Se conserva AF1: rechazo=rejected; bloqueo invalidated con reason_code=blocked; declined y blocked son valores legacy de compatibilidad, no nuevos estados de UI V2.

Delta R4: inspección de datos y consumidores antes de DML; ampliar temporalmente el CHECK para admitir el destino manteniendo aliases legacy; canonicalizar lectura DTO declined→rejected, blocked→invalidated/blocked; RPC nuevos escriben canónicos. Backfill explícito y auditable de filas existentes después de revisar consumidores V1; retirar aliases del CHECK sólo al terminar la ventana compatible. Añadir reason_code y revision servidor para transición/carreras. Todos los writers (RPC y DML directo) quedan cerrados al mismo contrato, no sólo cambiar una cadena. Sin fecha/regla aprobada, no escribir expired ni inventar expires_at. Mantener el resultado booleano/UUID de respond para V1 mientras el nuevo RequestVM entrega status/revision.

La expansión de CHECK corrige la incompatibilidad inmediata, pero no certifica rechazo funcional hasta reconciliar las dependencias, la entidad devuelta y el cliente. No hay conversión de datos ni notificación nueva ejecutada en R2.

## 10. B03 consent bypass

**CONSENT_BYPASS_CONFIRMED_STRUCTURALLY**. get_or_create_direct_conversation(uuid) es DEFINER, owner postgres, search_path public,auth,pg_temp, con EXECUTE PUBLIC/anon/authenticated/service_role. Autentica, prohíbe self, verifica target profiles y block bilateral; **no comprueba solicitud accepted**. Busca/crea conversations por direct_key, inserta ambos miembros y el ON CONFLICT reactiva left_at=NULL. Una UI que oculta el botón no cierra ese camino. Los guards auth pueden denegar anon sin sesión, pero una cuenta autenticada no es consentimiento.

Mapa actual y corrección mínima coordinada:

| Writer / ruta | Hecho físico | Delta exacto de contrato |
| --- | --- | --- |
| get_or_create_direct_conversation | Crea conversaciones/membresías y reactiva miembros sin aceptación. | Wrapper externo sólo abre relación accepted confiable; creación interna exclusivamente desde transición aceptada. No auto-reactivar left_at. |
| respond_private_request | Bloquea fila pending del destinatario; llama get-or-create ANTES de marcar accepted. | Serializar par, validar actor/prefs/blocks/eligibilidad; aceptar y crear/asociar miembros en una transacción. No añadir un guard accepted al helper sin refactorizar este orden. |
| conversations INSERT/UPDATE policies | created_by=actor no exige aceptación; authenticated DML=false hoy. | Conservar denegación y retirar permisos latentes innecesarios; cambios propios permitidos sólo puerto/columnas expresas. |
| conversation_members INSERT/UPDATE | user_id=actor; permite cambios de claves bajo policy; authenticated DML=false hoy. | Mantener sólo servidor para membership; muted/last_read propios por operación segura sin mover conversation_id/user_id/role. |
| private_requests INSERT/UPDATE | Grants efectivos y policies permiten insertar desde actor/editar como participante, sin transición autenticada. | Cerrar DML de status/participantes/conversation_id; send/respond/cancel únicos writers; una fila accepted fabricable no es prueba de consentimiento. |
| private_messages DML | authenticated CRUD concedido; INSERT usa sender_id=actor+helper; UPDATE/DELETE también tienen branches author_id/1 arg. | Cerrar DML directo de negocio y mantener RPC con actor=author=sender, relación consentida y keys inmutables; RLS/ACL en conjunto. |
| send_private_message / receipts | Membresía/block no prueban accepted; helper recursivo sigue presente. | Cada send comprueba relación consentida, cuentas elegibles, hilo activo, block; receipts sólo rango real de destinatario. |

Se revisaron las 16 definiciones públicas, sus triggers y metadata de dependencias: el factory y respond constituyen la ruta pública de creación encontrada; INSERT directo es la alternativa de ACL/policy descrita. No hay otro writer de producto identificado en esas definiciones. pg_depend no cubre todo SQL dinámico o cliente, ni acredita ausencia de un servicio externo con service_role. Inventariar esos servicios/despliegues en el preflight de implementación; nunca dar una credencial privilegiada al frontend.

R4 conserva `conversations_direct_key_uidx` (UNIQUE parcial donde direct_key no NULL). Los dos índices `private_requests_open_pair_idx` y `private_requests_pending_unique_idx` son duplicados semánticos UNIQUE(from_user_id,to_user_id) WHERE status=pending; no resuelven pares opuestos. Serializar por clave ordenada de par y crear una unicidad de pending por par normalizado tras reconciliar duplicados reales; no aceptar automáticamente la petición inversa. La eliminación de un índice duplicado es limpieza opcional posterior, no requisito para modificar Step2.

Otros bloqueos físicos de privados que B01 no corrige:

- send_private_message omite `author_id` en INSERT, siendo NOT NULL sin default. El único trigger de private_messages es set_updated_at para UPDATE, no hay BEFORE INSERT que lo rellene. Debe escribir author_id=sender_id=actor. Es incompatibilidad estructural, sin ensayo runtime.
- ON CONFLICT(conversation_id,sender_id,client_id) no especifica el predicado del único índice correspondiente, que es parcial WHERE client_id IS NOT NULL. Revisar/corregir su inferencia con el predicado compatible, conservando el índice; no suponer deduplicación funcional. Igual ID con payload diferente hoy devuelve el existente sin compararlo: debe producir CONFLICT. [Inferencia de índices de PostgreSQL](https://www.postgresql.org/docs/17/sql-insert.html).
- notifications.user_id referencia **public.users(id)**, mientras actores/miembros usan auth.users/profiles. Las RPC de send/request/accept escriben ese campo; no hay trigger que cree public.users. Pueden fallar por FK para una cuenta canónica sin espejo legacy. Corregir `notifications_user_id_fkey` hacia profiles(id) tras auditoría de correspondencia/huérfanos y consumidores; no crear una segunda identidad para que el INSERT pase. No se recapturó si hay filas afectadas.
- El modo image exige bucket chat-private, ausente (sólo user-media existe). Validación de path/MIME/tamaño provistos por cliente no prueba objeto real; reply_to acepta texto/username/type del browser sin resolver mensaje del mismo hilo. Reconciliar media por objeto propio contextual y snapshot de reply servidor. No crear chat-private automáticamente para ocultar el mismatch.
- send_private_request normaliza hasta 500 caracteres, mientras private_requests_message_check admite como máximo 300. El wrapper local también recorta a 500. Reconciliar la validación RPC/DTO/UI con el límite físico vigente de 300 durante compatibilidad; ampliar ese límite necesitaría una decisión explícita de ProductRules, no deducirla del helper. Probar 300/301/500 sin truncar silenciosamente el texto confirmado.

Las inferencias sobre errores dependen de alcanzar esas ramas; recursión, constraints o la inferencia ON CONFLICT pueden fallar antes. No se comunica éxito o exploit runtime probado. Un fallo accidental no sustituye autorización de seguridad.

## 11. Historical OPIN exact physical delta

La decisión AF1 permanece congelada: **histórico interactivo sin reclaim obligatorio**. Hoy opin_posts.author_id y opin_comments.author_id son UUID NOT NULL con FK a auth.users(id), ambas ON DELETE CASCADE. No hay origin, attribution_mode, snapshot histórico protegido, ledger de contenido, reply parent o estado de archivo/discusión separado. auth_identity_links y user_migration_map no sustituyen procedencia de posts/comments ni permiten atribución sin cuenta.

Delta físico propuesto y delimitado; nombres nuevos son propuesta ahora reconciliada contra el inventario, todavía no implementados:

| Objeto actual | Delta propuesto | Invariante / impacto |
| --- | --- | --- |
| opin_posts y opin_comments | origin text (live&#124;historical), attribution_mode (canonical&#124;historical_snapshot), historical_author_snapshot jsonb; author_id nullable condicionado. | Live exige author_id real y canonical; historical exige snapshot/procedencia validados. Cliente sólo crea live propio. Campos protegidos por grants/trigger/RPC, no sólo CHECK. |
| Ambas FK author_id_fkey | Reapuntar a profiles(id), mismo UUID canónico, tras auditar correspondencia; sustituir CASCADE por SET NULL bajo flujo explícito de retención. CHECK de live exige autor presente. | No basta que exista auth.users si falta perfil. Evita perder patrimonio al eliminar una cuenta vinculada. El CHECK hará fallar eliminación con live no reconciliado: no habilitar borrado Auth/perfil hasta definir su transición; no convertir live a histórico para evadirlo. |
| opin_posts | display_state (live&#124;historical_archive), visibility_state (visible&#124;hidden&#124;removed&#124;quarantined), discussion_state (open&#124;closed), discussion_activity_at separado. | origin inmutable; expirado histórico elegible se archiva sin intención/presencia/contacto actual. Conciliar is_active/status/expires_at en proyección compatible V1. |
| opin_comments | reply_to_comment_id uuid nullable y UNIQUE(post_id,id) para referencia compuesta al mismo post; índice de replies por post/padre/created_at. | Padre real del mismo post, no self/ciclos; padre inmutable tras creación. Retirada mediante tombstone no expone cuerpo ni rompe vínculo. No inferir replies por texto. |
| Esquema nuevo chactivo_private | opin_import_ledger con UNIQUE(source_system,source_project,source_collection,source_id), source_hash/hash_version, source_updated_at, destination_type/id, state, batch/rule/attempts, fechas/razones y evidencia cruda restringida. | No existe ese esquema/tabla en el catálogo. Acceso sólo servidor/importador; fuera API cliente y sin defaults públicos. No duplica posts/usuarios. Filas canónicas y ledger se confirman atómicamente. |
| Referencia de procedencia | source_ledger_id privado en cada histórico y correspondencia validada con tipo/UUID del ledger; enlace canónico con evidencia privada opcional. | Snapshot original inmutable, source_record_id distinto de legacy_author_id; un claim futuro no reescribe IDs/fechas/origen ni concede edición automáticamente. |
| Fechas / campos legacy de posts | Añadir edited_at timestamptz nullable en posts/comments; guardar source_edited_at en ledger. Permitir NULL histórico en intention/status/type/contact_method/color cuando origen no aporte un valor representable; live conserva sus requisitos y catálogos mediante CHECK condicional. | No imponer defaults buscando/crush/chactivo/coral como hechos históricos. Nuevos ejes gobiernan lectura V2; adapter V1 debe aceptar la representación antes de exponerla. No hay edición acreditada: edited_at=NULL, no imported_at o updated_at de trigger. |
| Índices existentes OPIN | Reusar PK, post_created, actor_created, reaction/saves; nuevo índice de feed sobre visibility/display_state y created_at,id tras fijar cursor. | No crear gemelo v2_opin. opin_posts_author_created_idx y opin_posts_author_idx ya son duplicados; depuración opcional fuera del mínimo. |
| Policies de posts/comments/interacciones | Reemplazar lectura pública por miembro elegible y ejes visibles, autoría protegida, blocks y padre visible; DML de campos sensibles sólo servidor. | Hoy posts exige is_active y expires futuro; comments exige parent activo. No basta insertar expirados ni poner is_active=true para crear archivo. |
| Triggers de counters/updated_at | Reconciliar sync_opin_comment_counters / sync_opin_like_counter y updated_at de importación. | Contar visible y actual por separado; import no retrocede discussionActivityAt ni reemplaza fecha original con now; ocultación UPDATE también recalcula. |

`chactivo_private` es ámbito de procedencia/seguridad propuesto, sin credenciales en browser ni lectura de snapshots crudos. Antes de migrar, capturar dependencias exactas de cada ALTER en el packet de implementación usando esta baseline; sin CASCADE genérico. Dependencias físicas encontradas: comments/likes/reactions/follows/saves referencian post con CASCADE; opin_actions con SET NULL; reports y moderation_actions tienen targets post/comment con SET NULL. Conservar esas relaciones y los UUID; prohibir hard delete ordinario de archivo para no barrer discusión/seguridad. Los dos triggers de comentarios, dos de likes y los updated_at dependen del comportamiento actual. record_opin_view/profile_click y las policies de parent activo también cambian de semántica. No hay public view que deba reconstruirse, sí callers cliente.

Checks actuales relevantes: posts body 10..500, title≤80, username_snapshot 1..40; comments body 1..500 y nombre 1..40, status visible/hidden/deleted/moderated. Posts intention enum de cinco valores y status mezcla intención/active/hidden/deleted/expired; type es texto 1..60, no una taxonomía de producto acreditada. No rellenar históricos con defaults buscando/crush por semejanza. Mantener body como autoridad. Una fila legacy fuera de límites queda en cuarentena con evidencia íntegra hasta una ampliación histórica explícita; no truncar el original o inventar texto para pasar el CHECK. Las filas Supabase que pudieran existir al ejecutar se clasifican por evidencia antes de backfill origin: no asignar historical o live indiscriminadamente porque antes se contaron cero. Un origen no acreditado impide publicar esa fila hasta resolverlo.

Importación futura: export/corte/hash → dry-run/clasificación → padres antes de comentarios → lotes atómicos idempotentes ledger+objeto → reconciliación por IDs/hash/fechas/padres/estados → delta/tombstones. Mismo hash retorna already_present sin duplicar; hash cambiado no sobrescribe interacción nueva/moderación. Guardar created_at/edited_at de origen e imported_at separado. La ruta importadora privilegiada preserva esas fechas de forma explícita sin deshabilitar triggers globalmente ni aceptar un flag de bypass cliente. La ausencia de un ID en una lectura parcial no autoriza borrarlo.

Baseline heredado: 265 posts/470 comentarios, 8 seeds, 18 huérfanos, 241 expirados; no son datos recapturados aquí. Seeds y comentarios bajo seed en cuarentena; huérfanos sin padre inventado; expirados elegibles como archivo. Las categorías se solapan y no permiten calcular visibles por simple resta. Las reacciones antiguas no atribuibles no crean actores ficticios: agregado verificado separado o evidencia privada, sin doble conteo. Nombre histórico sin link no ofrece perfil/request/chat/online. Comentario nuevo usa sus propias capabilities y cuenta actual.

## 12. Live OPIN reusable substrate

Se reusan opin_posts/comments/likes/reactions/saves y sus UUID/PK/FK, no sus permisos como flujo terminado. Hay comprobación JWT is_anonymous=false en insert de posts/comments y writes de likes/reactions/saves; es una base útil, pero no onboarding, audiencia, snapshot seguro, reply o autorización de toda mutación. Un usuario anónimo Supabase también usa authenticated; profiles.is_guest editable no puede ser la única prueba. [Supabase Anonymous Sign-Ins](https://supabase.com/docs/guides/auth/auth-anonymous).

Likes UNIQUE(post,user), reactions UNIQUE(post,user,reaction), saves UNIQUE(post,user) ya permiten acciones idempotentes de estado deseado. Reactions admite varias reacciones por usuario, acorde a myReactions[]; no imponer una reacción única sin decisión publicada. Validar catálogo y rate por ProductRules, disponibilidad/visibilidad del target, y no aceptar userId arbitrario. opin_saves conserva audiencia propia, opin_follows es follow de publicación y no favoritos de persona.

Live crea author_id=actor y snapshot seguro servidor; patch allowlist protege origen, autor, contadores, fechas y moderación. La inserción actual y el CHECK admiten body 10..500, pero un DTO versionado debe publicar esa regla reconciliada, no inferir cada catálogo/rate de defaults. record_opin_view actual es DEFINER que incrementa sin autenticar; record_opin_profile_click sólo verifica auth, no audiencia. Rehacer ambos como métricas autorizadas/rate-limit sin convertir actividad histórica en presencia.

No hay endpoints públicos de reply/save/capability projection acreditados por el listado RPC. Se pueden implementar adaptadores sobre tablas aprobadas cuando RLS/ACL estén certificados; no se concede disponibilidad por encontrar la tabla. Paginación cursor opaco por orden estable; lectura histórica/live y discussionActivityAt distintos. Realtime ya publica posts/comments, pero una invalidación autorizada no concede acceso al contenido.

## 13. Photo/storage/reveal exact gap

**MEDIA_OBJECTS_REUSABLE_AS_BASE; PHOTO_PIPELINE_NOT_IMPLEMENTED y REVEAL_DOMAIN_NOT_IMPLEMENTED en el contrato físico capturado.** Es una constatación de schema/RPC/policies, no una auditoría de código Edge o workers no aportados. No hay evidencia que permita habilitar esas features aunque pudiera existir código externo.

Bucket único observado: user-media, privado, file_size_limit=NULL y allowed_mime_types=NULL. media_objects tiene owner_id, bucket_id, object_path, media_type, mime_type, byte_size, visibility, moderation_status y UNIQUE(bucket_id,object_path). Carece de version/processing/hash/recipe/variantes/foto vigente/reveal. Las policies permiten al dueño escribir metadata, incluyendo público/moderación/path; no son autorización válida para publicar una foto de cumplimiento.

La única policy Storage es storage.objects.opin_media_visible_read (SELECT anon/authenticated), referida a **card-media**, bucket inexistente. No se observan policies para user-media ni INSERT/UPDATE/DELETE de objetos. Hay grants amplios de SQL en objects/buckets, pero no equivalen a permiso RLS de bytes ni a upload funcional. No se listaron objetos, firmaron URLs o descargaron originales.

Decisión física propuesta R5: **reusar user-media privado con separación de propósito/variantes y políticas precisas**, sin crear avatars público, card-media o chat-private como atajo. No hay policy actual que obligue a separar buckets. Nuevas policies/leases se diseñan conjuntamente con el endpoint y se prueban; si una restricción efectiva posterior exige separar, registrar revisión explícita. Limitar impacto a producto y no modificar tablas/migraciones internas de Storage directamente.

Extender media_objects con purpose, photo_version UUID, processing_state (pending_upload/processing/ready/failed/retired), source_hash, recipe_version, dimensiones y variante/original_media_id; consistencia de owner/versión/propósito y referencias privadas. Añadir profiles.current_photo_media_id como referencia servidor a original lógico ready, con versión derivada y activación atómica; ningún campo editable del formulario concede ready. Las columnas nuevas deben respetar media_type_check o ampliar su catálogo explícitamente sin introducir valores inválidos. Mismo bucket/path único existente se conserva.

Dominio nuevo propuesto chactivo_private.photo_reveal_requests y photo_reveal_grants: owner/viewer reales, photo_version/media, estados, revision, decisión/revoked_at, unique pending por par+versión y un grant activo por par+versión. Comprobar owner de media, no self, perfiles vigentes y blocks; requests/grants sólo por puertos autorizados. Nueva foto ready invalida requests/grants de la previa atómicamente; candidata fallida no desplaza una foto válida. Block/revoke interrumpen nuevas entregas; desbloquear no restaura permisos.

Pipeline servidor: lease propio→original en cuarentena→decodificar bytes/MIME/dimensiones/orientación/EXIF/GPS/recursos→normalizar→blur derivado oficial→ready. source_hash/recipe idempotentes, límites medidos en PhotoRules, sin original como fallback. No aceptar blur del browser como prueba ni entregar original para CSS blur. Endpoint autenticado de bytes con lookup por solicitud (incluidos ranges/retry), privado/no-store, sin redirect a URL reutilizable. Servidor es único lector privilegiado para procesar/servir; no policy global authenticated de originales ni service_role al cliente. Calibración blur, coste y revocación siguen gates de runtime, no valores inventados por este catálogo.

PhotoPresentation opaco en perfiles/Personas/OPIN/comentarios/mensajes/replies/notificaciones; sin paths/originalUrl o avatar snapshot que filtre original. Al cambiar foto/block/logout/revoke, invalidar handles y limpiar DOM/blob URLs/cachés. Ningún endpoint nuevo se declara desplegado. Original ya descargado no puede retirarse de una captura del destinatario; el contrato controla futuras entregas.

## 14. Auth/onboarding physical gap

profiles.id→auth.users(id) ON DELETE CASCADE es identidad canónica actual. `auth.users.on_auth_user_created_profile` llama handle_new_user_profile: crea perfil con metadata de nombre/avatar/profile_role/comuna e is_guest desde new.is_anonymous; ON CONFLICT no repara por sí mismo otros requisitos. Auth metadata de avatar no acredita procesamiento ni foto válida. profiles.protect_system_fields protege role/is_premium/verified para roles cliente; deja otros campos como verified_state, is_guest, is_active o claves fuera de esa protección específica. update_own por id no es una allowlist de columnas.

profile_private_settings contiene birth_year, age_gate_accepted/_at y community_policy_accepted/_version, no una ceremonia validada de onboarding/foto. Sus policies permiten escritura propia; un checkbox guardado no valida edad exacta, confirmación Auth o aceptación vigente. birth_year no resuelve el cumpleaños para 18+. Auth configuración de confirmación/callbacks/SMTP no forma parte de esta captura y requiere evidencia de configuración futura, no releer todo Firebase.

R3 propuesto: chactivo_private.member_requirements por profile_id real, recibos versionados de edad/política, requisitos Auth y revisión/eligibilidad protegida. No es otra identidad. Helper servidor de elegibilidad comprueba cuenta real no anónima (claim + estado Auth autorizado), perfil activo, confirmaciones que apliquen, política/edad y foto vigente ready. Empieza fail-closed: sin pipeline o requisito confirmado no hay complete. La fuente de foto es la relación versionada R5, no un booleano arbitrario en requirements. Funciones de decisión con mínimo privilegio, search_path fijo y entradas que no permitan consultar arbitrariamente a terceros.

Bootstrap permite sólo sesión/perfil mínimo propio, legales/recovery/logout, recibos y carga/proceso/foto propia; deniega negocio de terceros. Cada lectura/mutación/canal de negocio vuelve a exigir elegibilidad actual y contexto, no sólo JWT persistente o prop React. Revocar requisitos invalida acceso aun con token aún válido. La política de miembros-only común se activa en R7 cuando V1 esté compatible; no identificar “V2” por header/flag cliente que cualquiera puede enviar.

No se crean cuentas, nuevas sesiones, passwords, políticas o columnas en R2. Miembros A/B/C y anonymous/bootstrap se usarán únicamente en pruebas futuras autorizadas.

## 15. Realtime physical inventory

Publicación supabase_realtime, owner postgres; all_tables=false, INSERT/UPDATE/DELETE/TRUNCATE publicados, via_partition_root=false. Ocho tablas, columnas listadas y row_filter=NULL en cada una:

| Tabla public | Columnas publicadas | Replica identity |
| --- | --- | --- |
| message_reactions | message_id, user_id, reaction, created_at | d |
| messages | id, room_id, user_id, username, content, type, timestamp, _unauthenticated, sender_uid, author_id, client_id, username_snapshot, avatar_url_snapshot, city_snapshot, message_type, media, reply_to_id, status, is_guest, created_at, updated_at, deleted_at, edited_at, media_path, media_bucket, media_mime, media_size | d |
| notifications | id, user_id, title, message, type, read, created_at, actor_id, notification_type, body, resource_type, resource_id, is_read | d |
| opin_comments | id, post_id, author_id, username_snapshot, avatar_url_snapshot, body, status, created_at, updated_at | d |
| opin_posts | id, author_id, username_snapshot, avatar_url_snapshot, title, body, color, intention, city, availability, is_active, is_stable, is_seeded, is_guest, expires_at, last_interaction_at, last_comment_at, view_count, profile_click_count, like_count, comment_count, created_at, updated_at, content, status, type, intent_type, intent_expires_at, contact_method, contact_value, image_url, reaction_counts, deleted_at | d |
| private_message_receipts | private_message_id, user_id, delivered_at, read_at | f |
| private_messages | id, conversation_id, author_id, content, message_type, media, status, created_at, updated_at, sender_id, client_id, reply_to, deleted_at, edited_at, media_path, media_bucket, media_mime, media_size | d |
| room_presence | room_id, user_id, is_online, connection_status, available_for_chat, available_for_chat_expires_at, in_private_with, comuna, chat_seeking_badge_key, chat_seeking_badge_label, last_seen_at, created_at, updated_at | d |

Clasificación **EXPECTED_VISIBILITY_EXPANSION** para opin_posts/opin_comments respecto de las seis capturadas por CH-01; no se prueba que se añadieran entre cortes. Las seis previas siguen emparejadas. Reusar esta publicación antes de agregar otra idéntica. No asumir typing, requests/reveal o relaciones adicionales publicadas. Private_message_receipts usa replica identity full (f); los demás valores exactos constan arriba.

Publicación no certifica suscripción, JWT/elegibilidad, filtros ni revocación. Probar payloads, reconnect, aislamiento, autorización de delete/old rows y cleanup; un row_filter=NULL no es una decisión de RLS. Eventos invalidan/releen por scope, sin pasar originales, metadata privada o contenido oculto. No abrir listeners ni alterar replica identity/publicación en R2.

## 16. Reuse/fix/extend/rebuild matrix

| Objeto / dominio | Clase | Delta / límite |
| --- | --- | --- |
| audit_events | EXTEND | Eventos sólo servidor; mínimo privilegio, redacción y secuencia protegida. |
| auth_identity_links | REUSE_AFTER_FIX | Mantener privado; certificar evidencia del link si se usa, reclaim opcional. |
| blocks | EXTEND | Enforcement bilateral y cascadas de pending/reveal; no sólo fila. |
| conversation_members | REUSE_AFTER_FIX | B01 y helper 1 arg, miembros servidor y claves protegidas. |
| conversations | REUSE_AFTER_FIX | Aceptación, factory interno y direct_key existente; no resurrección automática. |
| media_objects | EXTEND | Propósito/versión/processing/variantes y autoridad servidor. |
| message_reactions | REUSE_AFTER_FIX | Resolver OR, actor real, target visible, members-only. |
| message_receipts | REUSE_AFTER_FIX | Rango/contexto, actor y timestamps propios reales. |
| messages | REUSE_AFTER_FIX | Retirar policies true, actor canónico, claves y audiencia; no duplicar sala. |
| moderation_actions | EXTEND | Acciones/targets, servidor y retención; sin DML miembro. |
| notifications | REUSE_AFTER_FIX | FK users→profiles con auditoría, productor servidor, is_read y audiencia. |
| opin_actions | REUSE_AFTER_FIX | Métricas/rates y target autorizado; sin asumir RPC record_opin_action inexistente. |
| opin_comments | EXTEND | Atribución histórica, author nullable condicionado y reply mismo post. |
| opin_follows | REUSE_AFTER_FIX | Follow de post; fuera del mínimo si save cubre la función requerida. |
| opin_likes | REUSE_AFTER_FIX | Estado deseado/actor, target visible y métricas separadas. |
| opin_posts | EXTEND | Archivo, autoría/snapshot/provenance, body y ejes de estado. |
| opin_reactions | REUSE_AFTER_FIX | PK actual multi-reacción; catálogo/visibilidad/actor. |
| opin_saves | REUSE_AFTER_FIX | Guardado privado y listado autorizado; no follow persona. |
| private_message_receipts | REUSE_AFTER_FIX | Monotonicidad/rango/miembro y contexto; DML cliente permanece cerrado. |
| private_messages | REUSE_AFTER_FIX | Autor/sender y ON CONFLICT, consentimiento, reply y media; cerrar DML directo. |
| private_requests | EXTEND | Estados canónicos/carreras, reason/revision, prefs y único writer servidor. |
| profile_private_settings | EXTEND | Datos propios de edad/política más recibos protegidos, bootstrap explícito. |
| profiles | REUSE_AFTER_FIX | Identidad única, proyección/privacidad/allowlist y foto vigente. |
| reports | REUSE_AFTER_FIX | Target único tipado, resumen propio sin notas, moderación servidor. |
| room_presence | EXTEND | Resolver OR y lookup prefs, lease/TTL y sin in_private_with público. |
| rooms | REUSE_AFTER_FIX | Catálogo habilitado y audiencia de miembro; no copiar diez filas como features. |
| tarot_cards | NOT_NEEDED_MVP | Conservar legado; no borrarlo por este informe. |
| user_migration_map | REUSE_AFTER_FIX | Sólo mapping de cuentas cuando aplique, no ledger de contenido ni gate reclaim. |
| user_preferences | REUSE_AFTER_FIX | Columnas explícitas, enforcement y persistencia confirmada. |
| users | NOT_NEEDED_V2 | Aislar email y dependencias legacy antes de retiro; no segunda identidad. |
| Índices / publicación existentes | REUSE_AS_IS acotado | Reusar PK/índices útiles/publicación; no certifica consulta o entrega runtime. |
| Ledger / requirements / reveal | EXTEND | Dominios privados justificados, no tablas de usuarios/posts gemelas. |
| Procesamiento/bytes de foto | REBUILD | Servicio servidor nuevo y pruebas de límites/revocación. |
| Frontend/Auth provider V2 | REBUILD | Magic como fuente visual, Supabase puro y un provider/router/theme por app. |

## 17. V1 transition risk matrix

V1 puede usar Firestore como principal y aun depender de Supabase para perfiles, media, privados, notificaciones o presencia. El default local en src/config/authProvider.js es Firebase e isSupabaseOpinEnabled() retorna false en src/config/supabase.js: **no es evidencia del deployment actual**. Se revisaron callers relevantes por texto, sin ejecutar la app ni reauditar todo su grafo. Una incompatibilidad local como `age` en supabaseOpinService frente a age_range físico confirma que no se deben portar wrappers sin reconciliar.

| Superficie / evidencia local | Riesgo concreto | Cambio compatible previo | Retiro / condición |
| --- | --- | --- | --- |
| supabasePrivateChatService.js:142/171/289/301 | Factory directo, send 9 args y send/respond request; cambiar firma/resultado puede romper V1. | Mantener firmas hasta adapter compatible; factory deja crear sin consentimiento mediante revisión separada. Ventana explícita, no bypass permanente V1. | R4 tras consumidores revisados; V2 permanece deshabilitada hasta pruebas. |
| supabaseChatService.js:160/201/230/281 | DML/lectura/realtime de messages; cerrar grants o lectura anon puede cortar sala. | Writer autorizado y contrato de mensajes antes de quitar policy PUBLIC true; validar actor y snapshots. | R2 writer coordinado; R7/corte anon. |
| supabaseProfileService.js:138/167/202 y supabaseBaulService.js:118 | SELECT * / patch y avatar_url existentes. | Proyección segura y patch allowlist; V1 deja requerir columnas privadas/original. | R2, con compatibilidad observada; último SELECT público en corte. |
| supabasePresenceService.js:49/65/81/88/107 | Upsert y campos de presencia, in_private_with y listas. | Lease/heartbeat y DTO sin pareja privada, resolver preferencias por servidor. | R2/R7, no sólo quitar una policy. |
| systemNotificationsService.js:253/406/429 y privateChatService.js:384/529 | Lectura propia, markRead y generación por varios productores. | FK y productor servidor, is_read canónico, update por columna y un store; auditar productor legacy antes de cerrar INSERT. | R2; INSERT PUBLIC no se conserva para V2. |
| supabaseOpinService.js:183/208/280 y opinService Firebase | Corpus dividido, statuses/counters/author/snapshots antiguos. | Adapter body y ejes de archivo seguros; compatibilidad de campos en ventana; ningún Firebase runtime V2. | R6 antes de import; cortar writers Firebase sólo en delta final R8. |
| users y FKs de notifications/messages | Quitar users ahora rompe referencias; mantenerlo público filtra email si aparecen filas. | Cambiar proyección/ACL email y notifications FK tras auditar correspondencia. messages_user_id_fkey legacy permanece hasta retiro de callers. | R2 aislar; eliminar tabla NO es parte del mínimo y requiere operación posterior. |
| Storage legacy card-media/chat-private en policy/RPC | Buckets ausentes; crear bucket “para que pase” inventa contrato. | Publicar propósito/paths/servicio nuevo user-media y adaptar uploads V1 necesarios. | R5; retirada legacy sólo tras confirmar que ningún caller depende. |
| Defaults / TRUNCATE / EXECUTE público | Puede recrear deuda en objetos nuevos o reabrir autoridad. | Cerrar defaults para objetos nuevos y privilegios administrativos de producto en packet acotado, validando owner/grants efectivos. | R2 tras preflight; no revocar internals plataforma en bloque. |

La misma clave anon y el mismo rol authenticated no distinguen versiones de frontend. Una pantalla V2 protegida con RLS pública todavía permite lectura HTTP directa. No cerrar members-only mientras sobrevivan esas rutas en las mismas tablas, aunque V2 use un wrapper seguro. Se propone **migración compatible de cada caller V1 necesario y retiro final de accesos públicos del producto en el mismo proyecto**, manteniendo V1 en Firestore para lo que corresponda hasta corte. Si un caller público indispensable no puede adaptarse, el cierre de ese gate se pospone: no simular aislamiento con un header, flag o claim controlado por cliente. Cualquier gateway/rol nuevo de confianza sería una revisión explícita del plan, sin duplicar datos ni poner service_role en browser.

No se inspeccionó deployment/DNS/telemetría ni productores con credenciales servidor. R0 exige mapa de consumidores desplegados, no inventario exhaustivo de Firebase ajeno al MVP. Los riesgos no habilitan acceso inseguro nuevo; determinan la ventana y el orden de reemplazo. Rollback de UI no revierte datos V2 ni copia writes a Firebase. No usar rollback Step2 como rollback de frontend.

## 18. Exact ordered backend reconciliation plan

Cada fila es una **operación futura separada, sin SQL ejecutable en este informe**. Antes de cada apply: preflight de hash/definición/ACL contra baseline, destino inequívoco, control de concurrencia, backup de definición y datos afectados cuando aplique, ensayo aislado y rollback específico que no elimine escrituras nuevas. Si aparece drift no explicado, detener esa operación y re-preparar; no aplicar por coincidencia de nombre. Retener evidencia privada de resultados y puertos disponibles, con autorización de implementación propia.

| Orden | Objetos / evidencia | Delta delimitado | Dependencia / guarda | Aceptación |
| --- | --- | --- | --- | --- |
| R0 — preparación de ejecución | Este CSV, AF1, CH-01 y callers desplegados | Confirmar consumidores/proyectos/flags/productores servidor; snapshots mínimos de datos para FK/status/duplicados; pruebas de compatibilidad. Preparar packets separados y rollback semántico. | Nada de apply; falta canal de escritura autorizado y evidencia actual al ejecutar. | Plan/packets revisables; acceso SQL técnico separado del permiso. |
| R1 — B01 solamente | Helper 2 args hash 525c43ba…; hotfix/rollback congelados | Usar el hotfix existente sin reescribir alcance: DEFINER acotado, anti-oráculo, ACL/search_path. No tocar 1 arg o Step2. | R0 y guardas originales válidas al momento; no habilita privados V2. | Recursión resuelta y anti-oráculo probado A/B/C; cero delta fuera de firma. |
| R2 — integridad compartida y privacidad | profiles/users/notifications/presence/blocks/reports, ACL/defaults | Proteger fields/keys con allowlist; notifications_user_id_fkey→profiles tras reconciliar datos; INSERT notificaciones sólo productor servidor. Reparar proyecciones profile_visible/discovery/online y su lookup seguro; limitar TRUNCATE/MAINTAIN/defaults de producto y EXECUTE por firma. | Compatibilidad V1 previa; conservar lecturas anon sólo hasta su ventana de corte, sin afirmar members-only global. | Privacidad segunda sesión, productores reales, FK sin huérfanos y V1 compatible. |
| R3 — bootstrap y elegibilidad | Auth trigger, profile_private_settings/profiles, dominio privado nuevo | Requirements/recibos protegidos; helper elegibilidad fail-closed sin foto ready; bootstrap sólo propio. Config Auth/callbacks/edad/reglas contrastada. | R2 protección de fields; foto sigue pendiente hasta R5. | No puede autoaprobarse ni leer terceros con anonymous/onboarding incompleto. |
| R4 — status y B03/privados | CHECK, requests DML, factory/respond/send/receipts y policies 1/2 args | Vocabulario canónico y ventana aliases; locks/unicidad par; aceptación+membresías atómicas; cerrar factory/DML bypass y reactivación; helper 1 arg y lecturas archivo explícitas. Corregir author/sender, ON CONFLICT, payload, reply, media y límites compatibles. | R1/R2/R3. Evidencia de consentimiento de conversaciones antiguas no se infiere: cuarentena/archive sin envío hasta validación. | No accepted fabricado; sólo accept habilita envío. Pruebas success con elegibilidad real cuando R5 esté listo; no availability prematuro. |
| R5 — foto/reveal | media_objects, user-media, profiles.current_photo_media_id y dominios privados | Lease/upload/processing/variantes/hash/recipe; policies sin lectura global de originales; endpoint de bytes autenticado por request; grants/requests por viewer+versión; block/revoke/rotación atómicos; finalizar requisitos R3. | Límites/calibración medidos y configuración PhotoRules; no crear bucket legacy para evitar mismatch. | Original inaccesible sin permiso; revocación futuras peticiones; foto fallida no completa onboarding. |
| R6 — OPIN live/histórico | Tablas canónicas, FK/CHECK/policies/triggers/índices y ledger | Extensiones sección 11; actor/capabilities/snapshot seguros, parent/reply, métricas actuales/históricas, save/like/reaction y body; proyecciones distinguen archivo/intención/discusión. | R2/R3/R5; dry-run de cambios de constraints y ninguna importación aún. | Live exige autor; historical sin cuenta interactúa sin perfil/chat fake; ejes y counters coherentes. |
| R7 — members-only completo y puertos | Todas las policies/métodos de negocio y publicación existente | Retirar accesos anon/PUBLIC legacy de negocio al cerrar dependencias V1; aplicar elegibilidad servidor también a lecturas/DML/RPC/Storage/realtime. Mapping endpoint→DTO/version/rules/Result/scope y availability por vertical. | Compatibilidad o retiro de cada caller. Una sola ruta pública residual impide cerrar su gate. | A/B/C/anon/cuenta anónima/bootstrap vía HTTP/DML/realtime; permisos y cleanup completos. Availability sólo certificada. |
| R8 — migración, beta y corte | OPIN export/delta/retención/media necesarios; frontend nuevo | Dry-run ledger/hash/FK/categorías; autorización de import aparte; reconciliación y lectura real; beta; freeze final de writers, delta/tombstones, SW/SEO/dominio/retorno preservando writes V2. | R6/R7 certificados; no reclaim obligatorio ni inventario global Firebase. Deploy/import/DNS requieren su alcance propio. | Corpus preservado sin fake/duplicados; monitoreo/contingencia; lanzamiento sólo tras aceptación owner. |

Los cambios aditivos de R3/R5/R6 pueden prepararse en paralelo documentalmente; su activación conserva el orden de dependencias. R4 se descompone en packets status, consentimiento y mensajes para revisión/rollback, pero no se habilita el flujo hasta que su composición sea segura. B01 conserva su packet independiente. Los gates de privacidad y permisos administrativos pueden cerrarse antes del retiro anon final; no se llama “listo V2” a esa situación intermedia.

Una modificación de FK/CHECK puede requerir revisar datos que esta captura no contiene. Ese preflight de datos y reglas de edad/receta no es catálogo faltante: **G-CATALOG no se reabre por necesitar ensayos de implementación**. No prometer un ALTER de producción libre de bloqueos o datos incompatibles sin ese paso.

## 19. Runtime tests required after each change

Requisitos futuros, **0 pruebas runtime de producto ejecutadas por R2**. Captura de catálogo y análisis de código no sustituyen actores reales. Usar entorno/actores autorizados con identidad de destino, registrar roles y distinguir RLS de service_role; caso negativo debe probar HTTP/DML/RPC alternativo, no sólo CTA oculto.

| Después de | Prueba significativa | Criterio |
| --- | --- | --- |
| R1 / B01 | A propio, B miembro, C no miembro, anon y target ajeno; llamada desde policies y RPC; left_at/overloads sin asumir alcance extra. | Sin recursión ni oráculo; ACL/owner/search_path y resto de catálogo invariantes. |
| R2 / grants y profiles | Cambiar id/role/premium/verified_state/is_guest/is_active; email de users y notas reports; campo/fila de tercero. | Ninguna escalación ni dato privado; allowlist real, no RLS row-only. |
| R2 / privacidad | Dos sesiones, perfil oculto/discovery/online; ambas direcciones block y prefs no visibles al lector. | Ninguna policy OR o coalesce bajo RLS filtra presencia; DTO/realtime no expone pareja privada. |
| R2 / notificaciones | Productor request/message real, recipient sin public.users; INSERT falso por cliente y markRead con cambio de target/texto. | FK canónica válida; cliente sólo marca leído propio; sin notificación fabricada. |
| R3 / bootstrap | Anon sin sesión, cuenta Auth anónima, registrada sin confirmación, política antigua/edad insuficiente y metadata avatar arbitraria. | Sólo bootstrap propio; ninguna lectura de negocio ni complete escribible; recovery/logout accesibles. |
| R4 / status | Reject real, aliases legacy, retry pending→terminal y cancel/accept concurrentes. | CHECK/RPC/DTO/UI coinciden; conflicto explícito, sin éxito falso o email/notificación inventada. |
| R4 / consentimiento | Factory directo, INSERT/UPDATE de keys/status/members; requests opuestos, block/accept y preferencia off; conversation antigua sin evidencia. | Sólo aceptación legítima habilita relación, nunca accepted fabricado o membresía reactivada. |
| R4 / mensajes | Autor/sender arbitrarios, ON CONFLICT con índice parcial, retry mismo ID/payload y payload distinto; reply ajeno/media inexistente/cambiada. | Un mensaje por actor+hilo+ID, CONFLICT para payload distinto; snapshots y objetos válidos propios. |
| R4 / receipts | Sender intenta read ajeno, IDs de otro hilo, lista vacía, futuros mensajes y reconnect. | Lectura/entrega monotónica sólo sobre rango recibido/visible; no read por timer o montar vista. |
| R5 / pipeline | Upload falso, bytes/MIME/EXIF/dimensiones corruptos, límites/coste, retry de operación y fallo de receta. | Sin ready/complete ni original fallback; reglas publicadas, procesamiento idempotente y retry seguro. |
| R5 / reveal | A/B/C, request grant/revoke/block/rotación con tabs/reload/ranges; inspect red/DOM/preload/Storage/SW. | Cero originales/URL reutilizable a no autorizado; nueva petición denegada tras invalidación; grant no transfiere versión. |
| R6 / histórico | Post sin perfil + comentario legacy sin link + comentario actual con perfil; seeds/huérfanos/expirados/moderados. | Autorías independientes; histórico interactivo sin perfil/chat fake; no online/intención resucitada. |
| R6 / integridad | Import retry, hash cambiado, crash ledger/destino; ocultación comentario/counter y fecha de import. | Atomicidad, ningún duplicado, ID/fecha/snapshot conservados; no pérdida de interacción nueva ni doble métrica. |
| R7 / superficie completa | SELECT/DML/RPC/rutas directas de cada recurso, publicaciones existentes, anon/anonymous/incompleto y sesión A→B con respuestas pendientes. | Miembros-only real, scopes limpios, sin permisos por null-check/capability vieja o service_role. |
| R7/R8 / frontend y corte | Build/grafo V2, cinco destinos, callback/recovery, listeners, light/dark, 360..1440/zoom/teclado/foco; delta y retorno. | Cero Firebase/secretos runtime, Result correcto/error≠empty, un canal por scope; writes V2 preservados. |

## 20. What Lovable may safely build in parallel

Puede prepararse, **en una fase de presentación posteriormente autorizada**, el frontend V2 aislado basado en Magic: navegación Ahora/OPIN/Chat/Personas/Perfil, responsive/accesibilidad, formularios, estados Result/Resource, autoría histórica no clicable sin vínculo, PhotoPresentation y UI de onboarding/reveal. No importar el provider/grafo mixto de V1 ni instalar su package encima de Magic. Una instancia de router/Auth/theme por V2; Supabase exclusivo en operación normal.

Trabajar contra la especificación documental AF1 y puertos tipados con availability=false cuando backend no certificado. Los ejemplos de diseño quedan aislados y etiquetados, jamás como miembros/actividad o fallback productivo. No fabricar localStorage de identidad, permisos, mensajes confirmados o upload completo. El catálogo permite preparar un mapping más exacto, no conectar funciones inexistentes.

Ingeniería entrega por vertical transporte real, firma/columnas, DTO/capabilities, reglas/errores y evidencia de autorización; entonces Lovable puede hacer wrappers cliente/realtime/upload aprobados. No diseña RLS, schema, ledger, Storage ni seguridad de bytes para hacer funcionar un mock. Ningún envío a Lovable o trabajo frontend se inicia por este informe. No afirmar LOVABLE_FUNCTIONAL_WIRING_READY.

## 21. Remaining blockers

| Gate | Estado al cerrar R2 | Cierre requerido |
| --- | --- | --- |
| G-CATALOG | CERRADO para captura owner 21:39:55 UTC y alcance declarado. | Preflight fresco antes de aplicar por drift temporal, sin pedir rerun por header/duplicados. |
| B01 | Físico confirmado NO APLICADO. | Ejecución separada del packet congelado y sus pruebas; canal/autorización de implementación correspondiente. |
| G-SECURITY / members-only | ABIERTO: grants/defaults/policies públicas y keys amplias. | R2/R3/R7 y compatibilidad V1; pruebas por actor/operación. |
| G-PRIVACY | ABIERTO: profile_visible/online/prefs/blocks incompletos. | Proyecciones y mutaciones servidor; segunda sesión y realtime. |
| Status / G-CONSENT B03 | ABIERTOS, incompatibilidad/bypass estructurales confirmados. | R4, único writer confiable, canonicalización de estado, factory/miembros y todos los envíos. |
| G-AUTH-ONBOARDING / G-RULES | ABIERTO. | Config Auth/edad/política/reglas y requisitos protegidos; no complete por avatar. |
| G-PHOTO / G-REVEAL | ABIERTOS: contrato físico aún ausente. | R5, pipeline/receta y límites medidos, policies/bytes/revoke por versión probados. |
| G-OPIN-SCHEMA | ABIERTO físicamente, diseño histórico FROZEN. | R6 author nullable condicionado, archivo/ledger/reply y proyección segura. |
| G-IMPORT-INTEGRITY | PENDIENTE de fase de importación, no ejecutada. | Dry-run/corpus elegible/hash/FK/retención y reconciliación; delta final. |
| G-CALLABLES | ABIERTO. | Mapping real + disponibilidad certificada por vertical, Result/scope/errores. |
| G-RELEASE | FUTURO. | Beta, deployment/SW/SEO/DNS y contingencia de datos autorizados aparte. |
| Reclaim / Firebase total | NOT_BLOCKING_MVP / no gate global. | No recuperar 264 autores como precondición; sólo evidencia legacy necesaria para import/seguridad/retención. |

Ningún bloqueo actual justifica volver a frontend V1 reskin, Firebase runtime V2, dual write permanente, perfiles falsos o tablas OPIN gemelas. La ausencia de un endpoint/pipeline no se remedia declarando backend listo por este PASS de catálogo.

## 22. Recommended first implementation authorization

Recomiendo como primera operación ejecutable futura **B01 con el packet ya congelado**, después de R0/preflight de destino y definición/ACL/guardas. Alcance propuesto para una autorización concreta: exclusivamente public.is_conversation_member(uuid,uuid), hashes congelados de sección 6, validación anti-recursión/anti-oráculo por actores, verificación sin deltas ajenos y rollback B01 sólo ante su criterio de fallo. No incluye helper un argumento, B03, status, privacidad, miembros-only, foto, import, Step2, frontend o deploy. Un PASS B01 no habilita privados V2.

La siguiente preparación debe ser R2/R3 y el paquete R4 de status/consentimiento/mensajes con sus dependencias, no una repetición de Window A. Si el owner decide priorizar contener una exposición compartida antes de B01, eso exige su packet compatible de R2 y no se ejecuta como parte de B01. Este informe recomienda y delimita; **no solicita ni interpreta una aprobación de apply**, ni reutiliza autorización histórica para cambiar el encargo actual.

Fuentes de continuidad: [AF1](CHACTIVO_V2_ARCHITECTURE_FREEZE_AND_LOVABLE_READINESS_V2.md), [AF2 bloqueado histórico](CHACTIVO_V2_AF2_SUPABASE_PHYSICAL_CATALOG_REPORT.md), [packet R1](CHACTIVO_V2_AF2_R1_PACKET_REPORT.md), [cierre Step2](CH01_A5_2_WINDOW_A_FINAL_CLOSURE_REPORT.md), [estado B01 anterior](CH01_B01_RLS_HOTFIX_EXECUTION_BLOCKED.md) y `_post_close2.json`. El pedido R2 y el CSV del owner prevalecen sobre el estado anterior de falta de catálogo. No se reescriben los documentos históricos para ocultar ese avance.

Trabajo de esta fase: ingestión local del CSV, guardas/conteos/JSON, scan y canonicalización multiset/hash, comparación acotada CH-01, análisis de definiciones públicas/ACL/policies/FK/índices/triggers/Storage/publicación y callers locales relevantes; documentación pública PostgreSQL/Supabase como apoyo semántico. **Lecturas remotas del proyecto por el agente=0; SQL ejecutado por el agente=0; mutaciones remotas=0; DDL/DML=0; RPC de negocio=0; sesiones/cuentas=0; Storage upload/signed URL/download=0; imports OPIN=0; B01/B03 aplicados=0.** Sin cambios de V1/código/config/dependencias, build/deploy/commit/push/DNS o envío a Lovable. La ejecución owner del catálogo se distingue de estos contadores del agente.

Validación documental final: 22 secciones exigidas, 30 tablas, 88 policies con roles/USING/CHECK/transición y las 16 firmas públicas, hash bruto preservado y evidencia derivada determinista. **1.068 archivos preexistentes sin cambio de hash; único archivo nuevo de workspace: este informe.** Los cambios locales previos se preservan; esta comprobación no certifica producto ni permisos runtime.

Estados finales emitidos: **CHACTIVO_V2_AF2_SUPABASE_CATALOG_PASS; V2_PHYSICAL_BACKEND_TRUTH_CAPTURED; READY_FOR_V2_BACKEND_RECONCILIATION_PLAN_REVIEW.** AF2 cerrado para catálogo y reconciliación; implementación aún pendiente por los gates descritos.
