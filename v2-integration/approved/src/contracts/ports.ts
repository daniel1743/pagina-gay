import type * as M from './models.js';

/** These names are CLIENT PORTS, never assumed RPC/HTTP endpoint names. */
type Op<I, O> = { input: I; output: O };
type Target = { profileId: M.ID };
type Post = { postId: M.ID };
type Conversation = { conversationId: M.ID };
type Room = { roomId: M.ID };
type RequestDecision = { requestId: M.ID; expectedRevision: string } & M.Mutation;
type MessageInput = M.Mutation & {
  clientId: string; content: string | null; mediaObjectId: M.ID | null;
  replyToMessageId: M.ID | null;
}; // No caller-supplied author, media path, MIME claim or reply snapshot.
export interface Operations {
  'app.getAvailability': Op<void, M.ProductAvailability>;
  'app.getRules': Op<void, M.ProductRules>;
  'auth.getState': Op<void, M.AuthSession>;
  'auth.signIn': Op<{ email: string; password: string }, M.AuthSession>;
  'auth.signUp': Op<{ email: string; password: string; displayName: string; registrationLegal?: M.RegistrationLegalIntent }, { confirmationRequired: boolean }>;
  'auth.signOut': Op<void, M.Confirmed>;
  'auth.requestRecovery': Op<{ email: string }, M.Confirmed>;
  'auth.completeRecovery': Op<{ password: string }, M.Confirmed>;
  'onboarding.getState': Op<void, M.OnboardingState>;
  'onboarding.acceptPolicyAge': Op<M.Mutation & { policyVersion: string; ageRuleVersion: string; ageAttestation: boolean }, M.OnboardingState>;
  'legal.acceptDocument': Op<M.Mutation & { documentType: M.LegalDocumentType; acceptanceSource?: M.LegalAcceptanceSource }, M.LegalAcceptanceReceipt>;
  'legal.getAcceptanceState': Op<void, M.LegalAcceptanceState>;
  'onboarding.complete': Op<M.Mutation & { expectedPhotoVersion: M.ID }, M.OnboardingState>;
  'profile.getOwn': Op<void, M.OwnProfileVM>;
  'profile.get': Op<Target, M.ProfileVM>;
  'profile.updateOwn': Op<M.Mutation & { patch: M.ProfilePatch }, M.OwnProfileVM>;
  'people.list': Op<M.PageInput & { city?: string }, M.Page<M.PersonVM>>;
  'ahora.getSummary': Op<void, M.AhoraSummary>;
  'opin.list': Op<M.PageInput & { mode: 'all' | 'live' | 'historical' }, M.Page<M.OpinPostVM>>;
  'opin.get': Op<Post, M.OpinPostVM>;
  'opin.create': Op<M.Mutation & { content: string }, M.OpinPostVM>;
  'opin.update': Op<M.Mutation & Post & { content: string }, M.OpinPostVM>;
  'opin.setState': Op<M.Mutation & Post & { discussionState: 'open' | 'closed' }, M.OpinPostVM>;
  'opin.remove': Op<M.Mutation & Post, M.Confirmed>;
  'opin.listComments': Op<M.PageInput & Post, M.Page<M.OpinCommentVM>>;
  'opin.addComment': Op<M.Mutation & Post & { content: string }, M.OpinCommentVM>;
  'opin.reply': Op<M.Mutation & Post & { parentCommentId: M.ID; content: string }, M.OpinCommentVM>;
  'opin.removeComment': Op<M.Mutation & { commentId: M.ID }, M.Confirmed>;
  'opin.setLike': Op<M.Mutation & Post & { desired: boolean }, M.OpinPostVM>;
  'opin.setReaction': Op<M.Mutation & Post & { reaction: string; desired: boolean }, M.OpinReactionReceipt>;
  'opin.sendInboxMessage': Op<M.Mutation & { recipientUserId: M.ID; postId: M.ID; content: string }, M.OpinInboxMessageReceipt>;
  'opin.setFavorite': Op<M.Mutation & Post & { desired: boolean }, M.OpinPostVM>;
  'opin.listFavorites': Op<M.PageInput, M.Page<M.OpinPostVM>>;
  'opin.shareIntent': Op<Post, { postId: M.ID; internalRoute: string }>;
  'requests.list': Op<M.PageInput & { direction: 'incoming' | 'outgoing' }, M.Page<M.PrivateRequestVM>>;
  'requests.send': Op<M.Mutation & Target & { message: string }, M.PrivateRequestVM>;
  'requests.respond': Op<RequestDecision & { decision: 'accept' | 'reject' }, M.PrivateRequestVM>;
  'requests.cancel': Op<RequestDecision, M.PrivateRequestVM>;
  'privateChat.list': Op<M.PageInput, M.Page<M.ConversationVM>>;
  'privateChat.open': Op<Conversation, M.ConversationVM>;
  'privateChat.getMessages': Op<M.PageInput & Conversation, M.Page<M.MessageVM>>;
  'privateChat.send': Op<MessageInput & Conversation, M.MessageVM>;
  'privateChat.markDelivered': Op<M.Mutation & Conversation & { messageIds: M.ID[] }, M.Confirmed>;
  'privateChat.markRead': Op<M.Mutation & Conversation & { messageIds: M.ID[] }, M.Confirmed>;
  'rooms.list': Op<M.PageInput, M.Page<M.RoomVM>>;
  'rooms.listMessages': Op<M.PageInput & Room, M.Page<M.MessageVM>>;
  'rooms.send': Op<MessageInput & Room, M.MessageVM>;
  'rooms.deleteMessage': Op<M.Mutation & { messageId: M.ID }, M.Confirmed>;
  'presence.join': Op<M.Mutation & Room, { leaseId: M.ID; expiresAt: M.UTC }>;
  'presence.heartbeat': Op<M.Mutation & { leaseId: M.ID }, { expiresAt: M.UTC }>;
  'presence.leave': Op<M.Mutation & { leaseId: M.ID }, M.Confirmed>;
  'notifications.list': Op<M.PageInput, M.Page<M.NotificationVM>>;
  'notifications.markRead': Op<M.Mutation & { ids: M.ID[] }, M.NotificationMarkReadReceipt>;
  'notifications.markAllRead': Op<M.Mutation & { before: M.UTC }, { updatedCount: number; readAt: M.UTC }>;
  'systemMessages.list': Op<M.PageInput, M.Page<M.InboxItem>>;
  'systemMessages.markRead': Op<{ id: M.ID }, { id: M.ID; isRead: true }>;
  'preferences.get': Op<void, M.PreferencesVM>;
  'preferences.updatePrivacy': Op<M.Mutation & { patch: Pick<M.PreferencesVM, 'hiddenFromDiscovery' | 'showOnlineStatus' | 'allowPrivateRequests'> }, M.PreferencesVM>;
  'preferences.updateTheme': Op<M.Mutation & { theme: M.PreferencesVM['theme'] }, M.PreferencesVM>;
  'notificationPreferences.read': Op<void, M.NotificationPreferencesVM>;
  'notificationPreferences.update': Op<M.Mutation & { patch: M.NotificationPreferencesPatch }, M.NotificationPreferencesVM>;
  'push.subscribe': Op<M.Mutation & { subscription: M.PushSubscriptionInput; deviceLabel: string | null; platform: M.PushPlatform }, M.PushSubscriptionVM>;
  'push.unsubscribe': Op<M.Mutation & { endpoint: string }, M.Confirmed>;
  'push.subscriptionStatus': Op<{ endpoint: string | null }, M.PushStatusVM>;
  'safety.block': Op<M.Mutation & Target, M.Confirmed>;
  'safety.unblock': Op<M.Mutation & Target, M.Confirmed>;
  'safety.listBlocked': Op<M.PageInput, M.Page<M.PersonVM>>;
  'safety.report': Op<M.Mutation & { targetType: 'profile' | 'opin' | 'comment' | 'message'; targetId: M.ID; category: string; details: string }, M.ReportReceipt>;
  'safety.listOwnReports': Op<M.PageInput, M.Page<M.ReportReceipt>>;
  'photo.getRules': Op<void, M.PhotoRules>;
  'photo.beginUpload': Op<M.Mutation & { byteSize: number; mimeType: string }, M.PhotoOperation>;
  'photo.upload': Op<M.Mutation & { operationId: M.ID; bytes: Blob }, M.PhotoOperation>;
  'photo.getOperation': Op<{ operationId: M.ID }, M.PhotoOperation>;
  'photo.activate': Op<M.Mutation & { operationId: M.ID; expectedPhotoVersion: M.ID | null }, M.PhotoOperation>;
  'photo.cancel': Op<M.Mutation & { operationId: M.ID }, M.PhotoOperation>;
  'photo.readBlurred': Op<{ presentationHandle: string; photoVersion: M.ID }, Blob>;
  'photo.requestReveal': Op<M.Mutation & Target & { photoVersion: M.ID }, M.RevealRequestVM>;
  'photo.listRevealRequests': Op<M.PageInput & { direction: 'incoming' | 'outgoing' }, M.Page<M.RevealRequestVM>>;
  'photo.respondReveal': Op<RequestDecision & { decision: 'grant' | 'reject' }, M.RevealRequestVM>;
  'photo.cancelReveal': Op<RequestDecision, M.RevealRequestVM>;
  'photo.revokeReveal': Op<RequestDecision, M.RevealRequestVM>;
  'photo.readOriginal': Op<{ presentationHandle: string; photoVersion: M.ID; range: string | null }, Blob>;
}
export type Operation = keyof Operations;
export type Input<K extends Operation> = Operations[K]['input'];
export type Output<K extends Operation> = Operations[K]['output'];
export type RequestContext = { scopeRevision: string; signal?: AbortSignal };
export type StreamEvent =
  | { kind: 'auth'; scopeRevision: string; session: M.AuthSession }
  | { kind: 'invalidate'; scopeRevision: string; resourceId: M.ID | null; revision: string };
export type Stream =
  | { kind: 'auth' }
  | { kind: 'conversation'; conversationId: M.ID }
  | { kind: 'room' | 'presence'; roomId: M.ID }
  | { kind: 'notifications' | 'opin' | 'requests' | 'reveal' };
export type StreamCallbacks = {
  onEvent(event: StreamEvent): void;
  onStatus(status: 'connecting' | 'connected' | 'reconnecting' | 'closed'): void;
  onError(error: M.Failure): void;
};
export type Subscription = { unsubscribe(): void };
export interface Ports {
  invoke<K extends Operation>(operation: K, input: Input<K>, context: RequestContext): Promise<M.Result<Output<K>>>;
  subscribe(stream: Stream, callbacks: StreamCallbacks, context: RequestContext): M.Result<Subscription>;
}
