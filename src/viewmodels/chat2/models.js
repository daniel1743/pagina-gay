import { authoritativeId, demand } from '../../contracts/chat2/result.js';

const text = (v) => typeof v === 'string' ? v : null;
const bool = (v) => typeof v === 'boolean' ? v : null;
const count = (v) => Number.isInteger(v) && v >= 0 ? v : null;
const array = (v) => Array.isArray(v) ? v : [];
export const toISO = (value) => {
  if (value === null || value === undefined || value === '') return null;
  try {
    const raw = typeof value?.toMillis === 'function' ? value.toMillis()
      : typeof value?.seconds === 'number' ? value.seconds * 1000 : value;
    const date = new Date(raw);
    return Number.isFinite(date.getTime()) ? date.toISOString() : null;
  } catch { return null; }
};
/** URLs are already resolved by existing services. Never expose storage metadata. */
export const displayURL = (value) => {
  if (typeof value !== 'string') return null;
  if (/^https:\/\//i.test(value) || /^\/(?!\/)/.test(value)) return value;
  return null;
};
const sourceId = (row) => authoritativeId(row?.id ?? row?.uid ?? row?.userId);

export function mapUser(row) {
  demand(row && typeof row === 'object', 'INVALID_RESPONSE');
  return {
    id: sourceId(row), displayName: text(row.username ?? row.displayName ?? row.display_name),
    avatarUrl: displayURL(row.avatar ?? row.avatar_url),
    age: count(row.age ?? row.edad), profileRole: text(row.profileRole ?? row.profile_role),
    comuna: text(row.comuna), bio: text(row.bio),
    verification: { kind: 'activity', verified: bool(row.verified) },
  };
}
export function mapAuth(snapshot = {}) {
  const ready = snapshot.authReady === true && snapshot.loading === false;
  const user = ready && snapshot.user ? mapUser(snapshot.user) : null;
  const guest = Boolean(snapshot.user?.isGuest || snapshot.user?.isAnonymous);
  return {
    state: !ready ? 'hydrating' : !user ? 'signed-out' : guest ? 'guest' : 'member',
    loading: !ready, user,
    communityPolicy: { accepted: ready ? snapshot.user?.communityPolicyAccepted === true : null,
      version: ready ? text(snapshot.user?.communityPolicyVersion) : null },
  };
}
export const mapProfile = (row) => ({ ...mapUser(row), visible: bool(row.profileVisible ?? row.profile_visible),
  hasPhotoAlbum: false, receivedCommentsSupported: false });
export const mapPerson = (card) => ({
  id: authoritativeId(card?.odIdUsuari ?? card?.id), displayName: text(card.nombre ?? card.odIdUsuariNombre),
  avatarUrl: displayURL(card.fotoUrl ?? card.avatar), age: count(card.edad),
  profileRole: text(card.profileRole ?? card.rol), comuna: text(card.comuna ?? card.ubicacionTexto),
  bio: text(card.bio), intent: text(card.intentType ?? card.intencion),
  presence: 'unknown', // Aggregate card lookup can hide presence errors; no false online claim.
});
export const mapOpin = (row) => {
  const rawStatus = text(row.status);
  const status = ['buscando', 'hablando', 'quiero_mas', 'active'].includes(rawStatus) ? 'active'
    : ({ pausado: 'paused', paused: 'paused', cerrado: 'closed', closed: 'closed', hidden: 'unavailable', deleted: 'unavailable', expired: 'expired' }[rawStatus] || 'unknown');
  return { id: sourceId(row), authorId: authoritativeId(row.userId ?? row.author_id),
    body: text(row.text ?? row.content), title: text(row.title), rawStatus, status,
    intent: text(row.intentType ?? row.intent_type), createdAt: toISO(row.createdAt ?? row.created_at),
    expiresAt: toISO(row.expiresAt ?? row.expires_at), imageUrl: displayURL(row.imageUrl ?? row.image_url) };
};
export const mapOpinComment = (row) => ({ id: sourceId(row), authorId: authoritativeId(row.userId ?? row.authorId ?? row.author_id),
  body: text(row.text ?? row.content), createdAt: toISO(row.createdAt ?? row.created_at) });
export const mapOpinReaction = (row) => ({ postId: authoritativeId(row.postId),
  likeCount: count(row.likeCount), reactionCounts: Object.fromEntries(Object.entries(row.reactionCounts || {}).filter(([, v]) => count(v) !== null)),
  liked: bool(row.liked), selectedReaction: text(row.selectedReaction) });
export const mapEsencia = (row) => ({ id: authoritativeId(row.esenciaId ?? row.id), authorId: authoritativeId(row.userId),
  body: text(row.mensaje), createdAt: toISO(row.createdAtMs ?? row.createdAt), expiresAt: toISO(row.expiresAtMs ?? row.expiresAt) });
export const mapRoom = (row) => ({ id: authoritativeId(row.id), name: text(row.name), description: text(row.description),
  // Access is a controller decision. A room's existence grants no access.
  access: 'undetermined' });
export const mapRoomPresence = (row, roomId) => ({ roomId: authoritativeId(roomId), personId: authoritativeId(row.userId),
  online: bool(row.isOnline), availableForChat: bool(row.availableForChat), lastSeenAt: toISO(row.lastSeen) });
export const mapConversation = (row, viewerId) => {
  const participants = array(row.participantIds ?? row.participants).filter((v) => typeof v === 'string');
  return { id: authoritativeId(row.chatId ?? row.id), participantIds: [...participants],
    counterpartId: participants.length === 2 && participants.includes(viewerId) ? participants.find((v) => v !== viewerId) : null,
    unread: bool(row.unread), unreadMessageCount: null, lastMessage: text(row.lastMessage), lastMessageAt: toISO(row.lastMessageAt) };
};
export const mapPrivateMessage = (row) => {
  const authorId = authoritativeId(row.senderUid ?? row.userId);
  // Existing receipts include the sender's own receipt. That does not prove delivery to the peer.
  const recipients = (list) => array(list).filter((id) => typeof id === 'string' && id !== authorId);
  const readBy = recipients(row.readBy), deliveredTo = recipients(row.deliveredTo);
  const reply = row.replyTo;
  return { id: sourceId(row), clientId: text(row.clientId), authorId,
    body: row.type === 'image' ? null : text(row.content), type: text(row.type),
    imageUrl: row.type === 'image' ? displayURL(row.content) : null, createdAt: toISO(row.createdAt ?? row.timestamp),
    status: readBy.length ? 'read' : deliveredTo.length ? 'delivered' : 'sent',
    replyTo: reply ? { messageId: authoritativeId(reply.messageId), displayName: text(reply.username), body: text(reply.content), type: text(reply.type) } : null };
};
export const mapPrivateRequest = (row) => ({ id: authoritativeId(row.requestId ?? row.id),
  senderId: authoritativeId(row.fromUserId ?? row.from_user_id), recipientId: authoritativeId(row.toUserId ?? row.to_user_id),
  body: text(row.message), status: text(row.status), createdAt: toISO(row.createdAt ?? row.created_at),
  conversationId: text(row.chatId ?? row.conversation_id), expiresAt: null });
export const mapNotification = (row) => ({ id: sourceId(row), type: text(row.type),
  title: text(row.title), body: text(row.content ?? row.message), read: bool(row.read ?? row.is_read),
  createdAt: toISO(row.timestamp ?? row.created_at),
  intent: row.chatId ? { destination: 'chat-private', entityId: authoritativeId(row.chatId) } : null,
  targetState: 'unresolved' });
export const mapFavorite = (row) => ({ personId: authoritativeId(row.profile_id ?? row.profileId ?? row.userId), createdAt: toISO(row.created_at ?? row.createdAt) });
export const mapInterest = (result, targetId) => {
  demand(result?.success === true && typeof result.liked === 'boolean' && typeof result.isMatch === 'boolean', 'INVALID_RESPONSE');
  return { personId: authoritativeId(targetId), domain: 'baul', interested: result.liked, matched: result.isMatch, matchId: text(result.matchKey) };
};
export const mapMatch = (row) => ({ id: sourceId(row), participantIds: [sourceId(row.userA), sourceId(row.userB)],
  status: text(row.status), read: bool(row.read), createdAt: toISO(row.createdAt), updatedAt: toISO(row.updatedAt) });
export const mapMedia = (metadata, ref) => {
  demand(metadata && displayURL(metadata.url) && count(metadata.size) !== null && typeof metadata.mimeType === 'string', 'INVALID_RESPONSE');
  return { ref: authoritativeId(ref), url: displayURL(metadata.url), mimeType: metadata.mimeType, size: metadata.size };
};
export const mapBlock = (row) => ({ personId: authoritativeId(typeof row === 'string' ? row : row.blocked_id ?? row.blockedUserId),
  createdAt: typeof row === 'string' ? null : toISO(row.created_at ?? row.createdAt) });
export const mapReport = (row) => ({ id: sourceId(row), status: text(row.status), reason: text(row.reason),
  details: text(row.description ?? row.details), createdAt: toISO(row.createdAt ?? row.created_at), resolvedAt: toISO(row.resolvedAt ?? row.resolved_at) });

/** These keys are the complete public models; no raw spread of service results is allowed. */
export const VIEW_MODELS = Object.freeze({
  Auth: mapAuth, User: mapUser, Profile: mapProfile, OPIN: mapOpin, OPINComment: mapOpinComment,
  OPINReaction: mapOpinReaction, Esencia: mapEsencia, Room: mapRoom, RoomPresence: mapRoomPresence,
  Conversation: mapConversation, PrivateMessage: mapPrivateMessage, PrivateRequest: mapPrivateRequest,
  Notification: mapNotification, Person: mapPerson, Favorite: mapFavorite, Interest: mapInterest,
  Match: mapMatch, Media: mapMedia, Block: mapBlock, Report: mapReport,
});
