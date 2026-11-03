# Chactivo V2 — R2_3 Production Apply

Owner: Daniel. Encargo **CHACTIVO_V2_R2_3_PRODUCTION_APPLY**. Fecha **23-10-2026, America/Santiago**. Proyecto exclusivo **uvggszuvxdrdbaaedqyr**. Modo **AUTHORIZED_SINGLE_PRODUCTION_APPLY**.

## 1. Resultado

**R2_3_APPLIED; R2_3_POSTSTATE_PASS; R2_3_NOTIFICATION_IDENTITY_CLOSED; R2_3_RECIPIENT_UPDATE_SURFACE_CLOSED; READY_FOR_NEXT_R2_SECURITY_GATE.** El candidato certificado se ejecutó exactamente una vez, con exit code 0, su NOTICE precommit y sus asserts internos superados. La recaptura independiente confirma persistencia: la FK apunta a `public.profiles(id) ON DELETE CASCADE` y la superficie de UPDATE del destinatario queda reducida a `is_read`. Las 30 comprobaciones de postestado pasan, la invariante ajena se conserva y **rollback ejecutado = NO; reintentos automáticos = 0.**

Esta autorización era de un solo uso y quedó consumida en la invocación. No se emiten R2_3_COMPLETE, R2_COMPLETE, PRIVATE_CHAT_READY ni PRODUCTION_READY. No se ejecutó rollback, no se modificó el candidato, no se tocó R2_1/R2_2/B01, no se corrigieron los 42702 y no hubo R2_4/R2_5/R3, frontend, deployment, commit ni push.

## 2. Artefacto y transporte

| Control | Observación |
| --- | --- |
| Archivo original ejecutado | **R2_3_NOTIFICATION_CONTAINMENT_EXECUTABLE.sql** |
| Tamaño exacto | **63.570 bytes** |
| SHA-256 antes / inmediatamente antes / después | **`adf35ff5144b2fc9457506cff29b2a76ad9fd57b2c851e7dec7a85d91bf61286`**, coincidencia exacta en los tres cortes |
| Copia privada certificada | byte-idéntica |
| Ejecución | `psql -X -q -A -t -v ON_ERROR_STOP=1 -f` sobre el archivo original del workspace |
| SQL wrappers / transformaciones / cambios de bytes | **0 / 0 / 0** |
| Rollback de referencia | 53.362 bytes; SHA-256 `abf11b83b3f8a45408000c1765b5090d721a797d0fa59cfea7d66233ad2d950d`; **no autorizado y no ejecutado** |

Cinco GET HTTPS autenticados a `https://api.supabase.com/v1/projects/uvggszuvxdrdbaaedqyr` (sin redirects, TLS verificado) confirmaron id/ref y host `db.uvggszuvxdrdbaaedqyr.supabase.co` antes y después. El nombre de base no se usó como prueba de proyecto; además se cotejó el binding de servidor (`postgres`, OID 5, `2600:1f16:1e8d:b801:2d3b:9b8b:de09:2e11/128`, puerto 5432, versión 170006, cluster `main`, `public.notifications` OID 17529) contra el binding certificado.

libpq usó `sslmode=verify-full` y CA oficial explícita. `\conninfo` registró **TLSv1.3 / TLS_AES_256_GCM_SHA384**, compresión desactivada y ALPN ninguno. CA PEM SHA-256 **`700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7`**; procedencia oficial en `CA-provenance.json`, sin instalar confianza global ni cambiar enforcement de red. pg_stat_ssl se registra solo como información del tramo pooler→PostgreSQL.

Las credenciales se leyeron en memoria desde la fuente autorizada y se pasaron al hijo por entorno; **no** aparecen en argv, archivos nuevos ni logs.

## 3. Gate fresco y transacción única

**22 guardas frescas: PASS (22/22).** Captura en **REPEATABLE READ READ ONLY**, `current_user`/`session_user` postgres. El catálogo completo coincide objeto por objeto con la captura certificada y con los hashes esperados:

| Comprobación | Valor |
| --- | --- |
| Catálogo amplio (JSONB::text) | `ac2473823d1002a6e886640af9a14ea9ce4567b62790fb7a2397ccea245f762f` = certificado |
| Invariante ajena | `469ac3ad47e093394eaa2105e1cb2bed4d6552ba8ee15af7fa03c239a3d07faa` = certificada |
| FK de notifications | `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE` |
| Filas de notifications | 0 |
| Locks de escritor / DDL concurrente / advisory conflictivos | ninguno |

La ausencia puntual de locks no sustituye los locks advisory y de tabla del candidato ni sus guardas: el archivo volvió a comprobar contexto, preestado y filas bajo su propia transacción.

| Momento | UTC observado |
| --- | --- |
| Captura previa, PostgreSQL | **2026-10-23T14:17:24.710112+00:00** |
| Inicio proceso apply | **2026-10-23T14:17:56.665758+00:00** |
| Fin proceso apply, exit 0 | **2026-10-23T14:17:59.687855+00:00** |
| Captura posterior independiente, PostgreSQL | **2026-10-23T14:20:34.14949+00:00** |

Se preservaron BEGIN, timeouts, advisory lock, `LOCK TABLE ... IN SHARE ROW EXCLUSIVE MODE`, guardas, los 4 statements de delta, los asserts y COMMIT. stderr contiene exactamente un NOTICE del propio candidato (línea 318): `poststate_assertions_passed_precommit R2_3`; **sin token ERROR**. stdout vacío. El timestamp exacto del COMMIT no lo devuelve el candidato y no se inventa: exit 0 más postestado en conexión distinta acreditan la persistencia.

## 4. Postestado: FK y privilegios exactos

Los cuatro cambios autorizados, tal como quedaron en producción:

| Objeto | Tipo | Antes | Después |
| --- | --- | --- | --- |
| `public.notifications` | table ACL | `postgres=arwdDxtm/postgres` / `anon=rwdDxtm/postgres` / `authenticated=rwdDxtm/postgres` / `service_role=arwdDxtm/postgres` | `postgres=arwdDxtm/postgres` / `anon=rd/postgres` / `authenticated=rd/postgres` / `service_role=arwdDxtm/postgres` |
| `public.notifications.notifications_user_id_fkey` | foreign key | `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE` | `FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE` |
| `public.notifications / profiles / users` | internal RI triggers | 2 notifications→users + 2 users→notifications | 2 notifications→profiles + 2 profiles→notifications |
| `public.notifications` | column ACL | none | `is_read` = `authenticated=w/postgres` |
| `public.notifications` | effective relation privileges | anon: DELETE, SELECT, UPDATE, TRIGGER, MAINTAIN, TRUNCATE, REFERENCES; authenticated: DELETE, SELECT, UPDATE, TRIGGER, MAINTAIN, TRUNCATE, REFERENCES; service_role: DELETE, INSERT, SELECT, UPDATE, TRIGGER, MAINTAIN, TRUNCATE, REFERENCES | anon: DELETE, SELECT; authenticated: DELETE, SELECT; service_role: DELETE, INSERT, SELECT, UPDATE, TRIGGER, MAINTAIN, TRUNCATE, REFERENCES |
| `public.notifications` | effective column privileges | authenticated column UPDATE: id, user_id, title, message, type, read, created_at, actor_id, notification_type, body, resource_type, resource_id, is_read | authenticated column UPDATE: is_read |

- **FK:** `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE` → **`FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE`**; `validated = true`, `deferrable = false`; OID 17540 → 25828.
- **ACL de tabla:** `['postgres=arwdDxtm/postgres', 'anon=rwdDxtm/postgres', 'authenticated=rwdDxtm/postgres', 'service_role=arwdDxtm/postgres']` → **`['postgres=arwdDxtm/postgres', 'anon=rd/postgres', 'authenticated=rd/postgres', 'service_role=arwdDxtm/postgres']`**.
- **ACL de columna:** solo `is_read` = `authenticated=w/postgres`; ninguna otra columna porta ACL.
- **Privilegios efectivos:** anon y authenticated conservan SELECT/DELETE y pierden UPDATE, TRUNCATE, REFERENCES, TRIGGER y MAINTAIN a nivel de tabla; INSERT ya estaba denegado y sigue denegado. `service_role` conserva `arwdDxtm` completo.
- **UPDATE por columna:** authenticated solo `is_read = true`; `message`, `type`, `actor_id`, `user_id`, `read`, `body`, `notification_type` quedan denegados. Como el grant de tabla desapareció, un PATCH mixto (p. ej. `is_read` + `message`) falla atómicamente con 42501.
- **Triggers RI internos:** de `notifications↔users` (2+2) a **`notifications↔profiles` (2+2)**.
- **Policies de notifications:** las mismas 7, sin cambios.

**30 comprobaciones de postestado: PASS (30/30).**

| Comprobación | Resultado |
| --- | --- |
| fk_points_exactly_to_public_profiles | PASS |
| fk_definition_exact_on_delete_cascade | PASS |
| fk_validated | PASS |
| table_acl_exact | PASS |
| attacl_only_is_read_for_authenticated | PASS |
| anon_table_privileges | PASS |
| authenticated_table_privileges | PASS |
| authenticated_column_update_only_is_read | PASS |
| forbidden_column_updates_denied | PASS |
| service_role_trusted_insert_and_update_preserved | PASS |
| client_INSERT_remains_denied | PASS |
| trusted_producer_privileges_remain | PASS |
| trusted_producer_function_hashes_unchanged | PASS |
| R2_1_unchanged | PASS |
| R2_2_unchanged | PASS |
| B01_unchanged | PASS |
| profiles_F1_unchanged | PASS |
| public_users_P0_unchanged | PASS |
| all_other_tables_exact_unchanged | PASS |
| non_internal_triggers_exact_unchanged | PASS |
| internal_RI_triggers_exact_new_target | PASS |
| notifications_row_count_zero | PASS |
| all_nine_identity_orphan_counters_zero | PASS |
| all_catalog_sections_except_notifications_privileges_exact_unchanged | PASS |
| effective_privileges_of_other_tables_exact_unchanged | PASS |
| server_unrelated_invariant_exact_preserved | PASS |
| server_post_hash_agrees_with_capture | PASS |
| candidate_bytes_still_exact | PASS |
| no_product_fixtures_created | PASS |
| no_relevant_concurrent_DDL_observed | PASS |

## 5. Invariantes ajenos, R2_1/R2_2/B01 y datos

| Hash servidor JSONB::text | Antes | Después |
| --- | --- | --- |
| Catálogo amplio | `ac2473823d1002a6e886640af9a14ea9ce4567b62790fb7a2397ccea245f762f` | `01971c420fd848c8b1081e66566b517582736361ad50d7839d4efef9a303b197` |
| Invariante ajena (normalizada) | `469ac3ad47e093394eaa2105e1cb2bed4d6552ba8ee15af7fa03c239a3d07faa` | `469ac3ad47e093394eaa2105e1cb2bed4d6552ba8ee15af7fa03c239a3d07faa` |

La invariante ajena es **idéntica y coincide con la certificada**. El hash amplio cambia porque incluye exactamente el delta autorizado (ACL de tabla, ACL de columna, FK y triggers RI internos de notifications); no se interpreta como drift.

Sin cambios: policies y bloqueo de INSERT de cliente de R2_1; helper de un UUID y las 3 policies de R2_2; helper B01 de dos UUID; hashes de los 3 productores confiables y sus privilegios; garantías de identidad F1 en profiles; forma y vaciedad de `public.users`; el resto de tablas, columnas, ACL, owner, RLS, FK, índices, triggers, políticas y privilegios efectivos del catálogo.

**Datos:** el candidato contiene únicamente 4 statements de catálogo y cero DML. No se crearon fixtures ni filas (`notifications = 0`, `public.users = 0`, conversaciones/mensajes/solicitudes = 0) y los nueve contadores de huérfanos quedaron en 0. No se hizo comparación fila a fila ni se garantiza ausencia de escrituras concurrentes de la aplicación; la preservación se sustenta en el SQL exacto ejecutado.

## 6. Incidencias del arnés (ninguna tocó la producción)

| Ronda | Tipo | Qué pasó | Corrección |
| --- | --- | --- | --- |
| preflight 1 | UnicodeDecodeError | The authenticated HTTPS project GET succeeded, the official CA copy was verified, and psql \conninfo completed with exit code 0 over TLSv1.3. The harness then failed decoding psql client-localised output: the Spanish console message is prin | Added a decode fallback in the harness that re-reads the already-written stdout/receipt from disk (cp1252 -> replacement) when the strict UTF-8 decode fails. No command is re-executed, no SQL is modified, and the candidate bytes are untouch |
| preflight 2 | KeyError | All read-only captures completed and matched the certified prestate exactly (full catalog ac2473823d..., unrelated invariant 469ac3ad..., no locks, no concurrent DDL). The harness then failed while BUILDING the guard dictionary: it assumed  | Guard expressions fixed to read profile_count/auth_user_count from counts and to compare the notifications table/policies against the certified capture object (01_fresh_production.catalog.json) rather than the summary projection. |
| preflight 3 | TypeError | Captures again matched the certified prestate exactly. The harness then failed building the evidence summary: the internal-RI-trigger inventory included profiles RI triggers for auth.users and for private-chat tables, whose FROM target is n | Inventory now filters to the notifications<->identity FK family only (referencing table in notifications/profiles/users AND referenced table in the same set), matching the certified QA accounting of 2/2/0 internal triggers. No guard value w |
| postcheck 1 | FileNotFoundError | The apply had already committed (exit 0). The independent read-only poststate capture, its supplement, the invariant probe and the concurrency probe all completed and were written to disk. The comparator then called load() without the .json | Two load() call sites corrected to include the .json suffix. No assertion, threshold or check was changed. Postcheck re-run performs a new independent read-only capture. |
| postcheck 2 | Stop | 29 of 30 poststate checks passed. The single failure was R2_1_unchanged, and it failed on a harness over-check: it compared the notifications column objects byte-for-byte, so the authorized is_read column ACL introduced by the apply made th | R2_1 check now compares column definition metadata ignoring column_acl, keeps the exact policy and index equality, and additionally asserts that the only column carrying an ACL is is_read. This does not relax the R2_1 contract: client INSER |

En las tres rondas previas y en las dos posteriores, **apply_attempts = 0 o 1 y nunca se repitió**: las rondas previas fallaron antes de ejecutar SQL (solo capturas read-only), y las posteriores fallaron en el comparador después de que las capturas read-only terminaran. Cada fallo dejó su registro JSON, los archivos sobrantes en `attempt-N-harness-defect/` y un STOP propio; sólo se limpiaron los latches previos a la ejecución tras revisión, nunca `single-attempt.json`. Ninguna corrección relajó una guarda: la de `R2_1_unchanged` endurece el conteo (exige que la única columna con ACL sea `is_read`) en lugar de aflojarlo.

## 7. Observación sobre la evidencia QA certificada

Al reutilizar `R2_3_EXECUTABLE_LOCAL_QA_RESULTS.json` se detectó un defecto **de atribución de evidencia**, no del candidato ni del SQL: los bloques `cycle_A_apply_and_rollback.apply.independent_verification` y `.rollback.independent_verification` apuntan a `local-applied-state.json` y `local-restored-state.json`, pero ambos archivos son hoy content- idénticos y describen la forma **previa** (`fk = users`, `acl = rwdDxtm`, RI `profiles 0 / users 2`). Esos dos bloques, por tanto, no demuestran el postestado aplicado. La forma aplicada sí está en el mismo JSON en `actor_matrix.after` (`fk → profiles`, 2 notificaciones con perfil y denegaciones 42501 para reescribir `message`, `actor_id`, `user_id`, `type`, `read`, `body`, `notification_type`). Los bytes y SHA-256 del candidato no se ven afectados, y el postestado de producción de este informe se capturó de forma independiente y pasa 30/30. Se deja constancia para que la QA se corrija en un ciclo propio; **no** se editó la evidencia certificada.

## 8. Entregables, preservación, deudas y cierre

Se crean sólo los tres entregables solicitados: [recibo](R2_3_PRODUCTION_APPLY_RECEIPT.json), [postestado completo](R2_3_PRODUCTION_POSTSTATE.json) y este informe. Evidencia privada: **C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r2-3-production-apply-20261023/** — autorización y hash, copias exactas de apply/rollback, CA, recibos TLS/HTTPS, capturas RR READ ONLY previas y posteriores con sus suplementos y sondas, guardas, stdout/stderr/exit code del intento único, comparación 30/30, definiciones exactas, incidencias y manifiesto SHA-256.

Los **2008 archivos preexistentes inventariados** conservan hash y ubicación en el corte final; sólo se añaden estos tres entregables. Sin reset/stash/limpieza, commit/push/deploy. No se ejecutan build/tests frontend por un cambio exclusivo de catálogo.

Contadores: **apply = 1; reintentos = 0; rollback = 0; statements del candidato = 4 (catálogo), DML = 0; fixtures/filas/RPC de producto = 0; GET HTTPS de proyecto = 8; rondas del arnés 4 previas y 3 posteriores; cambios en R2_1 / R2_2 / B01 / productores / F1 / public.users / frontend / Auth / Storage / Realtime / deployment = 0.**

Deudas abiertas que se conservan **sin corregir** (fuera de alcance de esta autorización): los tres errores 42702, la FK legacy de `messages.user_id`, la integridad de participantes de `private_requests`, y la ausencia de `create_system_notification` / `admin_broadcast_system_notification`.

**Cierre: R2_3 aplicado una vez y postestado PASS.** Se detiene el trabajo tras la verificación y entrega. El candidato es de un solo uso: cualquier rollback requiere una autorización explícita nueva de Daniel, una guarda del estado actual y acepta que el rollback restaura la FK legacy a `public.users` y la superficie amplia de UPDATE, sin poder reproducir OIDs byte-idénticos.
