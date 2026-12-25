import type { Mutation, Page, PageInput } from '@/contracts/models';
import { failure } from '@/contracts/runtime';
import type { ProposalResult } from '@/v2/proposal';

/**
 * PROPUESTA DE PRESENTACIÓN — Soporte humano.
 *
 * Los tipos, nombres y operaciones de este módulo NO son contrato backend:
 * reproducen la forma cerrada en `V2_SUPPORT_TICKETS_IMPLEMENTATION_REQUIREMENTS_R1`
 * para poder construir las tres pantallas sin tocar `src/contracts/**`.
 * Sólo existen seis operaciones de cliente (`getRules`, `listOwnTickets`,
 * `getTicket`, `createTicket`, `addMessage`, `closeTicket`); las tres de
 * administración no cruzan al cliente y quedan fuera de este módulo.
 *
 * Nada de aquí finge datos: la composición de producción es un adapter no
 * disponible que responde `BACKEND_NOT_READY` a las seis operaciones.
 */

export type SupportCategory = 'cuenta' | 'app' | 'otro';

/** Un subtema sólo existe si `category === 'otro'`. `pagos` no está en P0: no hay checkout. */
export type SupportTopic = 'privacidad' | 'moderacion' | 'mi_contenido' | 'otro_mas';

export type SupportUrgency = 'normal' | 'seguridad' | 'cuenta_comprometida';

export type SupportStatus = 'recibido' | 'en_revision' | 'esperando_usuario' | 'resuelto' | 'cerrado';

export type SupportAuthorKind = 'user' | 'support' | 'system';

export type SupportRules = {
  categories: SupportCategory[];
  topics: SupportTopic[];
  urgencies: SupportUrgency[];
  subjectMin: number;
  subjectMax: number;
  bodyMin: number;
  bodyMax: number;
  maxOpenTickets: number;
  createCooldownSeconds: number;
  pageLimitMax: number;
  allowAttachments: false;
  reopenAllowed: false;
  /**
   * El servidor dice si el alta está habilitada. Es la única fuente: el botón de
   * envío nunca se ofrece para terminar en `BACKEND_NOT_READY` tras interactuar.
   */
  canCreate: boolean;
};

export type SupportMessageVM = {
  id: string;
  authorKind: SupportAuthorKind;
  /** Alias/rol («Equipo de soporte») o el nombre del autor; `null` en avisos del sistema. */
  authorLabel: string | null;
  body: string;
  createdAt: string;
};

export type SupportTicketSummaryVM = {
  id: string;
  reference: string;
  subject: string;
  status: SupportStatus;
  category: SupportCategory;
  createdAt: string;
  lastActivityAt: string;
  unreadForUser: boolean;
};

export type SupportTicketVM = SupportTicketSummaryVM & {
  topic: SupportTopic | null;
  urgency: SupportUrgency;
  relatedReportRef: string | null;
  canReply: boolean;
  canClose: boolean;
  messages: SupportMessageVM[];
};

export type SupportReceipt = {
  id: string;
  reference: string;
  status: 'recibido';
  createdAt: string;
};

export type SupportCreateInput = Mutation & {
  subject: string;
  /** Se materializa en servidor como el primer `SUPPORT_MESSAGE` del hilo. */
  description: string;
  category: SupportCategory;
  topic: SupportTopic | null;
  urgency: SupportUrgency;
  relatedReportRef: string | null;
};

export type SupportReplyResult = { message: SupportMessageVM; status: SupportStatus };

export interface SupportPorts {
  getRules(): Promise<ProposalResult<SupportRules>>;
  listOwnTickets(input: PageInput): Promise<ProposalResult<Page<SupportTicketSummaryVM>>>;
  getTicket(input: { ticketId: string }): Promise<ProposalResult<SupportTicketVM>>;
  createTicket(input: SupportCreateInput): Promise<ProposalResult<SupportReceipt>>;
  addMessage(input: Mutation & { ticketId: string; body: string }): Promise<ProposalResult<SupportReplyResult>>;
  closeTicket(input: Mutation & { ticketId: string }): Promise<ProposalResult<{ status: 'cerrado'; closedAt: string }>>;
}

/* ------------------------------------------------------------------ copy */

export type SupportStatusTone = 'info' | 'warning' | 'success' | 'neutral';

/** Los cinco estados cerrados; el color nunca es la única señal — el texto siempre está. */
export const SUPPORT_STATUS: Record<SupportStatus, { label: string; tone: SupportStatusTone }> = {
  recibido: { label: 'Recibido', tone: 'info' },
  en_revision: { label: 'En revisión', tone: 'info' },
  esperando_usuario: { label: 'Esperando tu respuesta', tone: 'warning' },
  resuelto: { label: 'Resuelto', tone: 'success' },
  cerrado: { label: 'Cerrado', tone: 'neutral' },
};

export const SUPPORT_CATEGORY_LABEL: Record<SupportCategory, string> = {
  cuenta: 'Cuenta y acceso',
  app: 'La app',
  otro: 'Otra consulta',
};

export const SUPPORT_TOPIC_LABEL: Record<SupportTopic, string> = {
  privacidad: 'Privacidad y datos',
  moderacion: 'Moderación o una sanción',
  mi_contenido: 'Mi contenido',
  otro_mas: 'Otra cosa',
};

export const SUPPORT_URGENCY_LABEL: Record<SupportUrgency, string> = {
  normal: 'Puedo esperar',
  seguridad: 'Es sobre mi seguridad',
  cuenta_comprometida: 'Mi cuenta puede estar comprometida',
};

/** Copy fijo exigido por producto: la urgencia es un motivo, no un ascenso de cola. */
export const SUPPORT_URGENCY_COPY = 'Marcamos el motivo; el equipo decide la prioridad. No podemos prometer un tiempo de respuesta.';

/** Copy persistente del formulario: nunca se piden credenciales. */
export const SUPPORT_SAFETY_COPY = 'No compartas contraseñas ni códigos. El equipo nunca te los pedirá.';

/** Sin alta habilitada no se ofrece envío: el botón queda deshabilitado con esta explicación. */
export const SUPPORT_CREATE_BLOCKED_COPY =
  'El servicio de soporte todavía no está habilitado, así que esta solicitud no se enviará. Tu texto se queda en esta pantalla.';

/** Sin respuestas habilitadas el hilo no muestra compositor, sólo este aviso. */
export const SUPPORT_REPLY_BLOCKED_COPY =
  'Las respuestas todavía no están habilitadas. Cuando lo estén, podrás contestar aquí.';

/* ---------------------------------------------------------------- triage */

export type SupportDoorId = 'A' | 'B' | 'C' | 'D';

/**
 * Las cuatro puertas del triage. A no crea ticket: manda a denuncia. B/C/D
 * derivan la categoría; sólo D pregunta el subtema.
 */
export const SUPPORT_TRIAGE: readonly {
  id: SupportDoorId;
  title: string;
  description: string;
  category: SupportCategory | null;
}[] = [
  {
    id: 'A',
    title: 'Alguien me acosa o hay contenido que revisar',
    description: 'Se denuncia, no se abre una solicitud.',
    category: null,
  },
  {
    id: 'B',
    title: 'No puedo entrar o mi cuenta puede estar en riesgo',
    description: 'Acceso, contraseña, verificación o cuenta comprometida.',
    category: 'cuenta',
  },
  {
    id: 'C',
    title: 'Algo de la app no funciona',
    description: 'Errores, rendimiento o subida de fotos.',
    category: 'app',
  },
  {
    id: 'D',
    title: 'Otra consulta',
    description: 'Privacidad, moderación o mi contenido.',
    category: 'otro',
  },
];

/* ------------------------------------------------------------ derivación */

export type SupportRelation = { topic: SupportTopic; relatedReportRef: string };

const OPAQUE_ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * `?relacion=denuncia:<id>` desde el recibo de una denuncia. Sólo sobrevive el
 * id opaco: el texto, el motivo y las pruebas de la denuncia nunca viajan por
 * la URL ni se copian al ticket.
 */
export function parseSupportRelation(raw: string | undefined | null): SupportRelation | null {
  if (!raw) return null;
  const [kind, id, ...rest] = raw.split(':');
  if (kind !== 'denuncia' || rest.length > 0 || !id || !OPAQUE_ID.test(id)) return null;
  return { topic: 'moderacion', relatedReportRef: id };
}

/* ------------------------------------------------------------ validación */

export type SupportDraft = {
  subject: string;
  description: string;
  category: SupportCategory;
  topic: SupportTopic | null;
  urgency: SupportUrgency;
};

export type SupportDraftErrors = Partial<Record<'subject' | 'description' | 'topic', string>>;

/**
 * Validación derivada de `support.getRules`. Nada de longitudes inventadas en
 * cliente: si las reglas no están, no hay formulario que validar.
 */
export function supportDraftErrors(rules: SupportRules, draft: SupportDraft): SupportDraftErrors {
  const errors: SupportDraftErrors = {};
  const subject = draft.subject.trim();
  const description = draft.description.trim();

  if (subject.length < rules.subjectMin) {
    errors.subject = rules.subjectMin <= 1 ? 'Escribe un asunto.' : `Escribe un asunto de al menos ${rules.subjectMin} caracteres.`;
  } else if (subject.length > rules.subjectMax) {
    errors.subject = `El asunto no puede pasar de ${rules.subjectMax} caracteres.`;
  }

  if (description.length < rules.bodyMin) {
    errors.description = `Cuéntanos un poco más: al menos ${rules.bodyMin} caracteres.`;
  } else if (description.length > rules.bodyMax) {
    errors.description = `La descripción no puede pasar de ${rules.bodyMax} caracteres.`;
  }

  if (draft.category === 'otro') {
    if (!draft.topic) errors.topic = 'Elige un tema para esta consulta.';
    else if (!rules.topics.includes(draft.topic)) errors.topic = 'Elige un tema de la lista.';
  } else if (draft.topic) {
    // `topic` está prohibido fuera de la categoría `otro`; el cliente no lo envía.
    errors.topic = 'Este tema sólo aplica a «Otra consulta».';
  }

  return errors;
}

export function isSupportDraftValid(rules: SupportRules, draft: SupportDraft): boolean {
  return Object.keys(supportDraftErrors(rules, draft)).length === 0;
}

/* ------------------------------------------------------- composición */

const unavailable = <T,>(): Promise<ProposalResult<T>> => Promise.resolve(failure('BACKEND_NOT_READY'));

/**
 * Composición de producción: las seis operaciones de cliente responden
 * `BACKEND_NOT_READY`. La UI existe, se puede navegar y no finge ni un ticket.
 */
export function createUnavailableSupportPorts(): SupportPorts {
  return {
    getRules: () => unavailable(),
    listOwnTickets: () => unavailable(),
    getTicket: () => unavailable(),
    createTicket: () => unavailable(),
    addMessage: () => unavailable(),
    closeTicket: () => unavailable(),
  };
}

export const supportPorts: SupportPorts = createUnavailableSupportPorts();
