# Chactivo V2 — R2_3: diseño ejecutable de contención de identidad en `notifications`

Owner: Daniel. Fecha **23-10-2026, America/Santiago**. Proyecto exclusivo **uvggszuvxdrdbaaedqyr**. Fase R2, carril `NOTIFICATION_IDENTITY`, modo `READ_ONLY_PLUS_LOCAL_EXECUTABLE_PREFLIGHT`. Estado: **CANDIDATO PREPARADO; PRODUCCIÓN NOT_APPLIED**. Este documento no autoriza ejecutar nada.

## 1. Delta exacto

Cuatro sentencias, sin DML, sin objetos nuevos:

```sql
ALTER TABLE public.notifications DROP CONSTRAINT notifications_user_id_fkey;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
REVOKE UPDATE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.notifications FROM anon, authenticated;
GRANT UPDATE (is_read) ON TABLE public.notifications TO authenticated;
```

Ninguna otra propiedad de `notifications` cambia: 13 columnas con sus tipos, defaults y nullability, PK, índices, RLS habilitado sin `FORCE`, `replica_identity`, políticas, triggers y ACL de `postgres`/`service_role` quedan como están y se verifican por aserción.

## 2. Por qué el nuevo destino es correcto (puente F1)

La captura fresca confirma la cadena de identidad ya certificada en F1:

- `profiles.id` es `PRIMARY KEY (id)` y tiene `profiles_id_fkey` → `auth.users(id) ON DELETE CASCADE`, validada.
- `on_auth_user_created_profile` es un trigger `AFTER INSERT ON auth.users` que ejecuta `handle_new_user_profile()`; la función es `SECURITY DEFINER`, owner `postgres`, `search_path=public`, y **no contiene ninguna cláusula `EXCEPTION`**, de modo que un fallo al crear el perfil aborta la creación de la cuenta en vez de dejarla sin identidad.
- Producción tiene 4 `auth.users` y 4 `profiles`; los nueve contadores de huérfanos de identidad están a 0, incluido `auth_without_profile`.
- `public.users` tiene **0 filas** y hoy es el destino del FK. `notifications` tiene 0 filas.

Reapuntar a `profiles` no cambia la semántica de borrado deseada (`ON DELETE CASCADE`) y hace que la cascada sea alcanzable: al borrar una cuenta, `auth.users → profiles → notifications`. La matriz AFTER lo mide: borrar la cuenta deja `notifications_after = 0`. En el estado legacy las notificaciones quedaban huérfanas (`5 → 5`).

No se repuebla `public.users` ni se migra `messages.user_id`; siguen fuera de alcance.

## 3. Mecanismo de contención del UPDATE

R2_1 dejó `UPDATE` de tabla concedido a `anon` y `authenticated`. Con un grant de tabla vigente, conceder sólo una columna no restringe nada: PostgreSQL considera satisfecho el privilegio de tabla y permite escribir cualquier columna. La contención exige retirar el privilegio de tabla y volver a conceder únicamente `is_read`:

| Rol | UPDATE de tabla (antes → después) | UPDATE de columna (después) |
| --- | --- | --- |
| `anon` | sí → **no** | ninguna |
| `authenticated` | sí → **no** | sólo `is_read` |
| `service_role` | sí → sí | todas (sin cambio) |
| `postgres` | sí → sí | todas (sin cambio) |

Se probó el efecto con la sentencia exacta que emite PostgREST: `UPDATE … SET is_read = true WHERE id = $1 AND user_id = auth.uid() RETURNING *`. Resultado AFTER: permitida, 1 fila, y el `RETURNING *` devuelve `message`, `body`, `type`, `notification_type` intactos con `is_read = true`. Es decir, la lectura de la fila completa sigue funcionando para el cliente.

Se probó además el cuerpo PATCH mixto `SET is_read = true, message = 'tampered'`. PostgreSQL exige privilegio sobre **todas** las columnas del `SET`, así que la sentencia falla entera con `42501`. No hay escritura parcial: o se marca leída, o no se escribe nada. Lo mismo con `user_id` en el `SET`.

`service_role` conserva `UPDATE` de tabla y de todas las columnas; los productores corren como `postgres` vía `SECURITY DEFINER` y no dependen de esos grants.

## 4. Campos de runtime y campos legacy

- Runtime: `is_read` (escritura del destinatario), `message` y `type` (lectura). Ninguno cambia de tipo, default ni nullability.
- Legacy `read`, `body`, `notification_type`: **PRESERVE_BUT_STOP_WRITING**. Las columnas, sus defaults (`false`, `''`, `'system'`) y los valores históricos se conservan; ningún cliente puede volver a escribirlas tras la contención. Los productores escriben `type`/`is_read`, no las columnas legacy.

## 5. Guardas de preestado

El candidato tiene **70 mensajes de aborto distintos**. Antes de tocar nada exige, en una sola transacción `REPEATABLE READ`:

1. Binding exacto de destino: `current_user = postgres`, base `postgres` (OID 5), `server_addr 2600:1f16:1e8d:b801:2d3b:9b8b:de09:2e11`, puerto 5432, `server_version_num 170006`, `cluster_name main`, `public.notifications` OID 17529.
2. Hash completo del catálogo igual a `ac2473823d1002a6e886640af9a14ea9ce4567b62790fb7a2397ccea245f762f` (captura 2026-10-23T13:02:08Z). Cualquier DDL ajeno posterior aborta.
3. Forma de `notifications`: owner, RLS on, sin FORCE, 13 columnas con defaults y nullability, PK, los 3 índices, el FK legacy exacto, ACL legacy `rwdDxtm` para `anon`/`authenticated`, 0 ACL de columna, 7 políticas y 0 políticas INSERT, privilegios efectivos.
4. Invariante de catálogo ajeno igual a `469ac3ad47e093394eaa2105e1cb2bed4d6552ba8ee15af7fa03c239a3d07faa`: R2_1, R2_2 (ambos helpers y sus 10 políticas), B01, `handle_new_user_profile` (hash y ausencia de `EXCEPTION`), los tres productores por hash de definición, `profiles` (PK, FK a `auth.users`, forma de políticas) y `public.users` (9 columnas, 0 políticas).
5. `notifications` vacía y ningún `user_id` sin `profiles` correspondiente.

Ninguna de estas guardas se puede relajar sin cambiar los bytes certificados.

## 6. Aserciones de postestado (antes del `COMMIT`)

En la misma transacción, tras el delta:

- FK `notifications_user_id_fkey` → `public.profiles(id) ON DELETE CASCADE`, validada; `confdeltype = 'c'`.
- ACL de tabla: `postgres=arwdDxtm`, `anon=rd`, `authenticated=rd`, `service_role=arwdDxtm`. `authenticated` conserva `SELECT` y `DELETE` como antes.
- Exactamente una ACL de columna no nula (`is_read` = `authenticated=w`) y ninguna otra.
- Privilegios efectivos: `anon` y `authenticated` sin `UPDATE` de tabla; `authenticated` con `UPDATE` sólo en `is_read`; `service_role` y `postgres` intactos.
- Triggers internos del FK: 2 en `notifications`, 2 en `profiles`, 0 en `users`.
- Las 7 políticas de `notifications` y las 0 políticas INSERT, sin cambios.
- `notifications` sigue vacía; `profiles`, `public.users`, R2_1, R2_2 y B01 sin cambios (invariante recalculada).
- Sólo entonces `RAISE NOTICE 'poststate_assertions_passed_precommit R2_3'` y `COMMIT`.

## 7. Concurrencia, bloqueos y timeouts

`BEGIN`, `lock_timeout='5s'`, `statement_timeout='60s'`, `idle_in_transaction_session_timeout='60s'`, `search_path=public,pg_temp`; `pg_advisory_xact_lock(20261022, 2303)` y `LOCK TABLE public.notifications, public.profiles IN SHARE ROW EXCLUSIVE MODE`. Un fallo en cualquier punto aborta la transacción entera: el catálogo vuelve exactamente al preestado capturado, incluidos los OIDs liberados.

## 8. Rollback

`R2_3_NOTIFICATION_CONTAINMENT_EXECUTABLE_ROLLBACK.sql` invierte las cuatro sentencias: retira el grant de columna, devuelve `UPDATE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN` a `anon` y `authenticated`, y reapunta el FK a `public.users(id) ON DELETE CASCADE`. Tiene 42 mensajes de aborto.

Su preestado **no** exige el hash completo del catálogo posterior al apply, porque ese hash no se puede conocer de antemano. Exige la forma exacta del postestado aplicado (FK a `profiles`, ACL `rd`, `attacl` sólo `is_read`, privilegios, políticas, 0 filas) más la invariante ajena `469ac3ad…`. Admite el churn de OIDs que introduce el propio apply.

**Reabre deliberadamente la exposición legacy** (reescritura de `message`, `actor_id`, columnas legacy) y devuelve el FK a una tabla de 0 filas, con lo que la cascada vuelve a ser inalcanzable. Exige autorización explícita separada y sólo es válido mientras `notifications` esté vacía.

## 9. Procedimiento de ejecución (no autorizado)

1. Verificar bytes y SHA-256 del archivo antes de invocar. Si no coincide, STOP.
2. Confirmar por HTTPS autenticado el `id`/`ref` del proyecto y usar libpq con hostname exacto y `sslmode=verify-full` con CA explícita. La guarda SQL complementa esa prueba, no la sustituye.
3. Ejecutar el archivo original con `psql -X -q -A -t -v ON_ERROR_STOP=1 -f R2_3_NOTIFICATION_CONTAINMENT_EXECUTABLE.sql`, conexión única, sin wrappers, sin retry automático. Conservar exit code, stdout/stderr y `\conninfo`.
4. Ante cualquier aborto antes del `COMMIT`: desconectar, conservar evidencia y recapturar. No reintentar a ciegas.
5. Tras éxito: abrir conexión independiente y capturar el postestado completo, registrar su SHA-256 y verificar FK, ACL, `attacl`, privilegios, triggers internos, políticas, 0 filas y catálogo ajeno.

## 10. Fuera de alcance (explícito)

`public.users` (no se repuebla), `messages.user_id` (no se migra), `private_requests`, los tres arreglos 42702, la creación de `create_system_notification`/`admin_broadcast_system_notification`, R2_1, R2_2, B01, R2_4, R2_5, R3, frontend, commit, push y deploy. Nada de esto se toca ni se arregla aquí.

## 11. Deudas preservadas

Tres fallos `42702` preexistentes se reproducen idénticos antes y después: `column reference "conversation_id" is ambiguous` en `get_or_create_direct_conversation` y en `respond_private_request(accept = true)`, y `column reference "client_id" is ambiguous` en `send_private_message`. El candidato fija el hash de definición de cada productor, de modo que un arreglo externo de esas deudas haría abortar el apply por drift. Por eso la cadena de productores se reporta como `partial`; la compatibilidad de INSERT se prueba aparte, con la forma exacta de sentencia y con los hashes de definición.

## 12. QA local

Clúster descartable en loopback (PostgreSQL 17.11, puerto 59902, base `r23_exec_isolated`), reproducción exacta del catálogo de producción y de sus roles/grants/políticas/triggers/funciones. Resultados en [R2_3_EXECUTABLE_LOCAL_QA_RESULTS.json](R2_3_EXECUTABLE_LOCAL_QA_RESULTS.json):

- Apply y rollback ejecutados y confirmados; verificados por lectura independiente del catálogo.
- Matrices de actores BEFORE/AFTER, 28 sondas cada una, en transacciones que terminan en `ROLLBACK`.
- 27 expectativas de la matriz AFTER cumplidas; 21 comprobaciones de contrato en verde.
- Rollback semánticamente idéntico al preestado: 0 diferencias tras normalizar OIDs de constraint/trigger y el sufijo numérico de los `RI_ConstraintTrigger`.
- 9 controles negativos en verde, catálogo sin cambios tras cada uno.

## 13. Limitaciones honestas

1. **El rollback no puede ser byte-idéntico.** `DROP` + `ADD CONSTRAINT` asigna OIDs nuevos al constraint y a sus triggers internos. Se restaura la semántica completa, no la identidad binaria.
2. **El hash del postestado productivo no se puede conocer de antemano.** Debe capturarse y registrarse después de un apply autorizado.
3. **Cada candidato es de un solo uso.** Tras un apply+rollback, el hash completo ya no coincide y el candidato aborta por `R2_3 complete prestate drift`. Esto se comprobó: un segundo intento local fue rechazado sin tocar el catálogo. Un apply fallido sí es reintentable, porque la transacción abortada devuelve el catálogo al hash capturado.
4. **La versión local es 17.11 y producción 17.6.** La semántica de catálogo usada es idéntica; el binario no.
5. **PostgREST no se reproduce.** Se emula la sentencia SQL exacta que genera; la aplicación de privilegios de columna ocurre en el executor de PostgreSQL, que es lo que la emulación ejercita.
6. **El rollback sólo es válido con `notifications` vacía**, condición que hoy se cumple en producción y que sus guardas exigen.

## 14. Criterios de aborto

Se detiene y se reporta, sin aplicar, si: el binding o el hash de preestado cambian; `profiles` pierde su PK o su FK a `auth.users`; R2_1, R2_2 o B01 difieren; los productores cambian de definición; el postestado no coincide exactamente; o la restricción de UPDATE exigiera un rediseño de R2_4.
