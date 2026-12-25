# R2 — Perfiles, presencia, blocks y fotos

Owner: Daniel. 22-10-2026. **READ_ONLY_SECURITY_REVIEW.** Evidencia fresca `2026-10-22T19:54:33.585004Z`; producción `uvggszuvxdrdbaaedqyr`; ninguna fila de usuario o byte de foto leído. Contrato `2.0.0-design.2` intacto.

## Superficie y reglas efectivas

| Superficie | Hecho físico actual | Consecuencia / cambio a preparar |
| --- | --- | --- |
| public.users | SELECT PUBLIC USING true; grants SELECT anon/authenticated. Incluye email. INSERT PUBLIC CHECK true, grants INSERT cliente y sin FK canónica de id | Lectura potencial de email legacy y creación de fila legacy arbitraria. No confundir con exposición demostrada de auth.users. Contener por packet compatible y retirar esa tabla como identidad/autorización |
| profiles | profiles_public_read para anon/authenticated sólo exige is_active=true | profile_visible, hidden_from_discovery y blocks no restringen esa lectura. Todos los campos con SELECT de tabla quedan accesibles en filas activas, incluidos last_seen_at/avatar_url |
| Mutación profiles | INSERT/UPDATE propios por id=auth.uid(); grants amplios sin allowlist de columna | RLS de fila no protege campos de sistema. La condición también impide cambiar id a otro UUID; no se afirma escape arbitrario de owner |
| protect_profile_system_fields | Trigger INVOKER protege role/is_premium/verified para roles cliente | No protege verified_state/is_guest/is_active/profile_role y otros campos servidor. No derivar elegibilidad de valores editables; preparar allowlist y recibos protegidos con R3 |
| user_preferences | Columnas explícitas hidden_from_discovery/show_online_status/allow_private_requests; policy propia | Preferencia almacenada no prueba enforcement en consumidores. El caller V1 que usa JSON preferences no coincide con este esquema |
| profile_private_settings | Propios: birth_year, age/policy, email_notifications/push_notifications/location_enabled | No exponer a lectores de terceros. Campos self-write no acreditan cumplimiento protegido de onboarding; R3 separado |
| reports | SELECT propio de fila completa e INSERT reporter_id=uid; incluye moderator_notes y status | Sin proyección segura se pueden exponer notas al reportante y aceptar valores administrativos en INSERT. No se leyeron notas; proteger actor/estado/notas servidor y devolver receipt mínimo |
| media_objects | SELECT owner OR visibility public; owner puede escribir metadatos como visibility/moderation_status | Metadatos no acreditan procesamiento ni permiso de originales. Revisar columnas servidor, audiencia y bytes en R5, sin habilitar upload/reveal aquí |

No hay vista/materialized view pública de producto en la captura. Una fila profiles activa no es una proyección Personas segura. No inventar una vista operativa, perfil ficticio o foto ready para satisfacer presentación.

## Presencia y composición OR

`room_presence_public_read` exige online, last_seen_at dentro de 15 minutos, perfil activo y COALESCE(show_online_status,true). Su subconsulta a user_preferences se evalúa bajo la RLS del lector, que normalmente sólo ve su propia preferencia: ausencia de visibilidad de la preferencia ajena puede convertirse en true. No hacer fail-open ante una decisión de privacidad que el lector no puede consultar.

Además, `room_presence_select_public` permite cualquier fila a authenticated con auth.uid() IS NOT NULL. Ambas son permisivas: **la segunda permite saltar TTL, online y preferencias de la primera**. Las dos policies ALL propias añaden acceso propio, no restringen la lectura de terceros. No hay filtro de block ni de elegibilidad protegida.

Los grants SELECT amplios por sí solos no bastan para leer con anon: estas policies son para authenticated. No se afirma lectura de presencia anon por HTTP. Una cuenta Auth anónima con rol authenticated requiere un gate propio.

Las policies de escritura propias exigen user_id=auth.uid(): **no permiten suplantar otro user_id** por esa ruta normal. Sí permiten inventar la presencia propia y modificar timestamps, room_id, comuna y `in_private_with` hacia un UUID existente. No hay un lease servidor certificado ni validación que convierta esa pareja privada en dato público legítimo. `room_id` es text y referencia rooms(id); no es un UUID de conversación privada.

Realtime publica las **13 columnas** de room_presence, incluido `in_private_with`, sin row_filter. La publicación y la policy amplia configuran riesgo; no se abrió un listener ni se observó delivery real. Cambiar una card o esconder ese campo en UI no protege SELECT ni el payload publicado. La política de un stream debe reautorizar y limpiar scopes al block/logout/cambio de privacidad.

El caller local `supabasePresenceService.js` escribe connection_status='offline', mientras el CHECK físico admite connected/idle/disconnected. Es incompatibilidad actual a resolver por un packet propio, no evidencia de nueva mutación remota. Salir de un privado (`conversation_members.left_at`) no equivale a salir de una sala; hay que definir ambos ámbitos sin mezclar IDs.

## Block: almacenamiento frente a enforcement

blocks tiene FK canónica de ambos usuarios, PK del par y CHECK no-self. blocks_involved_read permite a ambas partes ver el par; blocks_own_write sólo permite al blocker crear/eliminar sus filas. El bloqueado no puede eliminar el block ajeno por esa policy. No hay trigger de aplicación que invalide solicitudes, membresías, reveal o streams al insertar un block.

| Acción entre bloqueados | Control actual observado | Pendiente |
| --- | --- | --- |
| Descubrir perfil | profiles sólo filtra is_active; users es público | Denegar/proyectar en servidor ambas direcciones y respetar discovery/profile_visible |
| Enviar request por RPC | send_private_request comprueba block bilateral | DML directo puede eludir ese control; allow_private_requests no se consulta |
| Abrir/crear por factory | Comprueba block bilateral | SELECT directo de conversación existente no usa ese factory; aceptación no se exige |
| Aceptar request | El factory invocado al aceptar comprueba block | Resolver composición atómica, preferencia y request races; no accepted fabricado |
| Enviar mensaje por RPC | Comprueba block frente a otros miembros activos | INSERT/UPDATE directos no tienen esa regla; endurecer todos los writers |
| Leer conversación/mensajes/receipts | Helpers/policies sin block | Membership no es permiso suficiente tras block; definir archivo seguro y revalidar lectura |
| Ver presencia | Policies sin block y SELECT amplio | Proyección/stream sin pareja privada; invalidación y limpieza |
| Ver foto protegida | media_objects sin comprobación bilateral de block; no pipeline/reveal certificado | No hay evidencia de bytes originales descargados. R5 debe autorizar bytes por viewer/versión y revocar futuras entregas |

La única policy Storage capturada es `opin_media_visible_read` en storage.objects: bucket='card-media' y folder propio o post OPIN visible que referencia el nombre. No implementa la foto privada/reveal V2. No se leyeron buckets, objetos o URLs firmadas actuales; el bucket user-media de AF2 es antecedente histórico. No crear buckets legacy para ocultar esta diferencia.

## R2_5 y pruebas futuras

Preparar proyecciones y mutaciones de perfil allowlisted; contener public.users y datos privados sin inventar espejos; resolver preferencias por una decisión servidor que no haga COALESCE permisivo bajo RLS; retirar la policy OR amplia de presencia junto con una ruta compatible; aplicar block en lecturas, writers y streams. Revisión por cada caller V1/vertical, sin paquete indiscriminado de policies. Definir el alcance de archivo de conversaciones y de retención tras block antes de habilitarlo.

Pruebas requeridas: A propietario/B tercero/C ajeno, anon/Auth anonymous/bootstrap; perfil oculto, discovery off, online off, ambas direcciones de block, last_seen antiguo, L retirado y cambio de sesión con respuestas pendientes. Probar SELECT/DML/RPC y Realtime, no sólo visibilidad de CTA. Intentar modificar role/premium/verified y el resto de campos servidor, email/notas, actor/presencia ajena, timestamps propios y partner privado. Verificar que ninguna lectura o caché conserve datos tras invalidación. Foto exige además inspección de red/DOM/Storage y bytes/revoke por versión en R5.

**Ninguna de esas pruebas se ejecutó en esta tarea.** Un cambio de foto, logout o block no retira una captura ya descargada. El frontend continúa sin nuevas capacidades certificadas por esta auditoría.
