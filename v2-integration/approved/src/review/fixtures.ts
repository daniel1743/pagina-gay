/**
 * MODO REVISIÓN — fixtures VISUALES. Nunca importados por la app productiva:
 * sólo se cargan desde src/review/index.html (servido por un plugin dev-only).
 * No hay red, SDK, almacenamiento ni sesión real: todo vive en memoria.
 */
import type * as M from '@/contracts/models';
import type { Operation, Ports } from '@/contracts/ports';
import { demoAvatar, demoOpinImage, demoProfilePhoto, demoRoomImage } from './demo-data';

export type ReviewState = {
  plan: 'free' | 'premium';
  resource: 'normal' | 'loading' | 'empty' | 'error' | 'unavailable';
  /** `reveal_own` es la forma que emite el dominio para la foto de quien mira: sin grant y abrible. */
  photo: 'blurred' | 'reveal_pending' | 'reveal_granted' | 'reveal_own';
  notif: 'unknown' | 'denied' | 'granted' | 'unread';
  stage: M.OnboardingState['stage'];
  /** Estado de la operación de foto, para revisar `ready` sin subir un archivo real. */
  photoOp: 'processing' | 'ready';
  /** `long` serves a full page for scroll; `notices` serves the system-notice cases. */
  chat: 'normal' | 'long' | 'notices';
  /** `full` is an audit-only density pack; it never changes production reads. */
  density: 'normal' | 'full';
};

export type ReviewDemoPerson = M.PersonVM & { demoAvatar: string; age: number };

/**
 * Synthetic identity used only by the local review import map. It is not an
 * AuthSession contract, is never persisted, and cannot reach a remote service
 * or a public runtime. The fixture ports below expose its completed presentation
 * state to the real route tree.
 */
export const SYNTHETIC_REVIEW_IDENTITY = {
  id: 'synthetic-local-only',
  displayName: 'Daniel QA',
  authenticated: true,
  onboardingComplete: true,
  photoReady: true,
} as const;

export type ReviewRoomMessage = {
  id: string;
  author: ReviewDemoPerson;
  createdAt: string;
  content: string | null;
  reply: { authorName: string; preview: string } | null;
  chips: string[];
  reactions: Array<{ emoji: string; count: number }>;
  demoImage?: string;
  stickerId?: string;
  moderation?: string;
  isOwn?: boolean;
};

export type ReviewRoomDemo = {
  room: M.RoomVM;
  messages: ReviewRoomMessage[];
  participants: Array<{ person: ReviewDemoPerson; status: string; chip: string }>;
};

export type ReviewNowDemo = {
  continueItems: Array<{
    id: string;
    kind: 'request' | 'conversation';
    person: ReviewDemoPerson;
    message: string;
    time: string;
    unreadCount?: number;
    conversationId?: string;
  }>;
  available: Array<{ person: ReviewDemoPerson; availabilityText: string }>;
  essences: Array<{ id: string; author: ReviewDemoPerson; createdAt: string; content: string; likeCount: number; isOwn?: boolean }>;
  opin: Array<M.OpinPostVM & {
    demoImage: string;
    demoCategory: string;
    demoTitle: string;
    demoAge: number;
    demoAvatar: string;
    demoNeighborhood: string;
    demoRelativeTime: string;
    demoPresence: 'online' | 'offline';
    demoTags: string[];
    demoFilter: 'Conversar' | 'Amistad' | 'Planes' | 'Esta noche' | 'Deporte' | 'Cultura';
    demoStatus: 'active' | 'paused';
    demoIsOwn: boolean;
  }>;
  rooms: Array<M.RoomVM & { preview: string; time: string; unreadCount: number }>;
  notifications: Array<{ id: string; person: ReviewDemoPerson; text: string; time: string; unread: boolean }>;
  roomDemo: ReviewRoomDemo;
  /** Datos visuales del perfil que el contrato 2.0 aún no expone (edad, disponibilidad, intereses, galería, comentarios, relaciones). */
  profile: {
    own: ReviewDemoPerson;
    age: number;
    availability: string;
    interests: string[];
    gallery: Array<{ id: string; src: string; label: string; principal: boolean }>;
    comments: Array<{ id: string; author: ReviewDemoPerson; text: string; time: string }>;
    relations: Array<{ id: string; person: ReviewDemoPerson; relation: string }>;
    opinions: ReviewNowDemo['opin'];
  };
};

// REVIEW_FIXTURE_DATA: this dataset is returned only by the review harness and
// is never wired to production ports, storage, analytics or mutation paths.

export function readReviewState(search: string): ReviewState {
  const q = new URLSearchParams(search);
  const pick = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
    const v = q.get(key) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  };
  return {
    plan: pick('plan', ['free', 'premium'] as const, 'free'),
    resource: pick('res', ['normal', 'loading', 'empty', 'error', 'unavailable'] as const, 'normal'),
    photo: pick('photo', ['blurred', 'reveal_pending', 'reveal_granted', 'reveal_own'] as const, 'blurred'),
    notif: pick('notif', ['unknown', 'denied', 'granted', 'unread'] as const, 'unknown'),
    stage: pick('stage', ['complete', 'age_policy', 'photo', 'processing', 'auth_confirmation', 'blocked'] as const, 'complete'),
    photoOp: pick('photoOp', ['processing', 'ready'] as const, 'processing'),
    chat: pick('chat', ['normal', 'long', 'notices'] as const, 'normal'),
    density: pick('audit', ['normal', 'full'] as const, 'normal'),
  };
}

const err = (code: M.ErrorCode, retryable = false): M.Failure => ({ ok: false, code, message: code === 'SERVICE_ERROR' ? 'No se pudo completar la operación.' : 'Función pendiente de habilitación.', retryable });
const ago = (min: number) => new Date(Date.UTC(2026, 9, 22, 14, 0) - min * 60_000).toISOString();

export function makeFixtures(s: ReviewState) {
  const revealState = s.photo === 'reveal_pending' ? 'pending' : s.photo === 'reveal_granted' ? 'granted' : 'none';
  // `D-PHOTO-SELF-01`: la foto propia llega como `revealState: 'none'` +
  // `canOpenOriginal: true`. No se fabrica un grant para poder verla.
  const photo = (id: string, alt: string): M.PhotoPresentation => ({
    kind: 'blurred', alt, photoVersion: `v-${id}`, presentationHandle: `h-${id}`,
    canRequestReveal: revealState === 'none' && s.photo !== 'reveal_own',
    revealState,
    canOpenOriginal: revealState === 'granted' || s.photo === 'reveal_own',
  });
  const names = ['Matías', 'Camila', 'Diego', 'Valentina', 'Joaquín', 'Sofía', 'Andrés', 'Renata', 'Lucas', 'Felipe', 'Tomás', 'Nico'];
  const cities = ['Santiago', 'Valparaíso', 'Concepción', 'Santiago', 'La Serena', 'Viña del Mar', 'Providencia', 'Ñuñoa', 'Santiago Centro', 'Providencia', 'Santiago Centro', 'Viña del Mar'];
  const person = (i: number): M.PersonVM => ({
    id: `p${i}`, displayName: names[i % names.length]!, bio: 'Me gusta el cine, el café y conversar sin apuro.', city: cities[i % cities.length]!,
    photo: photo(`p${i}`, `Foto de ${names[i % names.length]!}`), presence: i % 3 === 0 ? 'online' : 'offline',
    canOpenProfile: true, canRequestPrivateChat: true, canStartPrivateChat: i === 0, canBlock: true, canReport: true,
  });
  const people = Array.from({ length: s.density === 'full' ? 12 : 6 }, (_, i) => person(i));
  const author = (i: number): M.AuthorVM => ({
    authorDisplayName: names[i]!, authorAvatarPresentation: photo(`p${i}`, names[i]!), authorProfileId: `p${i}`,
    attribution: 'canonical', canOpenAuthorProfile: true, canRequestPrivateChat: true, canStartPrivateChat: false,
  });
  const onboarding: M.OnboardingState = {
    stage: s.stage,
    requirements: [
      { key: 'age', satisfied: s.stage !== 'age_policy', requiredVersion: 'age-2026-1' },
      { key: 'policy', satisfied: s.stage !== 'age_policy', requiredVersion: 'policy-2026-1' },
      { key: 'photo', satisfied: s.stage === 'complete', requiredVersion: null },
    ],
    photoOperationId: s.stage === 'processing' || s.photoOp === 'ready' ? 'op-1' : null, photoVersion: s.stage === 'complete' ? 'v-own' : null,
    canRetry: true, canComplete: s.stage === 'complete', error: null,
  };
  const session: M.AuthSession = { status: s.stage === 'complete' ? 'eligible' : 'bootstrap', ownProfileId: 'me', scopeRevision: 'review', onboarding };
  const own: M.OwnProfileVM = { ...person(0), id: 'me', displayName: SYNTHETIC_REVIEW_IDENTITY.displayName, canStartPrivateChat: false, canEdit: true, onboarding };
  const post = (i: number, historical = false): M.OpinPostVM => ({
    ...author(i % 6), id: `o${i}`, content: ['¿Alguien para un café en Providencia esta tarde?', 'Recomiéndenme una serie para el fin de semana.', '¿Qué opinan de los planes improvisados?', 'Busco gente para trekking el domingo.'][i % 4]!,
    createdAt: ago(i * 37 + 5), editedAt: null, isHistorical: historical, displayState: historical ? 'historical_archive' : 'live',
    discussionState: historical ? 'closed' : 'open', discussionActivityAt: ago(i * 10),
    canComment: !historical, canReact: true, canLike: true, canFavorite: true, canShare: true, canEdit: false, canRemove: false, canReport: true,
    isFavorited: i === 1, myLike: i === 0, myReactions: i === 0 ? ['🔥'] : [],
    likeSummary: { currentCount: 12 - i, historicalCount: null, historicalCountVerified: false },
    reactionSummary: [{ reaction: '🔥', currentCount: 4, historicalCount: null, historicalCountVerified: false }],
    commentSummary: { visibleCount: 3, hasMore: false },
  });
  const comment = (i: number): M.OpinCommentVM => ({
    ...author((i + 1) % 6), id: `c${i}`, postId: 'o0', content: ['¡Yo me apunto!', 'Depende de la hora.', 'Buena idea.'][i % 3]!,
    createdAt: ago(i * 6), editedAt: null, isHistorical: false, replyToCommentId: i === 2 ? 'c0' : null, canReply: true, canRemove: false, canReport: true,
  });
  const message = (i: number, conv: string | null, room: string | null): M.MessageVM => ({
    id: `m${i}`, clientId: null, conversationId: conv, roomId: room, author: i % 2 ? { ...author(0), authorDisplayName: 'Daniel', authorProfileId: 'me' } : author(1),
    content: ['Hola, ¿cómo va tu día?', '¡Bien! Recién salgo del trabajo.', '¿Te tinca el café que dijiste en OPIN?', 'Sí, ¿a las 19?'][i % 4]!,
    media: null, createdAt: ago(40 - i * 5), editedAt: null, isOwn: i % 2 === 1, canRemove: i % 2 === 1, canReport: i % 2 === 0,
    reply: i === 3 ? { messageId: 'm2', authorName: 'Camila', preview: '¿Te tinca el café…', unavailable: false } : null,
    receipt: i % 2 ? 'read' : 'unknown',
  });
  const roomNames = ['Chat Principal', 'Santiago', 'Conocer gente', '+30', 'Música', 'Deporte', 'Cine y series', 'Viajes'];
  const room = (i: number): M.RoomVM => ({ id: `r${i}`, title: roomNames[i]!, description: i < 4 ? 'Sala abierta para conversar en vivo.' : ['Conversaciones, recomendaciones y buena onda.', 'Running, cerro, gym y partidos.', 'Estrenos, ciclos y maratones.', 'Escapadas, rutas y datos.'][i - 4]!, canRead: true, canSend: true });
  const visualRooms = Array.from({ length: s.density === 'full' ? roomNames.length : 4 }, (_, i) => room(i));
  /** Visual cases for the notice spine: edited, tombstone and media-only. */
  const noticedThread = (conv: string | null, roomId: string | null): M.MessageVM[] => [
    {
      ...message(0, conv, roomId),
      id: 'notice-0',
      author: { ...author(1), authorDisplayName: 'Alejandra María de los Ángeles' },
      content: 'Hola, ¿cómo va tu día? Te escribo con calma porque tengo un nombre largo que la burbuja debe envolver sin desbordar.',
      createdAt: ago(46),
    },
    { ...message(1, conv, roomId), id: 'notice-1', content: 'Todo bien por aquí.', createdAt: ago(36) },
    { ...message(2, conv, roomId), id: 'notice-2', content: 'Nos vemos a las 19:00, ¿te parece?', editedAt: ago(24), createdAt: ago(28) },
    { ...message(3, conv, roomId), id: 'notice-3', content: null, media: null, reply: null, createdAt: ago(12) },
    {
      ...message(4, conv, roomId),
      id: 'notice-4',
      content: null,
      editedAt: null,
      reply: null,
      media: { kind: 'image', presentationHandle: 'h-media', alt: 'Foto compartida en la sala' },
      createdAt: ago(4),
    },
  ];
  /** `long` fills a whole page (pageLimitMax) so the thread really scrolls. */
  const thread = (conv: string | null, roomId: string | null): M.MessageVM[] =>
    s.chat === 'long'
      ? Array.from({ length: 20 }, (_, i) => ({
          ...message(i, conv, roomId),
          id: `long-${i}`,
          createdAt: ago((20 - i) * 4),
          reply: i === 17 ? { messageId: 'long-16', authorName: 'Camila', preview: '¿Te tinca el café…', unavailable: false } : null,
        }))
      : s.chat === 'notices'
        ? noticedThread(conv, roomId)
        : [0, 1, 2, 3].map((n) => message(n, conv, roomId));
  const conversation = (i: number): M.ConversationVM => ({ id: `t${i}`, counterparty: people[i + 1]!, lastMessage: message(i, `t${i}`, null), unreadCount: i === 0 ? 2 : 0, canSend: true, canReadArchive: true });
  const request = (i: number, direction: 'incoming' | 'outgoing'): M.PrivateRequestVM => ({
    id: `q${direction}${i}`, direction, counterparty: people[i + 2]!, status: 'pending', reasonCode: null, revision: '1', createdAt: ago(i * 20 + 3), expiresAt: null,
    conversationId: null, canAccept: direction === 'incoming', canReject: direction === 'incoming', canCancel: direction === 'outgoing',
  });
  // El centro agrupa por día (`Hoy` / `Antes`) a partir de `createdAt`. Para que
  // la revisión visual muestre ambos grupos, las notificaciones se reparten
  // entre hoy (reloj real) y el dataset fijo; `ago()` no se toca porque está
  // anclado a la evidencia congelada de chat y OPIN.
  const minutesAgo = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
  const notification = (i: number): M.NotificationVM => ({
    id: `n${i}`, title: ['Nueva solicitud de chat', 'Comentaron tu OPIN', 'Te pidieron ver tu foto'][i % 3]!, body: `${names[i + 1]!} interactuó contigo.`,
    createdAt: i < 2 ? minutesAgo(i === 0 ? 5 : 40) : ago(2 * 24 * 60 + 30), isRead: s.notif !== 'unread' && i > 0,
    event: (['private_request_received', 'opin_comment', 'photo_reveal_request'] as const)[i % 3]!,
    category: (['private_requests', 'opin', 'photo_reveal'] as const)[i % 3]!,
    intent: [{ kind: 'request', requestId: 'qincoming0' }, { kind: 'opin', postId: 'o0', commentId: null }, { kind: 'reveal', requestId: 'rv0' }][i % 3]! as M.NotificationIntent,
    canMarkRead: true, canRemove: false,
  });
  // `expiresAt` viaja en `photo_reveal_vm` aunque `RevealRequestVM` no lo declare
  // todavía: aquí se emite igual que el servidor para poder revisar `expired`.
  const reveal = (i: number, direction: 'incoming' | 'outgoing', state: M.RevealRequestVM['state'], expiresAt: string | null = null): M.RevealRequestVM => ({
    id: `rv${direction}${i}`, direction, counterparty: people[i + 1]!, photoVersion: 'v-own', revision: '1', state, expiresAt,
    canGrant: direction === 'incoming' && state === 'pending', canReject: direction === 'incoming' && state === 'pending',
    canCancel: direction === 'outgoing' && state === 'pending', canRevoke: direction === 'incoming' && state === 'granted',
  } as M.RevealRequestVM);
  const page = <T,>(items: T[]): M.Page<T> => ({ items: s.resource === 'empty' ? [] : items, nextCursor: null });
  const rules: M.ProductRules = { revision: 'review', opinBody: { min: 1, max: 500 }, commentBody: { min: 1, max: 300 }, requestMessageMax: 200, pageLimitMax: 20, reactions: ['🔥', '😂', '❤️', '👏'], reportCategories: ['spam', 'acoso', 'otro'], rates: {} };
  const ready = <T,>(data: T): M.Resource<T> => ({ status: 'populated', data, error: null, scopeRevision: 'review' });
  const demoPeople: ReviewDemoPerson[] = people.slice(0, 5).map((p, i) => ({ ...p, presence: 'online' as const, demoAvatar: demoAvatar(i, p.displayName), age: 24 + i * 3 }));
  const demoOwn: ReviewDemoPerson = { ...own, demoAvatar: demoAvatar(5, own.displayName), age: 31 };
  const opinCategories = ['Panorama', 'Series', 'Conversación', 'Aire libre', 'Música', 'Panorama'];
  const opinTitles = ['Un café y una buena charla', '¿Qué serie están viendo?', 'Planes simples para hoy', 'Trekking cerca de Santiago', 'La canción que no saco de la cabeza', 'Café y paseo por Providencia'];
  const opinNeighborhoods = ['Providencia', 'Ñuñoa', 'Santiago Centro', 'La Reina', 'Bellavista', 'Lastarria'];
  const opinTimes = ['hace 8 min', 'hace 22 min', 'hace 41 min', 'hace 1 h', 'hace 2 h', 'hace 3 h'];
  const opinFilters = ['Planes', 'Cultura', 'Conversar', 'Deporte', 'Amistad', 'Esta noche'] as const;
  const opinTags = [['café', 'buena onda'], ['series', 'fin de semana'], ['hoy', 'conversar'], ['running', 'aire libre'], ['música', 'amistad'], ['tranquilo', 'Providencia']];
  const demoOpin = [1, 2, 3, 4, 5, 0].map((i, index) => {
    const own = index === 5;
    const base = own ? { ...post(i), id: 'o-own', authorDisplayName: 'Daniel', authorProfileId: 'me', canEdit: true, canReport: false, canRemove: true, canRequestPrivateChat: false, canStartPrivateChat: false } : post(i);
    return {
      ...base,
      demoImage: index === 1 || index === 4 ? '' : demoOpinImage(i),
      demoCategory: opinCategories[index]!,
      demoTitle: opinTitles[index]!,
      demoAge: own ? 31 : 21 + i * 3,
      demoAvatar: own ? demoOwn.demoAvatar : demoAvatar(i, names[i % names.length]!),
      demoNeighborhood: opinNeighborhoods[index]!,
      demoRelativeTime: opinTimes[index]!,
      demoPresence: index === 1 || index === 4 ? 'offline' as const : 'online' as const,
      demoTags: opinTags[index]!,
      demoFilter: opinFilters[index]!,
      demoStatus: index === 5 ? 'paused' as const : 'active' as const,
      demoIsOwn: own,
    };
  });
  const demoNow: ReviewNowDemo = {
    continueItems: [
      { id: 'demo-request-1', kind: 'request', person: demoPeople[2]!, message: '¿Conversamos después del trabajo?', time: 'hace 8 min' },
      { id: 'demo-request-2', kind: 'request', person: demoPeople[4]!, message: 'Te vi en Santiago Centro.', time: 'hace 32 min' },
      { id: 'demo-conversation-1', kind: 'conversation', person: demoPeople[1]!, message: '¿Te tinca el café que dijiste en OPIN?', time: '08:35', unreadCount: 2, conversationId: 't0' },
      { id: 'demo-conversation-2', kind: 'conversation', person: demoPeople[3]!, message: 'Nos juntamos el sábado.', time: 'Ayer', conversationId: 't1' },
    ],
    available: [
      { person: demoPeople[0]!, availabilityText: 'Libre este sábado' },
      { person: demoPeople[1]!, availabilityText: 'Fines de semana' },
      { person: demoPeople[2]!, availabilityText: 'Mañanas' },
      { person: demoPeople[3]!, availabilityText: 'Después del trabajo' },
    ],
    essences: [
      { id: 'essence-demo-0', author: demoOwn, createdAt: minutesAgo(4), content: 'Un café tranquilo y una buena conversación arreglan cualquier martes.', likeCount: 8, isOwn: true },
      { id: 'essence-demo-1', author: demoPeople[1]!, createdAt: minutesAgo(18), content: 'Busco panoramas simples para este fin de semana.', likeCount: 12 },
      { id: 'essence-demo-2', author: demoPeople[2]!, createdAt: minutesAgo(42), content: 'La mejor playlist para caminar por la ciudad.', likeCount: 5 },
      { id: 'essence-demo-3', author: demoPeople[3]!, createdAt: minutesAgo(65), content: '¿Quién se suma a una escapada corta?', likeCount: 17 },
      { id: 'essence-demo-4', author: demoPeople[4]!, createdAt: minutesAgo(95), content: 'Domingo de cerro, sol y conversación.', likeCount: 9 },
    ],
    opin: demoOpin,
    rooms: visualRooms.slice(0, 5).map((room, i) => ({ ...room, preview: ['Andrés: ¿alguien para un café?', 'Felipe: ¿Sigue abierto el panorama?', 'Matías: Bienvenidos los nuevos.', 'Recomendaciones para el finde.', 'Nos vemos en la plaza.'][i]!, time: ['08:35', '13:10', '12:00', 'Ayer', 'Lun'][i]!, unreadCount: i === 0 ? 3 : i === 1 ? 1 : 0 })),
    notifications: [
      { id: 'demo-notification-0', person: demoPeople[2]!, text: 'Diego quiere conversar contigo', time: 'hace 5 min', unread: true },
      { id: 'demo-notification-1', person: demoPeople[0]!, text: 'Andrés te escribió', time: 'hace 40 min', unread: true },
      { id: 'demo-notification-2', person: demoPeople[3]!, text: 'Nueva respuesta en tu OPIN', time: 'hace 2 días', unread: false },
    ],
    roomDemo: {
      room: visualRooms[0]!,
      messages: [
        { id: 'room-demo-0', author: demoPeople[0]!, createdAt: minutesAgo(8), content: 'Confirmado 🙌', reply: null, chips: ['Activo', 'Ahora'], reactions: [{ emoji: '🙌', count: 4 }], isOwn: false },
        { id: 'room-demo-1', author: demoOwn, createdAt: minutesAgo(7), content: null, reply: null, chips: [], reactions: [], stickerId: 'vamos', isOwn: true },
        { id: 'room-demo-2', author: demoPeople[2]!, createdAt: minutesAgo(5), content: 'Recuerden: buena onda y respeto, como siempre. Si alguien llega nuevo, démosle la bienvenida.', reply: null, chips: ['Versátil', 'Fin de semana'], reactions: [{ emoji: '❤️', count: 6 }, { emoji: '👏', count: 2 }], isOwn: false },
        { id: 'room-demo-3', author: demoPeople[1]!, createdAt: minutesAgo(4), content: '¿Alguien se suma después? Tengo un dato de café muy cerca de la plaza.', reply: { authorName: 'Matías', preview: 'Confirmado 🙌' }, chips: ['Ahora'], reactions: [], isOwn: false },
        { id: 'room-demo-4', author: demoOwn, createdAt: minutesAgo(2), content: 'Les dejo una foto del lugar para que lo ubiquen.', reply: null, chips: [], reactions: [{ emoji: '🔥', count: 3 }], demoImage: demoRoomImage(0), isOwn: true },
        { id: 'room-demo-5', author: demoPeople[3]!, createdAt: minutesAgo(1), content: 'Mensaje retirado por moderación.', reply: null, chips: [], reactions: [], moderation: 'Mensaje retirado por moderación', isOwn: false },
        { id: 'room-demo-6', author: demoPeople[4]!, createdAt: minutesAgo(0), content: 'Llegando en diez minutos. ¿Nos vemos dentro?', reply: null, chips: ['Activo'], reactions: [{ emoji: '👍', count: 2 }], isOwn: false },
        { id: 'room-demo-7', author: demoOwn, createdAt: minutesAgo(0), content: 'Sí, te esperamos en la entrada.', reply: { authorName: 'Felipe', preview: 'Llegando en diez minutos…' }, chips: ['Ahora'], reactions: [], isOwn: true },
      ],
      participants: [
        { person: demoPeople[0]!, status: 'Ahora', chip: 'Conversando' },
        { person: demoPeople[1]!, status: 'Ahora', chip: 'Disponible' },
        { person: demoPeople[2]!, status: 'Hace 5 min', chip: 'Fin de semana' },
        { person: demoPeople[3]!, status: 'Ahora', chip: 'Nuevo' },
      ],
    },
    profile: {
      own: demoOwn,
      age: demoOwn.age,
      availability: 'Fines de semana y después del trabajo',
      interests: ['Café', 'Cine', 'Trekking', 'Conversación', 'Música'],
      gallery: [0, 1, 2, 3, 4, 5].map((i) => ({
        id: `gallery-${i}`,
        src: demoProfilePhoto(i),
        label: ['Mi lugar favorito', 'Fin de semana', 'Café de siempre', 'Con amigos', 'Ciudad', 'Aire libre'][i]!,
        principal: i === 0,
      })),
      comments: [
        { id: 'pc-1', author: demoPeople[1]!, text: 'Buena conversación, nos vemos en el próximo café ☕', time: 'hace 2 h' },
        { id: 'pc-2', author: demoPeople[2]!, text: 'Gran dato el del cerro. ¡Gracias!', time: 'hace 1 día' },
        { id: 'pc-3', author: demoPeople[3]!, text: 'Siempre buena onda en las salas.', time: 'hace 3 días' },
      ],
      relations: [
        { id: 'rel-1', person: demoPeople[0]!, relation: 'Amistad' },
        { id: 'rel-2', person: demoPeople[1]!, relation: 'Amistad' },
        { id: 'rel-3', person: demoPeople[2]!, relation: 'Conversación' },
        { id: 'rel-4', person: demoPeople[4]!, relation: 'Amistad' },
      ],
      opinions: demoOpin.filter((post) => post.demoIsOwn),
    },
  };

  const data: Partial<Record<Operation, (input: Record<string, unknown>) => unknown>> = {
    'app.getRules': () => rules,
    'auth.getState': () => session,
    'onboarding.getState': () => onboarding,
    'profile.getOwn': () => own,
    // `/u/me` existe para poder revisar la foto propia con los controles de foto.
    'profile.get': (i) => ({ ...(i.profileId === own.id ? own : people.find((p) => p.id === i.profileId) ?? people[1]!) }),
    'people.list': () => page(people),
    'ahora.getSummary': () => ({ opin: ready(page([0, 1, 2].map((i) => post(i)))), rooms: ready(page(visualRooms.slice(0, s.density === 'full' ? 8 : 3))), people: ready(page(people.slice(0, s.density === 'full' ? 8 : 4))), unreadNotifications: ready(s.notif === 'unread' ? 3 : 0) }),
    'opin.list': (i) => page(i.mode === 'historical' ? [post(5, true), post(6, true)] : [0, 1, 2, 3].map((n) => post(n))),
    'opin.get': (i) => post(Number(String(i.postId).slice(1)) || 0),
    'opin.listComments': () => page([0, 1, 2].map(comment)),
    'opin.listFavorites': () => page([post(1)]),
    'requests.list': (i) => page([0, 1].map((n) => request(n, i.direction as 'incoming' | 'outgoing'))),
    'privateChat.list': () => page([0, 1, 2].map(conversation)),
    'privateChat.open': (i) => ({ ...conversation(0), id: String(i.conversationId) }),
    'privateChat.getMessages': (i) => page(thread(String(i.conversationId), null)),
    'rooms.list': () => page(visualRooms),
    'rooms.listMessages': (i) => page(thread(null, String(i.roomId))),
    'notifications.list': () => page([0, 1, 2].map(notification)),
    'preferences.get': () => ({ theme: 'system', language: 'es', hiddenFromDiscovery: false, showOnlineStatus: true, allowPrivateRequests: true }),
    'safety.listBlocked': () => page([people[4]!]),
    'safety.listOwnReports': () => page([{ id: 'rep1', createdAt: ago(300), status: 'reviewing' }]),
    'photo.getRules': () => ({ revision: 'review', recipeVersion: '1', mimeTypes: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 8_000_000, minWidth: 400, minHeight: 400, maxPixels: 40_000_000 }),
    'photo.getOperation': () => ({ operationId: 'op-1', photoVersion: 'v-own', state: s.photoOp, presentation: { kind: 'none', alt: '', photoVersion: null }, error: null }),
    'photo.listRevealRequests': (i) => page(i.direction === 'incoming'
      ? [reveal(0, 'incoming', 'pending'), reveal(1, 'incoming', 'granted'), reveal(2, 'incoming', 'revoked'),
         reveal(3, 'incoming', 'invalidated'), reveal(4, 'incoming', 'granted', '2026-10-01T00:00:00.000Z')]
      : [reveal(0, 'outgoing', 'pending'), reveal(1, 'outgoing', 'rejected'), reveal(2, 'outgoing', 'granted')]),
    'photo.readBlurred': (i) => placeholderImage(String(i.presentationHandle), true),
    'photo.readOriginal': (i) => placeholderImage(String(i.presentationHandle), false),
  };

  const ports: Ports = {
    invoke(operation, input, ctx) {
      if (ctx?.signal?.aborted) return Promise.resolve(err('SESSION_CHANGED'));
      const always = operation === 'auth.getState' || operation === 'app.getRules';
      if (!always && s.resource === 'loading') return new Promise(() => {});
      if (!always && s.resource === 'error') return Promise.resolve(err('SERVICE_ERROR', true));
      if (!always && s.resource === 'unavailable') return Promise.resolve(err('BACKEND_NOT_READY'));
      const make = data[operation];
      // Mutations are visual-only: they are not confirmed, never fake success.
      if (!make) return Promise.resolve(err('BACKEND_NOT_READY'));
      return Promise.resolve({ ok: true, data: make((input ?? {}) as Record<string, unknown>) } as never);
    },
    subscribe() {
      return { ok: true, data: { unsubscribe() {} } };
    },
  };
  return { ports, people, plan: s.plan, demo: demoNow };
}

/**
 * Photo bytes for the review harness: a photographic fixture served from this
 * repo (review-only) wrapped in an SVG Blob. The blurred variant applies the
 * presentation treatment locally; no production photo path is involved.
 */
function placeholderImage(seed: string, blurred: boolean): Blob {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 997;
  const source = demoAvatar(h);
  const filter = blurred ? '<filter id="b"><feGaussianBlur stdDeviation="2.4"/></filter>' : '';
  const applied = blurred ? ' filter="url(#b)"' : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640" viewBox="0 0 480 640"><defs>${filter}</defs><image href="${source}" width="480" height="640" preserveAspectRatio="xMidYMid slice"${applied}/></svg>`;
  return new Blob([svg], { type: 'image/svg+xml' });
}
