# Chactivo V2 — R2_2: packet para decisión de apply

Owner: Daniel. Fecha **23-10-2026, America/Santiago**. Proyecto exclusivo **uvggszuvxdrdbaaedqyr**. Estado: **PREPARADO; PRODUCCIÓN NOT_APPLIED**. Esta tarea no autoriza ejecutar ninguno de los dos archivos.

## Artefactos que se someterán a autorización

| Uso | Archivo | Bytes | SHA-256 completo |
| --- | --- | --- | --- |
| Apply | [R2_2_MEMBERSHIP_PRIVACY_EXECUTABLE.sql](R2_2_MEMBERSHIP_PRIVACY_EXECUTABLE.sql) | 37283 | `b9fac2e596aff2bbce09c3ea565089866960761e3437a6bce59d62aeb4f424bb` |
| Rollback, decisión separada | [R2_2_MEMBERSHIP_PRIVACY_EXECUTABLE_ROLLBACK.sql](R2_2_MEMBERSHIP_PRIVACY_EXECUTABLE_ROLLBACK.sql) | 37269 | `88767672f0a9073ae64907bc2fe99413ceb8f335e3be448b8a52dcee3dcf0427` |

Generados **2026-10-23T12:08:42.407864+00:00**. Los bytes quedaron congelados antes del ensayo. Cualquier cambio invalida esta identidad y exige nuevo hash, revisión y QA. Los borradores DRAFT_ONLY históricos permanecen intactos.

## Alcance exclusivo

Un reemplazo del helper `public.is_conversation_member(uuid)` exige membresía propia con `left_at IS NULL` y fija `search_path=public,pg_temp`. Conserva firma, retorno, SQL/STABLE/DEFINER, owner y ACL.

Se alteran sólo los USING de `conversations_member_read`, `conversation_members_member_read` y `private_message_receipts_member_select`, retirando las excepciones de creador, membresía propia y receipt propio que conservaban acceso sin membresía activa. Son **cuatro objetos**. Las definiciones de `private_messages_member_read` y `private_messages_own_update` se conservan; heredan la restricción activa del helper.

B01 de dos UUID, R2_1, public.users P0 y todo el catálogo ajeno capturado siguen dentro de las invariantes. No se incluyen DML, tablas nuevas, consentimiento, factory/reactivación, block global, frontend ni otro dominio. El efecto intencional es retirar las cuatro lecturas de L/X y conservarlas para A/B activos; no se crea un permiso de archivo para retirados.

## Evidencia para decidir

La [captura y binding](R2_2_EXECUTABLE_PRESTATE.json) es nueva: **2026-10-23T12:08:07.570982+00:00**, con recheck **2026-10-23T12:12:59.350371+00:00**; ambas coinciden en el hash servidor JSONB::text **8551ecfa1a87ca1ab72612c94b5d70bccf22793ca69f9efe3aca77b9b176954d**. La invariante R2_2 es **731dd62681d338ab63e7ed33f4bbbfa0a854556498438665b661c34a4326e0c2**. Los fingerprints locales de dominios se etiquetan con su serialización y no sustituyen esos hashes servidor.

La [QA local](R2_2_EXECUTABLE_LOCAL_QA_RESULTS.json) reúne 120 comparaciones de reproducción, 314 checks principales, 18 controles privilegiados separados y tres verificaciones de cleanup. Los [10 controles negativos](R2_2_EXECUTABLE_NEGATIVE_CONTROLS.json) pasaron, incluido drift de B01/R2_1/users y HASH_MISMATCH ante un cambio de bytes. Rollback restauró el catálogo local exacto, incluidos CRLF/prosrc, owner/ACL y OIDs de las policies.

Los bytes productivos exactos fueron probados contra local y abortaron por destino incorrecto. El éxito aislado corresponde a copias vinculadas explícitamente a destino/OIDs/hashes locales, regeneradas desde el mismo ejecutable; delta y lógica de asserts se conservan, y los patches completos están en evidencia. No se afirma un éxito de esos bytes productivos en otro destino.

## Condiciones de la futura ventana

1. Obtener autorización explícita de Daniel para **un único apply del hash indicado**; el rollback no se incluye. Coordinar ausencia de DDL concurrente relevante. Si el otro carril interviene en helpers/policies/tablas de membership, STOP por colisión.
2. Verificar nuevamente tamaño y SHA-256 antes de cualquier invocación. Confirmar por HTTPS autenticado id/ref y host del proyecto exacto. La guarda SQL de dirección/base/OID/versión complementa esa prueba; no la sustituye.
3. Usar libpq con hostname exacto, `sslmode=verify-full` y CA oficial explícita. Guardar `\conninfo` del cliente. `pg_stat_ssl` detrás del pooler describe el tramo interno y sólo es informativo. Sin credenciales en argv o logs.
4. Recapturar el mismo catálogo en REPEATABLE READ READ ONLY y cotejar preestado, cuatro objetos, B01, R2_1, users P0, hashes y concurrencia. Las constantes actuales incluyen PostgreSQL170006, base postgres/OID5, cluster main y OID18243; el JSON de binding contiene la dirección/puerto exactos. Si cambia cualquier binding o propiedad relevante, abortar y revisar una nueva versión; no editar ni retirar guards.
5. Ejecutar el archivo apply original mediante `psql -X -q -A -t -v ON_ERROR_STOP=1 -f R2_2_MEMBERSHIP_PRIVACY_EXECUTABLE.sql`, con conexión autenticada y TLS por entorno del proceso. Envío único, sin retry automático, transformaciones o wrappers que cambien el SQL. Conserva BEGIN, timeouts, advisory lock, lock de cuatro tablas, asserts pre/post y COMMIT.
6. Ante error/guarda antes del COMMIT, desconectar y conservar evidencia de aborto. Ante resultado incierto, STOP y recaptura antes de decidir otra acción; nunca repetir automáticamente. El lock advisory sólo coordina a quienes lo respetan; no garantiza exclusión universal.
7. Tras éxito, abrir conexión independiente para verificar persistencia, exactamente cuatro cambios esperados y cero delta ajeno; guardar logs íntegros/exit codes y recibo sin inventar timestamp de COMMIT. La QA productiva positiva y HTTP/Auth/JWT sigue pendiente antes de habilitar consumidores.

## Reversión y límite

El rollback exige el postestado previsto y las invariantes ajenas; rechaza drift. **Reabre deliberadamente la vulnerabilidad legacy**. Después de COMMIT necesita autorización explícita separada y preestado actual guardado. No es rollback de B01, Step2 o frontend ni recuperación de datos.

La decisión pendiente es exclusivamente sobre el apply identificado. Este packet emite **R2_2_EXECUTABLE_CANDIDATE_CERTIFIED** y **READY_FOR_EXPLICIT_R2_2_PRODUCTION_APPLY_AUTHORIZATION**, limitados a preparación/QA. No emite R2_2_APPLIED, R2_2_COMPLETE, R2_COMPLETE, PRIVATE_CHAT_READY o PRODUCTION_READY.
