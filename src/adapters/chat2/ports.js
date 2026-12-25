import { METHOD_CONTRACTS } from '../../contracts/chat2/catalog.js';
import { authoritativeId, confirmed, demand, expectArray, expectSuccess, expectTrue, fail, hasMethod, method, rejectFailure } from '../../contracts/chat2/result.js';
import { mapAuth, mapEsencia, mapFavorite, mapInterest, mapMedia, mapPerson, mapProfile, mapReport } from '../../viewmodels/chat2/models.js';
import { normalizeProfileRole } from '../../config/profileRoles.js';

const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const PROFILE_KEYS = new Set(['username', 'displayName', 'bio', 'age', 'profileRole', 'comuna']);
const REGISTER_KEYS = new Set(['username', 'email', 'password', 'age', 'profileRole', 'comuna', 'communityPolicyAccepted', 'communityPolicyVersion']);
const DESTINATIONS = new Set(['landing', 'login', 'register', 'recover', 'reset', 'legal', 'ahora', 'opin', 'opin-detail', 'chat-rooms', 'chat-room', 'chat-private', 'requests', 'people', 'profile', 'own-profile', 'notifications', 'settings', 'admin', 'not-found']);
const ENTITY_DESTINATIONS = new Set(['opin-detail', 'chat-room', 'chat-private', 'profile', 'legal']);
const exactKeys = (input, allowed) => { demand(input && typeof input === 'object' && !Array.isArray(input)); demand(Object.keys(input).every((key) => allowed.has(key))); };
const nonEmpty = (value, limit) => typeof value === 'string' && value.trim().length > 0 && value.length <= limit;

/**
 * Dependency injection is an engineering composition boundary, not a UI prop.
 * Only bind the existing sources listed in the reference. No selector, SDK,
 * transport, extra subscription registry or certification switch is created here.
 * getSession must provide a current canonical snapshot and a sessionKey that changes
 * on logout/login (including the same user). Do not capture a stale React render.
 */
export function createChat2Ports({ getSession, services = {} } = {}) {
  let disposed = false, uploadSequence = 0;
  const uploads = new Map(), consumedPrompts = new WeakSet(), inFlight = new Set();
  const session = () => {
    demand(typeof getSession === 'function', 'MISSING_DEPENDENCY');
    const snapshot = getSession();
    demand(snapshot && typeof snapshot === 'object', 'AUTH_PENDING');
    return snapshot;
  };
  const sessionScope = () => {
    try {
      const s = session();
      return s.authReady === true && s.loading === false && s.sessionKey ? `${s.sessionKey}:${s.user?.id ?? s.user?.uid ?? ''}` : null;
    } catch { return null; }
  };
  const actor = (registered = true) => {
    const s = session();
    demand(s.authReady === true && s.loading === false, 'AUTH_PENDING');
    demand(nonEmpty(s.sessionKey, 300), 'AUTH_PENDING');
    demand(Boolean(s.user?.id ?? s.user?.uid), 'AUTH_REQUIRED');
    const id = authoritativeId(s.user?.id ?? s.user?.uid);
    demand(!s.user?.id || !s.user?.uid || s.user.id === s.user.uid, 'FORBIDDEN');
    demand(!registered || (!s.user.isGuest && !s.user.isAnonymous), 'AUTH_REQUIRED');
    return { id, snapshot: s };
  };
  const imageFile = (file) => { demand(file && TYPES.has(file.type) && Number.isFinite(file.size) && file.size >= 1 && file.size <= 10 * 1024 * 1024); };
  const imageResponse = (raw) => {
    rejectFailure(raw);
    demand(raw && nonEmpty(raw.bucket, 100) && nonEmpty(raw.path, 1000) && /^https:\/\//i.test(raw.url || '') && TYPES.has(raw.mimeType) && Number.isInteger(raw.size) && raw.size > 0 && raw.size <= 80 * 1024, 'INVALID_RESPONSE');
    return raw;
  };
  const nativeEvent = () => method(services.install, 'getPromptEvent')();
  const installed = () => { const value = method(services.install, 'isInstalled')(); demand(typeof value === 'boolean', 'INVALID_RESPONSE'); return value; };
  const canPrompt = () => {
    try { const event = nativeEvent(); return !installed() && event && typeof event.prompt === 'function' && typeof event.userChoice?.then === 'function' && !consumedPrompts.has(event) ? true : false; }
    catch { return false; }
  };

  async function execute(contract, input) {
    const { port, name } = contract;
    const key = `${port}.${name}`;
    demand(!disposed, 'DISPOSED');
    if (contract.blocked) demand(false, contract.blocked);
    const identity = contract.auth === 'public' ? null : actor(contract.auth === 'member');
    const scope = identity ? sessionScope() : null;
    const invoke = (...args) => method(services[contract.dependency], contract.method)(...args);
    let output;
    switch (key) {
      case 'auth.getSnapshot': output = mapAuth(session()); break;
      case 'policy.getSnapshot': output = mapAuth(session()).communityPolicy; break;
      case 'auth.login': {
        const s = session(); demand(s.authReady === true && s.loading === false, 'AUTH_PENDING');
        exactKeys(input, new Set(['email', 'password']));
        demand(nonEmpty(input.email, 320) && nonEmpty(input.password, 1000));
        output = expectTrue(rejectFailure(await invoke(input.email, input.password))); break;
      }
      case 'auth.register': {
        const s = session(); demand(s.authReady === true && s.loading === false, 'AUTH_PENDING');
        exactKeys(input, REGISTER_KEYS);
        demand(nonEmpty(input.username, 40) && nonEmpty(input.email, 320) && typeof input.password === 'string' && input.password.length >= 6 && input.password.length <= 1000);
        demand(Number.isInteger(input.age) && input.age >= 18 && input.age <= 120);
        const profileRole = normalizeProfileRole(input.profileRole); demand(Boolean(profileRole));
        demand(input.communityPolicyAccepted === true && nonEmpty(input.communityPolicyVersion, 40));
        demand(input.comuna === undefined || input.comuna === null || typeof input.comuna === 'string');
        const raw = await invoke({ ...input, profileRole });
        demand(raw !== false, 'REGISTRATION_UNCONFIRMED');
        output = expectTrue(rejectFailure(raw)); break;
      }
      case 'auth.logout': output = expectTrue(rejectFailure(await invoke())); uploads.clear(); break;
      case 'profile.getOwn': output = mapProfile(identity.snapshot.user); break;
      case 'profile.updateOwn': {
        exactKeys(input, PROFILE_KEYS); demand(Object.keys(input).length > 0);
        if ('age' in input) demand(input.age === null || (Number.isInteger(input.age) && input.age >= 18 && input.age <= 120));
        const limits = { username: 40, displayName: 120, bio: 800, comuna: 80 };
        for (const [field, limit] of Object.entries(limits)) if (field in input) demand((input[field] === null && field !== 'username') || (typeof input[field] === 'string' && input[field].length <= limit && (field !== 'username' || input[field].trim().length > 0)));
        const patch = { ...input };
        if ('profileRole' in patch) { patch.profileRole = normalizeProfileRole(patch.profileRole); demand(Boolean(patch.profileRole)); }
        output = expectTrue(rejectFailure(await invoke(patch))); break;
      }
      case 'profile.setAvatar': {
        exactKeys(input, new Set(['mediaRef']));
        const upload = uploads.get(authoritativeId(input.mediaRef));
        demand(upload?.scope === scope && upload?.ownerId === identity.id, 'FORBIDDEN');
        output = expectTrue(rejectFailure(await invoke({ avatar: upload.metadata.url }))); break;
      }
      case 'media.validateImage': {
        exactKeys(input, new Set(['file'])); imageFile(input.file);
        const raw = rejectFailure(await invoke(input.file)); demand(raw?.valid === true, 'NOT_CONFIRMED');
        output = { valid: true, mimeType: input.file.type, size: input.file.size }; break;
      }
      case 'media.uploadAvatar': {
        exactKeys(input, new Set(['file'])); imageFile(input.file);
        const metadata = imageResponse(await invoke(input.file, identity.id));
        demand(metadata.path.startsWith(`${identity.id}/`), 'INVALID_RESPONSE');
        // Owner/session are checked again after the asynchronous call before retaining a reference.
        demand(!disposed, 'DISPOSED');
        demand(sessionScope() === scope, 'SESSION_CHANGED');
        const ref = `upload:${++uploadSequence}`;
        uploads.set(ref, { metadata, scope, ownerId: identity.id });
        output = mapMedia(metadata, ref); break;
      }
      case 'people.listBaulCards': {
        exactKeys(input ?? {}, new Set(['limit']));
        const limit = input?.limit ?? 100; demand(Number.isInteger(limit) && limit >= 1 && limit <= 120);
        output = expectArray(rejectFailure(await invoke(identity.id, limit))).map(mapPerson); break;
      }
      case 'people.getFavorites': output = expectArray(rejectFailure(await invoke(identity.id))).map(mapFavorite); break;
      case 'people.addFavorite': case 'people.removeFavorite': {
        exactKeys(input, new Set(['personId'])); const targetId = authoritativeId(input.personId);
        demand(targetId !== identity.id);
        output = expectSuccess(rejectFailure(await invoke(identity.id, targetId))); break;
      }
      case 'people.addBaulInterest': {
        exactKeys(input, new Set(['personId'])); const targetId = authoritativeId(input.personId);
        demand(targetId !== identity.id);
        const result = rejectFailure(await invoke(targetId));
        output = mapInterest(result, targetId); demand(output.interested === true, 'NOT_CONFIRMED'); break;
      }
      case 'safety.block': case 'safety.unblock': {
        exactKeys(input, new Set(name === 'block' ? ['personId', 'reason'] : ['personId']));
        const targetId = authoritativeId(input.personId); demand(targetId !== identity.id);
        if (input.reason !== undefined) demand(typeof input.reason === 'string' && input.reason.length <= 1000);
        output = expectTrue(rejectFailure(await invoke(identity.id, targetId, ...(name === 'block' ? [{ reason: input.reason || null }] : [])))); break;
      }
      case 'safety.report': {
        exactKeys(input, new Set(['targetType', 'targetId', 'personId', 'reason', 'details']));
        demand(['user', 'public-message', 'private-message'].includes(input.targetType), 'UNSUPPORTED');
        const targetId = authoritativeId(input.targetId);
        demand(nonEmpty(input.reason, 120));
        demand(input.details === undefined || (typeof input.details === 'string' && input.details.length <= 1000));
        const payload = { reason: input.reason, description: input.details || input.reason };
        if (input.targetType === 'user') {
          demand(input.personId === undefined || input.personId === targetId);
          payload.reportedUserId = targetId;
        } else {
          payload.reportedUserId = authoritativeId(input.personId);
          payload[input.targetType === 'public-message' ? 'messageId' : 'privateMessageId'] = targetId;
        }
        const id = rejectFailure(await invoke(payload));
        output = { id: authoritativeId(id), status: 'open' }; break;
      }
      case 'safety.listOwnReports': output = expectArray(rejectFailure(await invoke(identity.id))).map(mapReport); break;
      case 'security.getActivityVerification': {
        const raw = rejectFailure(await invoke(identity.id)); demand(raw && typeof raw === 'object', 'UNOBSERVABLE_READ');
        demand(typeof raw.verified === 'boolean', 'INVALID_RESPONSE');
        output = { kind: 'activity', verified: raw.verified,
          consecutiveDays: Number.isInteger(raw.consecutiveDays) && raw.consecutiveDays >= 0 ? raw.consecutiveDays : null };
        break;
      }
      case 'ahora.createEsencia': {
        exactKeys(input, new Set(['body'])); demand(nonEmpty(input.body, 300) && input.body.trim().length >= 3);
        const user = identity.snapshot.user;
        const row = rejectFailure(await invoke(identity.id, user.username, user.avatar, input.body));
        output = mapEsencia(row); demand(output.authorId === identity.id, 'INVALID_RESPONSE'); break;
      }
      case 'navigation.intent': {
        exactKeys(input, new Set(['destination', 'entityId'])); demand(DESTINATIONS.has(input.destination));
        if (ENTITY_DESTINATIONS.has(input.destination)) authoritativeId(input.entityId);
        else demand(input.entityId === undefined);
        output = { destination: input.destination, entityId: input.entityId ?? null }; break;
      }
      case 'navigation.getTheme': {
        const value = rejectFailure(await invoke());
        demand(['light', 'dark'].includes(value?.theme), 'INVALID_RESPONSE'); output = { theme: value.theme, persistsDarkOnReload: false }; break;
      }
      case 'install.getSnapshot': output = { canPrompt: canPrompt(), installed: installed() }; break;
      case 'install.prompt': {
        demand(canPrompt(), 'UNSUPPORTED'); const event = nativeEvent();
        // Consume before awaiting to prevent double prompt. No invented installation success.
        consumedPrompts.add(event); rejectFailure(await event.prompt());
        const choice = rejectFailure(await event.userChoice);
        demand(['accepted', 'dismissed'].includes(choice?.outcome), 'INVALID_RESPONSE');
        output = { outcome: choice.outcome, installed: installed() }; break;
      }
      default: demand(false, 'UNSUPPORTED');
    }
    demand(!disposed, 'DISPOSED');
    if (identity && key !== 'auth.logout') demand(sessionScope() === scope, 'SESSION_CHANGED');
    return output;
  }

  function available(contract) {
    if (disposed || contract.blocked) return false;
    try {
      if (contract.auth !== 'public') actor(contract.auth === 'member');
      if (contract.dependency && !hasMethod(services[contract.dependency], contract.method)) return false;
      if (contract.port === 'install') {
        if (!hasMethod(services.install, 'isInstalled')) return false;
        if (contract.name === 'prompt') return canPrompt();
      }
      if (contract.port === 'auth' && ['login', 'register'].includes(contract.name)) { const s = session(); return s.authReady === true && s.loading === false; }
      if (['auth.getSnapshot', 'policy.getSnapshot'].includes(`${contract.port}.${contract.name}`)) return typeof getSession === 'function';
      return true;
    } catch { return false; }
  }
  const extras = {
    profile: { hasPhotoAlbum: false, hasPhotoLikes: false, hasPrivateReceivedComments: false },
    people: { canRemoveBaulInterest: false },
    requests: { hasExpiration: false, hasCompleteSentList: false },
    privateChat: { canCreateConversation: false, canReactPrivately: false, canFavoriteConversation: false },
    preferences: { hasPushSupabase: false, hasGranularPrivacyEnforcement: false },
    security: { hasIdentityVerification: false, hasSessionInventory: false },
    safety: { hasReportEvidenceUpload: false, canReportOpin: false, canCancelRequestsOnBlock: false },
    media: { hasByteProgress: false, canAbortInFlight: false, hasPersistentMediaRefs: false },
  };
  const ports = {};
  const reads = new Set(['getSnapshot', 'getOwn', 'getFavorites', 'listBaulCards', 'listOwnReports', 'getActivityVerification', 'getTheme', 'intent', 'validateImage']);
  for (const contract of METHOD_CONTRACTS) {
    ports[contract.port] ??= {};
    ports[contract.port][contract.name] = async (input) => {
      const key = `${contract.port}.${contract.name}`;
      const mutation = !reads.has(contract.name);
      if (mutation && inFlight.has(key)) return fail('BUSY');
      if (mutation) inFlight.add(key);
      try { return await confirmed(() => execute(contract, input), (value) => value); }
      finally { inFlight.delete(key); }
    };
  }
  for (const [port, object] of Object.entries(ports)) {
    object.getCapabilities = () => Object.freeze({ ...Object.fromEntries(METHOD_CONTRACTS.filter((c) => c.port === port).map((c) => [c.capability, available(c)])), ...extras[port] });
    Object.freeze(object);
  }
  return Object.freeze({ ...ports,
    dispose() { disposed = true; uploads.clear(); },
  });
}
