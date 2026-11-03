# Chactivo V2 — R2_2 Executable Binding and Preflight

Owner: Daniel. Encargo **CHACTIVO_V2_R2_2_EXECUTABLE_CANDIDATE_BIND_AND_PREFLIGHT**. Fecha **23-10-2026, America/Santiago**. Proyecto **uvggszuvxdrdbaaedqyr**. Modo **PREPARE_EXACT_EXECUTABLE_CANDIDATE_NO_PRODUCTION_APPLY**.

## 1. Resultado

**R2_2_EXECUTABLE_CANDIDATE_CERTIFIED; READY_FOR_EXPLICIT_R2_2_PRODUCTION_APPLY_AUTHORIZATION.** Se regeneraron dos ejecutables vinculados a captura nueva, se congelaron sus bytes y se revalidaron mediante reproducción, matriz de actores, invariantes, controles negativos y rollback aislado. **Apply productivo=0; rollback productivo=0; R2_2 sigue NOT_APPLIED.** La autorización de esta tarea termina en preparación; Daniel decidirá el apply por separado mediante el [packet concreto](R2_2_EXECUTION_AUTHORIZATION_PACKET.md).

No se editaron los borradores históricos ni se retiró su latch. Los nuevos archivos son artefactos distintos, sin bloqueo incondicional DRAFT_ONLY, con destino/preestado/postestado e invariantes exactos. No se emiten R2_2_APPLIED, R2_2_COMPLETE, R2_COMPLETE, PRIVATE_CHAT_READY o PRODUCTION_READY.

## 2. Identidad y estado fresco

| Control | Evidencia |
| --- | --- |
| Proyecto | Dos GET HTTPS autenticados confirman id/ref y host db.uvggszuvxdrdbaaedqyr.supabase.co |
| Captura inicial PostgreSQL | **2026-10-23T12:08:07.570982+00:00** |
| Recheck independiente final | **2026-10-23T12:12:59.350371+00:00** |
| Contexto | REPEATABLE READ READ ONLY; current_user/session_user postgres; versión170006 |
| Hash amplio servidor JSONB::text | **8551ecfa1a87ca1ab72612c94b5d70bccf22793ca69f9efe3aca77b9b176954d**, idéntico inicial/suplemento/final |
| Invariante servidor R2_2 | **731dd62681d338ab63e7ed33f4bbbfa0a854556498438665b661c34a4326e0c2** |
| Cobertura | 19 tablas del cierre FK, 23 funciones y 60 policies; ambos helpers y las17 policies de las cuatro tablas raíz |
| Filas productivas leídas | **0**, sin contenido de auth.users, mensajes o notificaciones |

Se comparó la captura nueva completa contra la autoridad certificada y no se encontró drift en ese alcance. Los sondeos inicial/final no observaron locks escritores de las cuatro tablas o DDL activo; no garantizan exclusión universal ni ausencia de cambios posteriores.

TLS externo quedó probado por libpq `verify-full`, CA oficial explícita y `\conninfo`: TLSv1.3/TLS_AES_256_GCM_SHA384, hostname del session pooler verificado. CA PEM SHA-256 **700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7**. El ssl=false de pg_stat_ssl sólo informa del tramo pooler→PostgreSQL. No se cambió confianza global, red o enforcement. Se reutilizaron únicamente las fuentes autorizadas de autenticación en memoria/entorno del hijo; sin secretos en archivos nuevos, argv o logs, ni creación de roles/cuentas Auth productivas.

El [preestado entregado](R2_2_EXECUTABLE_PRESTATE.json) incluye catálogo, binding, suplemento y fingerprints separados de B01, R2_1 y users P0. Los fingerprints de JSON canónico local están etiquetados y no se intercambian con JSONB::text servidor.

## 3. Artefactos congelados y alcance

| Artefacto | Bytes | SHA-256 completo |
| --- | --- | --- |
| [R2_2_MEMBERSHIP_PRIVACY_EXECUTABLE.sql](R2_2_MEMBERSHIP_PRIVACY_EXECUTABLE.sql) | **37283** | `b9fac2e596aff2bbce09c3ea565089866960761e3437a6bce59d62aeb4f424bb` |
| [R2_2_MEMBERSHIP_PRIVACY_EXECUTABLE_ROLLBACK.sql](R2_2_MEMBERSHIP_PRIVACY_EXECUTABLE_ROLLBACK.sql) | **37269** | `88767672f0a9073ae64907bc2fe99413ceb8f335e3be448b8a52dcee3dcf0427` |

Generados **2026-10-23T12:08:42.407864+00:00**. Ambos conservaron hash desde generación hasta cierre. La sección de mutaciones de cada ejecutable es byte idéntica a la del borrador certificado correspondiente. El cambio de envoltura es deliberado: header nuevo, sin latch y binding a la captura actual; no autoriza ejecución productiva.

Apply cambia sólo **public.is_conversation_member(uuid)** y tres **USING**: conversations_member_read, conversation_members_member_read, private_message_receipts_member_select. Exige left_at NULL para la membresía propia y retira las tres excepciones legacy. El helper conserva firma/SQL/STABLE/DEFINER/owner/ACL; fija search_path public,pg_temp. Se preservan las definiciones private_messages_member_read y private_messages_own_update; su evaluación hereda la nueva condición activa.

B01 dos UUID conserva definición SHA-256 **10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc** y prosrc **5fef916d3975694a092bfd2335833fb3164562213c31c7142e487d55d938e5f6**. Se conservan R2_1 y users P0, ACL/estructura/tablas/policies ajenas, datos y otros dominios. La invariante excluye únicamente definition/source/proconfig del helper de un UUID y los tres USING; todos se comprueban por objeto exacto además del hash. Owner, ACL, flags y demás campos siguen protegidos. No se modifica ningún otro objeto para cerrar las lecturas de retirados.

## 4. Revalidación aislada del ejecutable

Cluster nuevo propio **127.0.0.1:55565**, base **r22_exec_isolated**, PostgreSQL17.11 frente a producción17.6. Sólo loopback; pg_hba acepta bootstrap local y rechaza el resto. Bootstrap superuser prepara; owner postgres reproducido NOSUPERUSER/BYPASSRLS; actores authenticated/anon sin elevación y con RLS activo.

| Prueba | Resultado actual |
| --- | --- |
| Reproducción de19 tablas/18 funciones public-auth/60 policies, ACL/roles/estructura/triggers | **120 comparaciones PASS** |
| Matriz antes + helper-only | **152 checks PASS**, fugas legacy reproducidas |
| Tras ejecutable con cuatro cambios | **76 PASS**, activos conservan cuatro lecturas; L/X no ven filas |
| Tras rollback ejecutable | **76 PASS**, restaura comportamiento previo y catálogo exacto |
| UPDATE sin WHERE/RETURNING | **10 PASS**, L pasa a42501 y X mantiene42501 |
| Controles privilegiados separados | **18 PASS**, contexto service_role, cuatro lecturas y ambos helpers con UID; tres cleanup PASS |
| Controles negativos | **10 PASS** |

Son **314 checks principales**, más controles privilegiados/cleanup y comparaciones de reproducción separados. Los conjuntos visibles se compararon por IDs exactos, con A/B activos, L retirado, X nunca miembro, C en otro hilo y anon. Se distingue error42501 de cero filas. El control privilegiado no sustituye permisos de miembros ni certifica journeys RPC de negocio.

Los bytes productivos exactos abortaron al ejecutarse contra local por destino incorrecto. El ensayo exitoso usa copias del **nuevo ejecutable**, regeneradas y vinculadas expresamente a destino, OIDs de metadata y hashes locales. La sección delta es idéntica; guardas y lógica no se debilitan. Se conservaron patches completos y reproducción exacta de cada ejecutable desde su binding productivo. No se afirma que los mismos bytes productivos hayan terminado con éxito en local o producción.

Los [negativos](R2_2_EXECUTABLE_NEGATIVE_CONTROLS.json) cubren destino, drift del helper, policy, B01, R2_1, users P0 e invariante ajena; cambio de bytes produce HASH_MISMATCH sin SQL; rollback fuera del postestado y rollback con drift ajeno abortan. Las capturas tras desconexión confirman catálogo intacto para cada rechazo.

El apply/rollback DDL local tuvo una ejecución exitosa cada uno. Las siete transacciones de fixtures terminaron en ROLLBACK; COMMIT de datos=0. El ensayo adicional de UPDATE deshizo también su delta dentro de la transacción. Las19 tablas quedaron vacías; catálogo final idéntico a baseline; servidor propio apagado, puerto cerrado y postmaster.pid ausente.

**Incidencia del comparador local:** la prueba adicional produjo todos los resultados correctos, pero mi comparador esperaba incorrectamente cero filas para X en el UPDATE ciego. Se preservó la excepción observada. La revisión offline de la misma salida contra las diez expectativas certificadas anteriores confirmó42501 antes/después para X. No se repitió SQL, cambiaron candidatos/guardas o ajustaron resultados servidor. La [QA entregada](R2_2_EXECUTABLE_LOCAL_QA_RESULTS.json) documenta causa, autoridad previa y comparación completa; no se oculta esa incidencia como una ejecución inicialmente sin errores del harness.

El rollback restauró definición/prosrc CRLF exactos, owner, ACL, search_path, modo y expresiones/OIDs de policies, con catálogo ajeno idéntico. **Restaura la exposición legacy** y no queda autorizado después de un commit productivo.

## 5. Límites, evidencia y preservación

SET ROLE/claims SQL no son transporte HTTP/Auth/JWT. No se reprodujo toda la plataforma, memberships/default privileges/publicaciones ajenas, delivery Realtime o cachés/móviles. La QA positiva productiva y HTTP/Auth/JWT de B01 sigue diferida antes de activar consumidores; producción mantiene su runtime PARTIAL. Consentimiento, reactivación por factory, DML alternativo, DELETE propio, block y demás gates permanecen pendientes. No se inicia R2_3/R2_4/R2_5/R3 ni se modifica frontend/IA/push.

Evidencia privada: **C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r2-2-executable-preflight-20261023/**. Contiene capturas/suplemento y recibos HTTPS/TLS, catálogo y fuentes exactas, hashes, bindings/patches, SQL/JSON y stdout/stderr/exit codes íntegros, controles negativos, reproducción, fixtures sintéticos, rollback, incidencia del comparador, apagado e inventarios. La captura final confirma producción intacta después del ensayo. Los scans se limitan a patrones conocidos y no garantizan ausencia matemática de cualquier secreto.

Se entregan exactamente **siete archivos nuevos**: este informe, preestado, QA, negativos, apply/rollback ejecutables y packet de autorización. Los **1973 archivos preexistentes inventariados** se cotejan en la evidencia de preservación; se conservan borradores, V1, V2/approved, contratos/capabilities y documentos anteriores. Las adiciones concurrentes ajenas se registran sin modificarlas. Sin reset/stash/limpieza, commit/push/deploy. No corresponde repetir build/test frontend al no cambiar su fuente.

Contadores productivos: **GET proyecto=2; capturas SQL de metadata=3** (inicial, suplemento y final); conninfo=1; filas negocio=0; DDL/DML/GRANT/REVOKE=0; fixtures/cuentas/sesiones Auth/RPC negocio=0; apply/rollback R2_2=0; cambios B01/R2_1/users P0/frontend=0. G-CATALOG conserva su corte AF2; la evidencia nueva es acotada al preflight.

**Cierre: ejecutables preparados y QA PASS; producción NOT_APPLIED.** La próxima decisión corresponde exclusivamente a Daniel sobre el apply del hash indicado, con nueva captura/guardas y recibo postcommit independiente. Rollback requiere decisión separada.
