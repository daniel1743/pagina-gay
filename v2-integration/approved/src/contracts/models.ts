/** Design contract 2.0.0-design.2, based on 2.0.0-design.1. No remote availability is implied. */
export type ID = string;
export type UTC = string;
export type ErrorCode = 'AUTH_PENDING' | 'AUTH_REQUIRED' | 'ANONYMOUS_NOT_ALLOWED'
  | 'ONBOARDING_REQUIRED' | 'POLICY_REQUIRED' | 'FORBIDDEN' | 'NOT_FOUND'
  | 'INVALID_INPUT' | 'UNSUPPORTED' | 'BACKEND_NOT_READY' | 'CONSENT_REQUIRED' | 'PUSH_PERMISSION_REQUIRED'
  | 'BLOCKED' | 'CONFLICT' | 'RATE_LIMITED' | 'PHOTO_PROCESSING' | 'PHOTO_FAILED'
  | 'PHOTO_VERSION_CHANGED' | 'SESSION_CHANGED' | 'NOT_CONFIRMED' | 'SERVICE_ERROR';
export type Failure = { ok: false; code: ErrorCode; message: string; retryable: boolean };
export type Result<T> = { ok: true; data: T } | Failure;
export type Page<T> = { items: T[]; nextCursor: string | null };
export type PageInput = { cursor: string | null; limit: number };
export type Mutation = { clientMutationId: string };
export type Confirmed = { confirmed: true };
export type LegalDocumentType = 'community_policy' | 'terms' | 'privacy';
export const LEGAL_DOCUMENT_VERSION = '1.0' as const;
export type LegalAcceptanceSource = 'onboarding' | 'registration';
/** Declaración que acompaña al alta; no es un recibo ni una prueba de aceptación. */
export type RegistrationLegalIntent = {
  adult: true;
  documents: LegalDocumentType[];
};
export type LegalAcceptanceReceipt = {
  acceptanceId: ID;
  documentType: LegalDocumentType;
  documentVersion: string;
  acceptedAt: UTC;
};
export type LegalAcceptanceDocumentState = {
  documentType: LegalDocumentType;
  required: boolean;
  currentVersion: string | null;
  declared: boolean;
  accepted: boolean;
};
export type LegalAcceptanceState = {
  documents: LegalAcceptanceDocumentState[];
  complete: boolean;
};
export type Resource<T> = {
  status: 'idle' | 'loading' | 'populated' | 'empty' | 'error';
  data: T | null; error: Failure | null; scopeRevision: string;
};
export type AvailabilityClass = 'CERTIFIED_AVAILABLE' | 'AVAILABLE_AFTER_BOUNDED_FIX'
  | 'NOT_IMPLEMENTED_YET' | 'NOT_NEEDED_V2';
export type CapabilityState = {
  classification: AvailabilityClass; available: boolean;
  reasonCode: string | null; evidence: string | null;
};
export type ProductAvailability = {
  contractVersion: '2.0.0-design.2'; capabilitiesRevision: string;
  scopeRevision: string; features: Record<string, CapabilityState>;
};
export type SessionState = 'SIGNED_OUT' | 'BLOCKED' | 'BOOTSTRAP' | 'ELIGIBLE' | 'READ_ONLY';
export type PhotoRequirementState =
  | 'REAL_PHOTO' | 'TEMPORARY_AVATAR_AVAILABLE' | 'TEMPORARY_AVATAR_ACTIVE'
  | 'TEMPORARY_AVATAR_EXPIRED' | 'LEGACY_UNOWNED';
/** Additive server state for the 24h temporary avatar. The server owns the clock. */
export type TemporaryAvatarVM = {
  photoRequirementState: PhotoRequirementState;
  label: 'REAL_PHOTO' | 'TEMPORARY_AVATAR' | 'LEGACY_UNOWNED';
  variant: number | null;
  startedAt: UTC | null;
  expiresAt: UTC | null;
  remainingSeconds: number | null;
  canParticipatePublic: boolean;
  canInitiatePrivate: boolean;
};
export type AuthSession = {
  status: 'loading' | 'signed_out' | 'anonymous_denied' | 'bootstrap' | 'eligible' | 'read_only' | 'blocked' | 'error';
  ownProfileId: ID | null; scopeRevision: string;
  onboarding: OnboardingState | null;
}; // Tokens belong to the Auth adapter, never to a view model.
export type OnboardingState = {
  stage: 'auth_confirmation' | 'age_policy' | 'photo' | 'processing' | 'complete' | 'blocked';
  requirements: Array<{ key: string; satisfied: boolean; requiredVersion: string | null }>;
  photoOperationId: ID | null; photoVersion: ID | null;
  canRetry: boolean; canComplete: boolean; error: Failure | null;
  // Additive fields from the temporary-avatar backend contract. Optional so
  // older adapters keep working; absence never grants participation.
  sessionState?: SessionState;
  temporaryAvatar?: TemporaryAvatarVM | null;
  canParticipate?: boolean;
  canInitiatePrivate?: boolean;
};
export type PhotoPresentation =
  | { kind: 'none'; alt: string; photoVersion: null }
  | { kind: 'blurred'; alt: string; photoVersion: ID; presentationHandle: string;
      canRequestReveal: boolean; revealState: 'none' | 'pending' | 'granted' | 'rejected';
      canOpenOriginal: boolean };
export type AuthorCapabilities = {
  canOpenAuthorProfile: boolean; canRequestPrivateChat: boolean; canStartPrivateChat: boolean;
};
export type AuthorVM = AuthorCapabilities & {
  authorDisplayName: string; authorAvatarPresentation: PhotoPresentation;
  authorProfileId: ID | null; attribution: 'historical_snapshot' | 'canonical';
  /** Comes only from the server's consent-filtered person_card projection. */
  roleBadge?: string | null;
};
export type ProfileVM = {
  id: ID; displayName: string; bio: string | null; city: string | null;
  photo: PhotoPresentation; presence: 'online' | 'offline' | 'hidden' | 'unknown';
  canOpenProfile: boolean; canRequestPrivateChat: boolean;
  canStartPrivateChat: boolean; canBlock: boolean; canReport: boolean;
  /** Server-computed freshness window from profiles.created_at; absent outside people discovery. */
  isNew?: boolean;
  /** Server-authorized badge only; null means no explicit sharing consent. */
  roleBadge?: string | null;
};
export type PersonVM = ProfileVM;
export type EntryProfileVM = {
  role: string | null;
  practices: string[];
  orientation: string | null;
  genderIdentity: string | null;
  shareRoleBadge: boolean;
};
export type OwnProfileVM = ProfileVM & {
  canEdit: boolean;
  onboarding: OnboardingState;
  entryProfile?: EntryProfileVM | null;
  /** Correo de la propia sesión autenticada; jamás expuesto en perfiles ajenos. */
  email?: string | null;
};
export type ProfilePatch = {
  displayName?: string;
  bio?: string | null;
  city?: string | null;
  role?: string;
  practices?: string[];
  orientation?: string | null;
  genderIdentity?: string | null;
  shareRoleBadge?: boolean;
};
export type PreferencesVM = {
  theme: 'light' | 'dark' | 'system'; language: string;
  hiddenFromDiscovery: boolean; showOnlineStatus: boolean; allowPrivateRequests: boolean;
};
export type CountSummary = {
  currentCount: number; historicalCount: number | null; historicalCountVerified: boolean;
};
export type OpinPostVM = AuthorVM & {
  id: ID; content: string; createdAt: UTC; editedAt: UTC | null;
  isHistorical: boolean; displayState: 'live' | 'historical_archive';
  discussionState: 'open' | 'closed'; discussionActivityAt: UTC | null;
  canComment: boolean; canReact: boolean; canLike: boolean; canFavorite: boolean;
  canShare: boolean; canEdit: boolean; canRemove: boolean; canReport: boolean;
  isFavorited: boolean; myLike: boolean; myReactions: string[];
  likeSummary: CountSummary; reactionSummary: Array<CountSummary & { reaction: string }>;
  commentSummary: { visibleCount: number; hasMore: boolean };
};
export type OpinCommentVM = AuthorVM & {
  id: ID; postId: ID; content: string; createdAt: UTC; editedAt: UTC | null;
  isHistorical: boolean; replyToCommentId: ID | null;
  canReply: boolean; canRemove: boolean; canReport: boolean;
};
export type PrivateRequestVM = {
  id: ID; direction: 'incoming' | 'outgoing'; counterparty: PersonVM;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'invalidated';
  reasonCode: string | null; revision: string; createdAt: UTC; expiresAt: UTC | null;
  conversationId: ID | null; canAccept: boolean; canReject: boolean; canCancel: boolean;
};
export type MediaPresentation = { kind: 'image'; presentationHandle: string; alt: string };
export type MessageVM = {
  id: ID; clientId: string | null; conversationId: ID | null; roomId: ID | null;
  author: AuthorVM; content: string | null; media: MediaPresentation | null;
  createdAt: UTC; editedAt: UTC | null; isOwn: boolean; canRemove: boolean; canReport: boolean;
  reply: { messageId: ID; authorName: string; preview: string | null; unavailable: boolean } | null;
  receipt: 'sent' | 'delivered' | 'read' | 'unknown';
};
export type ConversationVM = {
  id: ID; counterparty: PersonVM; lastMessage: MessageVM | null;
  unreadCount: number; canSend: boolean; canReadArchive: boolean;
};
export type NotificationEventName =
  | 'private_message'
  | 'private_request_received'
  | 'private_request_accepted'
  | 'private_request_rejected'
  | 'opin_comment'
  | 'opin_reply'
  | 'opin_reaction'
  | 'essence_reply'
  | 'essence_like'
  | 'essence_repost'
  | 'photo_reveal_request'
  | 'photo_reveal_granted'
  | 'photo_reveal_rejected'
  | 'album_access_changed'
  | 'system_notification';
export type NotificationCategory =
  'messages' | 'private_requests' | 'opin' | 'essences' | 'photo_reveal' | 'album' | 'system';
export type NotificationPriority = 'high' | 'normal' | 'low';
export type NotificationPushState = 'not_queued' | 'queued' | 'sent' | 'suppressed' | 'failed';
export type NotificationIntent = { kind: 'none' }
  | { kind: 'opin'; postId: ID; commentId: ID | null }
  | { kind: 'conversation'; conversationId: ID }
  | { kind: 'request'; requestId: ID }
  | { kind: 'reveal'; requestId: ID }
  | { kind: 'essence'; essenceId: ID }
  | { kind: 'album'; albumId: ID; profileId: ID };
export type NotificationVM = {
  id: ID; title: string; body: string; createdAt: UTC; isRead: boolean;
  event: NotificationEventName; category: NotificationCategory | null;
  intent: NotificationIntent; canMarkRead: boolean; canRemove: boolean;
};
export type InboxItem = {
  id: ID;
  source: 'system' | 'user';
  kind: 'official' | 'like' | 'reply' | 'visit' | 'request';
  title: string;
  preview: string;
  body?: string;
  ctaLabel?: string | null;
  ctaPath?: string | null;
  actor?: { id: ID; displayName: string; avatar?: unknown } | null;
  createdAt: UTC;
  isRead: boolean;
};
/** Per-category preference. In-app and push are independent: disabling push never hides the center. */
export type NotificationCategoryPreference = { inApp: boolean; push: boolean };
export type NotificationPreferencesVM = {
  revision: string;
  globalInApp: boolean;
  globalPush: boolean;
  categories: Record<NotificationCategory, NotificationCategoryPreference>;
  emailChannel: 'not_implemented';
};
/** Only push and per-category switches are mutable here; the in-app center is not user-disabled. */
export type NotificationPreferencesPatch = {
  globalPush?: boolean;
  categories?: Partial<Record<NotificationCategory, Partial<NotificationCategoryPreference>>>;
};
export type PushPlatform = 'android' | 'ios' | 'desktop' | 'unknown';
/** Browser fact, never a backend capability and never gated by certification. */
export type PushPermission = 'unsupported' | 'default' | 'granted' | 'denied';
export type PushUiState = PushPermission | 'subscribed' | 'subscription_invalid'
  | 'disabled_by_user' | 'disabled_by_server';
/** Client -> server only. Keys never travel back to any client. */
export type PushSubscriptionInput = {
  endpoint: string; expirationTime: number | null;
  keys: { p256dh: string; auth: string };
};
/** Safe projection: no endpoint, no p256dh, no auth. */
export type PushSubscriptionVM = {
  id: ID; deviceLabel: string | null; platform: PushPlatform;
  createdAt: UTC; lastSuccessAt: UTC | null; revokedAt: UTC | null;
};
/** Server facts only; the browser permission is supplied locally by the client. */
export type PushStatusVM = {
  pushEnabledByUser: boolean; pushEnabledByServer: boolean;
  vapidPublicKey: string | null; current: PushSubscriptionVM | null;
  subscriptions: PushSubscriptionVM[]; revision: string;
};
export type RoomVM = { id: ID; title: string; description: string | null; canRead: boolean; canSend: boolean };
export type RevealRequestVM = {
  id: ID; direction: 'incoming' | 'outgoing'; counterparty: PersonVM;
  photoVersion: ID; revision: string; state: 'pending' | 'granted' | 'rejected' | 'revoked' | 'invalidated';
  canGrant: boolean; canReject: boolean; canCancel: boolean; canRevoke: boolean;
};
export type PhotoOperation = {
  operationId: ID; photoVersion: ID;
  state: 'pending_upload' | 'processing' | 'ready' | 'failed' | 'retired';
  presentation: PhotoPresentation; error: Failure | null;
};
export type ProductRules = {
  revision: string; opinBody: { min: number; max: number }; commentBody: { min: number; max: number };
  requestMessageMax: number; pageLimitMax: number; reactions: string[];
  reportCategories: string[]; rates: Record<string, { limit: number; windowSeconds: number }>;
};
export type PhotoRules = {
  revision: string; recipeVersion: string; mimeTypes: string[]; maxBytes: number;
  minWidth: number; minHeight: number; maxPixels: number;
};
export type ReportReceipt = { id: ID; createdAt: UTC; status: 'received' | 'reviewing' | 'closed' };
export type OpinReactionReceipt = { postId: ID; reaction: string; active: boolean };
export type OpinInboxMessageReceipt = { id: ID; recipientUserId: ID; postId: ID; createdAt: UTC };
export type NotificationMarkReadReceipt = { updatedCount: number; ids: ID[] };
export type AhoraSummary = {
  opin: Resource<Page<OpinPostVM>>; rooms: Resource<Page<RoomVM>>;
  people: Resource<Page<PersonVM>>; unreadNotifications: Resource<number>;
};
