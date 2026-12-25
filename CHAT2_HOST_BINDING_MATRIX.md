# Matriz A01–A19 de bindings reales

CHATACTIVO 2 · REAL_HOST_BINDING_KIT · contrato público preservado 1.0.0 · evidencia 2026-10-20T01:55:12.310Z.

Kit aislado, sin montar en App.jsx, rutas, providers o componentes. Su entrada carga referencias de módulos existentes y compone el contrato; la presentación recibe sólo host.ports y recursos normalizados. No se construyó UI ni se certificó el backend remoto.

Estado del kit por adapter: READY=1, PARTIAL=9, BLOCKED=9. Son estados del binding y su alcance actual; el catálogo 1.0.0 anterior permanece intacto. A19 pasa a PARTIAL sólo en esta matriz de host porque el componente PWA actual aún no expone un getter reutilizable; no se cambia su contrato certificado.

| Adapter | Puerto | Binding host | Fuente existente leída | Alcance y razón |
| --- | --- | --- | --- | --- |
| A01 | advisor | BLOCKED | src/services/chactivoOnboardingAssistantService.js | Sin endpoint de IA pública; no enlazar guía local como IA libre. |
| A02 | auth | PARTIAL | src/contexts/SupabaseAuthProvider.jsx | Snapshot y login/register/logout desde acciones vivas de useAuth; booleano exacto. false del registro conserva REGISTRATION_UNCONFIRMED. Recovery bloqueado. |
| A03 | policy | PARTIAL | src/contexts/SupabaseAuthProvider.jsx | Aceptación/versión desde el mismo snapshot de auth; sin textos legales o enforcement de cookies inventados. |
| A04 | ahora | PARTIAL | src/services/esenciasService.js | createEsencia existente, con autor de sesión. Lectura de caché y agregación no habilitadas. |
| A05 | opin | BLOCKED | src/services/opinService.js; src/services/supabaseOpinService.js | B02; no enlace OPIN hasta resolver corpus, identidad y cutover. No persistencia legacy nueva. |
| A06 | rooms | BLOCKED | src/pages/ChatPage.jsx; src/services/supabaseChatService.js; src/services/supabasePresenceService.js | B01/B04; faltan controlador entregado y reglas aprobadas. No llamar al servicio saltándose ChatPage. |
| A07 | privateChat | BLOCKED | src/contexts/PrivateChatContext.jsx; src/services/supabasePrivateChatService.js | B01/B03; no crear hilo/enviar ni interpretar membresía como consentimiento. |
| A08 | requests | BLOCKED | src/services/supabasePrivateChatService.js | B01/B06; no inferir solicitud a partir de notificaciones ni implementar cancelación/expiración local. |
| A09 | people | PARTIAL | src/services/supabaseBaulService.js; src/services/supabasePrivateChatService.js | Lectura Baúl, agregar interés Baúl confirmado y favoritos de perfil. Persona genérica, retirar interés, matches opacos y follow siguen bloqueados. |
| A10 | profile | PARTIAL | src/contexts/SupabaseAuthProvider.jsx; src/services/userService.js | Lectura del perfil propio y updateProfile estricto; setAvatar usa referencia opaca de upload propio. Público/álbum/comentarios no habilitados. |
| A11 | notifications | BLOCKED | src/services/supabasePrivateChatService.js; src/services/systemNotificationsService.js | B01; no se llama al registry ni se crea un canal alternativo. |
| A12 | preferences | BLOCKED | src/services/supabaseProfileService.js; src/services/pushNotificationService.js | Sin garantía de privacidad granular/transporte; no convertir JSON en enforcement. |
| A13 | safety | READY | src/services/blockService.js; src/services/reportService.js | READY para bloquear/desbloquear y reportes tipados user/public-message/private-message + listado propio. No evidencia, otros targets ni cascada sobre solicitudes. |
| A14 | security | PARTIAL | src/services/verificationService.js | Lectura de actividad/conexiones; null se propaga como UNOBSERVABLE_READ, no como persona no verificada. Sin selfie/sesiones. |
| A15 | account | BLOCKED | src/contexts/SupabaseAuthProvider.jsx | Sin API de ciclo de cuenta; no reauth ni eliminación por logout. |
| A16 | moderation | BLOCKED | src/pages/AdminPage.jsx; src/services/reportService.js; src/services/ticketService.js | B11/producto; conservar admin existente sin habilitar moderator desde props. |
| A17 | navigation | PARTIAL | src/App.jsx; src/routing/authGuard.js; src/contexts/ThemeContext.jsx | Intenciones puras y lectura de ThemeContext mediante getter. No rutas/guards ni toggle/persistencia dark nuevos. |
| A18 | media | PARTIAL | src/services/supabaseMediaService.js | validateSupabaseImage y uploadProfilePhotoToSupabase existentes. Subir avatar y guardar perfil son dos confirmaciones; uploads de OPIN/chat bloqueados. |
| A19 | install | PARTIAL | src/components/ui/PWAInstallBanner.jsx; BeforeInstallPromptEvent | Puente del evento nativo listo, pero PWAInstallBanner no exporta su estado privado. Sin getter real del host, flags false; requiere forwarding posterior del propietario sin segundo listener. |

Cuenta por callback: 25 no bloqueados en el contrato; **23 bindings listos bajo las precondiciones reales** (configuración, contexto vivo y métodos presentes), **2 parciales PWA** que necesitan forwarding del evento/estado, **76 bloqueados**. Ninguno es certificación remota. Un módulo ausente reduce flags y devuelve MISSING_DEPENDENCY, nunca [] exitoso.

## Origen exacto detrás de cada callback no bloqueado

| Callback | Estado binding | Dependencia exacta | Entrada | Confirmación heredada |
| --- | --- | --- | --- | --- |
| auth.getSnapshot | READY condicional | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | ninguno | Proyección de getSession |
| auth.login | READY condicional | useAuth del SupabaseAuthProvider existente → login | {email,password} | ===true; no inferir user de snapshot anterior |
| auth.register | READY condicional | useAuth del SupabaseAuthProvider existente → register | {username,email,password,age,profileRole,comuna,communityPolicyAccepted,communityPolicyVersion} | ===true; false→REGISTRATION_UNCONFIRMED, sin retry automático |
| auth.logout | READY condicional | useAuth del SupabaseAuthProvider existente → logout | ninguno | ===true |
| policy.getSnapshot | READY condicional | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | ninguno | accepted/version desde sesión; no aceptación inventada |
| ahora.createEsencia | READY condicional | src/services/esenciasService.js → createEsencia | {body} | Objeto con id/autor/texto confirmado |
| people.listBaulCards | READY condicional | src/services/supabaseBaulService.js → obtenerTarjetasRecientes | {limit?} | Array; throws preservado; presencia desconocida |
| people.getFavorites | READY condicional | src/services/supabasePrivateChatService.js → getFavorites | ninguno | Array; binding directo sin catch vacío |
| people.addFavorite | READY condicional | src/services/supabasePrivateChatService.js → addToFavorites | {personId} | success===true |
| people.removeFavorite | READY condicional | src/services/supabasePrivateChatService.js → removeFromFavorites | {personId} | success===true |
| people.addBaulInterest | READY condicional | src/services/supabaseBaulService.js → darLike | {personId} | success===true y liked===true; no match local |
| profile.getOwn | READY condicional | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | ninguno | Proyección del usuario hidratado |
| profile.updateOwn | READY condicional | useAuth del SupabaseAuthProvider existente → updateProfile | {username?,displayName?,bio?,age?,profileRole?,comuna?} | ===true; campos desconocidos rechazados |
| profile.setAvatar | READY condicional | useAuth del SupabaseAuthProvider existente → updateProfile | {mediaRef} | ===true; referencia de avatar propia de esta sesión |
| safety.block | READY condicional | src/services/blockService.js → blockUser | {personId,reason?} | ===true |
| safety.unblock | READY condicional | src/services/blockService.js → unblockUser | {personId} | ===true |
| safety.report | READY condicional | src/services/reportService.js → createReport | {targetType,targetId,personId?,reason,details?} | UUID/id real no vacío; tres tipos soportados |
| safety.listOwnReports | READY condicional | src/services/reportService.js → getUserReports | ninguno | Array; error propagado |
| security.getActivityVerification | READY condicional | src/services/verificationService.js → getUserVerificationStatus | ninguno | Objeto; null→UNOBSERVABLE_READ |
| navigation.intent | READY condicional | Mapper de intención de navegación del contrato 1.0.0; sin router | {destination,entityId?} | Objeto de intención allowlist; no href/guard/redirect |
| navigation.getTheme | READY condicional | useTheme / ThemeContext vigente → readTheme().theme | ninguno | light/dark del ThemeContext del host |
| media.validateImage | READY condicional | src/services/supabaseMediaService.js → validateSupabaseImage | {file} | valid===true; JPG/PNG/WebP, 1..10MiB |
| media.uploadAvatar | READY condicional | src/services/supabaseMediaService.js → uploadProfilePhotoToSupabase | {file} | Metadata real, HTTPS, <=80KiB; no guardar perfil todavía |
| install.getSnapshot | PARTIAL | Estado privado del PWAInstallBanner existente → readPwa().deferredPrompt/isInstalled | ninguno | Evento nativo del host + isInstalled |
| install.prompt | PARTIAL | Estado privado del PWAInstallBanner existente → readPwa().deferredPrompt/isInstalled | ninguno | userChoice accepted/dismissed; instalado sólo señal host |

Los métodos de provider se buscan en el valor actual de useAuth, no en un closure de un render anterior. El getter de auth es la única fuente de actor, perfil propio y política. El host valida la procedencia _authProvider='supabase' de usuarios mapeados por el servicio existente; no fabrica UUID ni elige un backend alternativo.

## Evidencia actual CH-01

CH01_A5_2_D1_D2_APPROVED_RECERTIFICATION_REPORT.md declara D1/D2 aprobados, 18/18 verificaciones y recertificación local, pero también Step2 remoto=0 y gates owner B3/B4 pendientes. Se conserva B01. El ensayo no resuelve B02 (OPIN), B03 (consentimiento servidor) ni B04 (política de acceso). CHAT2 no ejecutó sus scripts ni alteró sus artefactos.
