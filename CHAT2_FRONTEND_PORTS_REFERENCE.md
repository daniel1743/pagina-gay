# Referencia de puertos frontend

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Esta entrega prepara contratos, mappers y controladores sin presentación. No registra rutas ni monta páginas, providers, listeners o servicios nuevos en la aplicación. La composición del host sigue pendiente y corresponde a ingeniería. Las pruebas usan dobles de los servicios existentes; no certifican persistencia, RLS, backend remoto ni el producto CHAT2 completo.

Entrada pública: createChat2Ports({getSession, services}) desde src/adapters/chat2/index.js. La factoría no importa SDK ni servicios de negocio. Ingeniería inyecta las funciones reales ya existentes; Lovable recibe sólo los puertos, callbacks y view models. La inyección no acepta una opción para certificar CH-01 o levantar bloqueos.

Toda llamada de negocio es asíncrona y devuelve exactamente uno de estos resultados:

```js
{ ok: true, data: /* proyección o confirmación explícita */ }
{ ok: false, code: /* código estable */, message: /* texto seguro */ }
```

Una Promise resuelta no basta. false, errores, respuestas ausentes y formas no confirmadas fallan. Los métodos booleanos exitosos devuelven data={confirmed:true}; no fabrican una entidad. Los detalles de SDK se sustituyen por un mensaje seguro. getCapabilities() es consulta síncrona de flags, no mutación ni autorización.

## Composición del host, pendiente de montaje

getSession() debe leer una referencia vigente del provider único y devolver {user,loading,authReady,sessionKey}. sessionKey es una revisión opaca del ciclo de sesión, no un access token; cambia al salir/entrar, incluso con el mismo usuario. No capturar un render viejo. Auth en hidratación o identidad id/uid inconsistente impide escrituras. Los IDs de actor salen de esa sesión, nunca de props o de me.

El host crea una instancia por ciclo de sesión y llama ports.dispose() al desmontar o cambiar ese ciclo. También borra recursos y drafts privados de la vista al cambiar sesión. Cada llamada privada compara scope al terminar y descarta resultados de la sesión anterior. El scope no cancela una petición ya enviada: SESSION_CHANGED/DISPOSED obliga a comprobar el resultado antes de reintentar una escritura. No hay rollback ni aborto de Storage prometido.

| Binding services | Fuente existente | Métodos exactos | Condición del host |
| --- | --- | --- | --- |
| auth | useAuth canónico: SupabaseAuthProvider.jsx | login(email,password), register(userData), logout(), updateProfile(patch) | Funciones del provider existente; getSession lee su snapshot vigente. |
| esencias | src/services/esenciasService.js | createEsencia(userId,username,avatar,mensaje) | Servicio existente; no se añade selector ni fallback. Ingeniería vincula sólo la configuración target ya validada. Lectura bloqueada por emisiones de caché tras error. |
| baul | src/services/supabaseBaulService.js | obtenerTarjetasRecientes(actorId,limit), darLike(personId) | Binding directo con estas firmas. No sustituir por tarjetaService con otras firmas ni por toggleLike. |
| favorites | src/services/supabasePrivateChatService.js | getFavorites(actorId), addToFavorites(actorId,personId), removeFromFavorites(actorId,personId) | Sólo favoritos: no activa privados, RPC o notificaciones pendientes. Estos métodos hacen assertActor y propagan errores. |
| blocks | src/services/blockService.js | blockUser(actorId,personId,{reason}), unblockUser(actorId,personId) | Servicio canónico existente. Sin implementación paralela del bloqueo. |
| reports | src/services/reportService.js | createReport(payload), getUserReports(actorId) | Sólo tipos user/public-message/private-message. Fuente crea status open; la notificación posterior puede fallar aunque el caso exista. |
| verification | src/services/verificationService.js | getUserVerificationStatus(actorId) | Actividad/conexiones; null es UNOBSERVABLE_READ, nunca verified=false. |
| media | src/services/supabaseMediaService.js | validateSupabaseImage(file), uploadProfilePhotoToSupabase(file,actorId) | Se conserva compresión/subida existente. La referencia opaca vive sólo en memoria del puerto. |
| theme | Bridge de lectura sobre ThemeContext existente | getSnapshot() → {theme} | Bridge pendiente de montaje. No crear ThemeProvider ni persistencia alternativos. |
| install | Bridge sobre el evento del PWAInstallBanner existente | getPromptEvent(), isInstalled() → boolean | Bridge pendiente: el componente actual no exporta sus handlers. Entregar el mismo evento conservado por el host y señal real appinstalled/standalone. Sin nuevo listener ni manifest/SW. |

Ejemplo de composición de ingeniería (pseudocódigo; no crear otro provider):

```js
const ports = createChat2Ports({
  getSession: () => ({ ...canonicalAuthRef.current, sessionKey: authCycleRevision }),
  services: {
    auth: canonicalAuthActions, esencias: existingEsenciasService,
    baul: existingSupabaseBaulService, favorites: existingSupabasePrivateChatService,
    blocks: existingBlockService, reports: existingReportService,
    verification: existingVerificationService, media: existingSupabaseMediaService,
    theme: { getSnapshot: () => ({ theme: canonicalThemeRef.current.theme }) },
    install: { getPromptEvent: () => existingDeferredPrompt, isInstalled: () => existingInstalledSignal },
  },
});
// Al cambiar el ciclo de sesión o desmontar: ports.dispose(); recursos.dispose().
```

Bindings ausentes mantienen sus flags false y devuelven MISSING_DEPENDENCY. No deben conectarse wrappers que tragan errores como arrays vacíos. El servicio canónico conserva su selección actual; CHAT2 no elige backend ni añade una rama Firebase. Montar el host requiere un cambio posterior fuera de este scope, con ingeniería y los contratos certificados que correspondan.

## Callbacks exactos

Entrada 'ninguno' significa llamar sin argumentos. Objetos de escritura admiten sólo sus claves documentadas. member requiere cuenta registrada; session permite salir a un invitado identificado; public no otorga permisos sobre datos privados.

| Callback | Entrada | Sesión | Confirmación / salida | Capability | Bloqueo fijo |
| --- | --- | --- | --- | --- | --- |
| advisor.ask | {question,history} | public | Sin endpoint | canAsk | UNSUPPORTED |
| auth.getSnapshot | ninguno | public | Proyección de getSession | canReadSession | — |
| auth.login | {email,password} | public | ===true; no inferir user de snapshot anterior | canLogin | — |
| auth.register | {username,email,password,age,profileRole,comuna,communityPolicyAccepted,communityPolicyVersion} | public | ===true; false→REGISTRATION_UNCONFIRMED, sin retry automático | canRegister | — |
| auth.logout | ninguno | session | ===true | canLogout | — |
| auth.requestPasswordReset | {email} | public | B09 callback sin contrato | canRequestPasswordReset | BLOCKED_PRODUCT_DECISION |
| auth.resetPassword | {password} | public | B09 sesión recovery sin contrato | canResetPassword | BLOCKED_PRODUCT_DECISION |
| policy.getSnapshot | ninguno | public | accepted/version desde sesión; no aceptación inventada | canReadCommunityPolicy | — |
| policy.saveCookies | {categories} | public | Falta enforcement | canSaveCookies | UNSUPPORTED |
| policy.getLegalContent | {slug} | public | Textos requieren aprobación | canReadLegalContent | BLOCKED_PRODUCT_DECISION |
| ahora.createEsencia | {body} | member | Objeto con id/autor/texto confirmado | canCreateEsencia | — |
| ahora.watchEsencias | onState(state) | member | El prune del servicio puede emitir caché vacía tras error; falta procedencia de recuperación | canWatchEsencias | UNOBSERVABLE_READ |
| ahora.loadSummary | ninguno | member | Agregación fuentes bloqueadas | canLoadSummary | BLOCKED_CH01 |
| ahora.reactEsencia | {id} | member | No API | canReactEsencia | UNSUPPORTED |
| opin.load | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canLoad | BLOCKED_CH01 |
| opin.create | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canCreate | BLOCKED_CH01 |
| opin.edit | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canEdit | BLOCKED_CH01 |
| opin.setStatus | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canSetStatus | BLOCKED_CH01 |
| opin.remove | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canRemove | BLOCKED_CH01 |
| opin.like | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canLike | BLOCKED_CH01 |
| opin.react | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canReact | BLOCKED_CH01 |
| opin.listComments | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canListComments | BLOCKED_CH01 |
| opin.comment | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canComment | BLOCKED_CH01 |
| opin.deleteComment | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canDeleteComment | BLOCKED_CH01 |
| opin.save | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canSave | BLOCKED_CH01 |
| rooms.list | roomId/clientId/controlador real requeridos | member | B01/B04 | canList | BLOCKED_CH01 |
| rooms.watchMessages | roomId/clientId/controlador real requeridos | member | B01/B04 | canWatchMessages | BLOCKED_CH01 |
| rooms.send | roomId/clientId/controlador real requeridos | member | B01/B04 | canSend | BLOCKED_CH01 |
| rooms.retry | roomId/clientId/controlador real requeridos | member | B01/B04 | canRetry | BLOCKED_CH01 |
| rooms.react | roomId/clientId/controlador real requeridos | member | B01/B04 | canReact | BLOCKED_CH01 |
| rooms.joinPresence | roomId/clientId/controlador real requeridos | member | B01/B04 | canJoinPresence | BLOCKED_CH01 |
| rooms.watchPresence | roomId/clientId/controlador real requeridos | member | B01/B04 | canWatchPresence | BLOCKED_CH01 |
| rooms.leavePresence | roomId/clientId/controlador real requeridos | member | B01/B04 | canLeavePresence | BLOCKED_CH01 |
| privateChat.open | conversationId/clientId de fuente autoritativa | member | B01/B03 | canOpen | BLOCKED_CH01 |
| privateChat.watchInbox | conversationId/clientId de fuente autoritativa | member | B01/B03 | canWatchInbox | BLOCKED_CH01 |
| privateChat.watchMessages | conversationId/clientId de fuente autoritativa | member | B01/B03 | canWatchMessages | BLOCKED_CH01 |
| privateChat.send | conversationId/clientId de fuente autoritativa | member | B01/B03 | canSend | BLOCKED_CH01 |
| privateChat.retry | conversationId/clientId de fuente autoritativa | member | B01/B03 | canRetry | BLOCKED_CH01 |
| privateChat.markRead | conversationId/clientId de fuente autoritativa | member | B01/B03 | canMarkRead | BLOCKED_CH01 |
| privateChat.setTyping | conversationId/clientId de fuente autoritativa | member | B01/B03 | canSetTyping | BLOCKED_CH01 |
| privateChat.shareContact | conversationId/clientId de fuente autoritativa | member | B01/B03 | canShareContact | BLOCKED_CH01 |
| requests.list | requestId/personId real; sin actor del cliente | member | B01/B06 | canList | BLOCKED_CH01 |
| requests.send | requestId/personId real; sin actor del cliente | member | B01/B06 | canSend | BLOCKED_CH01 |
| requests.accept | requestId/personId real; sin actor del cliente | member | B01/B06 | canAccept | BLOCKED_CH01 |
| requests.reject | requestId/personId real; sin actor del cliente | member | B01/B06 | canReject | BLOCKED_CH01 |
| requests.cancel | {requestId} | member | No API/ciclo completo | canCancel | UNSUPPORTED |
| requests.resend | {requestId} | member | No API/ciclo completo | canResend | UNSUPPORTED |
| requests.expire | {requestId} | member | No API/ciclo completo | canExpire | UNSUPPORTED |
| people.listBaulCards | {limit?} | member | Array; throws preservado; presencia desconocida | canReadBaulCards | — |
| people.getFavorites | ninguno | member | Array; binding directo sin catch vacío | canReadFavorites | — |
| people.addFavorite | {personId} | member | success===true | canAddFavorite | — |
| people.removeFavorite | {personId} | member | success===true | canRemoveFavorite | — |
| people.addBaulInterest | {personId} | member | success===true y liked===true; no match local | canAddBaulInterest | — |
| people.setBaulInterest | {personId,interested:boolean} | member | quitarLike puede confirmar liked=false a partir de respuesta ausente | canSetBaulInterest | UNOBSERVABLE_READ |
| people.listMatches | ninguno | member | obtenerMisMatches traga errores→[] | canReadMatches | UNOBSERVABLE_READ |
| people.followPerson | {personId} | member | No fachada persona | canFollowPerson | UNSUPPORTED |
| people.setPersonInterest | {personId,interested} | member | Baúl != Persona sin decisión | canSetPersonInterest | BLOCKED_PRODUCT_DECISION |
| profile.getOwn | ninguno | member | Proyección del usuario hidratado | canReadOwn | — |
| profile.updateOwn | {username?,displayName?,bio?,age?,profileRole?,comuna?} | member | ===true; campos desconocidos rechazados | canUpdateOwn | — |
| profile.setAvatar | {mediaRef} | member | ===true; referencia de avatar propia de esta sesión | canSetAvatar | — |
| profile.getPublic | {personId} | member | Error/notfound ambiguo; corpus mixto | canReadPublic | UNOBSERVABLE_READ |
| profile.listPhotos | Sin contrato persistente | member | No simular | canListPhotos | UNSUPPORTED |
| profile.likePhoto | Sin contrato persistente | member | No simular | canLikePhoto | UNSUPPORTED |
| profile.sendComment | Sin contrato persistente | member | No simular | canSendComment | UNSUPPORTED |
| profile.listReceivedComments | Sin contrato persistente | member | No simular | canListReceivedComments | UNSUPPORTED |
| profile.deleteComment | Sin contrato persistente | member | No simular | canDeleteComment | UNSUPPORTED |
| notifications.watch | notificationId(s) reales | member | B01; conservar registry actual | canWatch | BLOCKED_CH01 |
| notifications.markRead | notificationId(s) reales | member | B01; conservar registry actual | canMarkRead | BLOCKED_CH01 |
| notifications.markAllLoadedRead | notificationId(s) reales | member | B01; conservar registry actual | canMarkAllLoadedRead | BLOCKED_CH01 |
| notifications.remove | notificationId(s) reales | member | B01; conservar registry actual | canRemove | BLOCKED_CH01 |
| preferences.updatePrivacy | Sin contrato de enforcement/transporte | member | No guardar JSON como garantía | canUpdatePrivacy | UNSUPPORTED |
| preferences.enablePush | Sin contrato de enforcement/transporte | member | No guardar JSON como garantía | canEnablePush | UNSUPPORTED |
| preferences.weeklyEmail | Sin contrato de enforcement/transporte | member | No guardar JSON como garantía | canWeeklyEmail | UNSUPPORTED |
| safety.block | {personId,reason?} | member | ===true | canBlock | — |
| safety.unblock | {personId} | member | ===true | canUnblock | — |
| safety.report | {targetType,targetId,personId?,reason,details?} | member | UUID/id real no vacío; tres tipos soportados | canReport | — |
| safety.listOwnReports | ninguno | member | Array; error propagado | canReadOwnReports | — |
| safety.listBlocked | ninguno | member | Suscripción sin canal fiable de error | canReadBlocked | UNOBSERVABLE_READ |
| security.getActivityVerification | ninguno | member | Objeto; null→UNOBSERVABLE_READ | canReadActivityVerification | — |
| security.verifyIdentity | Sin soporte | member | No selfie ni revocación ficticia | canVerifyIdentity | UNSUPPORTED |
| security.listSessions | Sin soporte | member | No selfie ni revocación ficticia | canListSessions | UNSUPPORTED |
| security.revokeSession | Sin soporte | member | No selfie ni revocación ficticia | canRevokeSession | UNSUPPORTED |
| account.reauthenticate | Sin servicio | member | No fecha local ni logout como borrado | canReauthenticate | UNSUPPORTED |
| account.scheduleDeletion | Sin servicio | member | No fecha local ni logout como borrado | canScheduleDeletion | UNSUPPORTED |
| account.cancelDeletion | Sin servicio | member | No fecha local ni logout como borrado | canCancelDeletion | UNSUPPORTED |
| account.getDeletionStatus | Sin servicio | member | No fecha local ni logout como borrado | canGetDeletionStatus | UNSUPPORTED |
| moderation.listReports | Matriz permisos pendiente | member | B11; admin actual intacto | canListReports | BLOCKED_PRODUCT_DECISION |
| moderation.applyDecision | Matriz permisos pendiente | member | B11; admin actual intacto | canApplyDecision | BLOCKED_PRODUCT_DECISION |
| moderation.replyTicket | Matriz permisos pendiente | member | B11; admin actual intacto | canReplyTicket | BLOCKED_PRODUCT_DECISION |
| moderation.updateRoom | Matriz permisos pendiente | member | B11; admin actual intacto | canUpdateRoom | BLOCKED_PRODUCT_DECISION |
| moderation.broadcast | Matriz permisos pendiente | member | B11; admin actual intacto | canBroadcast | BLOCKED_PRODUCT_DECISION |
| navigation.intent | {destination,entityId?} | public | Objeto de intención allowlist; no href/guard/redirect | canDescribeDestination | — |
| navigation.getTheme | ninguno | public | light/dark del ThemeContext del host | canReadTheme | — |
| navigation.toggleTheme | ninguno | public | React toggleTheme retorna void sin acuse; falta bridge | canToggleTheme | UNSUPPORTED |
| media.validateImage | {file} | public | valid===true; JPG/PNG/WebP, 1..10MiB | canValidateImage | — |
| media.uploadAvatar | {file} | member | Metadata real, HTTPS, <=80KiB; no guardar perfil todavía | canUploadAvatar | — |
| media.uploadRoomImage | Hilo/corpus bloqueado | member | No orphan uploads hacia flujos bloqueados | canUploadRoomImage | BLOCKED_CH01 |
| media.uploadPrivateImage | Hilo/corpus bloqueado | member | No orphan uploads hacia flujos bloqueados | canUploadPrivateImage | BLOCKED_CH01 |
| media.uploadOpinImage | Hilo/corpus bloqueado | member | No orphan uploads hacia flujos bloqueados | canUploadOpinImage | BLOCKED_CH01 |
| install.getSnapshot | ninguno | public | Evento nativo del host + isInstalled | canReadInstallState | — |
| install.prompt | ninguno | public | userChoice accepted/dismissed; instalado sólo señal host | canPrompt | — |

Salidas de lectura: auth.getSnapshot→Auth; policy.getSnapshot→{accepted,version}; profile.getOwn→Profile; people.listBaulCards→Person[]; people.getFavorites→Favorite[]; safety.listOwnReports→Report[]; security.getActivityVerification→{kind:'activity',verified,consecutiveDays}; navigation.getTheme→{theme,persistsDarkOnReload:false}; install.getSnapshot→{canPrompt,installed}. Los mappers de flujos bloqueados son puros y no crean consultas.

Salidas de escritura: auth login/register/logout, profile updateOwn/setAvatar, favorito y block/unblock→{confirmed:true}; ahora.createEsencia→Esencia; people.addBaulInterest→Interest con domain='baul'; safety.report→{id,status:'open'}; media.uploadAvatar→Media; install.prompt→{outcome:'accepted'|'dismissed',installed:boolean}. navigation.intent→{destination,entityId:null|string} describe un destino y no cambia de ruta.

## Límites de entrada y persistencia

- Registro: username no vacío ≤40, email no vacío ≤320, password 6..1000, edad entera 18..120, profileRole de la normalización real, comuna opcional, aceptación=true y versión de política presente ≤40. El host suministra la versión vigente; la capa no la inventa. false del provider es REGISTRATION_UNCONFIRMED: puede haber cuenta creada sin sesión; revisar correo y no reintentar automáticamente.
- Perfil: sólo username, displayName, bio, age, profileRole, comuna. Límites locales 40/120/800/80 en los campos de texto respectivos; username no vacío; edad null o 18..120; rol de perfil válido. Se rechaza cualquier clave extra (role, verified, premium, teléfono, álbum, availability, interests, etc.). updateProfile=true confirma el contrato del provider, no una nueva certificación de columnas/RLS.
- Favorito y bloqueo usan personId real distinto del actor. Favorito de conversación no existe. Reporte usa targetType user/public-message/private-message; para mensajes personId es el autor reportado y targetId el mensaje. reason ≤120 no vacío, details opcional ≤1000. No se envía targetId genérico al servicio: cada campo se tipa antes de llamar. Reportar y bloquear son operaciones separadas con dos resultados.
- Esencia: body de 3..300 caracteres tras trim, autor de sesión. Creación no habilita feed/reacciones. No se inventa cuota de autor.
- Baúl: limit 1..120 (default100), proyección visible del servicio. presencia='unknown'. addBaulInterest exige liked=true del servicio y no crea conversación. Retirar interés sigue bloqueado: el servicio puede convertir resultado ausente en liked=false. Persona genérica y tarjeta Baúl no se equiparan.
- Media: file JPEG/PNG/WebP, entrada 1..10MiB; servicio existente comprime avatar a ≤80KiB. uploadAvatar no modifica perfil. data.ref es handle opaco de esa instancia/sesión, no ID de negocio; setAvatar({mediaRef}) sólo admite ese handle propio. La metadata de persistencia queda dentro del adapter; no guardar ref en BD/localStorage. Usar indicador indeterminado. Sin progreso por bytes, aborto en vuelo, galería o uploads de flujos bloqueados.
- Instalación: getPromptEvent entrega el mismo evento nativo mientras esté disponible; prompt se consume una vez. userChoice=accepted confirma aceptación del prompt, no instalación. isInstalled debe provenir de señal nativa/standalone. No fallback con timers.

## Carga y errores

createResourceController(loader,{getScope,isEmpty}) es utilitario de estado para lecturas que ya devuelven Result. Expone getSnapshot(), subscribe(listener)→cleanup, load(input)→Promise<Result>, clear(), dispose(). No se usa para mutaciones: una instancia por consulta/argumentos; load concurrente comparte el pending actual. Para cambiar filtro/argumentos, limpiar o crear otro recurso. getScope usa el mismo ciclo de sesión del host y getSnapshot se lee al cambiarlo.

Snapshot {status:'idle'|'loading'|'populated'|'empty'|'error',data:null|T,error:null|{code,message}}. Sólo [] confirmado es empty por defecto; singular null no significa vacío salvo contrato explícito e isEmpty del host. Error borra data y conserva error hasta reintento real. No hay timer, store de producto, caché de backend o listener realtime nuevo. El host conserva draft en fallo. Operaciones mutantes tienen BUSY por callback mientras están pendientes; ese bloqueo local no reemplaza idempotencia clientId del backend.

Códigos: INVALID_INPUT, INVALID_RESPONSE, AUTH_PENDING, AUTH_REQUIRED, SESSION_CHANGED, MISSING_DEPENDENCY, BLOCKED_CH01, BLOCKED_PRODUCT_DECISION, UNSUPPORTED, NOT_CONFIRMED, REGISTRATION_UNCONFIRMED, UNOBSERVABLE_READ, BUSY, DISPOSED, FORBIDDEN, SERVICE_ERROR. Ante resultado no confirmado no mostrar éxito ni lanzar retry automático.
