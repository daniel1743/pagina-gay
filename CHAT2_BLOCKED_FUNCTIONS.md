# Funciones bloqueadas y responsable

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Esta entrega prepara contratos, mappers y controladores sin presentación. No registra rutas ni monta páginas, providers, listeners o servicios nuevos en la aplicación. La composición del host sigue pendiente y corresponde a ingeniería. Las pruebas usan dobles de los servicios existentes; no certifican persistencia, RLS, backend remoto ni el producto CHAT2 completo.

B01 CH-01: certificación remota Step2 pendiente según el informe actual. B02 CH-01: corpus/identidad/cutover OPIN. B03 CH-01/ingeniería: consentimiento de privado en servidor. B04 producto/ingeniería: rutas públicas/invitados/catálogo. Ninguno se resuelve aquí con JSX, SDK nuevo o selector alternativo.

Adicionales de ingeniería: B05 registro con metadatos/campo de rol de perfil, B06 ciclo/listas de solicitudes, B07 social/álbum/follow/save, B08 privacidad/baja, B09 recovery callback, B10 reporte/evidencia/media, B11 permisos admin/significado de verificación, B12 tema/persistencia. Leer el informe consolidado de auditoría para la evidencia histórica completa; estos IDs no son migraciones.

## Bloqueos descubiertos al contrastar servicios actuales

- Esencias.subscribeToActiveEsencias mantiene latestEsencias=[] y un prune que emite ese caché. Tras onError puede emitir [] sin consulta exitosa. El adapter no puede distinguir esa emisión de recuperación real sin cambiar el servicio protegido: watchEsencias=false con UNOBSERVABLE_READ; createEsencia conserva su contrato confirmado.
- supabaseBaulService.setLike convierte result ausente en liked=false con success=true. addBaulInterest exige liked=true y sólo confirma el agregado. setBaulInterest/remoción cerrados hasta resultado explícito fiable. obtenerMisMatches y la lectura pública de perfil también ocultan fallos o mezclan corpus, por lo que no se convierten en vacío exitoso.
- SupabaseAuthProvider.register=false puede significar email pendiente o fallo. Resultado REGISTRATION_UNCONFIRMED, sin creación/sesión/email enviados inferidos ni retry automático. No se edita el provider.
- El toggle de ThemeContext devuelve void; no se anuncia persistencia confirmada. El bridge PWA necesita el evento que hoy conserva el componente existente; no se añade un segundo listener para acceder a él.

| Callback bloqueado | Código | Motivo / entrega necesaria |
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

UNOBSERVABLE_READ describe un límite del servicio de origen y no certifica que el dato no exista. La UI muestra indisponibilidad/error claro, no una colección vacía. MISSING_DEPENDENCY describe un puerto disponible aún sin binding del host y no se soluciona dejando entrar SDK desde la vista.

Para desbloquear: propietario correspondiente entrega contrato verificable, errores observables y permisos; ingeniería actualiza este catálogo/adapter en diff separado, prueba su forma y aceptación sobre entorno autorizado. No hay switch de certificación en esta entrega. El admin/PWA/chat actuales y la maquinaria CH-01 conservan sus archivos intactos.
