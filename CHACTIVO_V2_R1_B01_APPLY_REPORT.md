# CHACTIVO V2 — R1 B01 Apply Report

Owner: Daniel. Encargo `CHACTIVO_V2_R1_B01_APPLY`, fase `R1_B01`, **AUTHORIZED_APPLY**. Fecha: **22-10-2026, America/Santiago**. Proyecto exacto: **uvggszuvxdrdbaaedqyr**. Objeto exclusivo: **public.is_conversation_member(uuid,uuid)**.

## 1. Resultado

**B01_APPLIED; B01_POSTSTATE_PASS; B01_RUNTIME_PARTIAL.** El hotfix congelado se ejecutó una vez dentro de la transacción guardada, pasó las comprobaciones anteriores y posteriores y quedó confirmado mediante COMMIT y una captura independiente posterior. El helper es ahora SECURITY DEFINER y anon no tiene EXECUTE. Los objetos ajenos cotejados permanecen iguales.

Las **nueve comprobaciones runtime ejecutadas** produjeron los resultados esperados, incluidas cuatro consultas bajo RLS sin error de recursión y la denegación de anon. La cobertura es **parcial**: hay cero membresías activas y cero retiradas, por lo que no existen fixtures A/B activos o L retirado para ejecutar la matriz completa. No se fabricaron usuarios o datos.

**No se emiten B01_RUNTIME_PASS, R1_B01_COMPLETE ni READY_FOR_R2_REVIEW.** No se inició R2. No se ejecutó rollback B01 después del commit ni se necesita interpretar una autorización para ello. No hubo fallo inesperado en las comprobaciones ejecutadas.

La autorización explícita de Daniel identifica el alcance y los hashes usados. Sustituye la espera de autorización del [preflight anterior](CHACTIVO_V2_R1_B01_PREFLIGHT_RECOVERY_REPORT.md), que se conserva intacto como historia. No autoriza cambiar el helper de un UUID, policies, tablas, Step2/Window A, B03, otros dominios, frontend o despliegue.

## 2. Destino, preestado y artefactos exactos

Se confirmó por HTTPS el recurso del proyecto con id/ref `uvggszuvxdrdbaaedqyr` y host `db.uvggszuvxdrdbaaedqyr.supabase.co`. Se reutilizó la autenticación existente de Supabase CLI en memoria, sin exportar credenciales, deshabilitar TLS o crear roles. La recaptura obligatoria se hizo mediante el endpoint oficial de solo lectura, con `supabase_read_only_user` y transaction_read_only=on. [Supabase: read-only query](https://supabase.com/docs/reference/api/v1-read-only-query).

**Preestado inmediatamente anterior al apply: 2026-10-22T18:44:41.360231Z**, 15:44:41.360231 Chile. Coincidió con el preflight revisado, incluidos el conjunto de dependencias, permisos efectivos y objetos relacionados. La primera comprobación de esta tarea, a las 18:42:36.079649Z, quedó archivada por separado.

| Guarda actual antes de escribir | Resultado |
| --- | --- |
| Identidad | public.is_conversation_member(uuid,uuid), OID 25784 |
| Definición UTF-8 exacta | `525c43ba965b0efca424f0fc7aa02ec594a780664b2e64a6ca1878fa323685c4` |
| prosrc UTF-8 exacto | `01ba67f08e1aa097079c4cfe104e88af7a03a4af809dde97f144d9d37ce5734c` |
| Modo / owner / volatilidad | INVOKER / postgres / STABLE |
| Owner BYPASSRLS / superuser | true / false |
| conversation_members | Owner postgres; RLS=true; FORCE=false |
| EXECUTE explícito | PUBLIC, postgres, anon, authenticated, service_role; grantor postgres; sin grant options |
| Datos de entorno cotejados | 5 funciones, 17 policies, 4 relaciones, 31 roles, 25 membresías y 62 aristas distintas |
| Comprobación de concurrencia | Sin otro DDL activo o lock de objeto sobre el helper observado en el sondeo; no se afirma exclusión universal |

Los cuatro hashes exigidos coincidieron, sin editar sus archivos:

| Artefacto | SHA-256 |
| --- | --- |
| Hotfix congelado, **1.113 bytes ejecutados exactos** | `75e4f669936d020185976909721d60b1629bb547a66ecd18322083cb88696e65` |
| B01_APPLY_REVIEW_DRAFT.sql, envoltura revisada | `c6dbd9e97db6ec1b1bb6f723ae02cd6fe074a616b3e4ceb8ca283af168e63851` |
| B01_CURRENT_STATE_ROLLBACK_DRAFT.sql, referencia no ejecutada | `e896661ae96d7ab0dc0c3fa854a65caa5c026cc38bb1752ee687074fed94f812` |
| Rollback histórico, referencia no ejecutada | `a8c76fd0644c9bc01ff5d88348a13e74bb49c41d55c87de38b5b90d75efa4fd7` |

## 3. Transacción y confirmación

Se usó el endpoint oficial `POST /v1/projects/{ref}/database/query`, autorizado para esta escritura delimitada. No se usó la CLI vinculada ni una conexión que requiriese crear un rol. [Supabase: run query](https://supabase.com/docs/reference/api/v1-run-a-query).

La transacción mantuvo BEGIN, los SET LOCAL/timeouts, el advisory lock revisado, todas las guardas de preestado, el hotfix congelado exacto y todas las guardas de postestado, antes de COMMIT. **Ninguna guarda revisada fue retirada o debilitada.** La verificación incluyó source, atributos, owner, ACL explícita/resuelta, permisos efectivos cliente y las invariantes del catálogo capturado.

Para obtener la evidencia requerida antes del commit, el envío incorporó además una comprobación de solo lectura de columnas/constraints/índices/triggers de las cuatro tablas y un SELECT de catálogo al final de la transacción. Se conservaron todos los bytes y statements de la envoltura revisada en su orden original. El archivo revisado y el hotfix no se modificaron. **El envío instrumentado tiene un hash propio**, distinto del de la envoltura:

`authorized-execution-payload.sql`: SHA-256 **1f06b421e418c11ba596d2d2eef6dfe6f724017815c30cffe906766ffae459c8**.

| Recibo observado | Valor |
| --- | --- |
| Intentos de apply / reintentos | **1 / 0** |
| Transacción PostgreSQL | **1479** |
| Catálogo precommit, reloj servidor | **2026-10-22T18:44:43.334596Z** |
| Resultado HTTP del envío | **201, éxito**, con catálogo precommit recibido |
| Recepción del éxito HTTP, reloj local | **2026-10-22T18:44:43.282280Z**, 15:44:43.282280 Chile |
| Catálogo independiente postcommit | **2026-10-22T18:45:26.694965Z**; mismo inventario que el precommit |
| Catálogo después de pruebas | **2026-10-22T18:48:12.726988Z**; sin diferencias respecto al postcommit |
| Rollback B01 | **No ejecutado** |

**Timestamp exacto del COMMIT PostgreSQL: no disponible**, porque track_commit_timestamp=off; no se cambió esa configuración. El reloj servidor del precommit supera en 52,316 ms la recepción local HTTP, por lo que no se combinan ambos como un intervalo UTC estricto. El recibo acredita confirmación alrededor de las 18:44:43 UTC mediante éxito HTTP y persistencia verificada en otra consulta; no inventa un timestamp de commit almacenado por PostgreSQL.

## 4. Postestado exacto e invariantes

Definición instalada SHA-256: **10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc**. prosrc instalado SHA-256: **5fef916d3975694a092bfd2335833fb3164562213c31c7142e487d55d938e5f6**, igual al cuerpo del hotfix congelado. La definición exacta se conserva en `post-commit-target-definition.sql.txt` y también se reproduce aquí:

```sql
CREATE OR REPLACE FUNCTION public.is_conversation_member(target_conversation_id uuid, target_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = coalesce(target_user_id, auth.uid())
      and cm.left_at is null
  )
  and (
    target_user_id is null
    or target_user_id = auth.uid()
    or exists (
      select 1
      from public.conversation_members self_m
      where self_m.conversation_id = target_conversation_id
        and self_m.user_id = auth.uid()
        and self_m.left_at is null
    )
  );
$function$
```

Firma, retorno boolean, SQL, STABLE, OID y owner postgres conservados; SECURITY DEFINER y search_path public,pg_temp confirmados. ACL cruda exacta después: `postgres=X/postgres`, `authenticated=X/postgres`, `service_role=X/postgres`. Las tres entradas son EXECUTE, con grantor postgres y sin grant option explícito. **PUBLIC y anon no tienen entrada.**

| Rol | EXECUTE efectivo después | Grant option efectivo |
| --- | --- | --- |
| anon | **false** | false |
| authenticated | **true** | false |
| service_role | **true** | false |

La autoridad implícita del owner no equivale a un grant option explícito. El inventario efectivo completo por los 31 roles queda en los catálogos de evidencia.

**Cero diferencias ajenas en el alcance cotejado:** helper de un UUID, auth.uid(), las dos funciones consumidoras, las 17 policies completas, owner/RLS/ACL de las cuatro relaciones, sus columnas/constraints/índices/triggers, atributos de roles y membresías y el grafo registrado. La sobrecarga de un UUID conserva SHA-256 `1b0f6afb7d8e078d870e8a6249469807cf9eb566268ebcc54952d0e05ae394da`.

Las únicas mutaciones enviadas fueron **un CREATE OR REPLACE de la firma objetivo, su REVOKE y su GRANT**. No se ejecutó DML de producto, SQL de modificación de tablas o cambios de policies. No se hizo una comparación fila a fila de toda la base ni se certifica ausencia de escrituras concurrentes de la aplicación.

## 5. Runtime ejecutado y cobertura pendiente

El descubrimiento mínimo de fixtures, dentro de una transacción READ ONLY, encontró **dos cuentas registradas canónicas**, **cero membresías activas**, **cero retiradas** y **cero pares utilizables A/B**. No se leyeron nombres, emails, mensajes o passwords para esas pruebas. Los UUID necesarios se conservaron sólo en evidencia privada.

Se ejecutaron comprobaciones SQL con un UID canónico real no anónimo, claims locales y **current_user=authenticated**, auth.uid() resuelto al UID esperado, superuser=false, BYPASSRLS=false y transaction_read_only=on. Esto verifica el contexto SQL de RLS; **no es una sesión Auth/JWT real por HTTP**. El contexto postgres del descubrimiento no se usa como prueba de acceso cliente y no se invocó service_role como actor.

| Comprobación realmente ejecutada | Resultado |
| --- | --- |
| Helper en conversación inexistente, target propio | false, esperado |
| Mismo hilo inexistente, target NULL | false, esperado; UID de request comprobado |
| Mismo hilo inexistente, target sin fila | false, esperado |
| Conversación NULL, target propio | false, esperado |
| Lectura RLS conversation_members en hilo inexistente | 0; sin error de recursión |
| Lectura RLS conversations en hilo inexistente | 0; sin error de recursión |
| Lectura RLS private_messages en hilo inexistente | 0; sin error de recursión |
| Lectura RLS private_message_receipts mediante join al hilo | 0; sin error de recursión |
| Ejecución como anon | **Denegada, SQLSTATE 42501**, permission denied for function is_conversation_member |

La denegación esperada se conservó como error real; no se transformó en false o lista vacía. Las consultas de prueba fueron READ ONLY, sin send_private_message, RPC de receipts, fixtures o datos nuevos. El aborto de una transacción de prueba de solo lectura por la denegación esperada no es rollback del hotfix confirmado.

**No ejecutado:** A→A/B activo=true; A→X/L en hilo existente; C/L contrastando target activo frente a ausente; actor activo frente a otro hilo; lecturas positivas de miembro bajo policies y pruebas de transporte con sesiones Auth/JWT reales. No existen las filas activas/retiradas necesarias y no se autoriza crearlas. No se presenta el resultado sobre tablas vacías como demostración completa de ausencia de oráculo o de todas las rutas de recursión.

Resultado de recursión: premisas estructurales confirmadas y cuatro recorridos SQL/RLS completados sin errores sobre el caso disponible; **certificación positiva por miembros pendiente**. Resultado runtime global: **B01_RUNTIME_PARTIAL**. No se observó fallo inesperado que requiera proponer rollback.

## 6. Evidencia y preservación local

Directorio privado: **C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r1-b01-apply-20261022/**.

Contiene los catorce entregables pedidos: pre-apply-project-verification.json; pre-apply-catalog.json; pre-apply-target-definition.sql.txt; pre-apply-hashes.json; exact-hotfix-hash.txt; transaction-execution.log; post-hotfix-precommit-catalog.json; post-hotfix-precommit-diff.json; commit-receipt.json; post-commit-catalog.json; actor-runtime-test-results.json; recursion-test-results.md; unrelated-object-invariance.json; **B01_APPLY_REPORT.md**, copia de este informe.

Incluye también el payload exacto ejecutado y su envelope/hash, respuestas API sin credenciales, definiciones exactas postcommit, snapshots ampliados de las cuatro tablas, descubrimiento mínimo de fixtures, SQL de pruebas READ ONLY, catálogo posterior a pruebas, resultados, escaneo de patrones, hashes de evidencia e inventarios de workspace. La evidencia inicial de recaptura se preserva en `initial-preflight/`.

El inventario inicial abarca **1.759 archivos**. B01 no editó archivos preexistentes ni eliminó ninguno. Se observaron modificaciones y adiciones concurrentes bajo `v2-integration/push-architecture/`, incluidos los contratos propuestos, sus documentos y los artefactos de promoción; **no fueron escritos o modificados por esta tarea**. Se preservaron y registraron sus diferencias por hash, sin revertirlos. `workspace-preservation-result.json` enumera cada path y el corte final; no se afirma que todos los hashes de ese carril permanecieran iguales durante el trabajo paralelo.

Único archivo de workspace creado por B01: **este informe**. Frontend canónico, receptor, artefactos B01 congelados, envoltura/rollback revisados y documentos históricos no se modificaron. No se corrió build/test frontend por un cambio exclusivo de SQL. No hubo reset, stash, limpieza destructiva, commit, push o envío a Lovable.

## 7. Cierre y deuda restante

Contadores: **apply B01=1; CREATE OR REPLACE objetivo=1; REVOKE/GRANT objetivo=1/1; reintentos de apply=0; rollback B01=0; DML producto=0; cambios tablas/policies=0; cuentas/roles/sesiones Auth creados=0; fixtures creados=0; llamadas service_role como actor=0; RPC de envío/receipts=0; runtime ejecutado=9 comprobaciones con resultados esperados; cambios frontend/Auth/Storage/Realtime/OPIN/Esencias=0; deploy/DNS/cutover/commit/push=0.** Hubo 16 solicitudes API: dos GET de proyecto, diez consultas por el endpoint dedicado de lectura y cuatro por query; de estas últimas, una contiene el apply y tres son transacciones de pruebas/descubrimiento explícitamente READ ONLY.

Pendientes R1: completar la matriz de miembros activos/retirados y transporte real en un entorno con actores/datos autorizados. El helper de un UUID, sus ramas OR y la omisión de left_at siguen **SEPARATE_DEBT**, sin arreglarlos dentro de B01. B03, status/consentimiento, DML directo, privacidad/members-only, onboarding, foto/reveal y demás gates AF2 permanecen pendientes. No se repitió Step2/Window A ni se inició R2.

Una reversión B01 posterior a este COMMIT necesita autorización explícita nueva de Daniel y guarda del postestado actual. No se ejecutará automáticamente por cobertura parcial. No se emiten V2_BACKEND_CONTRACTS_READY, PRIVATE_CHAT_READY, LOVABLE_FUNCTIONAL_WIRING_READY o PRODUCTION_READY.

**Estados finales: B01_APPLIED; B01_POSTSTATE_PASS; B01_RUNTIME_PARTIAL. R1 no se declara completo.**
