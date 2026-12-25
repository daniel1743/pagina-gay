# R2 — DML privado y consentimiento

Owner: Daniel. 22-10-2026. **Catálogo fresco y revisión estática; cero pruebas de negocio o mutaciones.** Snapshot `2026-10-22T19:54:33.585004Z`, proyecto `uvggszuvxdrdbaaedqyr`. Contrato `2.0.0-design.2` preservado. B01 de dos UUID no se modifica.

## Grants y rutas directas

Todas las tablas siguientes tienen RLS=true, FORCE=false y owner postgres. authenticated/anon no tienen superuser o BYPASSRLS. Los grants efectivos son distintos de una autorización de fila; las policies aplicables se combinan de forma permisiva.

| Recurso | DML efectivo authenticated | Regla actual relevante | Bypass/deuda | Packet futuro |
| --- | --- | --- | --- | --- |
| conversations | INSERT/UPDATE/DELETE=false | Lecturas por miembro o creador; policies de escritura no sustituyen el grant ausente | El cliente normal no obtiene INSERT directo hoy. El factory DEFINER sí crea sin solicitud | R2_2 lectura; R2_4/R4 writers |
| conversation_members | INSERT/UPDATE/DELETE=false | Lectura de miembro o fila propia; self_insert contiene helper dos UUID | No afirmar bypass DML por policy aislada. El factory upsert reactiva left_at=NULL | R2_2/R2_4 |
| private_message_receipts | INSERT/UPDATE/DELETE=false | SELECT propio OR miembro vía mensaje | Fila propia puede seguir visible tras salir; marcado pasa por RPC | R2_2/R2_4 |
| private_requests | INSERT/UPDATE/DELETE=true | INSERT sólo exige from_user_id=auth.uid(); UPDATE permite a cualquiera de los dos participantes y mantiene sólo condición de participación | Estado, participantes y conversation_id no son autoridad inmutable. Puede fabricarse evidencia de accepted mediante DML sin aceptación legítima | R2_4, activación compuesta con R4 |
| private_messages | INSERT/UPDATE/DELETE=true | INSERT sender propio + helper dos UUID; UPDATE ramas author propio/one UUID y sender propio/two UUID; DELETE author o sender propio | author_id no validado como actor en INSERT; UPDATE amplio de keys/media/reply/actor; falta consentimiento y block en policies | R2_4/R4 |

Anon conserva grants amplios en estas tablas, pero sus policies de filas son para authenticated. No se declara un INSERT HTTP anon exitoso. En las tres tablas con DML authenticated revocado siguen SELECT/TRUNCATE/REFERENCES/TRIGGER/MAINTAIN. En private_messages **Step2 no revocó DML**. RLS no protege TRUNCATE/REFERENCES; eso no demuestra un endpoint PostgREST TRUNCATE.

## Consumidores servidor actuales

| Función capturada | Controles presentes | Controles ausentes / riesgo exacto |
| --- | --- | --- |
| get_or_create_direct_conversation(uuid) | UID, target distinto y perfil existente, block bilateral | No consulta private_requests ni accepted ni allow_private_requests. Crea por direct_key y upsert de ambos miembros con left_at=NULL: puede reactivar membresía sin consentimiento |
| send_private_request(uuid,text) | UID, target/perfil, block bilateral, pending y manejo de conflicto | No aplica allow_private_requests ni elegibilidad/discovery. La preferencia guardada no evita el contacto servidor |
| respond_private_request(uuid,text) | UID, destinatario, pending, bloqueo de fila FOR UPDATE | En accept llama al factory **antes** de marcar accepted. No basta añadir al factory una guarda de accepted: rompería esta secuencia. Requiere refactor atómico |
| send_private_message, nueve argumentos | UID, helper dos UUID activo, comprobación bilateral de block contra otros miembros activos | No prueba solicitud aceptada ni estado habilitado de conversación; DML directo permite saltar controles exclusivos de RPC |
| mark_private_message_receipts | UID, helper dos UUID, IDs filtrados por conversación/no propios/no borrados; timestamps coalesce | Sin block o aceptación. Los IDs recibidos no prueban visibilidad real en red; no usar timer de UI como recibo |
| mark_private_conversation_read | UID, actualiza membresía propia activa | Sin composición completa de block/consentimiento. Es escritura, no prueba read-only |

Los productores son SECURITY DEFINER bajo postgres; sus ACL amplias no reemplazan las validaciones internas. Los seis nombres no constituyen contratos V2 certificados. auth.uid() no NULL tampoco distingue cuenta Auth anónima o onboarding incompleto.

## Integridad de mensajes y asuntos R4 conservados

`send_private_message` omite author_id NOT NULL en INSERT. Su ON CONFLICT(conversation_id,sender_id,client_id) no expresa el predicado del índice único parcial. El retry recupera el existente sin demostrar igualdad del payload. Reply acepta snapshot del caller sin consultar padre real; la validación de media path/bucket/MIME/size no prueba existencia, propiedad o procesamiento del objeto Storage. Las fallas posibles de constraint no son barreras de consentimiento.

`respond_private_request` escribe **rejected**, pero el CHECK acepta **declined**; `send_private_request` y el wrapper local truncan a **500**, pero el CHECK admite como máximo **300**. Se registran para R4; **no se normalizan aquí**. No usar INSERT accepted, autoaceptación inversa ni una conversación legacy como sustituto de una aceptación legítima.

No hay trigger de aplicación que complete esos controles de consentimiento en INSERT de conversaciones/membresías/mensajes. Los triggers updated_at no acreditan autorización. La captura de catálogo no inspecciona todos los consumidores desplegados ni toda configuración externa.

## Alcance propuesto de R2_4

Preparar un único conjunto confiable de writers con keys/actor inmutables, consentimiento legítimo y block revalidados atómicamente; cerrar DML alternativo cuando exista reemplazo compatible. Revisar privilegios por columna, EXECUTE/PUBLIC, defaults de objetos futuros y operaciones de tabla separadamente. No revocar DML y dejar callers V1 sin ruta certificada; no mantenerlo abierto sólo para que un mock funcione.

R2_4 identifica y delimita las barreras de privacidad/integridad. Su activación en privados depende de R4 status/consentimiento/mensajes y R3/R5 según vertical. Ningún packet de este encargo implementa esos writers. Para conversaciones legacy sin prueba de consentimiento, preparar cuarentena/archivo sin envío hasta revisión; no fabricar accepted ni borrar historial.

## Matriz de aceptación futura, no ejecutada

| Actor/operación | Criterio exigido |
| --- | --- |
| A/B activos con aceptación legítima | Abrir/enviar/recibir sólo en hilo autorizado; actor y snapshots servidor |
| C ajeno, anon, Auth anonymous, bootstrap | Ningún recurso de tercero; error real, no empty de autorización |
| L retirado | Ninguna facultad de miembro activo; archivo sólo mediante contrato explícito, no OR legacy |
| Block A→B o B→A | Cortar nuevo contacto/envío/lectura definida y revocar scopes; probar tanto RPC como DML/SELECT alternativos |
| Request directo | Rechazar status accepted inicial, cambios de participantes/conversation_id, aceptación por emisor, retry/concurrencia y preferencia off |
| Message directo | Rechazar author/sender ajeno, traslado a otro hilo, media/reply falsos y mutación de keys; no eludir consentimiento por DML |
| Retry | Mismo ID/payload idempotente; mismo ID/payload distinto=CONFLICT; ningún duplicado |
| Receipt | Sólo mensajes realmente recibidos/visibles y rango válido; no futuros/otro hilo; monotónico y sin marcar lectura por montaje |
| Productor de notificación | Evento legítimo tras operación confirmada; recipient canónico; no notificación falsa o éxito si la transacción falla |

Usar entorno aislado/actores autorizados en una fase posterior; ninguna fila productiva creada ahora. Antes de activar flujos siguen pendientes actores positivos y HTTP/Auth/JWT de producción de B01. Su evidencia aislada previa no se renombra como QA actual de R2.
