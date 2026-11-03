# CHACTIVO V2 — Public Users P0 Production Apply

Owner: Daniel. Encargo `CHACTIVO_V2_PUBLIC_USERS_P0_PRODUCTION_APPLY_RETRY_TLS_GUARD_CORRECTED`. Fecha: **22-10-2026, America/Santiago**. Proyecto: **uvggszuvxdrdbaaedqyr**.

## 1. Resultado

**PUBLIC_USERS_P0_APPLIED; PUBLIC_USERS_P0_POSTSTATE_PASS.** Se ejecutó exactamente una vez el candidato certificado, sin modificar sus bytes. Las 15 guardas frescas pasaron antes del apply; la transacción del candidato terminó con exit code 0 y sus dos NOTICE esperados; una conexión independiente posterior confirmó persistencia y pasó las nueve comprobaciones de postestado.

Se emiten también **PUBLIC_USERS_CLIENT_IDENTITY_FABRICATION_CLOSED**, **PUBLIC_USERS_EMAIL_EXPOSURE_CLOSED** y **READY_FOR_NEXT_R2_SECURITY_GATE**, limitados a los accesos directos de anon/authenticated sobre public.users. No se emiten R2_2_COMPLETE, R2_COMPLETE, PRIVATE_CHAT_READY ni PRODUCTION_READY.

**Apply=1; reintentos del apply en esta tarea=0; rollback=0; fixtures productivos=0.** La autorización nueva de Daniel permite este intento y corrige expresamente el criterio TLS anterior. El STOP histórico no se presenta como una ejecución fallida del candidato: en aquella operación hubo cero intentos de apply. Sus tres entregables anteriores se preservan íntegros en la evidencia privada antes de actualizar los archivos solicitados.

## 2. Identidad del candidato y ejecución

| Control | Resultado |
| --- | --- |
| Archivo ejecutado | PUBLIC_USERS_P0_CONTAINMENT_PROPOSAL.sql |
| Tamaño exacto | **9.758 bytes** |
| SHA-256 completo | **a8f215190e2a851bf97557e109b3c572ee75f7e70a49257bd59361482629fc83** |
| Hash antes/inmediatamente antes/después | Coincidencia exacta |
| Forma de ejecución | psql -X -q -A -t -v ON_ERROR_STOP=1 -f, apuntando al archivo original |
| Transacción | BEGIN y COMMIT del candidato; exit 0; sin errores SQL |
| Cambios al candidato / wrappers SQL | 0 / 0 |
| Rollback de referencia | 3.995 bytes; SHA-256 5cb83fea87d4744278e59ac3fa7b3a4fc2073160ff34eab318927b25b5c77450; **no ejecutado** |

No se quitaron comentarios históricos, normalizaron saltos de línea, reserializaron statements o eliminaron metacomandos psql. La autorización explícita nueva prevalece sobre el comentario histórico DRAFT del archivo; no fue necesario editarlo.

## 3. TLS externo demostrado

El mismo cliente libpq/psql usado para la operación se configuró con **sslmode=verify-full**, hostname exacto del session pooler y CA explícita de Supabase. La conexión de evidencia devolvió:

```text
host: aws-0-us-east-2.pooler.supabase.com
port: 5432
SSL connection (protocol: TLSv1.3, cipher: TLS_AES_256_GCM_SHA384,
compression: off, ALPN: none)
```

La conexión exitosa con verify-full acredita verificación de cadena y hostname por libpq. Se conservan salida \conninfo y recibo del proceso. No se imprimen contraseñas o DSN con secretos.

| CA explícita | SHA-256 |
| --- | --- |
| Archivo PEM | 700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7 |
| Certificado DER | 807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa |

Se reutilizó el certificado público obtenido desde la URL productiva publicada en el código oficial de Supabase Studio, con procedencia y hashes conservados. No se modificó trust global, SSL enforcement o configuración de Supabase. La CA se suministró únicamente al proceso mediante PGSSLROOTCERT. Las credenciales existentes se usaron en memoria/entorno del hijo, nunca en argv, archivos nuevos o logs.

**pg_stat_ssl.ssl=false se registra exclusivamente como información del tramo pooler→PostgreSQL.** No fue una guarda del TLS externo. La única modificación del criterio de transporte fue sustituir aquella interpretación inválida por la evidencia cliente anterior; las guardas SQL y comparaciones certificadas permanecieron intactas.

## 4. Captura fresca y concurrencia

Dos GET HTTPS autenticados, antes y después del apply, confirmaron id/ref del proyecto exacto y host db.uvggszuvxdrdbaaedqyr.supabase.co. No se usó el nombre de la base como prueba suficiente del proyecto.

| Momento | Evidencia |
| --- | --- |
| Captura fresca anterior, reloj PostgreSQL | **2026-10-22T23:27:31.302562Z**, 20:27:31.302562 Chile |
| Inicio del proceso de apply, reloj local UTC | **2026-10-22T23:27:36.548479Z** |
| Fin del proceso con exit 0, reloj local UTC | **2026-10-22T23:27:39.268157Z** |
| Recaptura independiente posterior, reloj PostgreSQL | **2026-10-22T23:27:45.530705Z**, 20:27:45.530705 Chile |

Las capturas utilizaron transacciones **REPEATABLE READ READ ONLY**, current_user/session_user postgres, versión 170006. Se leyeron metadatos y únicamente los conteos autorizados de users/messages/notifications, no emails o contenido de filas.

Las 15 guardas incluyeron identidad, tabla/owner/RLS/FORCE, estructura y ACL exactas, las tres policies completas, INSERT PUBLIC CHECK true, dos FK, dependencias, ausencia de ACL por columna, permisos trusted/clientes, R2_1, B01 y el catálogo amplio certificado. Conteos previos: **0/0/0**. No se observaron locks de escritor sobre users ni DDL activo en el sondeo.

El sondeo es puntual; no demuestra exclusión universal de concurrencia. El apply se inició inmediatamente después de validar esa captura y volvió a comprobar las guardas internas del candidato en su transacción. No se añadió un lock o una envoltura SQL ajenos al archivo autorizado.

El candidato no retorna transaction ID ni timestamp exacto de COMMIT. No se inventan esos valores: el recibo registra tiempos del proceso, exit 0, NOTICE pre/post y persistencia observada en una conexión posterior.

## 5. Postestado independiente

| Condición | Antes | Después |
| --- | --- | --- |
| anon SELECT/INSERT/UPDATE/DELETE | true | **false** |
| authenticated SELECT/INSERT/UPDATE/DELETE | true | **false** |
| Otros privilegios de tabla cliente: TRUNCATE/REFERENCES/TRIGGER/MAINTAIN | true | **false** |
| Policies de public.users | 3 | **0** |
| service_role / postgres | ACL certificada | **Idéntica** |
| users / messages / notifications | 0 / 0 / 0 | **0 / 0 / 0** |
| Columnas/índices/constraints/triggers/RLS/owner | Certificados | **Idénticos** |
| FK entrantes | 2 | **Las mismas dos, idénticas** |
| R2_1, B01 dos UUID, funciones trusted y catálogo ajeno | Certificados | **Idénticos en el alcance comparado** |

Policies retiradas exactamente: Users can read all profiles (SELECT PUBLIC USING true), Users can update own profile (UPDATE PUBLIC, expresión propia certificada) y Anyone can create user (**INSERT**, PUBLIC, WITH CHECK true). No se aceptó FOR ALL como equivalente.

ACL previa: postgres=arwdDxtm/postgres; anon=arwdDxtm/postgres; authenticated=arwdDxtm/postgres; service_role=arwdDxtm/postgres. ACL posterior: **postgres=arwdDxtm/postgres; service_role=arwdDxtm/postgres**. No hay ACL explícita de columna que vuelva a conceder acceso cliente; los permisos efectivos de tabla/columna del catálogo coinciden con el delta esperado.

FK conservadas: messages.user_id → users(id), ON DELETE SET NULL; notifications.user_id → users(id), ON DELETE CASCADE. El grafo sólo pierde las dependencias pertenecientes a las tres policies eliminadas. Las demás dependencias capturadas permanecen iguales. La disponibilidad estructural de productores trusted no certifica sus journeys ni resuelve la identidad legacy pendiente.

Las nueve comprobaciones de postestado pasaron sin diferencias ajenas. Los JSON entregados contienen inventarios completos antes/después, hashes de catálogo y de invariantes. Los hashes estructurales y del catálogo ajeno son idénticos antes/después. No se realizaron nuevos tests HTTP/Auth/JWT o INSERT de denegación sobre producción; se conserva la distinción con la QA aislada previa.


| Hash | Antes | Después |
| --- | --- | --- |
| Catálogo JSONB::text, servidor | `9229ddd904fcf71be8a04ce802b27d490acca175988c0c69b03c5b9499251a45` | `8551ecfa1a87ca1ab72612c94b5d70bccf22793ca69f9efe3aca77b9b176954d` |
| Estructura, JSON canónico local | `c944acbae15182995a92f56664ae7c95deff415f4a11475809fd003e73928000` | `c944acbae15182995a92f56664ae7c95deff415f4a11475809fd003e73928000` |
| Catálogo ajeno, JSON canónico local | `0903f87a668a661056538f34695a6f398cdbd056787a66fdb94cc54f4f611f8c` | `0903f87a668a661056538f34695a6f398cdbd056787a66fdb94cc54f4f611f8c` |

## 6. Incidencia local de lectura de evidencia

La recaptura independiente terminó correctamente, pero el comparador local intentó abrir production-prestate sin el sufijo .json y produjo FileNotFoundError antes de evaluar sus asserts. Se conservó la excepción original en STOP-postcheck.json.

Se corrigió exclusivamente esa referencia de archivo en memoria y se evaluó la misma función de comparación contra **los dos JSON ya capturados**, sin nuevos accesos remotos, sin modificar asserts y sin repetir el apply. Resultado: nueve comprobaciones PASS. El incidente no fue un error SQL, una diferencia de postestado o un rollback. Su registro específico queda en harness-poststate-filepath-correction.json.

## 7. Evidencia, preservación y cierre

Se actualizan únicamente los tres entregables pedidos: este informe, PUBLIC_USERS_P0_APPLY_POSTSTATE.json y PUBLIC_USERS_P0_EXECUTION_RECEIPT.json. Las versiones históricas anteriores se conservan con sus bytes originales en previous-deliverables/ dentro de:

`C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-public-users-p0-apply-retry-20261022/`

Evidencia: candidato/hash/tamaño, procedencia de CA, conninfo y recibos TLS, GET de proyecto, SQL y resultados de ambas capturas, guardas previas, recibo del intento único, stdout/stderr completos, NOTICE originales, comparaciones posteriores, incidencia local, inventarios de workspace y manifiesto de hashes. No se exportaron secretos.

Preservación: **1958 archivos preexistentes inventariados**; sólo se actualizaron los tres entregables pedidos, sin altas o eliminaciones de otros archivos. Candidato, rollback, V1, V2 y documentos ajenos conservaron sus hashes.

Contadores: apply=1; REVOKE ALL sobre users=2; DROP de las tres policies=3; transacción del candidato confirmada=1; rollback candidato=0; DML de producto=0; fixtures/cuentas/sesiones Auth/RPC de negocio=0; capturas SQL read-only=2; conexión de evidencia conninfo=1; GET metadata proyecto=2. Sin mutaciones Auth/Storage/Realtime, frontend, IA, deployment, R2_2–R2_5/R3, commit/push o limpieza destructiva. No se ejecutaron builds/tests frontend por este cambio exclusivo de privilegios.

**Cierre: contención P0 de public.users aplicada y postestado verificado.** El siguiente gate de seguridad queda disponible para revisión por separado. Las deudas de recipient legacy, consentimiento, overload de un UUID, QA productiva de B01 y demás dominios siguen abiertas.
