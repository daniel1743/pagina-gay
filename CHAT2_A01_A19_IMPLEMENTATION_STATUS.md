# Estado de implementación A01–A19

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Esta entrega prepara contratos, mappers y controladores sin presentación. No registra rutas ni monta páginas, providers, listeners o servicios nuevos en la aplicación. La composición del host sigue pendiente y corresponde a ingeniería. Las pruebas usan dobles de los servicios existentes; no certifican persistencia, RLS, backend remoto ni el producto CHAT2 completo.

Implementación común: src/adapters/chat2/ports.js; catálogo ejecutable: src/contracts/chat2/catalog.js; modelos: src/viewmodels/chat2/models.js. Un callback bloqueado está implementado como fallo explícito sin invocar servicios; no como funcionalidad de negocio terminada.

| Adapter | Puerto | Estado | Fuente leída | Alcance y límite |
| --- | --- | --- | --- | --- |
| A01 | advisor | UNSUPPORTED | src/services/chactivoOnboardingAssistantService.js | No hay endpoint de asesor IA pública. La guía local no es IA libre. |
| A02 | auth | PARTIAL | src/contexts/SupabaseAuthProvider.jsx | Login/logout booleanos; registro false ambiguo (email pendiente o fallo). Recovery espera B09. |
| A03 | policy | PARTIAL | src/contexts/SupabaseAuthProvider.jsx | Sólo estado comunitario de sesión; no contenido legal nuevo ni enforcement de cookies. |
| A04 | ahora | PARTIAL | src/services/esenciasService.js | Creación de Esencias existente. La suscripción puede emitir caché vacía después de error; lectura, agregación Ahora y reacciones no habilitadas. |
| A05 | opin | BLOCKED_CH01 | src/services/opinService.js; src/services/supabaseOpinService.js | B02: cutover, corpus, identidad y media. Sólo mappers puros; cero persistencia nueva. |
| A06 | rooms | BLOCKED_CH01 | src/pages/ChatPage.jsx; src/services/supabaseChatService.js; src/services/supabasePresenceService.js | B01/B04: no sustituir guards, antispam, clientId o controladores de ChatPage por llamadas directas. |
| A07 | privateChat | BLOCKED_CH01 | src/contexts/PrivateChatContext.jsx; src/services/supabasePrivateChatService.js | B01/B03: consentimiento servidor no garantizado; no crear conversación ni enviar desde CHAT2. |
| A08 | requests | BLOCKED_CH01 | src/services/supabasePrivateChatService.js | B01/B06: RPC pendientes del remoto; listado enviado/cancelación/expiración no completos. |
| A09 | people | PARTIAL | src/services/supabaseBaulService.js; src/services/supabasePrivateChatService.js | Conservar dominio Baúl y favoritos. No equiparar interés Baúl con interés Persona; follows y matches con error opaco no habilitados. |
| A10 | profile | PARTIAL | src/contexts/SupabaseAuthProvider.jsx; src/services/userService.js | Perfil propio/patch estricto/avatar. Perfil público actual tiene lectura ambigua y conflicto de corpus; álbum/comentarios sin soporte. |
| A11 | notifications | BLOCKED_CH01 | src/services/supabasePrivateChatService.js; src/services/systemNotificationsService.js | B01: schema/realtime pendiente; no crear registry ni otro listener. |
| A12 | preferences | UNSUPPORTED | src/services/supabaseProfileService.js; src/services/pushNotificationService.js | Guardar JSON no garantiza privacidad. Sin interfaz read/write granular fiable ni push Supabase. |
| A13 | safety | READY | src/services/blockService.js; src/services/reportService.js | READY sólo para block/unblock y reportes user/public-message/private-message + listado propio. Otros targets/evidencia/bloqueo en cascada no soportados. |
| A14 | security | PARTIAL | src/services/verificationService.js | Lectura de verificación de actividad; null es error no verificable. Sin selfie ni inventario/revocación de dispositivos. |
| A15 | account | UNSUPPORTED | src/contexts/SupabaseAuthProvider.jsx | No hay servicio de eliminación diferida, cancelación, reauth y jobs. |
| A16 | moderation | BLOCKED_PRODUCT_DECISION | src/pages/AdminPage.jsx; src/services/reportService.js; src/services/ticketService.js | B11: moderator vs admin; orquestación y permisos por acción no entregados. Conservar admin actual. |
| A17 | navigation | PARTIAL | src/App.jsx; src/routing/authGuard.js; src/contexts/ThemeContext.jsx | Intenciones sólo. B04/B12: router/guards y toggle React sin acuse no se implementan aquí. |
| A18 | media | PARTIAL | src/services/supabaseMediaService.js | Validación/avatar real; referencia opaca efímera. Media de salas/privados/OPIN depende de puertos bloqueados. |
| A19 | install | READY | src/components/ui/PWAInstallBanner.jsx; BeforeInstallPromptEvent | Wrapper del evento nativo que entrega el host existente, sin listeners nuevos. accepted no significa instalado. |

Estados de contrato: UNSUPPORTED=3, PARTIAL=8, BLOCKED_CH01=5, READY=2, BLOCKED_PRODUCT_DECISION=1. READY significa que el alcance delimitado del adapter tiene contrato y pruebas locales. No significa que todas las funciones de esa pantalla estén soportadas ni conectadas al host. Las capabilities deciden cada acción por separado.

A13 READY cubre bloqueo/desbloqueo y los tres targets de reporte soportados más listado propio. El listado de bloqueados, evidencia y reportes de OPIN siguen cerrados. A19 READY cubre el wrapper del evento nativo: sin bridge/evento del host, canPrompt=false; accepted no confirma instalación.

Se conservaron B01–B04. La revisión actual de CH01_A5_2_STEP2_PREFLIGHT_RESUME_REPORT.md informa STEP2_PREFLIGHT_BLOCKED y ensayo local; no aporta certificación remota que habilite los puertos Step2. El informe declara 71 CREATED / 6 REPLACED / 16 NOOP: esos números reemplazan sólo la descripción histórica leída, no prueban aplicación.

Referencias completas: [puertos](CHAT2_FRONTEND_PORTS_REFERENCE.md), [capabilities](CHAT2_CAPABILITY_MATRIX.md), [bloqueos](CHAT2_BLOCKED_FUNCTIONS.md), [pantallas](CHAT2_LOVABLE_CALLBACK_CONTRACT.md).
