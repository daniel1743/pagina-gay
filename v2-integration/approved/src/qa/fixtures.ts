/**
 * LOCAL VISUAL QA — datos FICTICIOS, en memoria, sin red ni almacenamiento.
 *
 * Sólo se carga desde `src/qa/overlay.ts`, mediante un import dinámico que exige
 * `import.meta.env.DEV` + `VITE_LOCAL_VISUAL_QA='true'` y el modo activo.
 * Sólo responde LECTURAS de presentación; toda mutación sigue fail-closed.
 */
import type * as M from '@/contracts/models';
import type { Operation } from '@/contracts/ports';
import type { AlbumAccess, AlbumPhoto, OwnerSharingAlbum } from '@/proposals/album';
import type { EssenceDTO, EssenceReplyDTO, EssenceType } from '@/proposals/essences';

const SCOPE = 'local-visual-qa';
const OWN_ID = 'qa-visual';
const ago = (min: number) => new Date(Date.UTC(2026, 9, 27, 12, 0) - min * 60_000).toISOString();
const ready = <T,>(data: T): M.Resource<T> => ({ status: 'populated', data, error: null, scopeRevision: SCOPE });
const page = <T,>(items: T[]): M.Page<T> => ({ items, nextCursor: null });

const onboarding: M.OnboardingState = {
  stage: 'complete',
  requirements: [
    { key: 'age', satisfied: true, requiredVersion: 'age-2026-1' },
    { key: 'policy', satisfied: true, requiredVersion: 'policy-2026-1' },
    { key: 'photo', satisfied: true, requiredVersion: null },
  ],
  photoOperationId: null,
  photoVersion: 'qa-own',
  canRetry: false,
  canComplete: true,
  error: null,
};

const session: M.AuthSession = { status: 'eligible', ownProfileId: OWN_ID, scopeRevision: SCOPE, onboarding };

const photo = (id: string, alt: string): M.PhotoPresentation => ({
  kind: 'blurred', alt, photoVersion: `qa-${id}`, presentationHandle: `qa-handle-${id}`,
  canRequestReveal: true, revealState: 'none', canOpenOriginal: false,
});

const names = ['Marina', 'Tomás', 'Renata', 'Ignacio', 'Paula', 'Bruno'];
const cities = ['Santiago', 'Valparaíso', 'Concepción', 'La Serena', 'Temuco', 'Antofagasta'];
const person = (i: number): M.PersonVM => ({
  id: `qa-p${i}`, displayName: names[i % names.length]!,
  bio: 'Perfil de demostración para revisar la interfaz.',
  city: cities[i % cities.length]!,
  photo: photo(`p${i}`, `Foto de ${names[i % names.length]!}`),
  presence: i % 3 === 0 ? 'online' : 'offline',
  canOpenProfile: true, canRequestPrivateChat: true, canStartPrivateChat: i === 0, canBlock: true, canReport: true,
});
const people = [0, 1, 2, 3, 4, 5].map(person);

const own: M.OwnProfileVM = {
  id: OWN_ID, displayName: 'Usuario QA', bio: 'Perfil ficticio del modo revisión visual local.', city: 'Santiago',
  photo: photo('own', 'Tu foto de perfil'), presence: 'online',
  canOpenProfile: true, canRequestPrivateChat: false, canStartPrivateChat: false, canBlock: false, canReport: false,
  canEdit: true, onboarding,
};

const author = (i: number): M.AuthorVM => ({
  authorDisplayName: names[i % names.length]!, authorAvatarPresentation: photo(`p${i}`, names[i % names.length]!),
  authorProfileId: `qa-p${i}`, attribution: 'canonical',
  canOpenAuthorProfile: true, canRequestPrivateChat: true, canStartPrivateChat: false,
});

const post = (i: number, historical = false): M.OpinPostVM => ({
  ...author(i % 6), id: `qa-o${i}`,
  content: [
    '¿Alguien para un café en Providencia esta tarde?',
    'Recomiéndenme una serie para el fin de semana.',
    '¿Qué opinan de los planes improvisados?',
    'Busco gente para trekking el domingo.',
  ][i % 4]!,
  createdAt: ago(i * 37 + 5), editedAt: null, isHistorical: historical,
  displayState: historical ? 'historical_archive' : 'live',
  discussionState: historical ? 'closed' : 'open', discussionActivityAt: ago(i * 10),
  canComment: !historical, canReact: true, canLike: true, canFavorite: true, canShare: true,
  canEdit: false, canRemove: false, canReport: true,
  isFavorited: i === 1, myLike: i === 0, myReactions: i === 0 ? ['🔥'] : [],
  likeSummary: { currentCount: 12 - i, historicalCount: null, historicalCountVerified: false },
  reactionSummary: [{ reaction: '🔥', currentCount: 4, historicalCount: null, historicalCountVerified: false }],
  commentSummary: { visibleCount: 3, hasMore: false },
});

const comment = (i: number): M.OpinCommentVM => ({
  ...author((i + 1) % 6), id: `qa-c${i}`, postId: 'qa-o0',
  content: ['¡Yo me apunto!', 'Depende de la hora.', 'Buena idea.'][i % 3]!,
  createdAt: ago(i * 6), editedAt: null, isHistorical: false,
  replyToCommentId: i === 2 ? 'qa-c0' : null, canReply: true, canRemove: false, canReport: true,
});

const message = (i: number, conversationId: string | null, roomId: string | null): M.MessageVM => ({
  id: `qa-m${i}`, clientId: null, conversationId, roomId,
  author: i % 2 ? { ...author(0), authorDisplayName: 'Usuario QA', authorProfileId: OWN_ID } : author(1),
  content: ['Hola, ¿cómo va tu día?', '¡Bien! Recién salgo del trabajo.', '¿Te tinca el café que dijiste en OPIN?', 'Sí, ¿a las 19?'][i % 4]!,
  media: null, createdAt: ago(40 - i * 5), editedAt: null, isOwn: i % 2 === 1,
  canRemove: i % 2 === 1, canReport: i % 2 === 0,
  reply: i === 3 ? { messageId: 'qa-m2', authorName: 'Renata', preview: '¿Te tinca el café…', unavailable: false } : null,
  receipt: i % 2 ? 'read' : 'unknown',
});

const room = (i: number): M.RoomVM => ({
  id: `qa-r${i}`, title: ['Santiago centro', 'Cine y series', 'Deportes', 'After office'][i % 4]!,
  description: 'Sala abierta para conversar en vivo.', canRead: true, canSend: true,
});

const conversation = (i: number): M.ConversationVM => ({
  id: `qa-t${i}`, counterparty: people[i + 1]!, lastMessage: message(i, `qa-t${i}`, null),
  unreadCount: i === 0 ? 2 : 0, canSend: true, canReadArchive: true,
});

const request = (i: number, direction: 'incoming' | 'outgoing'): M.PrivateRequestVM => ({
  id: `qa-q${direction}${i}`, direction, counterparty: people[i + 2]!, status: 'pending',
  reasonCode: null, revision: '1', createdAt: ago(i * 20 + 3), expiresAt: null, conversationId: null,
  canAccept: direction === 'incoming', canReject: direction === 'incoming', canCancel: direction === 'outgoing',
});

const notification = (i: number): M.NotificationVM => ({
  id: `qa-n${i}`, title: ['Nueva solicitud de chat', 'Comentaron tu OPIN', 'Te pidieron ver tu foto'][i % 3]!,
  body: `${names[(i + 1) % names.length]!} interactuó contigo.`,
  createdAt: ago(i * 15 + 2), isRead: i > 0,
  event: (['private_request_received', 'opin_comment', 'photo_reveal_request'] as const)[i % 3]!,
  category: (['private_requests', 'opin', 'photo_reveal'] as const)[i % 3]!,
  intent: [
    { kind: 'request', requestId: 'qa-qincoming0' },
    { kind: 'opin', postId: 'qa-o0', commentId: null },
    { kind: 'reveal', requestId: 'qa-rv-in-0' },
  ][i % 3]! as M.NotificationIntent,
  canMarkRead: true, canRemove: false,
});

const reveal = (i: number, direction: 'incoming' | 'outgoing', state: M.RevealRequestVM['state']): M.RevealRequestVM => ({
  id: `qa-rv-${direction}-${i}`, direction, counterparty: people[i + 1]!, photoVersion: 'qa-own',
  revision: '1', state,
  canGrant: direction === 'incoming' && state === 'pending',
  canReject: direction === 'incoming' && state === 'pending',
  canCancel: direction === 'outgoing' && state === 'pending',
  canRevoke: direction === 'incoming' && state === 'granted',
});

const rules: M.ProductRules = {
  revision: SCOPE,
  opinBody: { min: 1, max: 500 }, commentBody: { min: 1, max: 300 },
  requestMessageMax: 200, pageLimitMax: 20,
  reactions: ['🔥', '😂', '❤️', '👏'], reportCategories: ['spam', 'acoso', 'otro'], rates: {},
};

const preferences: M.PreferencesVM = { theme: 'system', language: 'es', hiddenFromDiscovery: false, showOnlineStatus: true, allowPrivateRequests: true };

const photoRules: M.PhotoRules = {
  revision: SCOPE, recipeVersion: '1', mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 8_000_000, minWidth: 400, minHeight: 400, maxPixels: 40_000_000,
};

const ownOperation: M.PhotoOperation = {
  operationId: 'qa-op-1', photoVersion: 'qa-own', state: 'ready',
  presentation: photo('own', 'Tu foto de perfil'), error: null,
};

/** Whitelist of PRESENTATION READS the QA session may answer. Everything else stays fail-closed. */
const reads: Partial<Record<Operation, (input: Record<string, unknown>) => unknown>> = {
  'app.getRules': () => rules,
  'auth.getState': () => session,
  'onboarding.getState': () => onboarding,
  'profile.getOwn': () => own,
  'profile.get': (i) => people.find((p) => p.id === i.profileId) ?? people[1]!,
  'people.list': () => page(people),
  'ahora.getSummary': (): M.AhoraSummary => ({
    opin: ready(page([0, 1, 2].map((i) => post(i)))),
    rooms: ready(page([0, 1, 2].map(room))),
    people: ready(page(people.slice(0, 4))),
    unreadNotifications: ready(2),
  }),
  'opin.list': (i) => page(i.mode === 'historical' ? [post(5, true), post(6, true)] : [0, 1, 2, 3].map((n) => post(n))),
  'opin.get': (i) => post(Number(String(i.postId).replace('qa-o', '')) || 0, String(i.postId) === 'qa-o5'),
  'opin.listComments': () => page([0, 1, 2].map(comment)),
  'opin.listFavorites': () => page([post(1)]),
  'requests.list': (i) => page([0, 1].map((n) => request(n, i.direction === 'outgoing' ? 'outgoing' : 'incoming'))),
  'privateChat.list': () => page([0, 1, 2].map(conversation)),
  'privateChat.open': (i) => ({ ...conversation(0), id: String(i.conversationId) }),
  'privateChat.getMessages': (i) => page([0, 1, 2, 3].map((n) => message(n, String(i.conversationId), null))),
  'rooms.list': () => page([0, 1, 2, 3].map(room)),
  'rooms.listMessages': (i) => page([0, 1, 2, 3].map((n) => message(n, null, String(i.roomId)))),
  'notifications.list': () => page([0, 1, 2].map(notification)),
  'preferences.get': () => preferences,
  'safety.listBlocked': () => page([people[4]!]),
  'safety.listOwnReports': () => page([{ id: 'qa-rep1', createdAt: ago(300), status: 'reviewing' }]),
  'photo.getRules': () => photoRules,
  'photo.getOperation': () => ownOperation,
  'photo.listRevealRequests': (i) => page(i.direction === 'outgoing'
    ? [reveal(0, 'outgoing', 'pending'), reveal(1, 'outgoing', 'rejected'), reveal(2, 'outgoing', 'granted')]
    : [reveal(0, 'incoming', 'pending'), reveal(1, 'incoming', 'granted'), reveal(2, 'incoming', 'revoked')]),
  'photo.readBlurred': (i) => placeholderImage(String(i.presentationHandle), true),
};

/** Local generated image (SVG Blob) — no network, no files. */
function placeholderImage(seed: string, blurred: boolean): Blob {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 360;
  const alpha = blurred ? 0.35 : 0.7;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},70%,60%)"/><stop offset="1" stop-color="hsl(${(h + 60) % 360},70%,35%)"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><circle cx="200" cy="190" r="80" fill="rgba(255,255,255,${alpha})"/><rect x="90" y="300" width="220" height="160" rx="100" fill="rgba(255,255,255,${alpha})"/></svg>`;
  return new Blob([svg], { type: 'image/svg+xml' });
}

/** Answer a read, or `null` when the operation is not in the QA whitelist. */
export function qaRead(operation: Operation, input: unknown): { ok: true; data: unknown } | null {
  const make = reads[operation];
  if (!make) return null;
  return { ok: true, data: make((input ?? {}) as Record<string, unknown>) };
}

// ------------------------------------------------------------------ Esencias

const essenceCaps = { canReply: true, canLike: true, canRepost: true, canSave: true, canShare: true, canReport: true, canRemove: false };

const essence = (i: number): EssenceDTO => {
  const type: EssenceType = i === 1 ? 'topic' : 'essence';
  return {
    ...essenceCaps, id: `qa-e${i}`, type,
    author: { id: `qa-p${i}`, displayName: names[i % 3]!, canOpenProfile: true },
    content: [
      'La mejor conversación empieza con una pregunta honesta.',
      'Tema: lugares tranquilos para leer en Santiago',
      'Hoy me animé a hablar con alguien nuevo.',
    ][i % 3]!,
    createdAt: ago(10 + i * 9), likeCount: 24 - i * 5, replyCount: 3, repostCount: 2,
    myLike: i === 0, myRepost: i === 2, mySave: i === 0,
    repostOf: i === 2 ? { essenceId: 'qa-e0', authorName: 'Marina', preview: 'La mejor conversación…' } : null,
  };
};

const essenceReply = (i: number): EssenceReplyDTO => ({
  id: `qa-er${i}`, essenceId: 'qa-e0',
  author: { id: `qa-p${i + 1}`, displayName: names[(i + 1) % 3]!, canOpenProfile: true },
  content: ['Totalmente de acuerdo.', 'Me pasó lo mismo.'][i % 2]!,
  createdAt: ago(5), canRemove: false, canReport: true,
});

/** Answers only the three essence READS; mutations keep returning the unavailable adapter. */
export function qaEssenceRead(method: string, input: unknown): unknown | null {
  const i = input as Record<string, unknown>;
  if (method === 'listEssences') return page([0, 1, 2].map(essence));
  if (method === 'getEssence') {
    const id = String(i.essenceId ?? 'qa-e0').replace('qa-e', '');
    return essence(Number(id) || 0);
  }
  if (method === 'listEssenceReplies') return page([0, 1].map(essenceReply));
  return null;
}

// --------------------------------------------------------------------- Álbum

const albumPhotos: AlbumPhoto[] = ['primary', 'extra-a', 'extra-b'].map((id) => ({ id, photoVersion: 'qa-own', isPrimary: id === 'primary' }));
const grant = (viewerProfileId: string, photoId: string) => ({ viewerProfileId, photoId, photoVersion: 'qa-own', revoked: false, blocked: false });
const albumAccess = (viewerProfileId: string): AlbumAccess => ({
  viewerProfileId, viewerPlan: 'free', albumPassActive: false, accessRemoved: false,
  selectedAdditionalPhotoId: 'extra-a', photos: albumPhotos,
  grants: albumPhotos.map((p) => grant(viewerProfileId, p.id)),
});

/** Answers only the three album READS; `certification` and mutations stay unavailable. */
export function qaAlbumRead(method: string, input: unknown): unknown | null {
  const i = input as Record<string, unknown>;
  if (method === 'getOwnAlbum') return { photos: albumPhotos };
  if (method === 'getViewerAlbum') return albumAccess(String(i.profileId ?? 'qa-p1'));
  if (method === 'getSharingAlbum') {
    const sharing: OwnerSharingAlbum = {
      ...albumAccess(String(i.viewerProfileId ?? 'qa-p1')),
      ownerPlan: 'free', ownerPassBalance: 0, canManage: true, canUsePass: false,
    };
    return sharing;
  }
  return null;
}
