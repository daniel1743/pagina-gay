# Chactivo V2 — R2_2: diseño de contención de membresías retiradas

Owner: Daniel. Encargo `CHACTIVO_V2_R2_2_MEMBERSHIP_LEFT_AT_PRIVACY_PREFLIGHT`. Fecha: 22-10-2026, America/Santiago. Proyecto: `uvggszuvxdrdbaaedqyr`. **Producción sólo lectura; propuesta DRAFT_ONLY.**

## 1. Problema y comportamiento propuesto

Hoy una membresía con `left_at` no nulo puede seguir autorizando lecturas por el helper legacy de un UUID. Corregir sólo ese helper deja tres excepciones: creador de conversación, dueño de su fila de membresía y dueño de un receipt. Las policies permisivas se combinan con OR; una rama propia basta para autorizar una fila aunque otra niegue membership activa.

El candidato exige membership propia activa para leer las cuatro superficies. A/B activos conservan conversación, roster, mensajes y receipts. L retirado pierde esas lecturas, incluso si creó el hilo, escribió un mensaje o es dueño de un receipt. X nunca miembro tampoco recibe acceso por ser creador sin membresía o dueño de un receipt. C activo en otro hilo conserva únicamente ese hilo. No se introduce permiso de archivo para retirados.

La captura fresca es del **2026-10-22T23:35:08.555193Z**; el recheck final del **23:45:54.215802Z** conserva exactamente el catálogo amplio. El hash servidor JSONB::text es `8551ecfa1a87ca1ab72612c94b5d70bccf22793ca69f9efe3aca77b9b176954d`.

## 2. Delta mínimo: cuatro objetos

| Objeto | Cambio |
| --- | --- |
| public.is_conversation_member(p_conversation_id uuid) | Añadir `cm.user_id = auth.uid() AND cm.left_at IS NULL` al EXISTS de la conversación solicitada; conservar firma, boolean, SQL/STABLE/DEFINER, owner y ACL; fijar search_path public,pg_temp |
| conversations_member_read | USING is_conversation_member(id); retirar OR created_by = auth.uid() |
| conversation_members_member_read | USING is_conversation_member(conversation_id); retirar OR user_id = auth.uid() |
| private_message_receipts_member_select | Conservar EXISTS sobre el mensaje y membership activa mediante B01; retirar OR del dueño del receipt |

Las tres policies mantienen nombre, OID, comando SELECT, roles authenticated y modo PERMISSIVE. Se usa ALTER POLICY, no recreación. Se conserva su WITH CHECK nulo.

**public.is_conversation_member(uuid,uuid) no se modifica.** Definición certificada SHA-256 `10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc`; prosrc `5fef916d3975694a092bfd2335833fb3164562213c31c7142e487d55d938e5f6`. Su definición, owner, ACL y configuración quedan dentro de las invariantes y fueron iguales en todas las comparaciones.

El helper de un UUID conserva su ACL PUBLIC/postgres/anon/authenticated/service_role, sin grants nuevos. Sólo consulta el propio UID. Con UID nulo o conversación nula/inexistente devuelve false; no se confunde esa respuesta con la denegación real 42501 de anon al ejecutar B01 de dos UUID.

## 3. Composición completa y UPDATE propio

Se inventariaron las **17 policies** de las cuatro tablas, con USING/WITH CHECK, roles, comando, permissive y grants efectivos. R2_2_POLICY_GRAPH.json conserva también dependencias registradas y consumidores textuales de funciones; estos últimos no se presentan como aristas pg_depend.

private_messages_member_read hereda membership activa del helper corregido sin cambiar su definición. La policy paralela private_messages_member_select ya exige B01 y deleted_at nulo; una rama legacy de lectura aún permite a activos ver mensajes soft-deleted: deuda separada, no corregida aquí.

private_messages_own_update conserva USING author_id = auth.uid() y WITH CHECK de autor más helper de un UUID. Convive con sender_update, que exige sender y B01 activo. Después del cambio, L no puede actualizar su mensaje por ninguna de esas ramas: UPDATE con filtro/RETURNING obtiene cero filas; el UPDATE ciego, sin WHERE ni RETURNING, recibe **42501** por WITH CHECK. A/C activos conservan su UPDATE propio; B no puede actualizar un mensaje de A.

Las policies DELETE propias permanecen como deuda de escritura; retirar lecturas no certifica un cierre universal de DML, consentimiento o reactivación. Las excepciones owner_update/self_update de conversaciones/membresías también se inventarían; sus grants cliente de UPDATE están ausentes en este corte. No se elimina una policy porque su existencia equivalga por sí sola a un permiso efectivo.

Un SELECT permitido no demuestra qué rama ejecutó el optimizador. La QA prueba directamente cada helper y compara conjuntos exactos visibles bajo la composición real.

## 4. Compatibilidad y límites de producto

En el workspace, supabasePrivateChatService.js filtra left_at nulo para roster y listado propio (líneas 90 y 507), y consulta mensajes/receipts mediante SELECT bajo RLS. El archive encontrado en PrivateChatWindow.jsx mantiene un conjunto local y callbacks de UI; no acredita autorización servidor para left_at no nulo. canReadArchive en V2 es un capability de diseño indisponible, no ese permiso.

No se identificó un flujo servidor aprobado que requiera conservar lecturas a retirados en los callers revisados. La equivalencia con todos los callers desplegados o externos no fue certificada. Cambia deliberadamente la antigua visibilidad del creador sin membership y de filas propias de retirados; esos consumidores deben manejar denegación o ausencia autorizada sin inventar archivo.

El factory puede reactivar left_at; aceptación, grants de DML de mensajes/requests, block, elegibilidad y permisos de archivo pertenecen a sus packets posteriores. Este candidato garantiza el comportamiento probado mientras la membresía permanece retirada, no impide toda futura reactivación por otras rutas. No necesita rediseñar consentimiento para cerrar estas cuatro lecturas.

No se cambian tablas, columnas, datos, índices, constraints, FK, triggers, grants de tabla, publicaciones, notificaciones, public.users, perfiles/presencia o contratos frontend. R2_1 y la contención P0 de users conservan su postestado.

## 5. Guardas, rollback y estado de los SQL

Los SQL entregados son nuevos, con baseline posterior a R2_1 y users P0. No reemplazan los drafts históricos R2_MEMBERSHIP_PRIVACY_*.sql.

Ambos incluyen BEGIN, timeouts, search_path local, **latch DRAFT_ONLY incondicional antes de mutar**, identidad SQL exacta, advisory lock y locks de las cuatro tablas. Requieren confirmación independiente del ref por HTTPS antes de cualquier ejecución futura. Un label, current_database o comentario no prueban host.

Apply exige hash completo de catálogo y objetos exactos. Antes/después, las invariantes excluyen sólo source/definition/proconfig del helper de un UUID y los tres USING; esos campos se comprueban mediante objetos completos contra sus estados esperados. B01, owner/ACL/firma, funciones ajenas, privilegios, roles, tablas, R2_1 y users P0 permanecen incluidos. Hash servidor de invariantes: `731dd62681d338ab63e7ed33f4bbbfa0a854556498438665b661c34a4326e0c2`.

El rollback exige exactamente el postestado y las invariantes ajenas; restaura la definición/prosrc CRLF capturados mediante hexadecimal UTF-8 y las tres expresiones originales. CREATE OR REPLACE conserva owner/ACL y ALTER POLICY conserva OIDs; se comprueban ambos. El ensayo restauró el catálogo local completo, no sólo una equivalencia por whitespace. **Reabriría la exposición y requiere autorización separada después de un futuro commit.**

El advisory lock sólo coordina participantes que lo respetan; los locks y la observación puntual no excluyen todo DDL concurrente. Antes de apply corresponde recapturar y revisar cualquier cambio legítimo de host/versión/catalogo; no relajar guardas para admitirlo.

## 6. Prueba aislada y siguiente gate

PostgreSQL local 17.11 frente a producción 17.6. Se reprodujeron 19 tablas del cierre FK, 18 funciones public/auth, 60 policies, triggers de aplicación relevantes, columnas/defaults/PK/FK/CHECK/índices/ACL/RLS y roles cliente. **120 comparaciones fuente→local PASS**, excluyendo OIDs propios de cada instancia y orden de ACL donde corresponde, sin normalizar SQL o prosrc.

Se probaron **314 comprobaciones**: 304 de la matriz antes/helper-only/después/rollback y 10 UPDATE ciegos adicionales. Los actores current_user authenticated/anon fueron NOSUPERUSER/NOBYPASSRLS, con auth.uid y RLS activo comprobados; el bootstrap sólo preparó. No son sesiones HTTP/Auth/JWT.

Los SQL de producción conservan el latch. Se ensayaron copias locales sin ese latch, vinculadas a destino, OIDs y hashes locales; el delta y la lógica de asserts permanecen iguales. La propuesta de producción exacta se probó localmente sólo hasta su rechazo DRAFT_ONLY. No se declara una ejecución exitosa de esos mismos bytes productivos.

Los controles negativos verificaron latch, destino incorrecto, drift de una policy ajena y rollback en estado original. Todas las transacciones de fixtures terminaron en ROLLBACK; las 19 tablas quedaron vacías y el cluster apagado. No se clonaron servicios externos, Auth HTTP/PostgREST o entrega Realtime; no se certifica la plataforma Supabase completa.

**R2_2_REVIEW_COMPLETE; R2_2_CONTAINMENT_CANDIDATE_READY; READY_FOR_EXPLICIT_R2_2_APPLY_AUTHORIZATION.** No hay apply productivo. La variante ejecutable futura requiere revisión/hash y autorización propios; este packet no habilita quitar el latch informalmente.
