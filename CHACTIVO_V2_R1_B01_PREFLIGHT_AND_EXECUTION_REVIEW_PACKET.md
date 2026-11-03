# CHACTIVO V2 — R1 B01 Preflight and Execution Review Packet

Owner: Daniel. Fase siguiente: `CHACTIVO_V2_R1_B01_PREFLIGHT_AND_EXECUTION_REVIEW`. Preparado el **22-10-2026, America/Santiago**, después del PASS de importación canónica frontend. Estado: **READY_FOR_REVIEW_ONLY**. SQL ejecutado=0; apply autorizado por este encargo=NO.

## 1. Prerrequisito y alcance propuesto

El checkpoint frontend está en `v2-integration/approved/`: 349 archivos, equivalencia exacta con `CHACTIVO_V2_R0_BOUNDED_FIXES_SOURCE.zip`, SHA-256 `0cec88953c77d7f19c450c809b51f9e6f142ba20dd361805487247f49e456aaa`. Instalación congelada Bun 1.3.3, typecheck, 18/18 archivos y 165/165 pruebas, y build PASS. Evidencia: [informe de importación](CHACTIVO_V2_CANONICAL_FRONTEND_IMPORT_REPORT.md).

La operación futura propuesta afecta exclusivamente a **`public.is_conversation_member(uuid,uuid)`** del proyecto `uvggszuvxdrdbaaedqyr`: modo DEFINER acotado, guarda anti-oráculo, search_path y EXECUTE de esa firma. No se cambia su firma ni resultado. No incluye la sobrecarga de un argumento, policies, grants de tablas, DML, status, B03, notificaciones, foto/reveal/álbum, Esencias, push, IA, Auth, Storage, publicación Realtime, importación histórica o frontend. Step2 sigue aceptado: no repetir Window A, Step2 o su rollback.

Este documento es preparación local de revisión. **No concede autorización de SQL ni inicia R1 remoto.** El permiso de importación frontend y las autorizaciones históricas no se reutilizan para aplicar B01 en este encargo. No se solicita confirmación de apply aquí.

## 2. Artefactos existentes preservados

Hashes SHA-256 recalculados localmente; ningún archivo congelado fue modificado:

| Artefacto | SHA-256 |
| --- | --- |
| [Hotfix congelado](CH01_B01_RLS_RECURSION_HOTFIX.sql) | `75e4f669936d020185976909721d60b1629bb547a66ecd18322083cb88696e65` |
| [Rollback congelado](CH01_B01_RLS_RECURSION_HOTFIX_ROLLBACK.sql) | `a8c76fd0644c9bc01ff5d88348a13e74bb49c41d55c87de38b5b90d75efa4fd7` |
| [Packet de ejecución histórico](CH01_B01_RLS_HOTFIX_EXECUTION_PACKET.sql) | `1f4053aa5a0b2365587c10f2a934d403c66153cf5cba794ceb54e531cfbfd96d` |
| [Delta esperado histórico](CH01_B01_RLS_HOTFIX_EXPECTED_DELTA.json) | `ae6d3948f79b334410ed6f06217cedf7e7f1759ba2901dde9a60db0744ba5c66` |

Cada hash corresponde a su archivo completo; el hash del hotfix no identifica el wrapper de ejecución. No se genera ni sustituye SQL en esta preparación.

Baseline física más reciente aportada: AF2, captura del owner **20-10-2026 21:39:55.328950 UTC**. La firma de dos argumentos era SQL STABLE, SECURITY INVOKER, owner postgres, search_path public; EXECUTE para PUBLIC, anon, authenticated, postgres y service_role. Hash de `pg_get_functiondef` exacto: `525c43ba965b0efca424f0fc7aa02ec594a780664b2e64a6ca1878fa323685c4`. No confundirlo con el hash de `prosrc` del delta histórico. **No es una lectura remota del 22-10 ni certifica el estado actual.** G-CATALOG permanece cerrado para aquel corte.

## 3. Hallazgos para revisar antes de ejecutar

El hotfix sigue siendo semánticamente aplicable al estado AF2 observado. Su cuerpo limita la consulta de un target ajeno a un llamante que sea miembro activo de esa conversación; comprueba left_at en ambas comprobaciones. Retira EXECUTE PUBLIC/anon y conserva authenticated/service_role y owner. No modifica consentimiento o elegibilidad.

El wrapper histórico existente **no basta por sí solo como preflight completo**: su guarda previa compara `prosecdef` y `proconfig`, pero no valida cuerpo/hash, owner y ACL completos. Su post-verificación comprueba modo, search_path, algunos permisos efectivos y cinco policies por nombre; contar cinco policies no demuestra que sus expresiones/roles sean idénticos. Su transacción no acredita ausencia de cambios concurrentes externos en todos los objetos.

El delta histórico también contiene una comprobación global `count(*)` de policies public asociada a 21. AF2 capturó **87 policies public**, y las 21 históricas eran un subconjunto. No exigir 21 como total actual ni atribuir la expansión de visibilidad a drift. Sus seis entradas Realtime históricas tampoco son el inventario completo de ocho de AF2. Se preserva el JSON original y se documenta esta interpretación.

En la fase de revisión siguiente se debe fijar una envoltura/runner de guardas y evidencia que cubra esas carencias, manteniendo intactos hotfix y rollback. Este documento **no declara el wrapper histórico listo para ejecutar sin esa revisión**, ni certifica una nueva envoltura que todavía no existe.

Los documentos históricos de runtime amplio que proponen usuarios, mensajes o buckets no amplían este alcance. No invocar `send_private_message`, factories, Auth Admin o Storage como prueba incidental de B01.

## 4. Secuencia de revisión y futuro preflight

1. Identificar canal SQL y destino inequívoco por evidencia de proyecto/host del owner o canal autorizado. `current_database()=postgres` y una etiqueta expected_project_ref no prueban por sí solos el destino. No buscar passwords/PAT ni extraer credenciales de almacenes del sistema como parte de esta preparación.
2. Recapturar por un canal expresamente autorizado firma, lenguaje, estabilidad, definición exacta/prosrc, owner, modo, search_path, ACL explícita y efectiva, rol ejecutor y dependencias de la firma. Comparar con AF2 y los artefactos congelados. No basta el nombre del objeto.
3. Capturar baseline de la sobrecarga de un argumento y objetos consumidores relevantes para comprobar invariantes: policies con roles/comando/USING/WITH CHECK, RLS, grants, constraints, índices, triggers y publicación. Conservar alcance y conteos separados del subconjunto CH-01.
4. Fijar control de concurrencia y guardas de transacción que revaliden la identidad completa del objeto justo antes del cambio, con ventana y criterios de fallo explícitos. Guardar definición/ACL previas y rollback específico; ensayar la envoltura revisada en entorno aislado sin asumir que resultados históricos sean ensayos nuevos.
5. Preparar actores/fixtures autorizados y pruebas exactas antes de pedir autorización final de ejecución. No crear sesiones, cuentas o filas ahora. Si sólo hubiera fixtures nuevos, su escritura/cleanup requiere alcance propio; el packet B01 no incorpora negocio real.
6. Sólo después de revisión, destino/preflight/guardas PASS y autorización específica de apply, una ejecución futura podría usar el hotfix congelado en una transacción y registrar pre/post/recibo de commit. Ante drift no explicado, firma/owner/ACL inesperados o falta de canal, detener esa operación y re-preparar.

Preflight remoto de estas filas: **NO EJECUTADO**. Canal SQL actual: **NO COMPROBADO**. Actores disponibles: **NO COMPROBADOS**. No se hereda como estado actual el bloqueo de canal del 20-10.

## 5. Aceptación y rollback a delimitar en R1

| Prueba futura | Criterio de aceptación acotado |
| --- | --- |
| A y B, miembros activos del hilo | Helper propio y uso desde policies sin recursión; resultado conforme al fixture. |
| C, no miembro, consulta target ajeno miembro | false para el helper de dos argumentos; no oráculo de membresía. |
| Miembro consulta otro miembro del mismo hilo | Semántica prevista por el hotfix: permitido dentro de esa membresía activa; no confundirlo con acceso global. |
| target NULL / propio / ajeno y left_at | Casos diferenciados con identidad real y resultados esperados publicados antes del ensayo. |
| anon | EXECUTE de la firma de dos argumentos denegado; error de permisos no se transforma en false/empty de producto. |
| Snapshot físico post | Un único objeto función modificado; definición/modo/search_path/ACL esperados, owner/firma conservados y cero deltas ajenos. |
| Sobrecarga de un argumento y policies OR | Permanecen idénticas; su lectura más amplia/left_at es deuda separada, no un PASS de privacidad global. |

Los ensayos deben distinguir roles cliente de postgres/service_role y usar canales/actores autorizados. Este packet no declara pruebas runtime nuevas.

Antes de commit, una guarda fallida exige aborto de la transacción. Un rollback posterior al commit requiere el criterio y permiso de la futura ventana, comprobar que no sobrescribe otro cambio de definición y utilizar exclusivamente el rollback B01 congelado. Éste restaura INVOKER y EXECUTE PUBLIC/anon, **incluida la recursión/deuda anterior**; no es un rollback del frontend o de Step2 y no elimina datos nuevos. Tras rollback se compara definición/owner/ACL con el snapshot previo; no basta un mensaje de éxito.

## 6. Estado de salida

**Packet documental de R1 preparado para revisión separada.** Pendientes: evidencia fresca del destino/estado, envoltura de guardas completa, ensayo y actores acotados, y autorización específica de ejecución. El frontend canónico permite comenzar esa revisión; no resuelve esas condiciones.

B01 no aplicado por este trabajo. Aun con un futuro PASS B01, seguirían pendientes consentimiento B03, status, privacidad, onboarding, mensajes, foto/reveal y las demás verticales. Ninguna capacidad se vuelve disponible por preparar este documento.
