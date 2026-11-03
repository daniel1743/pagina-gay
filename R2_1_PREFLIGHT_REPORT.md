# CHACTIVO V2 — R2_1 Notification Lockdown Preflight

Owner: Daniel. Encargo `CHACTIVO_V2_R2_1_NOTIFICATION_LOCKDOWN_PREFLIGHT`. Fase **R2_1**, lane BACKEND_SECURITY, modo **APPLY_PREFLIGHT_ONLY**. Fecha **22-10-2026, America/Santiago**. Proyecto exacto **uvggszuvxdrdbaaedqyr**.

## 1. Resultado y límite de autorización

**R2_1_PREFLIGHT_PASS; R2_1_EXECUTION_CANDIDATE_READY; READY_FOR_EXPLICIT_R2_1_APPLY_AUTHORIZATION.** Catálogo fresco confirmado, candidatos ejecutables preparados, compilados y ensayados mediante vinculación local explícita, 54 comprobaciones con gate PASS y rollback aislado verificado. **R2_1 no se aplicó en producción.** Su policy abierta y grants INSERT cliente siguen presentes en el recheck final.

Esta tarea autoriza preparación y QA local; su instrucción final exige **detenerse y pedir autorización explícita de Daniel antes del apply**. Generar los archivos, pasar tests o este PASS no constituyen esa autorización. No se emiten R2_1_APPLIED, R2_COMPLETE, PRIVATE_CHAT_READY, PUSH_READY, V2_BACKEND_CONTRACTS_READY o PRODUCTION_READY.

## 2. Preestado actual y destino

Captura inicial: **2026-10-22T20:21:56.800560Z**, 17:21:56.800560 Chile. GET autenticado del proyecto confirmó id/ref y host `db.uvggszuvxdrdbaaedqyr.supabase.co`. La consulta se hizo sólo por el endpoint oficial dedicado `POST /v1/projects/uvggszuvxdrdbaaedqyr/database/query/read-only`, HTTP 201, execution_role=session_user=supabase_read_only_user, transaction_read_only=on, read committed, un snapshot de statement. [Supabase: read-only query](https://supabase.com/docs/reference/api/v1-read-only-query).

Se reutilizó exclusivamente la autenticación existente de CLI en memoria con el lector puntual autorizado; no se exportaron tokens, enumeraron otras credenciales, abrieron .env o deshabilitaron TLS. No se usó link de CLI ni una ruta que cree roles.

| Propiedad fresca | Resultado |
| --- | --- |
| Tabla / owner / modo | public.notifications, OID **17529**, postgres, RLS=true, FORCE=false |
| Estructura | 13 columnas; sin grants explícitos por columna; PK y FK user_id → public.users(id), nullable, ON DELETE CASCADE |
| Policy objetivo | OID **17557**, “Anyone can create notifications”, INSERT PUBLIC PERMISSIVE WITH CHECK true |
| Otras policies | Siete, lectura/UPDATE/DELETE propios, preservadas |
| ACL cruda | postgres, anon, authenticated, service_role: arwdDxtm; grantor postgres; sin grant options |
| INSERT efectivo | anon=true; authenticated=true; service_role=true; postgres=true |
| PUBLIC | Sin grant INSERT de tabla ni columna; PUBLIC como grantee 0, no como rol consultable con has_table_privilege |
| Triggers | Dos internos de FK; sin trigger de aplicación adjunto a notifications |
| Realtime | Miembro de supabase_realtime, 13 columnas, sin row_filter; flags y owner capturados, sin prueba de delivery |

El catálogo amplio coincide exactamente con la revisión R2: 19 tablas de cierre, 272 columnas, 64 policies, 23 funciones y roles/ACL/publicación capturados. No se certifica drift global cero fuera de esa cobertura. Hash servidor **JSONB::text**: `6018a83ecfe4ed8dca7773d4f117233bae1aebfee52d8adf75204947d3f8a3d9`. Invariantes R2_1: `c10cdce080cb02f4b7c2228ca8efce533da6791f4754329bf83b6e6b69288125`. No son hashes de una reserialización JSON local.

**Recheck final independiente: 2026-10-22T20:36:07.052180Z**, 17:36:07.052180 Chile, mismo catálogo y hash; suplemento de destino/privilegios idéntico salvo timestamp. Los recibos y [preestado](R2_1_FRESH_PRESTATE.json) lo registran. No se leyeron filas productivas ni se intentó fabricar una notificación allí.

## 3. Candidatos concretos

| Archivo | SHA-256 exacto UTF-8 |
| --- | --- |
| [Execution candidate](R2_1_NOTIFICATION_LOCKDOWN_EXECUTION_CANDIDATE.sql) | `5dd4dafcb3962fd47a9e153aa3f2c8c0e965e8e21e0d70b6770617e5a0e3028d` |
| [Rollback candidate](R2_1_NOTIFICATION_LOCKDOWN_ROLLBACK_CANDIDATE.sql) | `7303474be1d8af1afd9df373f97974b36cb1e91dbddd8d5928499cc1bd534305` |

El draft histórico `R2_NOTIFICATION_LOCKDOWN_PROPOSAL.sql` conserva su hash **e4d33fd3a56ca98daba20f10b8767b57a6de2223f6c11272e8c6fd146e1248e7** y su latch. Se construyó una envoltura nueva de semántica revisada: no se borró informalmente DRAFT_ONLY para llamarla aprobada.

**Únicas mutaciones del candidato apply:** DROP de esa policy y tres REVOKE INSERT RESTRICT separados sobre public.notifications: PUBLIC, anon y authenticated. No hay otro target de mutación. PUBLIC no tenía ese grant; el REVOKE explícito lo deja ausente. No se retira INSERT a postgres/service_role ni se alteran otros privilegios. La consulta de invariantes incluye B01 y todo el catálogo ajeno capturado.

Ambos candidatos contienen BEGIN; timeouts 30s de statement, 3s de lock y 60s de idle; search_path local; identidad SQL exacta; advisory lock; lock de notifications; guardas de preestado y objeto; mutación delimitada; recaptura y asserts de postestado/invariantes; recibo precommit; COMMIT. No contienen un latch incondicional ni un flag para ignorar guards.

La identidad SQL exige current_user postgres y la combinación observada de base/OID, dirección/puerto servidor, versión, cluster_name y OID objetivo. **Además debe confirmarse por HTTPS el proyecto y fijar el endpoint a ese ref antes de ejecutar.** Una etiqueta o current_database no prueban el proyecto. Cambio legítimo de dirección, versión o catálogo hace abortar y obliga a revisar una nueva vinculación; nunca retirar la guarda para forzar el apply.

Apply exige el hash completo inicial y el objeto exacto. Las invariantes excluyen sólo la ACL de notifications, su policy INSERT objetivo y los flags INSERT de los dos roles cliente; esos campos se comprueban de forma completa y explícita por separado. Mantienen columnas/defaults/FK/índices/triggers, otras policies, roles/memberships/defaults, funciones y B01 dentro de la comparación. Las ACL se comparan como entradas exactas con grantor/opciones, ordenadas; los 26 permisos efectivos de columna de los dos roles se verifican explícitamente. Se comprueba ausencia de INSERT PUBLIC en tabla/columnas y la autoridad trusted restante.

El lock advisory sólo coordina participantes que lo respetan; el lock de tabla no certifica ausencia de todo DDL ajeno. La futura ejecución requiere ventana controlada, nueva confirmación/captura, envío único sin reintento automático, aborto ante cualquier error y recaptura independiente después del commit. Este encargo no ejecutó esa ventana.

## 4. Compilación y reproducción aislada

PostgreSQL **17.11** ya instalado, frente a producción **17.6 /170006**. Cluster exclusivo en temporal, **127.0.0.1:59884**, base r2_1_isolated. Sin servicio global, conexiones productivas o API Auth/PostgREST. pg_hba permite bootstrap local y rechaza otras conexiones; runtime usa SET ROLE con roles PostgreSQL reales. Bootstrap superuser sólo prepara; no es actor de runtime.

Se reprodujeron las 19 tablas de cierre con 272 columnas/defaults/NOT NULL/PK/FK/CHECK/índices, 18 funciones public/auth con definición UTF-8 exacta, 64 policies, triggers de aplicación relevantes, ACL y RLS/FORCE. **91 comparaciones fuente→local PASS**, incluidos tres productores, B01 y privileges/publicación de notifications. PostgreSQL creó funciones normalmente: no se deshabilitó check_function_bodies ni constraints para cargar fixtures.

No se replicó toda Supabase, el grafo completo de 25 membresías de plataforma, los default privileges globales o las otras tablas de publicación. Las cuentas anon/authenticated no tienen membresías de elevación en fuente ni reproducción. Se reprodujo la publicación de notifications con sus flags/owner/columnas. Los límites del entorno están en [resultados](R2_1_ISOLATED_TEST_RESULTS.json).

**Vinculación local, sin debilitar guardas:** se sustituyeron sólo tres constantes entre cada candidato productivo y su copia de QA: JSON de identidad de destino, hash completo de preestado y hash de invariantes sensible a OIDs locales. El resto de bytes, asserts y mutaciones coincide. Los dos SQL completos así vinculados compilaron, ejecutaron y confirmaron sus DDL locales; se capturó catálogo independiente después. El candidato productivo exacto, sin sustituciones, fue probado sólo contra local y **abortó por destino incorrecto**. No se afirma una ejecución exitosa de esos mismos bytes en producción.

## 5. Resultados de comportamiento

| Caso | Antes | Después de apply local | Después de rollback local |
| --- | --- | --- | --- |
| authenticated INSERT propio / ajeno / por columnas | ALLOWED | **DENIED, 42501** | ALLOWED |
| anon INSERT | ALLOWED | **DENIED, 42501** | ALLOWED |
| Probe servidor DEFINER desde authenticated | ALLOWED | ALLOWED, owner postgres NOSU/BYPASSRLS | ALLOWED |
| Productor real send_private_request + lectura por destinatario | Solicitud + una notificación | Solicitud + una notificación | Solicitud + una notificación |
| service_role INSERT, control privilegiado | ALLOWED | ALLOWED | ALLOWED |
| SELECT propios / exclusión de otro / anon sin filas | PASS | PASS | PASS |
| Marcar una/todas propias, UPDATE amplio propio preexistente | PASS | PASS, conservado | PASS |
| UPDATE/DELETE ajenos y cambiar recipient | Cero filas o 42501, según caso | Igual | Igual |
| DELETE propio | PASS | PASS | PASS |

**18 checks con gate por fase, 54 PASS.** Los actores cliente son NOSUPERUSER/NOBYPASSRLS y tienen auth.uid/claims comprobados; se registra current_user, session_user y RLS activo. SET ROLE no es una sesión HTTP/JWT. Los errores esperados se capturan como SQLSTATE real; cero filas se valida explícitamente. service_role no sirve como prueba de miembro.

Seis diagnósticos separados —dos por fase— muestran errores **42702** iguales de respond_private_request (`conversation_id` ambiguo) y send_private_message (`client_id` ambiguo). No se arreglaron ni cuentan como journeys PASS. Su autoridad INSERT servidor permanece por definición/ACL, y el productor real de solicitud sí completó la escritura aislada. [Compatibilidad y límites](R2_1_PRODUCER_COMPATIBILITY_REPORT.md).

**Tres controles negativos PASS:** candidato productivo en destino local incorrecto; candidato local con drift inyectado en una policy de lectura; rollback sobre estado ya restaurado. Todos abortaron antes de mutar el target, y las recapturas confirmaron invariantes. La policy alterada como fixture de drift local se restauró exactamente.

Los fixtures usaron dos UUID Auth/perfil nuevos, users legacy sólo locales para la FK, una conversación y notificaciones sintéticas. Cada fase terminó con **ROLLBACK de fixtures, cero COMMIT de datos**. Los COMMIT de candidatos son exclusivamente DDL del cluster local. Las **19 tablas locales terminaron en cero filas**. Se apagó únicamente el cluster propio; puerto rechazando conexiones y postmaster.pid ausente confirmados.

## 6. Rollback y pruebas futuras

El rollback deriva del preestado fresco: recrea exactamente la semántica de la policy y devuelve INSERT a anon/authenticated, grantor postgres sin grant option; no inventa un grant PUBLIC. Conserva el resto de la ACL. Exige el postestado esperado y las invariantes ajenas antes/después; rechaza drift futuro. Un REVOKE no elimina otros privilegios que no se hayan nombrado: [PostgreSQL, REVOKE](https://www.postgresql.org/docs/17/sql-revoke.html).

La policy recreada tiene **un OID nuevo**, por lo que cambia su posición en una lista ordenada por OID. El ensayo demostró igualdad exacta del catálogo salvo esa identidad/posición y restauración exacta de ACL/semántica. No se promete restaurar el OID original. El rollback **reabre la exposición**; valida reversibilidad, **no autoriza revertir después de un futuro commit productivo**. Antes de commit, un error exige abortar la transacción; después se necesita decisión explícita nueva y preestado guardado.

La matriz productiva futura queda preparada en resultados: INSERT propio/ajeno/anon/por columnas, productor legítimo, lectura propia/ajena y marcar una/todas. Todos los casos productivos están **NOT_EXECUTED**; requieren identidades/alcance autorizados y evidencia HTTP/Auth/JWT diferenciada. No se crearon cuentas, sesiones o fixtures productivos.

## 7. Deudas que permanecen y preservación

**P0 independiente: CHACTIVO_V2_R2_PUBLIC_USERS_LEGACY_CONTAINMENT.** Sigue pendiente contener email público y client INSERT de public.users, revisando dependencias legacy/FK y compatibilidad. R2_1 no necesita esperar una migración canónica para retirar INSERT cliente de notifications; su PASS tampoco contiene ese P0. El recipient legacy, message/body, read/is_read y UPDATE amplio siguen para R2_3. No se crea un espejo legacy ni se implementa ese packet aquí.

B01 de dos UUID permanece byte idéntico en las capturas: definición `10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc`, source `5fef916d3975694a092bfd2335833fb3164562213c31c7142e487d55d938e5f6`. Producción B01 mantiene su runtime PARTIAL y QA positiva/transporte diferidos. No se modifican overload un UUID, policies de membership, consentimiento/R4 o Step2/Window A. No se reabre G-CATALOG.

Se preservaron V1, frontend approved, contrato **2.0.0-design.2**, capabilities, drafts R2 y reportes históricos. El control final verificó **1.846 archivos preexistentes con hash y ubicación idénticos**, cero modificados/eliminados y exactamente las siete adiciones de esta tarea. `workspace-preservation-result.json` conserva el detalle y corte; no certifica inmovilidad posterior. No se corrió build/test frontend porque no cambia su fuente. No hubo reset, stash, borrado, commit o push.

Incidencias del harness: se corrigió el desempaquetado Python de una respuesta psql antes de generar candidatos. En la comparación final se contempló la nueva posición de la policy recreada al ordenar por su OID nuevo. No se cambiaron candidatos, funciones, policies o expectativas de seguridad para obtener PASS. Los estados crudos y logs de SQL permanecen íntegros.


### Hallazgo desplegado adicional: credenciales IA en código público

El scan final del entry público identificó **dos literales con formato de clave privada**, asociados estáticamente por sus usos a **OpenAI y DeepSeek**. No se verificó si son vigentes o auténticos, no se enviaron a proveedores ni se invocó un modelo. No se imprimen sus valores ni se incluyen en los entregables. La copia descargada se redactó de forma puntual; se preservan hash/tamaño originales recibidos, offsets y hash de la copia redactada. El archivo privado ahora contiene la copia redactada, no los bytes originales. `deployed-ai-credential-exposure.json` documenta las dos representaciones.

**CHACTIVO_V2_DEPLOYED_AI_CREDENTIAL_CONTAINMENT — P0 pendiente de verificación del owner.** Si corresponden a claves reales, requieren revocación/rotación pronta y eliminación del secreto del frontend, con uso de IA por adaptador servidor autorizado. No se rota ninguna clave ni cambia código desplegado en R2_1. Es una exposición independiente: no altera el preestado de notifications, no autoriza ampliar este packet y no queda resuelta por su PASS.

## 8. Entregables y siguiente decisión

Se entregan exactamente siete archivos nuevos de workspace: [preestado](R2_1_FRESH_PRESTATE.json), [compatibilidad](R2_1_PRODUCER_COMPATIBILITY_REPORT.md), apply/rollback enlazados arriba, [resultados aislados](R2_1_ISOLATED_TEST_RESULTS.json), [hashes](R2_1_CANDIDATE_HASHES.json) y este informe. El manifiesto de hashes no se hashea a sí mismo.

Evidencia privada: **C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r2-1-notification-preflight-20261022/**. Incluye capturas/recibos, SQL exactos, origen y bindings, catálogos antes/después, stdout/stderr/exit codes íntegros, pruebas/diagnósticos, fixtures sólo sintéticos, apagado, preservación y scan de patrones. El scan inicial detectó los dos candidatos de claves IA descritos arriba; se clasificaron y redactaron de la copia pública descargada. Los siete entregables no contienen esos valores. Un scan limpio posterior a redacción no acredita que el deployment esté saneado ni demuestra ausencia matemática de todo secreto.

Contadores: **GET proyecto=2; SELECT dedicado read-only=4; GET inventario Edge=1; GET de estáticos públicos=2; filas de negocio productivas=0; RPC negocio productivas=0; mutaciones remotas/DDL/DML/GRANT/REVOKE=0; fixtures/Auth/sesiones productivas=0; apply/rollback productivo R2_1=0; B01 reapply/rollback=0; cambios frontend/contratos/capabilities=0; R2_2–R2_5/R3/R4/push implementados=0; deploy/DNS/commit/push=0.** Local: cluster nuevo=1, ejecución apply/rollback de QA=1/1, transacciones de fixtures deshechas=3, checks con gate=54, diagnósticos separados=6, guardas negativas=3; servidor apagado.

**Decisión pendiente de Daniel:** autorizar o no exclusivamente el apply R2_1 del hash `5dd4dafcb3962fd47a9e153aa3f2c8c0e965e8e21e0d70b6770617e5a0e3028d`, con nueva comprobación de destino/preestado, todas las guardas y recaptura postcommit. El rollback tiene hash propio y no se autoriza por anticipado. El permiso actual termina aquí; no se ejecutará el apply sin esa instrucción explícita.

**Estados emitidos: R2_1_PREFLIGHT_PASS; R2_1_EXECUTION_CANDIDATE_READY; READY_FOR_EXPLICIT_R2_1_APPLY_AUTHORIZATION. Ninguna mutación productiva.**
