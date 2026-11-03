# Contrato de consumo para Lovable

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Construir presentación sobre el prototipo aprobado después de recibir los bindings de ingeniería. Esta entrega no contiene pantallas. La vista recibe los props siguientes y callbacks ya ligados; no recibe services, getSession, metadata de almacenamiento o configuración de backend.

## Convención común a cada pantalla

Props: {resource:{status,data,error},capabilities,draft?}; models según tabla. El host puede proveer varios recursos independientes por sección. Carga: idle no consultado; loading sólo durante llamada real; populated con datos; conservar draft local mientras pending=true en escritura. Error: {code,message} seguro y acción de retry sólo consulta real; no fallback a fixtures ni toast de éxito. Vacío: empty únicamente tras [] confirmado; bloqueado/error/desconocido nunca significa vacío. Capabilities se releen al cambiar sesión/evento del host. No soportado: ocultar o deshabilitar el control cuyo flag sea false. Intención: callback devuelve {destination,entityId}; el router real resuelve URL, alias, guard y regreso seguro. El contrato no navega ni autoriza.

Cada fila hereda explícitamente Carga/Error/Vacío de esta convención; ninguna usa un timer para transicionar a success. En mutaciones esperar result.ok===true; el host refresca la fuente y la vista conserva draft en fallo. No generar una entidad provisional como confirmada.

| Pantalla / superficie | Props de datos | Callbacks | Capabilities | No soportado | Intención (no URL) |
| --- | --- | --- | --- | --- | --- |
| Landing / | Auth; Theme; InstallState | auth.getSnapshot; navigation.getTheme; install.getSnapshot/prompt | auth, navigation, install | Asesor IA libre | login, register, legal, chat-rooms, opin, people |
| Entrar /entrar; alias /auth | Auth; draft email/password | auth.login; auth.getSnapshot | auth.canLogin | OAuth y recordar sesión sin contrato | register, recover, ahora |
| Registro /crear-cuenta | Auth; draft con profileRole/edad/política vigente | auth.register; policy.getSnapshot | auth.canRegister; policy.canReadCommunityPolicy | Sesión automática o email enviado deducidos de false | login, legal, ahora |
| Recovery /recuperar | Auth; estado de bloqueo | auth.requestPasswordReset (bloqueado) | auth.canRequestPasswordReset=false | Envío/reset demo, callback sin conciliar | login, reset |
| Reset /restablecer; /reset-password | Estado de recovery pendiente del host | auth.resetPassword (bloqueado) | auth.canResetPassword=false | Token validado por query o sesión ficticia | login |
| Legal /legal; /legal/:slug | Política comunitaria conocida; contenido aprobado por dueño fuera de esta capa | policy.getSnapshot; policy.getLegalContent/saveCookies (bloqueados) | policy | Textos demo y cookies como enforcement | legal + slug, landing |
| Ahora /ahora | Esencia devuelta al crear; secciones no disponibles explícitas | ahora.createEsencia; loadSummary/watchEsencias (bloqueados) | ahora.canCreateEsencia; canWatchEsencias=false | Feed Esencia ambiguo, recomendaciones/contadores inventados | chat-private, requests, people, chat-rooms, opin |
| OPIN /opin | OPIN[] futuro; estado blocked | opin.load/create/edit/setStatus/remove/like/react/save (bloqueados) | opin: todos false | Feed fixture, nuevo wiring legacy, guardado local | opin-detail + id, profile + id |
| Detalle OPIN /opin/:id; /opin/new reservado | OPIN; OPINComment[] futuros | opin.listComments/comment/deleteComment (bloqueados) | opin: todos false | Comentarios embebidos o nuevo interpretado como ID | profile + id, opin |
| Chat índice /chat; /chat/salas | Room[] futuro; estado blocked | rooms.list (bloqueado) | rooms.canList=false | Ocho salas fixture abiertas por existir | chat-room + id |
| Sala /chat/salas/:id; legacy /chat/:roomId | Room, PrivateMessage-compatible render futuro; RoomPresence[]; draft | rooms.watchMessages/send/retry/react/joinPresence/watchPresence/leavePresence (bloqueados) | rooms: todos false | Bypass ChatPage/guard, nuevo heartbeat, typing público | chat-rooms, profile + id, requests |
| Privados /chat/privados; /chat/privados/:id | Conversation[]; PrivateMessage[] futuros; draft | privateChat.open/watchInbox/watchMessages/send/retry/markRead/setTyping/shareContact (bloqueados) | privateChat: todos false | Conversación sin consentimiento, receipts timers, contacto arbitrario | chat-private + id, profile + id |
| Solicitudes /chat/solicitudes; /chat/solicitudes/:id | PrivateRequest[] futuro; draft | requests.list/send/accept/reject/cancel/resend/expire (bloqueados) | requests: todos false | Lista enviada desde notificaciones, vencimiento/cancelación local | chat-private + id, profile + id |
| Personas /personas | Person[] desde tarjetas visibles Baúl; Favorite[]; Interest sólo resultado confirmado | people.listBaulCards/getFavorites/addFavorite/removeFavorite/addBaulInterest | people; canSetPersonInterest=false; canRemoveBaulInterest=false | Directorio irrestricto, online desconocido, equivalencia Persona=Baúl, follow/matches ambiguos | profile + id, requests |
| Perfil público /u/:id; /profile/:id | Profile futuro; estado lectura no verificable | profile.getPublic/listPhotos/likePhoto/sendComment (bloqueados); safety.block/report tipado si contexto válido | profile.canReadPublic=false; safety | getUserProfile privado como proyección pública; fotos/comments fixture | profile + id, requests |
| Perfil propio /perfil; /profile; /u/me | Profile; Favorite[]; Media temporal; draft edición | profile.getOwn/updateOwn/setAvatar; media.validateImage/uploadAvatar; people.getFavorites/removeFavorite | profile, media, people | Álbum, intereses de perfil no persistidos, contador fijo; enviar me a datos | own-profile, settings, profile + actorId real |
| Notificaciones /notificaciones | Notification[] futuro; estado blocked | notifications.watch/markRead/markAllLoadedRead/remove (bloqueados) | notifications: todos false | Segundo registry/listener, mark all ficticio, push por estado local | Destino de Notification.intent validado por host |
| Ajustes /ajustes; /ajustes/privacidad | Theme; Profile.visible sólo valor existente | navigation.getTheme; preferences.updatePrivacy (bloqueado) | navigation.canReadTheme; preferences.hasGranularPrivacyEnforcement=false | Audiencias, presencia oculta, comuna/comments con enforcement inventado | settings, own-profile |
| Notificaciones ajustes /ajustes/notificaciones | InstallState si aplica; bloqueos transporte | preferences.enablePush/weeklyEmail (bloqueados) | preferences: todos false | Push Supabase y email semanal simulados | settings |
| Bloqueados /ajustes/bloqueados | Block[] futuro; target puntual del contexto real | safety.listBlocked (bloqueado); safety.unblock para ID ya autorizado | safety.canReadBlocked=false; canUnblock | Lista vacía por error opaco; cancelar solicitudes al bloquear | settings, profile + id |
| Seguridad /ajustes/seguridad | ActivityVerification | security.getActivityVerification; verifyIdentity/listSessions/revokeSession (bloqueados) | security.canReadActivityVerification; hasIdentityVerification=false | Selfie, dispositivos/ubicación inventados, revocación por array | settings, recover |
| Cuenta /ajustes/cuenta | Estado unsupported | account.reauthenticate/scheduleDeletion/cancelDeletion/getDeletionStatus (bloqueados) | account: todos false | Programar 30 días, password por longitud, borrado por logout | settings |
| Cuenta eliminada /cuenta-eliminada | Sin confirmación backend disponible | account.getDeletionStatus (bloqueado) | account.canGetDeletionStatus=false | Confirmar borrado por visitar URL | landing |
| Admin /admin; tickets/cleanup existentes | Sin nuevo VM operativo; admin actual conserva responsabilidad | moderation.* (bloqueados) | moderation: todos false | Permisos por prop moderator, sanción/ticket/broadcast local | admin sólo intención; guard real pendiente del host |
| Sistema /sistema (dev-only) | Ninguna galería productiva creada | navigation.intent sólo destinos admitidos | navigation.canDescribeDestination | Publicar controles prototype/mocks | not-found |
| 404 / sección o ID inválido | Estado notfound del router real | navigation.intent | navigation.canDescribeDestination | Redirección arbitraria, datos fixture de fallback | not-found, landing |

### Carga, Error y Vacío por tipo de superficie

- Formularios auth/edición/reporte: sin estado vacío de colección; pending de escritura evita doble envío y se apaga al recibir Result. false del provider nunca produce Guardado. Registro no confirmado pide revisar correo sin afirmar que se envió.
- Colecciones Baúl/favoritos/reportes propios: usar createResourceController por consulta; [] confirmado → empty. Un error queda error hasta retry real. No combinar errores parciales de secciones como empty de toda Ahora.
- Perfil propio/política/tema: snapshot del provider único; hidratación → loading, sin usuario → gate del host, datos desconocidos → null. No leer perfil privado para llenar un perfil público bloqueado.
- OPIN/salas/privados/solicitudes/notificaciones y demás bloqueados: mostrar estado de disponibilidad, sin skeleton eterno, sin consulta ni colección vacía ficticia. Los mappers documentan formas futuras; no habilitan callbacks.
- Avatar: escoger/validar → subir con progreso indeterminado → obtener Media → setAvatar(ref) explícito → confirmar cambio. Si subir funciona y guardar falla, informar ambos resultados; no prometer borrado del objeto ni rollback.
- PWA: prompt disponible sólo por evento real; resultado dismissed no es error técnico ni instalación. installed sólo señal del host. No prompt disponible → guía aprobada del producto o ausencia del CTA.

### Catálogo de intenciones

landing, login, register, recover, reset, legal, ahora, opin, opin-detail, chat-rooms, chat-room, chat-private, requests, people, profile, own-profile, notifications, settings, admin, not-found.

legal/opin-detail/chat-room/chat-private/profile requieren entityId. Los demás no aceptan entityId. /u/me se representa como own-profile o profile con el ID real ya hidratado. Ajustes/subsecciones o requests/:id requieren resolución posterior del host; este contrato no añade un parámetro arbitrario. Una notificación no lleva un href libre de BD.

### Ejemplo de callback de presentación

```js
if (!capabilities.canUpdateOwn || pending) return;
setPending(true);
const result = await callbacks.updateOwn(draftPermitido);
setPending(false);
if (!result.ok) { showError(result.message); return; }
await callbacks.refreshOwn(); // Lectura del host sobre profile.getOwn.
showSaved();
```

refreshOwn no es un método del puerto: es composición del contenedor. No crear SocialProvider/SessionProvider, router, store de notificaciones o persistencia paralelos. La presentación conserva sólo drafts/modales/selección y estados pendientes. Los controles unsupported no se implementan con useState/localStorage para aparentar backend.
