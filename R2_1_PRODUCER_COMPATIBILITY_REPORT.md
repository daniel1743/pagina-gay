# CHACTIVO V2 — R2_1 Producer and Consumer Compatibility

Owner: Daniel. Encargo `CHACTIVO_V2_R2_1_NOTIFICATION_LOCKDOWN_PREFLIGHT`. Fecha: **22-10-2026, America/Santiago**. Modo **APPLY_PREFLIGHT_ONLY**. Destino de referencia **uvggszuvxdrdbaaedqyr**. Producción sin mutaciones.

## 1. Conclusión

**La contención propuesta conserva la capacidad INSERT del servidor y el comportamiento propio de lectura, UPDATE y DELETE en la reproducción aislada.** El productor real `send_private_request` creó su notificación antes, después y tras revertir el cambio. Las otras dos RPC conservan su modelo de privilegios, pero sus journeys fallan antes de completarse por defectos previos reproducidos en las tres fases. No se certifican esos journeys, transporte Auth/JWT ni integración desplegada completa.

La captura de **2026-10-22T20:21:56.800560Z** y el recheck de **20:36:07.052180Z** coinciden exactamente en el catálogo revisado. Se inspeccionaron definiciones actuales, callers locales y las superficies desplegadas legítimamente observables. No se leyeron notificaciones o usuarios productivos ni se llamó a estas RPC en producción.

## 2. Tres productores actuales

| Función actual | Seguridad / owner / path | ¿Depende del INSERT del cliente? | Evidencia aislada |
| --- | --- | --- | --- |
| `send_private_request(uuid,text)` | DEFINER / postgres / public,auth,pg_temp | No dentro de la función; sigue requiriendo EXECUTE y sus validaciones propias. | Solicitud creada y exactamente una notificación visible para B en las tres fases. |
| `respond_private_request(uuid,boolean)` | DEFINER / postgres / public,auth,pg_temp | No dentro de la función. | Error **42702**, `column reference "conversation_id" is ambiguous`, idéntico antes/después/rollback. No se cuenta como journey exitoso. |
| `send_private_message`, nueve argumentos | DEFINER / postgres / public,auth,pg_temp | No dentro de la función. | Error **42702**, `column reference "client_id" is ambiguous`, idéntico antes/después/rollback. No se cuenta como envío exitoso. |

Las definiciones/source, ACL, owner, lenguaje, modo y path capturados se reprodujeron sin cambiar su código y permanecieron iguales. Los hashes completos están en [preestado](R2_1_FRESH_PRESTATE.json). postgres es **NOSUPERUSER/BYPASSRLS**, conserva INSERT y es owner de notifications; el REVOKE de anon/authenticated no le retira esa autoridad. PostgreSQL ejecuta una función SECURITY DEFINER con los privilegios de su owner: [CREATE FUNCTION](https://www.postgresql.org/docs/17/sql-createfunction.html).

Un probe adicional **sólo local**, `qa.trusted_notification_probe(uuid)`, confirmó `current_user=postgres`, superuser=false, BYPASSRLS=true e INSERT efectivo al invocarlo desde authenticated después del REVOKE. Complementa la prueba del productor real; no reemplaza funciones productivas ni certifica las RPC defectuosas. service_role también insertó en todas las fases; ese control privilegiado no prueba acceso de miembro.

Permanecen las deudas ya conocidas: recipient FK legacy; límites 300/500; rejected/declined; factory/reactivación sin aceptación; autoría y conflicto de mensajes. No se reparan aquí. Los dos errores 42702 observados ahora se registran para **R4**. No se interpretan como regresión del lockdown ni como funcionamiento válido del resto del flujo.

## 3. Callers del workspace

| Caller revisado | Comportamiento observado | Resultado para R2_1 |
| --- | --- | --- |
| `src/services/systemNotificationsService.js` | Lectura propia por user_id; marcado de una con id+user_id; todas con actor validado y is_read=false. | SELECT/UPDATE existentes se conservan y se ensayaron. NULL en is_read no satisface el filtro false: deuda de schema, no corregida. |
| El mismo servicio, creación/broadcast | Llama a `create_system_notification` y `admin_broadcast_system_notification`. | Ambas **ausentes del catálogo public actual**. Incompatibilidad previa; no se implementan ni despliegan desde migraciones históricas. |
| `src/services/userNotificationDispatchService.js` | En modo Supabase omite despacho Firebase con razón `supabase_notifications_are_server_side`; otras ramas/forceFirebase corresponden a legacy. | No introduce dependencia de INSERT Supabase cliente en la rama revisada. No se modifica el servicio. |
| `src/services/supabasePrivateChatService.js` | Lectura, marcado y borrado propios con identidad validada. | Conservados; no hay cambio de estos callers. |

La búsqueda `rg` en src, supabase, scripts y functions no identificó INSERT directo de cliente Supabase sobre notifications en los callers ejecutables revisados ni una llamada directa de fetch al INSERT REST de esa tabla. Se revisaron también las migraciones locales: sus definiciones históricas no prueban que estén desplegadas. El alcance de esa búsqueda no demuestra ausencia de consumidores externos o código generado indirectamente.

## 4. Despliegue observado, sin sesión ni requests de negocio

El inventario oficial `GET /v1/projects/uvggszuvxdrdbaaedqyr/functions` devolvió una Edge Function: **exchange-firebase-token**, ACTIVE, versión 5, verify_jwt=true. No se descargó su fuente ni se ejecutó. Es un inventario actual de esa superficie, no una auditoría de todos los productores o servicios externos. [Supabase: list all functions](https://supabase.com/docs/reference/api/v1-list-all-functions).

Se descargaron únicamente el HTML público de `https://chactivo.com/` y su entry `assets/index-bc764c90.js`, ambos HTTP 200, sin ejecutar JavaScript, iniciar sesión o leer datos de producto. SHA-256 del entry: `4504e61582c49df87d7839b5bbda3ecd9cc3c2a0069990dc133e80450fab47be`.

La inspección estática del entry encontró código Firebase de `systemNotifications` y colecciones de notificaciones. No contiene los literales de las dos RPC Supabase ausentes ni los dos patrones directos `.from("notifications").insert(` y equivalente con comillas simples. **No se infiere equivalencia entre el deployment y el workspace**, ni ausencia global de INSERT por no encontrar literales en un único bundle minificado. No se inventarió todo el grafo transitivo, workers, hosting privado o productores externos. Las observaciones, hashes y límites están en evidencia privada.

La compatibilidad estructural de los productores conocidos y los callers revisados permite preparar el candidato. No habilita producción, elimina incompatibilidades existentes o convierte esta revisión estática en una prueba de transporte.


### Hallazgo desplegado adicional: credenciales IA en código público

El scan final del entry público identificó **dos literales con formato de clave privada**, asociados estáticamente por sus usos a **OpenAI y DeepSeek**. No se verificó si son vigentes o auténticos, no se enviaron a proveedores ni se invocó un modelo. No se imprimen sus valores ni se incluyen en los entregables. La copia descargada se redactó de forma puntual; se preservan hash/tamaño originales recibidos, offsets y hash de la copia redactada. El archivo privado ahora contiene la copia redactada, no los bytes originales. `deployed-ai-credential-exposure.json` documenta las dos representaciones.

**CHACTIVO_V2_DEPLOYED_AI_CREDENTIAL_CONTAINMENT — P0 pendiente de verificación del owner.** Si corresponden a claves reales, requieren revocación/rotación pronta y eliminación del secreto del frontend, con uso de IA por adaptador servidor autorizado. No se rota ninguna clave ni cambia código desplegado en R2_1. Es una exposición independiente: no altera el preestado de notifications, no autoriza ampliar este packet y no queda resuelta por su PASS.

## 5. Ensayo y límites restantes

**18 comprobaciones por fase, 54 PASS**, más seis diagnósticos de producto separados y tres controles negativos de guardas. Antes/restaurado, INSERT propio/ajeno/por columnas/anon permitido; después, denegado con **42501**. Lectura propia por IDs exactos, exclusión de otro usuario, marcar una/todas, DELETE propio y protección de filas ajenas permanecieron iguales. El UPDATE amplio propio también permanece posible: es deuda deliberadamente reservada para **R2_3**.

La reproducción usa PostgreSQL 17.11 frente a 17.6 productivo. Los dos candidatos productivos se validaron mediante copias vinculadas al entorno local con sólo tres constantes sustituidas: identidad de destino, hash completo del catálogo local y hash local de invariantes. Todo el SQL de guardas y mutaciones es idéntico. El candidato productivo sin rebind **abortó correctamente** al intentar ejecutarse sólo en la base local. No se afirma que haya sido ejecutado con éxito en su destino productivo. Los detalles están en [resultados](R2_1_ISOLATED_TEST_RESULTS.json).

La futura matriz HTTP/Auth/JWT está **PREPARADA, NO EJECUTADA**. Requiere actores y datos autorizados; no permite fabricar cuentas o fixtures productivos. Un UPDATE sin error debe confirmar filas; error no equivale a empty/false. Las 19 tablas locales terminaron vacías tras ROLLBACK de cada fase y el servidor fue apagado.

## 6. P0 separado obligatorio

**CHACTIVO_V2_R2_PUBLIC_USERS_LEGACY_CONTAINMENT — P0/CRITICAL, pendiente.** Continúan la exposición de email y el INSERT cliente de public.users. R2_1 no los contiene ni los oculta: necesita un packet compatible propio de proyección/ACL/RLS y revisión de lectores, autores y productores legacy.

La FK actual de notifications sigue apuntando a public.users. Los fixtures de esa tabla fueron exclusivamente locales para reproducirla; no se propone crear espejos de identidad en producción. La contención de public.users debe coordinar esa dependencia y el posterior R2_3 de recipient canónico. **R2_1 puede cerrar INSERT cliente de notifications sin esperar esa reconciliación**, pero su PASS no cierra el otro P0. No se realiza mutación de users ni R2_3 en esta tarea.

Evidencia privada: `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r2-1-notification-preflight-20261022/`. Producción: **cero mutaciones, cero filas de negocio leídas y cero RPC de producto**.
