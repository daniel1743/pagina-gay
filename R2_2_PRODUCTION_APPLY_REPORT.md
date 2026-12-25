# Chactivo V2 — R2_2 Production Apply

Owner: Daniel. Encargo **CHACTIVO_V2_R2_2_PRODUCTION_APPLY**. Fecha **23-10-2026, America/Santiago**. Proyecto exclusivo **uvggszuvxdrdbaaedqyr**. Modo **AUTHORIZED_SINGLE_PRODUCTION_APPLY**.

## 1. Resultado

**R2_2_APPLIED; R2_2_POSTSTATE_PASS; R2_2_LEFT_MEMBER_PRIVACY_CLOSED; READY_FOR_NEXT_R2_SECURITY_GATE.** El candidato certificado se ejecutó exactamente una vez, con exit code0 y sus asserts internos superados. La recaptura independiente confirma persistencia y exactamente cuatro objetos modificados; las15 comprobaciones de postestado pasan. **Rollback ejecutado=NO; reintentos=0.**

El cierre de privacidad se limita a las lecturas SQL/RLS y a las excepciones legacy de retirados/nunca miembros contempladas por los cuatro objetos. La matriz positiva/negativa pertenece a la QA aislada anterior; no se inventan nuevas pruebas funcionales productivas. No se emiten R2_2_COMPLETE, R2_COMPLETE, PRIVATE_CHAT_READY o PRODUCTION_READY.

Daniel autorizó expresamente el apply exacto y declaró F1 completado, carril liberado y PowerShell pausado durante la ventana. Esa instrucción sustituye el hold anterior para esta única ejecución. No incluye rollback u otros dominios. Los packets y reportes previos conservan su estado histórico intacto.

## 2. Artefacto y transporte

| Control | Observación |
| --- | --- |
| Archivo original ejecutado | **R2_2_MEMBERSHIP_PRIVACY_EXECUTABLE.sql** |
| Tamaño exacto | **37.283 bytes** |
| SHA-256 antes/inmediatamente antes/después/cierre | **b9fac2e596aff2bbce09c3ea565089866960761e3437a6bce59d62aeb4f424bb**, coincidencia exacta |
| Ejecución | `psql -X -q -A -t -v ON_ERROR_STOP=1 -f` apuntando al archivo original del workspace |
| SQL wrappers/transformaciones/cambios de bytes | **0/0/0** |
| Rollback de referencia | 37.269 bytes; SHA-256 **88767672f0a9073ae64907bc2fe99413ceb8f335e3be448b8a52dcee3dcf0427**; no autorizado y no ejecutado |

Dos GET HTTPS autenticados confirmaron id/ref y host **db.uvggszuvxdrdbaaedqyr.supabase.co** antes/después. El nombre de base o una etiqueta esperada no se usaron como prueba suficiente de proyecto.

libpq usó hostname exacto **aws-0-us-east-2.pooler.supabase.com:5432**, `sslmode=verify-full` y CA oficial explícita. `\conninfo` registró **TLSv1.3 / TLS_AES_256_GCM_SHA384**, compression off y ALPN none. CA PEM SHA-256 **700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7**. La procedencia oficial y el certificado se conservaron sin instalar confianza global o cambiar enforcement/red. pg_stat_ssl se registra exclusivamente como información del tramo interno pooler→PostgreSQL.

Se reutilizaron las fuentes de autenticación autorizadas sólo en memoria/entorno del hijo. No se pusieron credenciales en argv, archivos nuevos o logs ni se crearon roles/cuentas/sesiones Auth.

## 3. Gate fresco y transacción única

**16 guardas frescas PASS.** Se compararon definición/source/owner/ACL/modo/path/firma del helper, tres policies completas, B01, R2_1, users P0, profiles, policies de private_messages, tablas/RLS/ACL/columnas/FK/índices/triggers, suplemento y catálogo amplio. Las capturas se ejecutaron en **REPEATABLE READ READ ONLY**, current_user/session_user postgres, versión170006. Filas de negocio leídas=0.

| Momento | UTC observado |
| --- | --- |
| Captura previa, PostgreSQL | **2026-10-23T12:40:26.271937+00:00** |
| Inicio proceso apply | **2026-10-23T12:40:37.003485+00:00** |
| Recibo precommit, PostgreSQL | **2026-10-23T12:40:39.776324+00:00**, transaction_id **1484** |
| Fin proceso apply, exit0 | **2026-10-23T12:40:39.962783+00:00** |
| Captura posterior independiente, PostgreSQL | **2026-10-23T12:40:50.075631+00:00** |

Los sondeos previos no observaron DDL relevante ni locks escritores inesperados sobre las cuatro tablas. Son observaciones puntuales; no prueban exclusión universal. El candidato volvió a comprobar contexto, preestado e invariantes bajo sus propios locks/timeouts.

Se preservaron BEGIN, SET LOCAL, advisory lock, lock SHARE ROW EXCLUSIVE de las cuatro tablas, todas las guardas, las cuatro mutaciones, los asserts postestado y COMMIT. El SELECT final devolvió **poststate_assertions_passed_precommit**. stderr quedó vacío: **NOTICE=0**, sin fabricar NOTICE que el archivo no produce. Exit0 más persistencia en otra conexión acreditan COMMIT; su timestamp exacto no es devuelto por el candidato y no se inventa.

## 4. Postestado e invariantes

El helper de un UUID conserva OID **18243**, firma/retorno, SQL/STABLE/SECURITY DEFINER, owner postgres y ACL exacta. Ahora usa **search_path public,pg_temp** y exige **left_at IS NULL**:

```sql
CREATE OR REPLACE FUNCTION public.is_conversation_member(p_conversation_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = p_conversation_id
      and cm.user_id = auth.uid()
      and cm.left_at is null
  );
$function$
```

Definición UTF-8 SHA-256: **ada4886b2058be12e5cadf6a33377874a9380eeef050d7d38c043beaf7fb3422**. prosrc UTF-8 SHA-256: **3b00c2eb722c22d8732113ce20d1ca67714f83b1200325e550a4b16f680aba9f**. La ACL PUBLIC/postgres/anon/authenticated/service_role se conserva; retirar EXECUTE o agregar elegibilidad es otro alcance.

Los únicos otros cambios son estos USING; comando, roles, permissive, WITH CHECK, OID y demás campos permanecen iguales:

| Policy | USING instalado |
| --- | --- |
| conversations_member_read | `is_conversation_member(id)` |
| conversation_members_member_read | `is_conversation_member(conversation_id)` |
| private_message_receipts_member_select | `(EXISTS ( SELECT 1    FROM private_messages pm   WHERE ((pm.id = private_message_receipts.private_message_id) AND is_conversation_member(pm.conversation_id, auth.uid()))))` |

Se retiraron las excepciones de creador sin membresía activa, fila propia de membresía retirada y receipt propio. Las definiciones **private_messages_member_read** y **private_messages_own_update** no se editaron; su evaluación hereda la condición activa del helper.

**Cero diferencias ajenas dentro del catálogo cotejado:** B01 dos UUID completo, notifications/R2_1, users P0, profiles, demás funciones/policies, tablas/columnas/ACL/owner/RLS/FK/índices/triggers, privilegios efectivos, roles/memberships/defaults, publicación y grafo capturados. La comparación completa acepta sólo definition/source/proconfig del helper y los tres USING previstos.

B01 definición SHA-256 **10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc** y prosrc **5fef916d3975694a092bfd2335833fb3164562213c31c7142e487d55d938e5f6**, sin cambios. Los fingerprints separados de notifications/users/profiles coinciden antes/después en el JSON de postestado.

| Hash servidor JSONB::text | Antes | Después |
| --- | --- | --- |
| Catálogo amplio | `8551ecfa1a87ca1ab72612c94b5d70bccf22793ca69f9efe3aca77b9b176954d` | `ac2473823d1002a6e886640af9a14ea9ce4567b62790fb7a2397ccea245f762f` |
| Invariante R2_2 | `731dd62681d338ab63e7ed33f4bbbfa0a854556498438665b661c34a4326e0c2` | `731dd62681d338ab63e7ed33f4bbbfa0a854556498438665b661c34a4326e0c2` |

El hash diagnóstico llamado notification_invariants excluye sólo el delta R2_1 y conserva los objetos R2_2; por ello cambia con este apply. No se interpreta como drift de notifications: su objeto/ACL/policies/privilegios efectivos son idénticos. Los hashes de JSON canónico local de cada dominio están etiquetados y no sustituyen JSONB::text servidor.

**Datos:** se enviaron únicamente un CREATE OR REPLACE del helper y tres ALTER POLICY USING, sin DML de producto. No se hizo comparación fila a fila ni se certifica ausencia de escrituras concurrentes de la aplicación. La preservación de datos por esta operación se sustenta en el SQL exacto ejecutado; no se presentan conteos anteriores como lecturas nuevas.

## 5. Incidencia del comparador local

La recaptura postcommit y su suplemento terminaron correctamente. Después, el comparador Python llamó `load('production-prestate')` omitiendo `.json`, y produjo **FileNotFoundError antes de evaluar los asserts**. La excepción original se conserva en STOP.json y el script original permanece intacto.

Se corrigió sólo esa resolución de nombre en memoria. La misma función, con los mismos15 asserts, comparó los dos JSON ya capturados; las fuentes HTTPS/suplementos se leyeron también desde sus archivos existentes. **Resultado:15 PASS, cuatro objetos exactos.** Accesos remotos adicionales por la corrección=0; apply repetido=0; guardas debilitadas=0; rollback=0. No fue un error SQL ni un mismatch de postestado. Se conserva causa, corrección y resultado en harness-poststate-filepath-incident.json.

## 6. Entregables, preservación y cierre

Se crean sólo los tres entregables solicitados: [recibo](R2_2_PRODUCTION_APPLY_RECEIPT.json), [postestado completo](R2_2_PRODUCTION_POSTSTATE.json) y este informe. Evidencia privada: **C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r2-2-production-apply-20261023/**. Incluye autorización/hash, copias exactas de apply/rollback, fuentes y recibos TLS/HTTPS, capturas RR READ ONLY y suplementos, guardas previas, stdout/stderr/exit code del intento único, comparación, definiciones exactas, incidencia local e inventarios/manifiesto SHA-256.

Los **1998 archivos preexistentes inventariados** conservan hash y ubicación al corte final; sólo se añaden estos tres entregables. Se preservan candidatos, borradores, QA/evidencia previa, V1, frontend aprobado, contratos/capabilities y reportes históricos. Sin reset/stash/limpieza, commit/push/deploy. No se ejecutan build/tests frontend por un cambio exclusivo de catálogo.

Contadores: **apply=1; reintentos=0; rollback=0; CREATE OR REPLACE helper un UUID=1; ALTER POLICY USING=3; DML producto/filas negocio/RPC/fixtures productivos=0; GET HTTPS proyecto=2; capturas catálogo read-only=2 y suplementos read-only=2; conninfo=1; cambios B01/R2_1/users P0/profiles/frontend/IA/Push/Auth/Storage/Realtime=0**. No se inició R2_3/R2_4/R2_5/R3 ni otro gate después de la verificación.

La semántica certificada previamente en aislamiento está ahora instalada y cotejada; **no se ejecutaron actores positivos productivos ni transporte HTTP/Auth/JWT nuevos**. B01 conserva ese residual de QA diferida; consentimiento, reactivación, escrituras alternativas, block y demás gates siguen pendientes. R2_2 no habilita privados ni certifica producción. G-CATALOG conserva su corte AF2 y este postestado añade evidencia acotada nueva.

**Cierre: R2_2 aplicado una vez y postestado PASS.** Se detiene el trabajo tras verificación y entrega. Cualquier rollback requiere una autorización explícita nueva de Daniel y una guarda del estado actual; no queda autorizado por este éxito.
