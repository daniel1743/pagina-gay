/** Índice de pantallas del harness: rutas REALES del router + estado visual. */
export type ReviewScreen = { id: string; label: string; path: string; params?: Record<string, string> };
export type ReviewSection = { title: string; screens: ReviewScreen[] };
const s = (id: string, label: string, path: string, params?: Record<string, string>): ReviewScreen => ({ id, label, path, params });

export const REVIEW_SECTIONS: ReviewSection[] = [
  { title: 'Público', screens: [
    s('landing', 'Landing', '/'), s('landing-answer', 'Asistente · respuestas demo', '/', { assistant: 'answer' }),
    s('landing-typing', 'Asistente · escribiendo', '/', { assistant: 'slow' }), s('landing-error', 'Asistente · error', '/', { assistant: 'error' }),
    s('landing-unavailable', 'Asistente · no disponible', '/', { assistant: 'unavailable' }),
    s('entrar', 'Entrar', '/entrar'), s('crear', 'Crear cuenta', '/crear-cuenta'), s('recuperar', 'Recuperar', '/recuperar'), s('restablecer', 'Restablecer', '/restablecer'),
  ] },
  { title: 'Incorporación', screens: [
    s('onb-age', 'Edad y normas', '/incorporacion', { stage: 'age_policy' }), s('onb-photo', 'Foto obligatoria', '/incorporacion', { stage: 'photo' }),
    s('onb-photo-reason', 'Aviso foto obligatoria', '/incorporacion', { stage: 'photo', motivo: 'foto' }),
    s('onb-upload', 'Subir foto', '/incorporacion/foto', { stage: 'photo' }), s('onb-processing', 'Procesando foto', '/incorporacion', { stage: 'processing' }),
    s('onb-upload-processing', 'Foto · procesando', '/incorporacion/foto', { stage: 'processing' }),
    s('onb-upload-ready', 'Foto · lista', '/incorporacion/foto', { stage: 'photo', photoOp: 'ready' }),
    s('onb-change', 'Cambiar foto · elegir', '/incorporacion/foto', { stage: 'complete' }),
    s('onb-change-ready', 'Cambiar foto · lista', '/incorporacion/foto', { stage: 'complete', photoOp: 'ready' }),
    s('onb-error', 'Error de foto', '/incorporacion/foto', { stage: 'photo', res: 'error' }),
  ] },
  { title: 'Producto', screens: [s('ahora', 'Ahora', '/ahora')] },
  // These entries intentionally carry the explicit audit flag: the owner can
  // inspect hidden surfaces from the review sidebar without changing any
  // production navigation or feature gate.
  { title: 'OPIN', screens: [s('opin', 'Feed', '/opin', { audit: 'full' }), s('opin-detail', 'Detalle y comentarios', '/opin/o0', { audit: 'full' }), s('opin-new', 'Crear', '/opin/new', { audit: 'full' }), s('opin-hist', 'Detalle histórico', '/opin/o5', { audit: 'full' })] },
  { title: 'Esencias', screens: [s('es', 'Feed', '/esencias', { audit: 'full' }), s('es-detail', 'Detalle y respuestas', '/esencias/e0', { audit: 'full' }), s('es-topic', 'Tema', '/esencias/e1', { audit: 'full' }), s('es-repost', 'Reposteada', '/esencias/e2', { audit: 'full' })] },
  { title: 'Chat', screens: [
    s('chat', 'Inicio de chat', '/chat'), s('salas', 'Salas', '/chat/salas'), s('sala', 'Sala', '/chat/salas/r0'),
    s('sala-notices', 'Sala · avisos del sistema', '/chat/salas/r0', { chat: 'notices' }),
    s('sala-long', 'Sala · hilo largo', '/chat/salas/r0', { chat: 'long' }),
    s('privados', 'Privados', '/chat/privados'), s('privado', 'Conversación', '/chat/privados/t0'), s('solicitudes', 'Solicitudes', '/chat/solicitudes'),
  ] },
  { title: 'Personas', screens: [s('personas', 'Personas', '/personas'), s('miembro', 'Perfil miembro (desenfocado)', '/u/p1'),
    s('miembro-pending', 'Perfil · reveal pendiente', '/u/p1', { photo: 'reveal_pending' }), s('miembro-granted', 'Perfil · reveal concedido', '/u/p1', { photo: 'reveal_granted' }),
    s('miembro-propia', 'Foto propia · se abre sin grant', '/u/me', { photo: 'reveal_own' }),
    s('miembro-sin-bytes', 'Perfil · bytes sin certificar (fail-closed)', '/u/p1', { deny: 'photo.readBlurred,photo.readOriginal' }),
    s('miembro-premium', 'Álbum · visor Premium', '/u/p1', { plan: 'premium' })] },
  { title: 'Perfil y álbum', screens: [s('perfil', 'Mi perfil', '/perfil'), s('perfil-premium', 'Mi perfil · Premium (Pase)', '/perfil', { plan: 'premium' }), s('perfil-pass', 'Pase activo', '/perfil', { plan: 'premium', album: 'pass' })] },
  { title: 'Notificaciones', screens: [s('notif', 'Centro', '/notificaciones'), s('notif-unread', 'No leídas + badge', '/notificaciones', { notif: 'unread' }),
    s('notif-empty', 'Vacío', '/notificaciones', { res: 'empty' })] },
  { title: 'Ajustes', screens: [s('aj-priv', 'Privacidad', '/ajustes/privacidad'), s('aj-notif', 'Notificaciones', '/ajustes/notificaciones'), s('aj-block', 'Bloqueos', '/ajustes/bloqueos'), s('aj-apar', 'Apariencia', '/ajustes/apariencia'), s('aj-seg', 'Seguridad', '/ajustes/seguridad'), s('aj-cuenta', 'Cuenta', '/ajustes/cuenta'),
    s('aj-priv-solo-lectura', 'Privacidad · sólo lectura', '/ajustes/privacidad', { deny: 'preferences.updatePrivacy' }),
    s('aj-priv-sin-servicio', 'Privacidad · servicio sin certificar', '/ajustes/privacidad', { deny: 'preferences.get' })] },
  { title: 'Legal y cuenta', screens: [
    s('legal-terminos', 'Términos', '/legal/terminos'), s('legal-privacidad', 'Privacidad (documento)', '/legal/privacidad'),
    s('legal-normas', 'Normas (documento)', '/legal/normas'), s('legal-seguridad', 'Centro de seguridad', '/legal/seguridad'),
    // `/normas-comunidad` ya no tiene pantalla: hace 301 a `/legal/normas`.
  ] },
  // Soporte: las tres rutas existen y sirven la MISMA superficie honesta (el canal
  // no está habilitado). Antes había ocho entradas alimentadas por los fixtures
  // `soporteRules`/`soporteList`/`soporteTicket`/`soporteEstado`, pero ninguna ruta
  // monta los componentes de `Support*.tsx`: el revisor veía estados que no pueden
  // existir. Sólo se indexa lo que de verdad se puede fotografiar.
  { title: 'Soporte', screens: [
    s('soporte', 'Ayuda y soporte · canal no habilitado', '/soporte'),
    s('soporte-nuevo', 'Nueva solicitud · no habilitada', '/soporte/nuevo'),
    s('soporte-ticket', 'Solicitud · no habilitada', '/soporte/t1'),
  ] },
];
