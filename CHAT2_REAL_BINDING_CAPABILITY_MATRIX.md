# Capabilities de los bindings reales

CHATACTIVO 2 · REAL_HOST_BINDING_KIT · contrato público preservado 1.0.0 · evidencia 2026-10-20T01:55:12.310Z.

El host mantiene exactamente los flags y las formas 1.0.0. Cada getCapabilities() aplica la intersección entre el contrato y la disponibilidad del binding real; un flag sólo puede restringirse, nunca levantar un bloqueo del catálogo. true significa invocable según precondiciones locales, no permiso servidor, persistencia garantizada ni certificación CH-01.

Precondiciones comunes: configuración canónica existente Supabase activa y cliente ya configurado para acciones de servicios; getter de auth síncrono/vigente, authReady=true/loading=false, identidad mapeada consistente, cuenta registrada para member, método real presente, host no disposed. Snapshot/política/perfil propio no hacen consulta y derivan exclusivamente del contexto. Login/register no inventan sesión cuando el provider no la confirma.

El guard reutiliza isSupabaseAuthEnabled y el singleton del archivo de configuración existente. No crea cliente, selector, fallback, env o configuración. Si el guard no pasa, no se importan módulos de negocio desde el loader por defecto. Un fallo de import se traduce a binding ausente; no se reemplaza por Firebase ni mocks.

| Callback | Flag 1.0.0 | Fuente / condición | Resultado sin disponibilidad |
| --- | --- | --- | --- |
| advisor.ask | canAsk | false fijo: UNSUPPORTED | UNSUPPORTED |
| auth.getSnapshot | canReadSession | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | MISSING_DEPENDENCY / error explícito de sesión o validación |
| auth.login | canLogin | useAuth del SupabaseAuthProvider existente → login; método actual + guard de configuración | MISSING_DEPENDENCY / error explícito de sesión o validación |
| auth.register | canRegister | useAuth del SupabaseAuthProvider existente → register; método actual + guard de configuración | MISSING_DEPENDENCY / error explícito de sesión o validación |
| auth.logout | canLogout | useAuth del SupabaseAuthProvider existente → logout; método actual + guard de configuración | MISSING_DEPENDENCY / error explícito de sesión o validación |
| auth.requestPasswordReset | canRequestPasswordReset | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| auth.resetPassword | canResetPassword | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| policy.getSnapshot | canReadCommunityPolicy | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | MISSING_DEPENDENCY / error explícito de sesión o validación |
| policy.saveCookies | canSaveCookies | false fijo: UNSUPPORTED | UNSUPPORTED |
| policy.getLegalContent | canReadLegalContent | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| ahora.createEsencia | canCreateEsencia | src/services/esenciasService.js → createEsencia | MISSING_DEPENDENCY / error explícito de sesión o validación |
| ahora.watchEsencias | canWatchEsencias | false fijo: UNOBSERVABLE_READ | UNOBSERVABLE_READ |
| ahora.loadSummary | canLoadSummary | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| ahora.reactEsencia | canReactEsencia | false fijo: UNSUPPORTED | UNSUPPORTED |
| opin.load | canLoad | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.create | canCreate | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.edit | canEdit | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.setStatus | canSetStatus | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.remove | canRemove | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.like | canLike | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.react | canReact | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.listComments | canListComments | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.comment | canComment | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.deleteComment | canDeleteComment | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.save | canSave | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.list | canList | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.watchMessages | canWatchMessages | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.send | canSend | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.retry | canRetry | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.react | canReact | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.joinPresence | canJoinPresence | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.watchPresence | canWatchPresence | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.leavePresence | canLeavePresence | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.open | canOpen | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.watchInbox | canWatchInbox | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.watchMessages | canWatchMessages | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.send | canSend | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.retry | canRetry | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.markRead | canMarkRead | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.setTyping | canSetTyping | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.shareContact | canShareContact | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| requests.list | canList | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| requests.send | canSend | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| requests.accept | canAccept | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| requests.reject | canReject | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| requests.cancel | canCancel | false fijo: UNSUPPORTED | UNSUPPORTED |
| requests.resend | canResend | false fijo: UNSUPPORTED | UNSUPPORTED |
| requests.expire | canExpire | false fijo: UNSUPPORTED | UNSUPPORTED |
| people.listBaulCards | canReadBaulCards | src/services/supabaseBaulService.js → obtenerTarjetasRecientes | MISSING_DEPENDENCY / error explícito de sesión o validación |
| people.getFavorites | canReadFavorites | src/services/supabasePrivateChatService.js → getFavorites | MISSING_DEPENDENCY / error explícito de sesión o validación |
| people.addFavorite | canAddFavorite | src/services/supabasePrivateChatService.js → addToFavorites | MISSING_DEPENDENCY / error explícito de sesión o validación |
| people.removeFavorite | canRemoveFavorite | src/services/supabasePrivateChatService.js → removeFromFavorites | MISSING_DEPENDENCY / error explícito de sesión o validación |
| people.addBaulInterest | canAddBaulInterest | src/services/supabaseBaulService.js → darLike | MISSING_DEPENDENCY / error explícito de sesión o validación |
| people.setBaulInterest | canSetBaulInterest | false fijo: UNOBSERVABLE_READ | UNOBSERVABLE_READ |
| people.listMatches | canReadMatches | false fijo: UNOBSERVABLE_READ | UNOBSERVABLE_READ |
| people.followPerson | canFollowPerson | false fijo: UNSUPPORTED | UNSUPPORTED |
| people.setPersonInterest | canSetPersonInterest | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| profile.getOwn | canReadOwn | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | MISSING_DEPENDENCY / error explícito de sesión o validación |
| profile.updateOwn | canUpdateOwn | useAuth del SupabaseAuthProvider existente → updateProfile; método actual + guard de configuración | MISSING_DEPENDENCY / error explícito de sesión o validación |
| profile.setAvatar | canSetAvatar | useAuth del SupabaseAuthProvider existente → updateProfile; método actual + guard de configuración | MISSING_DEPENDENCY / error explícito de sesión o validación |
| profile.getPublic | canReadPublic | false fijo: UNOBSERVABLE_READ | UNOBSERVABLE_READ |
| profile.listPhotos | canListPhotos | false fijo: UNSUPPORTED | UNSUPPORTED |
| profile.likePhoto | canLikePhoto | false fijo: UNSUPPORTED | UNSUPPORTED |
| profile.sendComment | canSendComment | false fijo: UNSUPPORTED | UNSUPPORTED |
| profile.listReceivedComments | canListReceivedComments | false fijo: UNSUPPORTED | UNSUPPORTED |
| profile.deleteComment | canDeleteComment | false fijo: UNSUPPORTED | UNSUPPORTED |
| notifications.watch | canWatch | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| notifications.markRead | canMarkRead | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| notifications.markAllLoadedRead | canMarkAllLoadedRead | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| notifications.remove | canRemove | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| preferences.updatePrivacy | canUpdatePrivacy | false fijo: UNSUPPORTED | UNSUPPORTED |
| preferences.enablePush | canEnablePush | false fijo: UNSUPPORTED | UNSUPPORTED |
| preferences.weeklyEmail | canWeeklyEmail | false fijo: UNSUPPORTED | UNSUPPORTED |
| safety.block | canBlock | src/services/blockService.js → blockUser | MISSING_DEPENDENCY / error explícito de sesión o validación |
| safety.unblock | canUnblock | src/services/blockService.js → unblockUser | MISSING_DEPENDENCY / error explícito de sesión o validación |
| safety.report | canReport | src/services/reportService.js → createReport | MISSING_DEPENDENCY / error explícito de sesión o validación |
| safety.listOwnReports | canReadOwnReports | src/services/reportService.js → getUserReports | MISSING_DEPENDENCY / error explícito de sesión o validación |
| safety.listBlocked | canReadBlocked | false fijo: UNOBSERVABLE_READ | UNOBSERVABLE_READ |
| security.getActivityVerification | canReadActivityVerification | src/services/verificationService.js → getUserVerificationStatus | MISSING_DEPENDENCY / error explícito de sesión o validación |
| security.verifyIdentity | canVerifyIdentity | false fijo: UNSUPPORTED | UNSUPPORTED |
| security.listSessions | canListSessions | false fijo: UNSUPPORTED | UNSUPPORTED |
| security.revokeSession | canRevokeSession | false fijo: UNSUPPORTED | UNSUPPORTED |
| account.reauthenticate | canReauthenticate | false fijo: UNSUPPORTED | UNSUPPORTED |
| account.scheduleDeletion | canScheduleDeletion | false fijo: UNSUPPORTED | UNSUPPORTED |
| account.cancelDeletion | canCancelDeletion | false fijo: UNSUPPORTED | UNSUPPORTED |
| account.getDeletionStatus | canGetDeletionStatus | false fijo: UNSUPPORTED | UNSUPPORTED |
| moderation.listReports | canListReports | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| moderation.applyDecision | canApplyDecision | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| moderation.replyTicket | canReplyTicket | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| moderation.updateRoom | canUpdateRoom | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| moderation.broadcast | canBroadcast | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| navigation.intent | canDescribeDestination | Mapper de intención de navegación del contrato 1.0.0; sin router | MISSING_DEPENDENCY / error explícito de sesión o validación |
| navigation.getTheme | canReadTheme | useTheme / ThemeContext vigente → readTheme().theme | MISSING_DEPENDENCY / error explícito de sesión o validación |
| navigation.toggleTheme | canToggleTheme | false fijo: UNSUPPORTED | UNSUPPORTED |
| media.validateImage | canValidateImage | src/services/supabaseMediaService.js → validateSupabaseImage | MISSING_DEPENDENCY / error explícito de sesión o validación |
| media.uploadAvatar | canUploadAvatar | src/services/supabaseMediaService.js → uploadProfilePhotoToSupabase | MISSING_DEPENDENCY / error explícito de sesión o validación |
| media.uploadRoomImage | canUploadRoomImage | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| media.uploadPrivateImage | canUploadPrivateImage | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| media.uploadOpinImage | canUploadOpinImage | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| install.getSnapshot | canReadInstallState | Estado privado del PWAInstallBanner existente → readPwa().deferredPrompt/isInstalled; requiere readPwa real; prompt además evento no consumido | MISSING_DEPENDENCY / error explícito de sesión o validación |
| install.prompt | canPrompt | Estado privado del PWAInstallBanner existente → readPwa().deferredPrompt/isInstalled; requiere readPwa real; prompt además evento no consumido | MISSING_DEPENDENCY / error explícito de sesión o validación |

Flags extra de unsupported se preservan tal cual: álbum/likes/comentarios privados de perfil, quitar interés Baúl, expiración/lista enviada completa, crear privado/reaccionar/favorito de conversación, push Supabase/privacidad granular, selfie/sesiones, evidencia de reporte/cascada de bloqueo, progreso por bytes/aborto/refs persistentes: false.

## Motivo concreto de cada callback cerrado

| Callback | Código | Motivo / entrega requerida |
| --- | --- | --- |
| advisor.ask | UNSUPPORTED | Sin endpoint |
| auth.requestPasswordReset | BLOCKED_PRODUCT_DECISION | B09 callback sin contrato |
| auth.resetPassword | BLOCKED_PRODUCT_DECISION | B09 sesión recovery sin contrato |
| policy.saveCookies | UNSUPPORTED | Falta enforcement |
| policy.getLegalContent | BLOCKED_PRODUCT_DECISION | Textos requieren aprobación |
| ahora.watchEsencias | UNOBSERVABLE_READ | El prune del servicio puede emitir caché vacía tras error; falta procedencia de recuperación |
| ahora.loadSummary | BLOCKED_CH01 | Agregación fuentes bloqueadas |
| ahora.reactEsencia | UNSUPPORTED | No API |
| opin.load | BLOCKED_CH01 | Sin llamada al servicio |
| opin.create | BLOCKED_CH01 | Sin llamada al servicio |
| opin.edit | BLOCKED_CH01 | Sin llamada al servicio |
| opin.setStatus | BLOCKED_CH01 | Sin llamada al servicio |
| opin.remove | BLOCKED_CH01 | Sin llamada al servicio |
| opin.like | BLOCKED_CH01 | Sin llamada al servicio |
| opin.react | BLOCKED_CH01 | Sin llamada al servicio |
| opin.listComments | BLOCKED_CH01 | Sin llamada al servicio |
| opin.comment | BLOCKED_CH01 | Sin llamada al servicio |
| opin.deleteComment | BLOCKED_CH01 | Sin llamada al servicio |
| opin.save | BLOCKED_CH01 | Sin llamada al servicio |
| rooms.list | BLOCKED_CH01 | B01/B04 |
| rooms.watchMessages | BLOCKED_CH01 | B01/B04 |
| rooms.send | BLOCKED_CH01 | B01/B04 |
| rooms.retry | BLOCKED_CH01 | B01/B04 |
| rooms.react | BLOCKED_CH01 | B01/B04 |
| rooms.joinPresence | BLOCKED_CH01 | B01/B04 |
| rooms.watchPresence | BLOCKED_CH01 | B01/B04 |
| rooms.leavePresence | BLOCKED_CH01 | B01/B04 |
| privateChat.open | BLOCKED_CH01 | B01/B03 |
| privateChat.watchInbox | BLOCKED_CH01 | B01/B03 |
| privateChat.watchMessages | BLOCKED_CH01 | B01/B03 |
| privateChat.send | BLOCKED_CH01 | B01/B03 |
| privateChat.retry | BLOCKED_CH01 | B01/B03 |
| privateChat.markRead | BLOCKED_CH01 | B01/B03 |
| privateChat.setTyping | BLOCKED_CH01 | B01/B03 |
| privateChat.shareContact | BLOCKED_CH01 | B01/B03 |
| requests.list | BLOCKED_CH01 | B01/B06 |
| requests.send | BLOCKED_CH01 | B01/B06 |
| requests.accept | BLOCKED_CH01 | B01/B06 |
| requests.reject | BLOCKED_CH01 | B01/B06 |
| requests.cancel | UNSUPPORTED | No API/ciclo completo |
| requests.resend | UNSUPPORTED | No API/ciclo completo |
| requests.expire | UNSUPPORTED | No API/ciclo completo |
| people.setBaulInterest | UNOBSERVABLE_READ | quitarLike puede confirmar liked=false a partir de respuesta ausente |
| people.listMatches | UNOBSERVABLE_READ | obtenerMisMatches traga errores→[] |
| people.followPerson | UNSUPPORTED | No fachada persona |
| people.setPersonInterest | BLOCKED_PRODUCT_DECISION | Baúl != Persona sin decisión |
| profile.getPublic | UNOBSERVABLE_READ | Error/notfound ambiguo; corpus mixto |
| profile.listPhotos | UNSUPPORTED | No simular |
| profile.likePhoto | UNSUPPORTED | No simular |
| profile.sendComment | UNSUPPORTED | No simular |
| profile.listReceivedComments | UNSUPPORTED | No simular |
| profile.deleteComment | UNSUPPORTED | No simular |
| notifications.watch | BLOCKED_CH01 | B01; conservar registry actual |
| notifications.markRead | BLOCKED_CH01 | B01; conservar registry actual |
| notifications.markAllLoadedRead | BLOCKED_CH01 | B01; conservar registry actual |
| notifications.remove | BLOCKED_CH01 | B01; conservar registry actual |
| preferences.updatePrivacy | UNSUPPORTED | No guardar JSON como garantía |
| preferences.enablePush | UNSUPPORTED | No guardar JSON como garantía |
| preferences.weeklyEmail | UNSUPPORTED | No guardar JSON como garantía |
| safety.listBlocked | UNOBSERVABLE_READ | Suscripción sin canal fiable de error |
| security.verifyIdentity | UNSUPPORTED | No selfie ni revocación ficticia |
| security.listSessions | UNSUPPORTED | No selfie ni revocación ficticia |
| security.revokeSession | UNSUPPORTED | No selfie ni revocación ficticia |
| account.reauthenticate | UNSUPPORTED | No fecha local ni logout como borrado |
| account.scheduleDeletion | UNSUPPORTED | No fecha local ni logout como borrado |
| account.cancelDeletion | UNSUPPORTED | No fecha local ni logout como borrado |
| account.getDeletionStatus | UNSUPPORTED | No fecha local ni logout como borrado |
| moderation.listReports | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.applyDecision | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.replyTicket | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.updateRoom | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.broadcast | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| navigation.toggleTheme | UNSUPPORTED | React toggleTheme retorna void sin acuse; falta bridge |
| media.uploadRoomImage | BLOCKED_CH01 | No orphan uploads hacia flujos bloqueados |
| media.uploadPrivateImage | BLOCKED_CH01 | No orphan uploads hacia flujos bloqueados |
| media.uploadOpinImage | BLOCKED_CH01 | No orphan uploads hacia flujos bloqueados |


Particularidades:

- profile.canSetAvatar también exige el binding real de subida: no se anuncia si no hay manera aprobada de producir una referencia propia. Subir no guarda perfil automáticamente.
- readTheme ausente o estado diferente de light/dark → canReadTheme=false. canToggleTheme=false siempre; persistsDarkOnReload=false heredado.
- readPwa ausente o isInstalled desconocido → canReadInstallState/canPrompt=false. deferredPrompt=null con señal real de instalación permite leer estado, pero no solicitar prompt. userChoice=accepted no significa installed=true.
- Cierre/cambio de cuenta limpia recursos; durante transición de auth las acciones de miembro permanecen false. Un logout confirmado con render antiguo queda hydrating hasta publicación canónica, sin volver a mostrar el usuario previo.
- No hay parámetro force/certified ni lectura de informes CH-01 para habilitar funciones. Una modificación de backend requiere otro encargo y validación explícita.
