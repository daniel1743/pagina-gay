# Chactivo V2 — R2_3: packet para decisión de apply

Owner: Daniel. Fecha **23-10-2026, America/Santiago**. Proyecto exclusivo **uvggszuvxdrdbaaedqyr**. Estado: **PREPARADO; PRODUCCIÓN NOT_APPLIED**. Esta tarea no autoriza ejecutar ninguno de los dos archivos.

`production: { mutation_authorized: false, apply_authorized: false, rollback_authorized: false }`

## Artefactos que se someterán a autorización

| Uso | Archivo | Bytes | SHA-256 completo |
| --- | --- | --- | --- |
| Apply | [R2_3_NOTIFICATION_CONTAINMENT_EXECUTABLE.sql](R2_3_NOTIFICATION_CONTAINMENT_EXECUTABLE.sql) | 63570 | `adf35ff5144b2fc9457506cff29b2a76ad9fd57b2c851e7dec7a85d91bf61286` |
| Rollback, decisión separada | [R2_3_NOTIFICATION_CONTAINMENT_EXECUTABLE_ROLLBACK.sql](R2_3_NOTIFICATION_CONTAINMENT_EXECUTABLE_ROLLBACK.sql) | 53362 | `abf11b83b3f8a45408000c1765b5090d721a797d0fa59cfea7d66233ad2d950d` |

Generados **2026-10-23T13:09:13Z** sobre la captura de preestado **2026-10-23T13:02:08Z**. Los bytes quedaron congelados antes del ensayo local. Cualquier cambio invalida esta identidad y exige nuevo hash, revisión y QA. Los archivos se copiaron a esta carpeta y se re-verificaron: tamaño y SHA-256 coinciden byte a byte con los certificados.

## Alcance exclusivo

Cuatro sentencias sobre `public.notifications`:

1. Reapuntar `notifications_user_id_fkey` de `public.users(id)` a `public.profiles(id)` conservando `ON DELETE CASCADE`.
2. `REVOKE UPDATE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN` de `anon` y `authenticated`.
3. `GRANT UPDATE (is_read)` a `authenticated`.

No hay DML, tablas nuevas, migraciones de datos ni funciones nuevas. El efecto intencional es que el destinatario sólo pueda marcar leído: no puede reescribir `message`, `type`, `actor_id`, `user_id`, ni las columnas legacy `read`, `body`, `notification_type`; y que la cascada de borrado de una cuenta alcance por fin sus notificaciones.

## Evidencia para decidir

El [preestado](R2_3_EXECUTABLE_PRESTATE.json) es una captura fresca `REPEATABLE READ READ ONLY` cuyo hash de catálogo completo **`ac2473823d1002a6e886640af9a14ea9ce4567b62790fb7a2397ccea245f762f`** es idéntico al postestado certificado de R2_2 (`after_catalog_server_JSONB_text_sha256`). Es decir: entre el cierre de R2_2 y esta captura no hubo DDL. La invariante de catálogo ajeno es **`469ac3ad47e093394eaa2105e1cb2bed4d6552ba8ee15af7fa03c239a3d07faa`**; cubre R2_1, R2_2, B01, el puente de identidad y los tres productores por hash de definición.

La [QA local](R2_3_EXECUTABLE_LOCAL_QA_RESULTS.json) se ejecutó en un clúster descartable en loopback, reproduciendo el catálogo, los roles, los grants, las políticas y las funciones de producción. Cubre apply, rollback, 28 sondas de actor BEFORE y 28 AFTER (27 expectativas, 21 comprobaciones de contrato) y la equivalencia semántica del rollback con 0 diferencias tras normalizar OIDs. Los [9 controles negativos](R2_3_EXECUTABLE_NEGATIVE_CONTROLS.json) pasaron, incluido drift de FK, de identidad de `profiles`, de R2_1, de R2_2, de B01, de forma de productor, de hash de candidato y de rollback fuera de postestado; el catálogo quedó sin cambios tras cada uno.

Los bytes productivos exactos **no se ejecutaron contra producción**. El éxito se obtuvo con copias vinculadas al destino local; delta y aserciones son idénticas y la diferencia es sólo el bloque de binding. Los bytes productivos abortaron en local por destino incorrecto, que es el comportamiento esperado. No se afirma un éxito de esos bytes en otro destino.

## Condiciones de la futura ventana

1. Autorización explícita de Daniel para **un único apply del hash indicado**; el rollback no se incluye. Coordinar ausencia de DDL concurrente: cualquier DDL ajeno posterior a la captura hace abortar el candidato por drift, y eso es deseable.
2. Verificar tamaño y SHA-256 antes de cualquier invocación. Confirmar por HTTPS autenticado `id`/`ref` y host del proyecto exacto. La guarda SQL de base/OID/versión/cluster/OID de tabla complementa esa prueba; no la sustituye.
3. Usar libpq con hostname exacto, `sslmode=verify-full` y CA oficial explícita. Guardar `\conninfo`. Sin credenciales en argv ni en logs.
4. Recapturar el mismo catálogo en `REPEATABLE READ READ ONLY` y cotejar el hash `ac2473823d…` y la invariante `469ac3ad…`. Si cualquiera cambia, abortar y revisar una versión nueva; no editar ni retirar guardas.
5. Ejecutar el archivo apply original mediante `psql -X -q -A -t -v ON_ERROR_STOP=1 -f R2_3_NOTIFICATION_CONTAINMENT_EXECUTABLE.sql`, con conexión autenticada y TLS por entorno del proceso. Envío único, sin retry automático, sin transformaciones ni wrappers. Se conservan `BEGIN`, timeouts (5s/60s/60s), advisory lock `20261022/2303`, `LOCK TABLE … SHARE ROW EXCLUSIVE`, asserts pre/post y `COMMIT`.
6. Ante error o guarda antes del `COMMIT`: desconectar, conservar evidencia del aborto. La transacción deja el catálogo en el preestado capturado; aun así, no reintentar sin recapturar y decidir. Ante resultado incierto, STOP.
7. Tras éxito: abrir conexión independiente, capturar el postestado completo, registrar su SHA-256 y verificar FK a `profiles`, ACL `anon=rd`/`authenticated=rd`, `attacl` sólo `is_read`, 2/2/0 triggers internos, 7 políticas, 0 filas y catálogo ajeno intacto. Guardar logs íntegros y exit codes; no inventar timestamp de `COMMIT`.

## Reversión y límite

El rollback exige el postestado previsto y la invariante ajena; rechaza drift. **Reabre deliberadamente la exposición legacy** y devuelve el FK a una tabla de 0 filas. Necesita autorización explícita separada, después del apply y con el postestado actual guardado. Sólo es válido mientras `notifications` esté vacía. No es recuperación de datos ni rollback de R2_1, R2_2 o B01.

## Registro de decisión

| Campo | Valor |
| --- | --- |
| Apply autorizado | `false` |
| Rollback autorizado | `false` |
| Mutación de producción ejecutada | `false` |
| Archivo autorizado | — |
| SHA-256 autorizado | — |
| Ventana | — |
| Observaciones | — |

La decisión pendiente es exclusivamente sobre el apply identificado. Este packet emite **R2_3_EXECUTABLE_CANDIDATE_CERTIFIED** y **READY_FOR_EXPLICIT_R2_3_PRODUCTION_APPLY_AUTHORIZATION**, limitados a preparación y QA. No emite R2_3_APPLIED, R2_3_COMPLETE, R2_COMPLETE, PRIVATE_CHAT_READY ni PRODUCTION_READY.
