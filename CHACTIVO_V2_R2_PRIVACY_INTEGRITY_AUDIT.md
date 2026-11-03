# CHACTIVO V2 — R2 Shared Privacy and Integrity Audit

Owner: Daniel. Encargo `CHACTIVO_V2_R2_SHARED_PRIVACY_INTEGRITY_REVIEW`, fase **R2**, modo **READ_ONLY_SECURITY_REVIEW**. Fecha: **22-10-2026, America/Santiago**. Proyecto: **uvggszuvxdrdbaaedqyr**. Contrato vigente: **2.0.0-design.2**, preservado.

## 1. Resultado y límites

**R2_PRIVACY_INTEGRITY_REVIEW_COMPLETE; READY_FOR_R2_1_EXPLICIT_AUTHORIZATION_REVIEW.** Se obtuvo catálogo fresco, se confirmaron las dos prioridades P0 y se entregan los nueve artefactos pedidos. Los cuatro SQL son **DRAFT_ONLY**, con bloqueo incondicional de ejecución; no se ejecutaron ni compilaron. Este cierre corresponde a la revisión y preparación, no a la remediación.

**B01 de dos UUID permanece aplicado, intacto y certificado para lógica/RLS según su alcance anterior.** No se reabre ni se modifica. Producción mantiene QA positiva y transporte HTTP/Auth/JWT diferidos antes de habilitar consumidores; no se renombra su runtime PARTIAL como PASS por esta auditoría.

Los riesgos siguen presentes: INSERT cliente arbitrario de notificaciones; lectura por miembro retirado mediante overload y ramas OR; recipient legacy; DML de consentimiento/autoría; email legacy público; preferencias y block incompletos; presencia y pareja privada expuestas por composición permisiva. No se habilitan privados, discovery, foto/reveal, push u otra capacidad por encontrar su sustrato físico.

**Mutaciones remotas=0; filas de negocio leídas=0; fixtures=0; pruebas runtime R2=0.** No se implementaron R3–R7, no se tocó frontend o contrato y no se hizo commit/push/deploy. G-CATALOG conserva su cierre AF2; esta captura agrega evidencia acotada actual sin certificar drift global cero. No se emiten R2_COMPLETE, V2_BACKEND_CONTRACTS_READY, PRIVATE_CHAT_READY, PUSH_READY o PRODUCTION_READY.

## 2. Captura actual y procedencia

Se confirmó por GET HTTPS el proyecto exacto: id/ref `uvggszuvxdrdbaaedqyr`, host `db.uvggszuvxdrdbaaedqyr.supabase.co`. Se reutilizó la autenticación existente de Supabase CLI sólo en memoria, mediante el lector puntual previamente autorizado, sin enumerar otras credenciales ni exportar valores. TLS validado y redirects rechazados. No se usó la conexión linked de CLI ni una ruta que cree roles.

El catálogo se obtuvo mediante **POST /v1/projects/uvggszuvxdrdbaaedqyr/database/query/read-only**, HTTP **201**. Es el endpoint dedicado de consultas de lectura. [Supabase, read-only query](https://supabase.com/docs/reference/api/v1-read-only-query).

| Control | Observación |
| --- | --- |
| Reloj PostgreSQL | **2026-10-22T19:54:33.585004Z**, 16:54:33.585004 Chile |
| Database / versión | postgres / 170006 |
| current_user / session_user | supabase_read_only_user / supabase_read_only_user |
| Transacción | read_only=on; read committed; un único SELECT reúne el catálogo en un snapshot de statement |
| Tablas solicitadas | 17 nombres, **16 existentes**; notification_preferences ausente |
| Cierre FK | **19 tablas**, 272 columnas |
| Inventario | **23 funciones**, incluidas las 16 public; **64 policies** del cierre; **265 triggers**, incluidos internos de FK y public fuera de las raíces |
| Roles / memberships | 31 / 25; anon/authenticated sin superuser ni BYPASSRLS |
| Privilegios efectivos | 57 entradas de relación y 816 de columna |
| Realtime | Siete miembros de publicación **dentro de este alcance**; no es un nuevo total global |
| Filas / producto | Ninguna fila de usuario, mensaje, notificación o Storage; ninguna RPC de negocio |

Una segunda consulta, también por el endpoint dedicado read-only, calculó hashes de invariantes para los borradores. Su recibo local es de **20:02:30–20:02:31 UTC**, HTTP 201. El hash completo volvió a coincidir con el primer snapshot: no se introdujo otra baseline silenciosamente. No se afirma REPEATABLE READ entre solicitudes ni invariancia después de ese corte.

La identidad remota se basa en HTTPS del recurso y endpoint de ese ref. `current_database()=postgres`, un comentario de proyecto o una variable esperada no prueban host. Antes de cualquier apply deberá confirmarse nuevamente el destino.

| Evidencia / representación | SHA-256 |
| --- | --- |
| SELECT inicial exacto, 11.568 bytes | `881ee976554f69a45c5fb67a171b4f9f996f896dae0fa6a9a07e7932e2904f81` |
| Respuesta API cruda, 381.509 bytes | `c08cd8670c2f86f87fe2dcfa0e68c26cec8ff7a9c6e183bb9365c94333c81861` |
| Archivo JSON derivado local | `f63e6f1322e149b042b48763ae28b39d385d55295c5f205d3f583e22cfcffde6` |
| Catálogo JSONB::text, hash calculado en PostgreSQL | `6018a83ecfe4ed8dca7773d4f117233bae1aebfee52d8adf75204947d3f8a3d9` |
| Invariantes R2_1, JSONB::text servidor | `c10cdce080cb02f4b7c2228ca8efce533da6791f4754329bf83b6e6b69288125` |
| Invariantes R2_2, JSONB::text servidor | `16611248580fe6f70c50fdb13cdd0aee0e05d32cbf87b2ee58ceced15bd849ad` |

Estos hashes no son intercambiables: el archivo JSON local tiene otra serialización que JSONB::text. Los guards usan los valores calculados por PostgreSQL; no un hash aproximado de JSON reserializado por Python.

## 3. Hallazgos y severidad

[R2_FINDINGS_MATRIX.json](R2_FINDINGS_MATRIX.json) contiene **20 hallazgos: nueve CRITICAL, nueve HIGH y dos MEDIUM**, con prioridad, evidencia física, riesgo, packet y pruebas futuras. Son agrupaciones de problemas, no 20 objetos mutuamente excluyentes ni 20 exploits ejecutados. CRITICAL corresponde a escritura cruzada, suplantación, acceso privado o bypass de block/consentimiento; HIGH a acceso no autorizado del dominio; MEDIUM a desajuste de integridad acotado.

| Prioridad / IDs | Hecho confirmado | Packet |
| --- | --- | --- |
| P0 N01 | INSERT anon/authenticated + policy PUBLIC CHECK true en notifications | R2_1 |
| P0 M01/M02 | Overload ignora left_at; tres ramas SELECT conservan acceso aun corrigiéndolo | R2_2 |
| P0 P01 | public.users permite leer email y crear fila legacy por clientes | R2_5, contención compatible prioritaria |
| P1 N02–N04 | FK recipient legacy, UPDATE amplio, pares message/body y read/is_read sin sincronización | R2_3 |
| P1 C01–C05 | Factory sin aceptación, reactivación, request/message DML, preferencia off sin enforcement, integridad pendiente | R2_4 + composición R4 |
| P1 C06 | rejected/declined y 300/500 incompatibles | R4, sólo registrados |
| P1 P02–P06/BLOCK01 | Perfil/estado servidor, presencia, partner, block y notas de moderación insuficientemente protegidos | R2_5/R3/R5 según dominio |
| P1 G01 | Grants/defaults amplios y operaciones fuera de RLS | Packet de privilegios dentro de R2_4/R2_5 |

Ninguna fila de notificación o email se consultó para demostrar los riesgos estructurales.

## 4. R2_1: notificaciones, contención mínima

`notifications` tiene 13 columnas, owner postgres, RLS=true y FORCE=false. anon y authenticated tienen INSERT efectivo de tabla y de todas sus columnas. No hay ACL explícita por columna. La policy **“Anyone can create notifications”**, OID 17557, es INSERT, PUBLIC, PERMISSIVE, **WITH CHECK true**. Los valores caller-supplied de user_id, título/message, actor y recurso no se vinculan a un evento servidor. Las FK/CHECK pueden rechazar ciertos valores, pero no autorizan el evento. `public.users` también permite INSERT cliente, por lo que su FK no es una barrera confiable de identidad.

Las otras siete policies son de lectura/actualización propias y delete propio; varias duplican condiciones. UPDATE sólo protege propiedad de fila, no sus campos servidor. R2_1 conserva esa deuda para R2_3, evitando mezclar una restricción de marcado con la contención P0.

**Propuesta mínima:** DROP exclusivamente esa policy INSERT y REVOKE exclusivamente INSERT sobre notifications de PUBLIC/anon/authenticated, RESTRICT. PUBLIC actualmente no tiene grant de tabla; no se añade ninguno al restaurar. Permanecen SELECT/UPDATE/DELETE y demás privilegios preexistentes, owner, RLS, esquema, FK, publicación y productores. service_role conserva INSERT; postgres owner y los productores DEFINER conservan sus permisos.

**Productores legítimos capturados:** send_private_request, respond_private_request y send_private_message, bajo postgres SECURITY DEFINER. Es un inventario de cuerpos, no una certificación funcional: la FK legacy y las fallas R4 pueden impedir sus operaciones. No se ejecutó ninguno.

**Compatibilidad local observada:** `src/services/systemNotificationsService.js` lee por user_id, mapea message/is_read, marca una con id+user_id y todas con user_id validado contra auth.getUser(). `userNotificationDispatchService.js` omite su despacho Firebase cuando opera Supabase y declara producción de notificaciones servidor. En estos callers revisados no se encontró INSERT Supabase directo. createSystemNotification y broadcast llaman a **create_system_notification** y **admin_broadcast_system_notification**, ausentes de las 16 funciones public actuales: incompatibilidad previa que este REVOKE no crea ni arregla. No se certifica que los callers desplegados sean idénticos al workspace.

**Rollback R2_1:** recrear exactamente la policy semántica fresca y devolver únicamente INSERT a anon/authenticated con grantor postgres, sin grant option. Los demás permisos se guardan íntegros. La policy recreada recibirá otro OID; no se promete restaurar su identidad interna. El rollback vuelve a abrir la exposición original y requiere autorización separada después de commit.

## 5. R2_2: membership, left_at y ramas OR

La firma legacy `public.is_conversation_member(p_conversation_id uuid)`, OID 18243, es SQL/STABLE/DEFINER, owner postgres, search_path public y EXECUTE para PUBLIC/postgres/anon/authenticated/service_role. Su definición exacta SHA-256 es **1b0f6afb7d8e078d870e8a6249469807cf9eb566268ebcc54952d0e05ae394da**. Consulta la existencia de una membresía propia, **sin left_at**. C ajeno sin fila obtiene false; L retirado con fila puede obtener true. La matriz aislada anterior lo demostró; esta fase recaptura su definición y no repite aquel runtime.

Sus cuatro consumidores registrados son conversations_member_read, conversation_members_member_read, private_messages_member_read y el CHECK de private_messages_own_update. No se encontró llamada textual a esa firma de un argumento en los cuerpos public capturados; send/receipts llaman a dos UUID. pg_depend y búsqueda de texto no prueban ausencia de SQL dinámico o callers externos.

**El arreglo de una función no basta.** conversations_member_read conserva OR created_by=auth.uid(); conversation_members_member_read conserva OR user_id=auth.uid(); private_message_receipts_member_select conserva OR user_id=auth.uid() además de la comprobación de miembro mediante mensaje. La combinación permisiva permite que otra rama autorice la fila. Esta es la semántica de RLS de PostgreSQL, no una observación de qué rama ejecuta el optimizador. [PostgreSQL 17, row security](https://www.postgresql.org/docs/17/ddl-rowsecurity.html).

**Delta propuesto, exactamente cuatro objetos:**

1. Reemplazar sólo la función de **un UUID** por membership propia con left_at IS NULL; mantener firma, SQL/STABLE/DEFINER, owner y ACL; fijar search_path public,pg_temp. No agregar reglas de producto nuevas.
2. ALTER únicamente USING de conversations_member_read para exigir helper activo, sin excepción de creador.
3. ALTER únicamente USING de conversation_members_member_read para exigir helper activo, sin excepción de fila propia.
4. ALTER únicamente USING de private_message_receipts_member_select para exigir membership activa a través del mensaje, sin excepción de receipt propio.

private_messages_member_read y private_messages_own_update reciben el comportamiento activo a través de su helper existente, sin editar sus policies. Es un efecto previsto, no un cambio silencioso de sus definiciones. La ACL pública del overload se conserva: sólo responde sobre el propio UID; quitarla o exigir elegibilidad Auth es un alcance adicional.

**Radio de impacto:** desaparece la lectura activa del creador sin membresía y de las filas/receipts propios de retirados. Los callers de listas/hilos de V1 pueden mostrar denegación o ausencia de filas donde antes veían archivo. No se fabrica un permiso de archivo para mantener esa lectura. Si se requiere archivo de retirados, definir un contrato separado antes de activar; no recuperar el bypass legacy.

Este packet no implementa block, aceptación, elegibilidad ni eliminación lógica. La policy legacy private_messages_member_read sigue sin filtro deleted_at; el factory todavía puede reactivar left_at. Esas deudas requieren R2_4/R4. R2_2 por sí solo no significa privacidad completa o chat listo.

**Rollback:** definición/prosrc CRLF originales de un UUID incluidos en hexadecimal; owner/ACL conservados mediante reemplazo guardado; las tres expresiones USING vuelven a las cadenas frescas. Los guards verifican objeto completo y catálogo no afectado. CREATE OR REPLACE preserva owner/permisos, que además se comprueban explícitamente en el estado capturado. [PostgreSQL 17, CREATE FUNCTION](https://www.postgresql.org/docs/17/sql-createfunction.html).

## 6. B01 dos UUID preservado

El snapshot confirma definición **10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc**, prosrc **5fef916d3975694a092bfd2335833fb3164562213c31c7142e487d55d938e5f6**, SECURITY DEFINER, owner postgres, search_path public,pg_temp. ACL postgres/authenticated/service_role, anon EXECUTE=false. postgres no es superuser y sí BYPASSRLS; tablas relevantes RLS=true, FORCE=false.

Los SQL R2 no contienen mutación de esa firma. La definición, source, atributos, ACL y dependencias de B01 permanecen dentro de los hashes de invariantes, sin exclusión. También se preservan sus artefactos congelados y reportes históricos. No se repite Step2/Window A ni rollback B01.

## 7. R2_3, R2_4 y R2_5 delimitados

[R2_IDENTITY_RECONCILIATION_PLAN.md](R2_IDENTITY_RECONCILIATION_PLAN.md) define recipient canónico auth.users.id, reconciliación autorizada por procedencia, cuarentena de ambiguos/NULL, validación y reversión que preserve writes nuevos. No hay conteos actuales de filas ni backfill diseñado sobre datos inventados. notification_preferences no existe; los campos email/push están en profile_private_settings. No se propone espejo de users.

[R2_PRIVATE_DML_AND_CONSENT_MATRIX.md](R2_PRIVATE_DML_AND_CONSENT_MATRIX.md) distingue grants de policies, factory/reactivación, DML de requests/mensajes, actor, block y receipts. authenticated **no tiene** INSERT/UPDATE/DELETE en conversations/conversation_members/private_message_receipts; **sí los conserva** en private_requests/private_messages. La ausencia de grant protege la ruta directa normal en las tres primeras, pero no impide que una RPC DEFINER cree membresías sin aceptación. El factory comprueba block y omite request/accepted/preferencia; respond lo llama antes de marcar accepted. Se necesita una composición atómica, no un guard aislado que rompa ese orden.

[R2_PROFILE_PRESENCE_BLOCK_MATRIX.md](R2_PROFILE_PRESENCE_BLOCK_MATRIX.md) documenta email legacy, profiles activos públicos, campos de sistema parcialmente protegidos, notas de reportes, preferencias, presencia/Realtime y fotos. La fila propia no es una allowlist de columnas. Una revocación por columna tampoco elimina un grant de tabla que siga concediendo la misma operación. [Supabase, column privileges](https://supabase.com/docs/guides/database/postgres/column-level-security).

Presencia tiene una policy de online/TTL/preferencia y otra SELECT authenticated con UID no NULL: la segunda permite saltar la primera. La preferencia ajena, oculta por RLS propia, puede convertirse en true mediante COALESCE. Se publican 13 columnas, incluido in_private_with; delivery no se probó. El cliente puede escribir su propia presencia, no otro user_id mediante esas policies; tampoco hay lease servidor certificado.

blocks permite al blocker gestionar su par, pero no existe enforcement universal. Factory/send request/send message comprueban block bilateral; SELECT de perfiles/privados/presencia y writers alternativos no lo hacen. No se certifica protección de fotos: se revisaron metadatos y una policy Storage, sin leer objetos o bytes. R5 conserva pipeline/reveal/bytes/revocación por versión pendientes.

Los grants/defaults amplios y TRUNCATE/REFERENCES fuera de RLS requieren su packet de mínimos permisos. No se atribuye un endpoint TRUNCATE a PostgREST ni se revocan privilegios de plataforma indiscriminadamente.

## 8. SQL entregado, guardas y estado real de verificación

| Borrador | SHA-256 |
| --- | --- |
| [R2_NOTIFICATION_LOCKDOWN_PROPOSAL.sql](R2_NOTIFICATION_LOCKDOWN_PROPOSAL.sql) | `e4d33fd3a56ca98daba20f10b8767b57a6de2223f6c11272e8c6fd146e1248e7` |
| [R2_NOTIFICATION_LOCKDOWN_ROLLBACK.sql](R2_NOTIFICATION_LOCKDOWN_ROLLBACK.sql) | `fd212e2042a6607cb63b35a8ebd308a135c1fcc880d3ce58a5bcf1952e33d7be` |
| [R2_MEMBERSHIP_PRIVACY_PROPOSAL.sql](R2_MEMBERSHIP_PRIVACY_PROPOSAL.sql) | `3d925ec767e1954d936a6e502c3a523be0c658b7b7212837011730ede8dd7644` |
| [R2_MEMBERSHIP_PRIVACY_ROLLBACK.sql](R2_MEMBERSHIP_PRIVACY_ROLLBACK.sql) | `de1302221cd19709523c8f03968fd7865fc4fbe4a5a9a7958960b5a8de45b28c` |

Los cuatro archivos contienen un **RAISE EXCEPTION DRAFT_ONLY incondicional anterior a toda mutación**, BEGIN/timeouts, contexto exigido postgres/database/version, advisory lock y locks acotados de tablas, preestado exacto, cambios delimitados, postestado e invariantes, y COMMIT inaccesible mientras esté presente el bloqueo. No ejecutar estos borradores ni retirar el bloqueo informalmente. La variante futura debe revisarse, ensayarse y tener hash/autorización propios. El permiso actual no autoriza ni un ensayo local de esos SQL de mutación.

Cada propuesta exige el hash completo fresco anterior a su delta. Los rollbacks exigen el postestado exacto de su objeto y el hash de invariantes; rechazan cambios concurrentes ajenos. Las invariantes R2_1 excluyen sólo ACL de notifications, su policy INSERT objetivo y el flag INSERT efectivo de sus dos roles cliente; esos campos se comprueban explícitamente contra el estado esperado. R2_2 excluye sólo source/definition/proconfig del overload de un UUID y los tres USING previstos, igualmente comprobados por objeto completo. El resto de columnas, funciones, políticas, ACL, grants efectivos, roles/defaults/publicación y metadatos capturados permanece dentro de la comparación.

Los drafts comparten **la baseline de esta captura**: ejecutar R2_1 cambiaría el preestado requerido por el borrador R2_2. Antes de autorizar R2_2 o un rollback posterior a otros cambios, recapturar y revisar sus invariantes; no relajar un guard para admitir drift. Son packets independientes para revisión, no scripts que se puedan concatenar sin rebase.

**Validación realizada:** 40 comprobaciones locales estáticas de origen y roundtrip de definiciones exactas, targets, diferencias de expresiones/ACL propuestas, hashes, estructura léxica y ausencia de targets de mutación ajenos. Los controles negativos de la comparación detectan cambios modelados en source B01 y en una policy de perfiles ajena. Los hashes de invariantes se calcularon mediante SELECT real read-only del snapshot sin modificar objetos. **No se compiló PL/pgSQL, no se ejecutaron CREATE/ALTER/DROP/GRANT/REVOKE y no se ensayó rollback.** Una diferencia del deparser, sintaxis o permisos en una ventana futura exige aborto; no se declara probado ese futuro apply.

Un advisory lock sólo coordina a quienes lo respetan. La futura ventana debe excluir DDL concurrente relevante y usar recibo postcommit independiente. Un fallo antes de commit requiere abortar la transacción; una reversión después requiere decisión explícita y guarda de postestado. Ambos rollbacks restaurarían deuda anterior, no datos ni Step2/frontend.

## 9. Pruebas futuras y compatibilidad que falta

| Packet | Pruebas exigidas antes de certificarlo |
| --- | --- |
| R2_1 | INSERT own/otro/anon y por columnas denegado; productor servidor legítimo todavía autorizado; leer y marcar una/todas propias; otro usuario denegado; cero notificación si falla operación fuente; invariancia de todas las otras ACL/funciones |
| R2_2 | A/B activos, C ajeno, L retirado, creador sin membresía, target/contexto NULL y anon; cuatro SELECT positivos/negativos, receipt propio de L; sin recursión; B01 y catálogo ajeno intactos; callers V1 y tratamiento de archivo explícitos |
| R2_3 | Recipient Auth sin public.users; ningún mapping ambiguo; message/is_read y NULL; no actor/key/content editable; reconciliación y rollback sin perder writes |
| R2_4 | Direct DML y RPC alternativos, accepted falso/keys/author, ambas direcciones de block, preferencia off, reactivación, carreras accept/cancel y retries/payload; consentimiento real obligatorio |
| R2_5 | Perfil oculto/discovery/online off, email/notas privadas, otras sesiones, anon/Auth anonymous/bootstrap, presencia propia falsa/ajena, stream/revocación/cleanup; datos protegidos fuera del DTO |

Todas están **NOT_EXECUTED en R2**. Usar entorno y actores autorizados, sin fixtures productivos inventados ni reutilizar datos reales como identidad de prueba. Los ensayos SQL aislados y HTTP/Auth/JWT son evidencias distintas. Un test service_role no acredita permisos de miembro. Error no es empty ni false; UPDATE sin error no es confirmación de filas. La evidencia productiva positiva de B01 continúa diferida hasta antes de activar los flujos afectados.

## 10. Evidencia, preservación y siguiente gate

Directorio privado: **C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r2-privacy-review-20261022/**. Conserva SQL SELECT, respuestas/recibos sin credenciales, catálogo/header, hashes, manifest de drafts, targets propuestos, revisión local, scan de patrones e inventarios de workspace. Las definiciones completas y el catálogo permanecen allí; los entregables del workspace contienen los packets acotados y análisis solicitado.

Se escriben exactamente los **nueve entregables nuevos** enumerados en el encargo. Los **1.794 archivos preexistentes inventariados conservaron su hash y ubicación** en los controles de preservación. Se observó además la llegada de archivos ajenos bajo R2_EVIDENCE y de otros artefactos R2; se registraron y preservaron sin incorporarlos como evidencia producida por esta tarea. No se editaron V1, v2-integration, approved, contratos/capabilities, B01 o reportes históricos. El detalle y el corte de paths/hashes quedan en workspace-preservation-result.json; no se afirma inmovilidad posterior de ese trabajo concurrente ni se lo revierte. El scan de patrones incluye los nueve entregables y evidencia privada y encontró cero candidatos de los patrones conocidos, sin garantizar ausencia matemática de cualquier secreto. No se repiten build/tests de frontend por cambios exclusivamente documentales y SQL no ejecutado.

Contadores de la fase: **GET metadata proyecto=1; SELECT remoto dedicado read-only=2; filas negocio=0; RPC negocio=0; runtime R2=0; fixtures=0; DDL/DML/GRANT/REVOKE local o remoto ejecutados=0; B01 apply/rollback=0; Auth/Storage/Realtime mutados=0; frontend/capabilities modificados por esta tarea=0; import/deploy/DNS/commit/push/envío Lovable=0.** Las consultas incluyen lectura de metadatos de ACL/policies, no concesión o revocación de permisos.

**Siguiente alcance a revisar: exclusivamente R2_1**, policy INSERT y privilegio INSERT de notifications con los límites de sección 4. Antes de apply: confirmar destino/estado fresco, identificar consumidores desplegados, cerrar plan de ensayo/productores y revisar una variante ejecutable sin latch, con hash y autorización explícita de Daniel. Esta revisión no da por resueltos esos requisitos ni solicita una aprobación genérica de R2_2–R2_5. La contención urgente de public.users se recomienda preparar como packet compatible separado; no se oculta detrás de un futuro PASS R2_1.

**Estados finales: R2_PRIVACY_INTEGRITY_REVIEW_COMPLETE; READY_FOR_R2_1_EXPLICIT_AUTHORIZATION_REVIEW. Ninguna migración aplicada.**
