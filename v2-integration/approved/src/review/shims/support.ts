/** MODO REVISIÓN — Soporte visual en memoria. Nunca se carga en la app productiva. */
// @ts-expect-error -- URL con query servida por Vite.
export * from '/src/proposals/support.ts?real';

type Mode = 'ok' | 'loading' | 'empty' | 'error' | 'unavailable' | 'notfound';

const q = new URLSearchParams(window.location.search);
const pick = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
  const v = q.get(key) as T | null;
  return v && allowed.includes(v) ? v : fallback;
};
const rulesMode = pick<Mode>('soporteRules', ['ok', 'loading', 'error', 'unavailable'], 'ok');
const listMode = pick<Mode>('soporteList', ['ok', 'loading', 'empty', 'error', 'unavailable'], 'ok');
const ticketMode = pick<Mode>('soporteTicket', ['ok', 'loading', 'notfound', 'error', 'unavailable'], 'ok');
const estado = pick('soporteEstado', ['recibido', 'en_revision', 'esperando_usuario', 'resuelto', 'cerrado'] as const, 'recibido');

const fail = (code: string, message: string) => Promise.resolve({ ok: false as const, code, message, retryable: code === 'SERVICE_ERROR' });
const unavailable = () => fail('BACKEND_NOT_READY', 'Función pendiente de habilitación.');
const at = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000).toISOString();

/** Las categorías y temas P0; `pagos` queda fuera porque no existe checkout. */
const rules = {
  categories: ['cuenta', 'app', 'otro'],
  topics: ['privacidad', 'moderacion', 'mi_contenido', 'otro_mas'],
  urgencies: ['normal', 'seguridad', 'cuenta_comprometida'],
  subjectMin: 1,
  subjectMax: 160,
  bodyMin: 10,
  bodyMax: 1200,
  maxOpenTickets: 3,
  createCooldownSeconds: 60,
  pageLimitMax: 10,
  allowAttachments: false,
  reopenAllowed: false,
  // Sin backend de alta: el formulario se ve, el envío nace deshabilitado.
  canCreate: false,
};

const tickets = [
  { id: 't1', reference: 'A7K2', subject: 'No puedo entrar a mi cuenta', status: 'recibido', category: 'cuenta', createdAt: at(300), lastActivityAt: at(120), unreadForUser: true },
  { id: 't2', reference: 'A7J9', subject: 'Problema con una foto', status: 'esperando_usuario', category: 'app', createdAt: at(1500), lastActivityAt: at(1440), unreadForUser: false },
];

function ticket() {
  const system =
    estado === 'esperando_usuario' ? [{ id: 'm3', authorKind: 'system', authorLabel: null, body: 'El equipo necesita más información.', createdAt: at(45) }]
      : estado === 'resuelto' ? [{ id: 'm3', authorKind: 'system', authorLabel: null, body: 'La solicitud se marcó como resuelta.', createdAt: at(30) }]
        : estado === 'cerrado' ? [{ id: 'm3', authorKind: 'system', authorLabel: null, body: 'La solicitud está cerrada.', createdAt: at(20) }]
          : [];
  return {
    ...tickets[0]!,
    status: estado,
    topic: null,
    urgency: 'cuenta_comprometida',
    relatedReportRef: null,
    // Sin backend no hay mutaciones habilitadas: ni respuesta ni cierre.
    canReply: false,
    canClose: false,
    unreadForUser: estado === 'esperando_usuario',
    messages: [
      { id: 'm1', authorKind: 'user', authorLabel: 'Daniel', body: 'Desde ayer no me deja entrar con mi contraseña habitual.', createdAt: at(120) },
      { id: 'm2', authorKind: 'support', authorLabel: 'Equipo de soporte', body: 'Hola, revisamos tu caso. ¿El error aparece antes o después de escribir la contraseña?', createdAt: at(60) },
      ...system,
    ],
  };
}

const gate = <T,>(mode: Mode, value: T): Promise<{ ok: true; data: T } | { ok: false; code: string; message: string; retryable: boolean }> => {
  if (mode === 'loading') return new Promise(() => {});
  if (mode === 'error') return fail('SERVICE_ERROR', 'No se pudo completar la operación.');
  if (mode === 'unavailable') return unavailable();
  return Promise.resolve({ ok: true as const, data: mode === 'empty' ? ({ items: [], nextCursor: null } as unknown as T) : value });
};

export const supportPorts = {
  getRules: () => gate(rulesMode, rules),
  listOwnTickets: () => gate(listMode, { items: tickets, nextCursor: null }),
  getTicket: () => (ticketMode === 'notfound'
    ? fail('NOT_FOUND', 'No existe o no tienes acceso.')
    : gate(ticketMode, ticket())),
  // Las tres mutaciones siguen cerradas en MODO REVISIÓN: la evidencia visual
  // muestra la pantalla real de fallo, nunca una confirmación inventada.
  createTicket: () => unavailable(),
  addMessage: () => fail('BACKEND_NOT_READY', 'Enviar respuestas todavía no está habilitado.'),
  closeTicket: () => unavailable(),
};
