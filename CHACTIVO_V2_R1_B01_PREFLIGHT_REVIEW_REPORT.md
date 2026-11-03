# CHACTIVO V2 — R1 B01 Preflight Review

Owner: Daniel. Encargo `CHACTIVO_V2_R1_B01_PREFLIGHT_REVIEW`, fase `R1_B01`. Fecha: **22-10-2026, America/Santiago**. Destino solicitado: `uvggszuvxdrdbaaedqyr`. Alcance exclusivo de cambio evaluado: `public.is_conversation_member(uuid,uuid)`. **REVIEW/PREFLIGHT ONLY, sin apply.**

## 1. Veredicto

**B01_PREFLIGHT_FAIL. No se obtuvo el catálogo fresco y no se cumplen todas las guardas para presentar una autorización de apply.** Los hashes de hotfix y rollback coinciden exactamente con los congelados. La revisión local contra AF2 confirma su alcance, la reparación de recursión propuesta y el límite real de su protección anti-oráculo; no certifica el estado remoto del 22-10.

Hay dos impedimentos independientes: falta la evidencia fresca de definición/owner/ACL/dependencias, y el hotfix permite consultar la membresía de otro usuario cuando el actor pertenece activamente a la misma conversación. Esa excepción no satisface literalmente el requisito actual «actor A cannot probe actor B conversation membership». No se redefine ese requisito ni se modifica el artefacto congelado para hacer pasar el gate.

El rollback conserva la lógica anterior, con una distinción adicional: los bytes LF de su cuerpo difieren de los CRLF internos del cuerpo AF2. Su hash histórico normalizado sí coincide. La restauración byte exacta y la equivalencia normalizada no deben presentarse como la misma comprobación.

**No se emiten B01_PREFLIGHT_PASS, B01_DRIFT_DETECTED ni B01_READY_FOR_EXPLICIT_APPLY_AUTHORIZATION.** Falta de observación no prueba drift ni ausencia de drift. No se entrega un nuevo packet ejecutable de apply: la condición «si y sólo si todas las guardas pasan» no se alcanzó. B01 aplicado por este trabajo=0. Su último estado físico certificado sigue siendo el corte AF2; su estado actual no fue recapturado.

## 2. Canal de catálogo: comprobación actual

La autorización de este encargo permite inspección remota de solo lectura; la prohibición de apply mantiene fuera CREATE/GRANT/REVOKE y demás mutaciones. Se preparó únicamente una captura de metadatos con transacción `REPEATABLE READ READ ONLY`, timeouts locales y ROLLBACK. No consulta filas de negocio ni invoca helpers/RPC de producto. **Ningún statement de esa captura llegó a ejecutarse.**

| Vía comprobada | Resultado actual |
| --- | --- |
| Herramientas y recursos MCP | Sin herramienta SQL/Supabase ni recursos/plantillas de catálogo expuestos. |
| Configuración local | `supabase/.temp/project-ref` contiene el destino esperado; es configuración local, no una prueba del servidor. No hay variables de proceso de conexión/PAT entre los nombres comprobados. No se abrieron archivos .env ni almacenes de credenciales. |
| CLI instalada | Supabase 2.62.10; su ayuda no ofrece `db query`. No se actualizó la instalación global. |
| CLI oficial portable | Supabase **2.121.0**, descargada exclusivamente a temporal. Ofrece `db query --linked` mediante Management API. ZIP SHA-256 `2606459be86e12e03fb6f6b9aa12a02aa00cfe21374857ec837a09c70b837eca`, coincidente con el digest de la API oficial de GitHub. Binario SHA-256 `aed2aedd9e367549307d038b770e505b288225958e2e81bfe5db53fa6a01c148`. |
| Primer comando portable | Rechazado por validación de argumentos: `--project-ref` necesita `--linked`. No envió consulta. Se conservó el diagnóstico. |
| Segundo comando portable | Con `--linked --project-ref uvggszuvxdrdbaaedqyr --file capture-readonly.sql --output json`: exit 1, stdout vacío, error **IPv6 is not supported on your current network**. El fallo ocurre antes de leer/enviar el SQL. |
| Navegador / Computer Use | El runtime no inicia: `failed to write kernel assets ... (os error 3)`, tanto en el punto de entrada de navegador como en la inicialización de la habilidad. No hubo navegación, login ni SQL Editor operado. |

El intento con `--linked` se registró entre **2026-10-22T17:42:47.018639Z y 17:42:54.263755Z**. Son tiempos del intento local, no timestamps de una captura de PostgreSQL. No hay resultado `pg_get_functiondef` nuevo, recibo de transacción ni confirmación nueva de host/owner/ACL.

Se revisó el código oficial de la CLI para explicar el fallo: antes de su llamada Management API resuelve la conexión vinculada; esa ruta puede preparar un rol temporal si logra continuar. La ejecución observada se detuvo en IPv6. No se hizo `supabase link`, no se configuró un pooler ni se continuó por una ruta que pudiera crear ese rol. También se revisó una implementación anterior de `db query`; comparte la resolución previa de conexión, por lo que no se descargó/ejecutó otro binario. No se extrajo el PAT de Credential Manager, no se probaron passwords ni se deshabilitó TLS. [Implementación oficial 2.121.0](https://github.com/supabase/cli/blob/v2.121.0/apps/cli/src/commands/db/query/query.handler.ts).

La captura de solo lectura queda preparada en evidencia privada para un canal de catálogo operativo. Su SQL no se validó mediante ejecución local o remota. No se transforma la falta de ese canal en un PASS usando AF2, OpenAPI o pruebas RPC con datos.

## 3. Artefactos congelados y baseline separada

| Archivo completo, recalculado | SHA-256 |
| --- | --- |
| `CH01_B01_RLS_RECURSION_HOTFIX.sql` | `75e4f669936d020185976909721d60b1629bb547a66ecd18322083cb88696e65` |
| `CH01_B01_RLS_RECURSION_HOTFIX_ROLLBACK.sql` | `a8c76fd0644c9bc01ff5d88348a13e74bb49c41d55c87de38b5b90d75efa4fd7` |

Ambos MATCH, sin editar. El hotfix contiene un CREATE OR REPLACE y REVOKE/GRANT exclusivamente de la firma de dos UUID; el rollback contiene un CREATE OR REPLACE y cuatro GRANT de esa misma firma. No incluyen DML, modificación de policies, tablas o sobrecarga de un UUID. Sus archivos completos y sus cuerpos SQL tienen hashes distintos por definición: no intercambiarlos.

La comparación disponible usa **AF2, captura owner del 20-10-2026 21:39:55.328950Z**, no una lectura nueva. Se verificó de nuevo el catálogo canónico local, SHA-256 `0b3a63591ab627693b69d682521ce014d92d58aeb795000ea6ca7f6f2597f5ed`, y la definición objetivo incluida en él.

| Propiedad | AF2, histórico | Verificación fresca |
| --- | --- | --- |
| Identidad | public.is_conversation_member(uuid,uuid), OID 25784 | NO OBTENIDA |
| Argumentos / retorno | target_conversation_id uuid, target_user_id uuid / boolean | NO OBTENIDA |
| Lenguaje / volatilidad | SQL / STABLE | NO OBTENIDA |
| Seguridad / owner | INVOKER / postgres | NO OBTENIDA |
| search_path | public | NO OBTENIDA |
| EXECUTE explícito | PUBLIC, postgres, anon, authenticated, service_role; sin grant option | NO OBTENIDA |
| EXECUTE efectivo cliente | anon/authenticated/service_role=true en evidencia AF2 | NO OBTENIDA |
| SHA-256 de pg_get_functiondef exacto | `525c43ba965b0efca424f0fc7aa02ec594a780664b2e64a6ca1878fa323685c4` | NO OBTENIDO |

No hay comparación de drift actual posible. La aplicabilidad contra AF2 es una conclusión local condicionada: no autoriza aplicar por coincidencia de nombre o por conservar el mismo modo INVOKER. Una definición/owner/ACL/dependencia material inesperada al recapturar exige STOP.

## 4. Guarda anti-oráculo: alcance comprobado por lectura

Sea `M(H,U)` la existencia de una membresía activa, `left_at IS NULL`. Para un actor A autenticado con UID no NULL y target B distinto, el hotfix calcula:

`M(H,B) AND M(H,A)`

Por tanto, un no miembro C obtiene false para B miembro, ausente o retirado. Un A que sí pertenece a H obtiene true si B está activo y false si B no lo está. **Ese par de resultados distingue la membresía de B dentro del hilo compartido.** Es un contraejemplo estático del requisito absoluto; no un exploit ejecutado contra producción ni un cambio remoto detectado.

Si la regla buscada fuese impedir consultas de un actor ajeno al hilo, el cuerpo congelado expresa esa protección. Si se exige impedir toda consulta A→B, incluso entre miembros activos, el cuerpo no la satisface. El packet anterior ya documentaba la primera semántica; no constituye permiso para reducir silenciosamente la regla del encargo actual. Es necesario fijar cuál se exige antes de habilitar una autorización de apply; no se alteró el hotfix ni se amplió B01.

Casos límite revisados: target NULL usa auth.uid(); target o conversación inexistentes producen false para un actor legítimo; un target retirado produce false; un actor retirado no obtiene facultad de consultar a otro mediante esta firma. Anon pierde EXECUTE y debe recibir error de permisos, no éxito false/empty simulado. Revocar `anon` no implementa elegibilidad para cuentas Auth anónimas que usan `authenticated`.

Con `service_role` y `auth.uid()=NULL`, un target explícito que sí es miembro produce **SQL NULL**, por la lógica ternaria de `target_user_id=auth.uid()`. Un target ausente produce false. Ese rol sólo sirve como control diagnóstico privilegiado, nunca como prueba de permisos cliente. El cuerpo no debe describirse como «siempre false sin UID» ni como «service_role siempre true».

La inspección del valor booleano no demuestra indistinguibilidad temporal o de errores. No se ejecutaron pruebas de actores, canales HTTP o temporización; esa parte conserva estado pendiente.

## 5. Dependencias, recursión y sobrecarga separada

El inventario local AF2 aporta **siete policies distintas** con dependencia registrada hacia la firma de dos UUID, **ocho ocurrencias** porque `private_messages_sender_update` la referencia en USING y CHECK:

| Tabla | Policies que dependen de dos UUID |
| --- | --- |
| conversation_members | conversation_members_member_select; conversation_members_self_insert |
| conversations | conversations_member_select |
| private_messages | private_messages_member_select; private_messages_member_insert; private_messages_sender_update |
| private_message_receipts | private_message_receipts_member_select |

Se conservaron roles, comando, permissive, USING y CHECK en `dependency-graph.json` y `policy-dependency-report.md`. Hay cuatro policies distintas que usan la sobrecarga de un UUID; se inventarían sin cambiarlas. Los cuerpos public `send_private_message` y `mark_private_message_receipts` contienen llamadas a dos UUID: son referencias de texto, no una prueba de dependencia registrada en pg_depend. No se invocaron porque escriben datos. SQL en cadenas, SQL dinámico y callers externos pueden no estar representados en pg_depend; no se certifica su ausencia.

La recursión previa es estructural: una policy de conversation_members llama al INVOKER, cuyo SELECT vuelve a conversation_members bajo RLS. En AF2, postgres es **BYPASSRLS=true y superuser=false**; la tabla pertenece a postgres, RLS=true y FORCE=false. Bajo ese contexto, el nuevo DEFINER lee la tabla sin reevaluar sus policies. auth.uid() en AF2 sólo lee settings de request y no vuelve al helper. El recorrido relevante se corta bajo esas condiciones. Deben recapturarse owner/atributos/tabla/auth.uid() y ejecutar el ensayo antes de certificar que el grafo actual termina. [Seguridad de filas en PostgreSQL 17](https://www.postgresql.org/docs/17/ddl-rowsecurity.html).

La sobrecarga `public.is_conversation_member(uuid)` es SQL STABLE DEFINER, search_path public, y omite left_at en AF2. Hash exacto de definición: `1b0f6afb7d8e078d870e8a6249469807cf9eb566268ebcc54952d0e05ae394da`. Es **SEPARATE_DEBT**: ninguna corrección aquí y ninguna invariancia remota actual comprobada. Sus policies OR pueden mantener una lectura más amplia aunque la firma de dos argumentos se repare.

«Un único objeto DDL modificado» no significa «ninguna dependencia cambia de comportamiento»: eliminar la recursión, restringir consultas y revocar EXECUTE cambia deliberadamente la evaluación de consumidores. Si se exige efecto observable cero fuera del helper, B01 no puede satisfacer esa condición literal. La revisión separa ese efecto previsto de cualquier modificación prohibida a las definiciones/ACL de consumidores.

El wrapper histórico sigue siendo insuficiente para un apply guardado: precheck sólo de modo/config, sin hash completo/owner/ACL; postcheck de cinco nombres, sin invariancia completa de expresiones/roles. No se convirtió en wrapper aprobado. El antiguo 21 de policies era un subconjunto; AF2 tiene 87 public. Tampoco seis tablas Realtime históricas son el total AF2 de ocho. Esas diferencias de cobertura no se etiquetan como drift nuevo.

## 6. Rollback: lógica, bytes y ACL

El rollback sólo afecta la firma objetivo. Conserva owner y permisos preexistentes mediante CREATE OR REPLACE y vuelve a conceder EXECUTE a PUBLIC/anon/authenticated/service_role. **No restaura por sí solo un owner cambiado ni elimina grants nuevos**. Para certificar ACL exacta se necesita preestado fresco completo, grantors, grant options y rutas de herencia; no basta enumerar cinco roles. [CREATE FUNCTION, PostgreSQL 17](https://www.postgresql.org/docs/17/sql-createfunction.html).

| Representación comprobada localmente | SHA-256 |
| --- | --- |
| Definición AF2 completa, UTF-8 exacto | `525c43ba965b0efca424f0fc7aa02ec594a780664b2e64a6ca1878fa323685c4` |
| Misma definición, sólo CRLF/CR→LF | `98e16cb704ae67e3ba3500aed695aea05564284a5a1f8babe8437b5981032f9a` |
| prosrc AF2 exacto, CRLF internos | `01ba67f08e1aa097079c4cfe104e88af7a03a4af809dde97f144d9d37ce5734c` |
| Cuerpo del rollback congelado, LF | `fba387ef6cefbee4d36af9e534b6e3df74b46c84d91213dde5d52b2ac307643f` |
| Ambos cuerpos, whitespace colapsado + trim histórico | `04115580a13c829bf36ccc0e538c76e5617367011db4adc8e2f5f534984c44b6` |
| Cuerpo hotfix exacto, LF | `5fef916d3975694a092bfd2335833fb3164562213c31c7142e487d55d938e5f6` |
| Cuerpo hotfix, whitespace colapsado + trim histórico | `cff13ab3741a8282f35a18527141f672a4a417e83dbd95339afc365be538f6fe` |

La normalización LF no recorta ni agrega LF final; se conservan por separado los bytes originales. El valor histórico 04115580… queda reproducido como **hash normalizado**, no como hash crudo de prosrc. La comparación de los dos cuerpos revisados no encontró diferencias salvo CRLF/LF; no se extrapola el colapso de whitespace como algoritmo general de equivalencia SQL, porque podría cambiar literales.

Si el gate exige bytes originales, el rollback congelado no restaura el prosrc CRLF exacto de AF2. Si exige contrato normalizado, esa equivalencia local sí está comprobada; aún faltan preestado actual y ensayo autorizado. No se ejecutó rollback ni se presenta un hash esperado como si fuese una lectura posterior. El detalle queda en `rollback-verification.md`.

Una reversión futura posterior al commit requiere su criterio/autorización de ventana y guarda de postestado para no sobrescribir otro cambio. Antes del commit, un fallo de guarda requiere aborto de la transacción. Este rollback restaura también la deuda INVOKER/PUBLIC/anon; no es rollback Step2 ni del frontend y no elimina datos.

## 7. Plan de actores y guardas de aceptación

Se preparó `actor-test-plan.md`, **no ejecutado**. Define A/B activos en H, C no miembro, L retirado, X sin fila y H0 inexistente. No se crearon cuentas, sesiones o fixtures ni se comprobó que existan actores actuales utilizables. Una futura ejecución necesita actores/entorno autorizados; este encargo no autoriza escribir fixtures productivos.

| Grupo | Resultado previsto por el hotfix congelado / comprobación pendiente |
| --- | --- |
| anon | EXECUTE denegado para hilos existentes/inexistentes; registrar SQLSTATE y respuesta HTTP real. |
| A/B propios, target NULL o propio | true para activos, sin recursión desde policies. |
| C no miembro / L retirado | false propio y al consultar target ajeno. |
| A consulta B activo vs X ausente / L retirado | true vs false: contraejemplo que impide PASS de la prohibición absoluta. |
| Conversación inexistente o NULL | false para actor legítimo. |
| service_role sin sub | NULL para target activo explícito; false para ausente o NULL; sólo diagnóstico. |
| Sobrecarga un UUID y lecturas OR | Invariancia de definición, sin asumir denegación global a retirados. |
| Snapshot físico | Una sola función modificada en una futura ventana; owner/firma conservados, cero cambios a policies, tablas, datos y overload un UUID. |

Las pruebas deben distinguir helper de la composición completa RLS/ACL, clientes de service_role y errores de false/empty. Calls de receipts/send no se ejecutan como lecturas porque mutan. La matriz detallada contempla respuesta, error, identidad/rol, scopes de prueba, inexistentes/retirados y controles de tiempo sin inventar una garantía de tiempo constante.

## 8. Evidencia entregada y preservación

Directorio privado: `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r1-b01-review-20261022/`.

| Artefacto solicitado | Estado real |
| --- | --- |
| fresh-target-definition.sql.txt | **NOT_CAPTURED**: marcador explícito de ausencia, no definición ni SQL. AF2 se guarda aparte. |
| fresh-target-definition.sha256 | **UNAVAILABLE**: no se fabrica hash actual. El marcador no es un hash de función. |
| owner-acl-security.json | Estado fresco null/NOT_CAPTURED; baseline AF2 etiquetada por separado. |
| dependency-graph.json | Estado fresco null/NOT_CAPTURED; aristas, multiplicidad y fuentes AF2 explícitas. |
| policy-dependency-report.md | Revisión local, siete policies directas y cuatro de una-arg, límites y recursión condicionada. |
| overload-inventory.md | Inventario AF2 y deuda separada; no certificación fresca. |
| frozen-hotfix.sha256 | MATCH del archivo completo intacto. |
| frozen-rollback.sha256 | MATCH del archivo completo intacto. |
| semantic-diff.md | Delta local, contraejemplo A→B y semántica NULL. |
| actor-test-plan.md | Preparado; cero casos runtime ejecutados. |
| rollback-verification.md | Equivalencia normalizada, diferencia cruda y límites de ACL documentados. |

Se conservan además `capture-readonly.sql`, resultados/stdout/stderr de los dos comandos, procedencia/digest de CLI portable, baseline de definiciones separada, hashes por representación, `review-result.json`, inventarios del workspace y manifiesto de evidencia. No hay captura fresca simulada. Los tres primeros artefactos de estado ausente no satisfacen el gate de captura; su presencia física no lo convierte en completado.

**1.739 archivos preexistentes inventariados conservan su hash y ubicación**, excluyendo .git, dependencias y salidas de build declaradas. Única adición de workspace de esta fase: este informe. La herramienta portable, consulta y evidencia quedan en temporal. No se alteraron V1, frontend aprobado, receptor, contratos, capabilities, artefactos B01 congelados o documentos históricos; sin reset, stash, limpieza destructiva, commit o push. No se repitieron pruebas/build de frontend por una revisión documental que no cambia su fuente.

Contadores: SQL remoto ejecutado=0; catálogo fresco obtenido=0; B01 apply/rollback=0; DDL/DML/GRANT/REVOKE=0; RPC negocio=0; cuentas/sesiones/roles creados por el agente=0; cambios Auth/Storage/Realtime=0; imports reales=0; deploy/DNS/cutover=0; commit/push/envío Lovable=0. Hubo intentos de resolución de conexión CLI, descargas oficiales y lectura de documentación; no se afirma que no existiera tráfico auxiliar de la CLI hacia servicios remotos.

Para continuar hacen falta una captura actual por un canal de catálogo operativo y resolver el criterio A→B y la equivalencia exigida al rollback. Después corresponde repetir la evaluación de todas las guardas y preparar una envoltura de ejecución completa, antes de presentar cualquier autorización separada de apply. El permiso actual no se amplía y las autorizaciones históricas no se reutilizan. G-CATALOG permanece cerrado para el corte AF2; no se certifican backend, privados V2 o producción.

**Estado emitido: B01_PREFLIGHT_FAIL.**
