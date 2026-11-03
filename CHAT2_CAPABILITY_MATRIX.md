# Matriz de capabilities

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Cada puerto expone getCapabilities() de sólo lectura. Los flags se recalculan al consultarlos; el host debe volver a leerlos al cambiar sesión, bindings o estado PWA. true significa que existe el binding admitido y la precondición local permite invocarlo; el servidor sigue decidiendo permisos. No certifica el remoto ni garantiza que la operación vaya a tener éxito. La categoría READY de un adapter no habilita todos sus controles.

Sin bindings, todos los flags de acciones que necesitan servicios permanecen false. Lecturas de sesión y descripción de destinos pueden funcionar sin ellos. authReady/loading/sessionKey y actor válido son obligatorios para member/session. Instalación exige señal/evento real. Un bloqueo fijo siempre produce false incluso si alguien inyecta un método homónimo.

| Adapter | Callback | Flag | Condición para true |
| --- | --- | --- | --- |
| A01 | advisor.ask | canAsk | false fijo: UNSUPPORTED |
| A02 | auth.getSnapshot | canReadSession | Precondición pública; snapshot/intención pura |
| A02 | auth.login | canLogin | Precondición pública; binding auth.login |
| A02 | auth.register | canRegister | Precondición pública; binding auth.register |
| A02 | auth.logout | canLogout | Sesión identificada vigente; binding auth.logout |
| A02 | auth.requestPasswordReset | canRequestPasswordReset | false fijo: BLOCKED_PRODUCT_DECISION |
| A02 | auth.resetPassword | canResetPassword | false fijo: BLOCKED_PRODUCT_DECISION |
| A03 | policy.getSnapshot | canReadCommunityPolicy | Precondición pública; snapshot/intención pura |
| A03 | policy.saveCookies | canSaveCookies | false fijo: UNSUPPORTED |
| A03 | policy.getLegalContent | canReadLegalContent | false fijo: BLOCKED_PRODUCT_DECISION |
| A04 | ahora.createEsencia | canCreateEsencia | Sesión registrada vigente; binding esencias.createEsencia |
| A04 | ahora.watchEsencias | canWatchEsencias | false fijo: UNOBSERVABLE_READ |
| A04 | ahora.loadSummary | canLoadSummary | false fijo: BLOCKED_CH01 |
| A04 | ahora.reactEsencia | canReactEsencia | false fijo: UNSUPPORTED |
| A05 | opin.load | canLoad | false fijo: BLOCKED_CH01 |
| A05 | opin.create | canCreate | false fijo: BLOCKED_CH01 |
| A05 | opin.edit | canEdit | false fijo: BLOCKED_CH01 |
| A05 | opin.setStatus | canSetStatus | false fijo: BLOCKED_CH01 |
| A05 | opin.remove | canRemove | false fijo: BLOCKED_CH01 |
| A05 | opin.like | canLike | false fijo: BLOCKED_CH01 |
| A05 | opin.react | canReact | false fijo: BLOCKED_CH01 |
| A05 | opin.listComments | canListComments | false fijo: BLOCKED_CH01 |
| A05 | opin.comment | canComment | false fijo: BLOCKED_CH01 |
| A05 | opin.deleteComment | canDeleteComment | false fijo: BLOCKED_CH01 |
| A05 | opin.save | canSave | false fijo: BLOCKED_CH01 |
| A06 | rooms.list | canList | false fijo: BLOCKED_CH01 |
| A06 | rooms.watchMessages | canWatchMessages | false fijo: BLOCKED_CH01 |
| A06 | rooms.send | canSend | false fijo: BLOCKED_CH01 |
| A06 | rooms.retry | canRetry | false fijo: BLOCKED_CH01 |
| A06 | rooms.react | canReact | false fijo: BLOCKED_CH01 |
| A06 | rooms.joinPresence | canJoinPresence | false fijo: BLOCKED_CH01 |
| A06 | rooms.watchPresence | canWatchPresence | false fijo: BLOCKED_CH01 |
| A06 | rooms.leavePresence | canLeavePresence | false fijo: BLOCKED_CH01 |
| A07 | privateChat.open | canOpen | false fijo: BLOCKED_CH01 |
| A07 | privateChat.watchInbox | canWatchInbox | false fijo: BLOCKED_CH01 |
| A07 | privateChat.watchMessages | canWatchMessages | false fijo: BLOCKED_CH01 |
| A07 | privateChat.send | canSend | false fijo: BLOCKED_CH01 |
| A07 | privateChat.retry | canRetry | false fijo: BLOCKED_CH01 |
| A07 | privateChat.markRead | canMarkRead | false fijo: BLOCKED_CH01 |
| A07 | privateChat.setTyping | canSetTyping | false fijo: BLOCKED_CH01 |
| A07 | privateChat.shareContact | canShareContact | false fijo: BLOCKED_CH01 |
| A08 | requests.list | canList | false fijo: BLOCKED_CH01 |
| A08 | requests.send | canSend | false fijo: BLOCKED_CH01 |
| A08 | requests.accept | canAccept | false fijo: BLOCKED_CH01 |
| A08 | requests.reject | canReject | false fijo: BLOCKED_CH01 |
| A08 | requests.cancel | canCancel | false fijo: UNSUPPORTED |
| A08 | requests.resend | canResend | false fijo: UNSUPPORTED |
| A08 | requests.expire | canExpire | false fijo: UNSUPPORTED |
| A09 | people.listBaulCards | canReadBaulCards | Sesión registrada vigente; binding baul.obtenerTarjetasRecientes |
| A09 | people.getFavorites | canReadFavorites | Sesión registrada vigente; binding favorites.getFavorites |
| A09 | people.addFavorite | canAddFavorite | Sesión registrada vigente; binding favorites.addToFavorites |
| A09 | people.removeFavorite | canRemoveFavorite | Sesión registrada vigente; binding favorites.removeFromFavorites |
| A09 | people.addBaulInterest | canAddBaulInterest | Sesión registrada vigente; binding baul.darLike |
| A09 | people.setBaulInterest | canSetBaulInterest | false fijo: UNOBSERVABLE_READ |
| A09 | people.listMatches | canReadMatches | false fijo: UNOBSERVABLE_READ |
| A09 | people.followPerson | canFollowPerson | false fijo: UNSUPPORTED |
| A09 | people.setPersonInterest | canSetPersonInterest | false fijo: BLOCKED_PRODUCT_DECISION |
| A10 | profile.getOwn | canReadOwn | Sesión registrada vigente; snapshot/intención pura |
| A10 | profile.updateOwn | canUpdateOwn | Sesión registrada vigente; binding auth.updateProfile |
| A10 | profile.setAvatar | canSetAvatar | Sesión registrada vigente; binding auth.updateProfile |
| A10 | profile.getPublic | canReadPublic | false fijo: UNOBSERVABLE_READ |
| A10 | profile.listPhotos | canListPhotos | false fijo: UNSUPPORTED |
| A10 | profile.likePhoto | canLikePhoto | false fijo: UNSUPPORTED |
| A10 | profile.sendComment | canSendComment | false fijo: UNSUPPORTED |
| A10 | profile.listReceivedComments | canListReceivedComments | false fijo: UNSUPPORTED |
| A10 | profile.deleteComment | canDeleteComment | false fijo: UNSUPPORTED |
| A11 | notifications.watch | canWatch | false fijo: BLOCKED_CH01 |
| A11 | notifications.markRead | canMarkRead | false fijo: BLOCKED_CH01 |
| A11 | notifications.markAllLoadedRead | canMarkAllLoadedRead | false fijo: BLOCKED_CH01 |
| A11 | notifications.remove | canRemove | false fijo: BLOCKED_CH01 |
| A12 | preferences.updatePrivacy | canUpdatePrivacy | false fijo: UNSUPPORTED |
| A12 | preferences.enablePush | canEnablePush | false fijo: UNSUPPORTED |
| A12 | preferences.weeklyEmail | canWeeklyEmail | false fijo: UNSUPPORTED |
| A13 | safety.block | canBlock | Sesión registrada vigente; binding blocks.blockUser |
| A13 | safety.unblock | canUnblock | Sesión registrada vigente; binding blocks.unblockUser |
| A13 | safety.report | canReport | Sesión registrada vigente; binding reports.createReport |
| A13 | safety.listOwnReports | canReadOwnReports | Sesión registrada vigente; binding reports.getUserReports |
| A13 | safety.listBlocked | canReadBlocked | false fijo: UNOBSERVABLE_READ |
| A14 | security.getActivityVerification | canReadActivityVerification | Sesión registrada vigente; binding verification.getUserVerificationStatus |
| A14 | security.verifyIdentity | canVerifyIdentity | false fijo: UNSUPPORTED |
| A14 | security.listSessions | canListSessions | false fijo: UNSUPPORTED |
| A14 | security.revokeSession | canRevokeSession | false fijo: UNSUPPORTED |
| A15 | account.reauthenticate | canReauthenticate | false fijo: UNSUPPORTED |
| A15 | account.scheduleDeletion | canScheduleDeletion | false fijo: UNSUPPORTED |
| A15 | account.cancelDeletion | canCancelDeletion | false fijo: UNSUPPORTED |
| A15 | account.getDeletionStatus | canGetDeletionStatus | false fijo: UNSUPPORTED |
| A16 | moderation.listReports | canListReports | false fijo: BLOCKED_PRODUCT_DECISION |
| A16 | moderation.applyDecision | canApplyDecision | false fijo: BLOCKED_PRODUCT_DECISION |
| A16 | moderation.replyTicket | canReplyTicket | false fijo: BLOCKED_PRODUCT_DECISION |
| A16 | moderation.updateRoom | canUpdateRoom | false fijo: BLOCKED_PRODUCT_DECISION |
| A16 | moderation.broadcast | canBroadcast | false fijo: BLOCKED_PRODUCT_DECISION |
| A17 | navigation.intent | canDescribeDestination | Precondición pública; snapshot/intención pura |
| A17 | navigation.getTheme | canReadTheme | Precondición pública; binding theme.getSnapshot |
| A17 | navigation.toggleTheme | canToggleTheme | false fijo: UNSUPPORTED |
| A18 | media.validateImage | canValidateImage | Precondición pública; binding media.validateSupabaseImage |
| A18 | media.uploadAvatar | canUploadAvatar | Sesión registrada vigente; binding media.uploadProfilePhotoToSupabase |
| A18 | media.uploadRoomImage | canUploadRoomImage | false fijo: BLOCKED_CH01 |
| A18 | media.uploadPrivateImage | canUploadPrivateImage | false fijo: BLOCKED_CH01 |
| A18 | media.uploadOpinImage | canUploadOpinImage | false fijo: BLOCKED_CH01 |
| A19 | install.getSnapshot | canReadInstallState | Precondición pública; binding install.getPromptEvent |
| A19 | install.prompt | canPrompt | Precondición pública; binding install.getPromptEvent; evento nativo no consumido, no instalado |

Flags adicionales, siempre false en esta versión:

| Puerto | Flags |
| --- | --- |
| profile | hasPhotoAlbum, hasPhotoLikes, hasPrivateReceivedComments |
| people | canRemoveBaulInterest |
| requests | hasExpiration, hasCompleteSentList |
| privateChat | canCreateConversation, canReactPrivately, canFavoriteConversation |
| preferences | hasPushSupabase, hasGranularPrivacyEnforcement |
| security | hasIdentityVerification, hasSessionInventory |
| safety | hasReportEvidenceUpload, canReportOpin, canCancelRequestsOnBlock |
| media | hasByteProgress, canAbortInFlight, hasPersistentMediaRefs |

No existe override force/certified/featureFlag para activar acciones bloqueadas. Levantar un bloqueo exige entrega del contrato real, cambio delimitado de esta capa por ingeniería y pruebas, además de certificación donde corresponda. Lovable oculta o deshabilita controles usando el flag exacto; no guarda un toggle local como sustituto.
