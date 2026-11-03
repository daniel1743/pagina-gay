export const USER = { id: 'actor-1', uid: 'actor-1', username: 'Ana', age: 30, profileRole: 'Activo', bio: 'Hola', comuna: 'Santiago', avatar: 'https://example.test/avatar.jpg', verified: false, isGuest: false, isAnonymous: false,
  communityPolicyAccepted: true, communityPolicyVersion: 'existing-policy-version', email: 'private@example.test', phone: 'private', role: 'admin', _authProvider: 'never-expose' };
export function memberSession() { return { authReady: true, loading: false, user: { ...USER }, sessionKey: 'session-1' }; }
export const ESENCIA = { esenciaId: 'esencia-1', userId: 'actor-1', mensaje: 'Hola mundo', createdAtMs: 1000, expiresAtMs: 2000 };
export const FILE = { type: 'image/png', size: 100000 };
export const AVATAR = { bucket: 'avatars', path: 'actor-1/principal/image.png', mimeType: 'image/png', size: 80000, url: 'https://example.test/image.png' };
export const MODEL_INPUTS = {
  Auth: [memberSession()], User: [USER], Profile: [USER],
  OPIN: [{ id: 'post-1', userId: 'actor-1', text: 'Texto', status: 'hablando', content: 'no-shadow', image_url: 'opaque/path' }],
  OPINComment: [{ id: 'comment-1', userId: 'actor-1', text: 'Hola' }],
  OPINReaction: [{ postId: 'post-1', likeCount: 2, reactionCounts: { heart: 3, invalid: '4' } }],
  Esencia: [ESENCIA], Room: [{ id: 'principal', name: 'Sala' }],
  RoomPresence: [{ userId: 'actor-1', isOnline: true, availableForChat: false }, 'principal'],
  Conversation: [{ id: 'conversation-1', participants: ['actor-1', 'peer-1'], unread: true }, 'actor-1'],
  PrivateMessage: [{ id: 'message-1', senderUid: 'actor-1', content: 'Hola', type: 'text', readBy: ['actor-1'], deliveredTo: ['actor-1'], mediaBucket: 'secret' }],
  PrivateRequest: [{ id: 'request-1', from_user_id: 'actor-1', to_user_id: 'peer-1', status: 'pending' }],
  Notification: [{ id: 'notification-1', is_read: false, message: 'Hola', resource_type: 'must-not-leak', chatId: 'conversation-1' }],
  Person: [{ id: 'peer-1', nombre: 'Otro', edad: null, age: 45, estaOnline: true, fotoBucket: 'secret' }],
  Favorite: [{ profile_id: 'peer-1' }], Interest: [{ success: true, liked: false, isMatch: false }, 'peer-1'],
  Match: [{ id: 'stable_server_composite_key', userA: { id: 'actor-1' }, userB: { id: 'peer-1' } }],
  Media: [AVATAR, 'upload:1'], Block: [{ blocked_id: 'peer-1' }], Report: [{ id: 'report-1', status: 'open', reporter_id: 'private' }],
};
export const MODEL_FIELDS = {
  Auth: ['state', 'loading', 'user', 'communityPolicy'],
  User: ['id', 'displayName', 'avatarUrl', 'age', 'profileRole', 'comuna', 'bio', 'verification'],
  Profile: ['id', 'displayName', 'avatarUrl', 'age', 'profileRole', 'comuna', 'bio', 'verification', 'visible', 'hasPhotoAlbum', 'receivedCommentsSupported'],
  OPIN: ['id', 'authorId', 'body', 'title', 'rawStatus', 'status', 'intent', 'createdAt', 'expiresAt', 'imageUrl'],
  OPINComment: ['id', 'authorId', 'body', 'createdAt'], OPINReaction: ['postId', 'likeCount', 'reactionCounts', 'liked', 'selectedReaction'],
  Esencia: ['id', 'authorId', 'body', 'createdAt', 'expiresAt'], Room: ['id', 'name', 'description', 'access'],
  RoomPresence: ['roomId', 'personId', 'online', 'availableForChat', 'lastSeenAt'],
  Conversation: ['id', 'participantIds', 'counterpartId', 'unread', 'unreadMessageCount', 'lastMessage', 'lastMessageAt'],
  PrivateMessage: ['id', 'clientId', 'authorId', 'body', 'type', 'imageUrl', 'createdAt', 'status', 'replyTo'],
  PrivateRequest: ['id', 'senderId', 'recipientId', 'body', 'status', 'createdAt', 'conversationId', 'expiresAt'],
  Notification: ['id', 'type', 'title', 'body', 'read', 'createdAt', 'intent', 'targetState'],
  Person: ['id', 'displayName', 'avatarUrl', 'age', 'profileRole', 'comuna', 'bio', 'intent', 'presence'],
  Favorite: ['personId', 'createdAt'], Interest: ['personId', 'domain', 'interested', 'matched', 'matchId'],
  Match: ['id', 'participantIds', 'status', 'read', 'createdAt', 'updatedAt'], Media: ['ref', 'url', 'mimeType', 'size'],
  Block: ['personId', 'createdAt'], Report: ['id', 'status', 'reason', 'details', 'createdAt', 'resolvedAt'],
};
