import { demand, hasMethod } from '../../contracts/chat2/result.js';

/** Pulls the existing useAuth value. Owns lifecycle revisions, never auth state. */
export function createAuthBridge({ readAuth, onInvalidate = () => {} } = {}) {
  let closed = false, revision = 0, fingerprint = null, transitioning = false, awaitingLogout = null;
  const raw = () => {
    demand(!closed, 'DISPOSED');
    demand(typeof readAuth === 'function', 'MISSING_DEPENDENCY');
    const source = readAuth();
    demand(source && typeof source === 'object' && typeof source.then !== 'function', 'INVALID_RESPONSE');
    // Provider authReady means "a user exists", while CHAT2 readiness means
    // "initial session resolution completed". Explicit loading owns that boundary.
    // Controlled legacy sources may omit loading only with an explicit boolean signal.
    demand(typeof source.loading === 'boolean' || (source.loading === undefined && typeof source.authReady === 'boolean'), 'INVALID_RESPONSE');
    demand(source.user === null || (source.user && typeof source.user === 'object'), 'INVALID_RESPONSE');
    // Validate provenance from the existing mapper; never convert a legacy identity or select a fallback.
    demand(!source.user || source.user._authProvider === 'supabase', 'FORBIDDEN');
    const loading = typeof source.loading === 'boolean' ? source.loading : !source.authReady;
    return { ...source, loading, authReady: !loading };
  };
  const identity = (source) => JSON.stringify([source.authReady, source.loading, source.user?.id ?? null,
    source.user?.uid ?? null, Boolean(source.user?.isGuest), Boolean(source.user?.isAnonymous)]);
  const invalidate = () => { revision++; onInvalidate(); };
  const synchronize = () => {
    let source;
    try { source = raw(); }
    catch (error) {
      if (fingerprint !== 'unavailable') { fingerprint = 'unavailable'; invalidate(); }
      throw error;
    }
    const next = identity(source);
    if (next !== fingerprint) { fingerprint = next; invalidate(); }
    if (awaitingLogout !== null && next !== awaitingLogout) { awaitingLogout = null; invalidate(); }
    return source;
  };
  return Object.freeze({
    synchronize,
    invalidate,
    getSnapshot() {
      const source = synchronize();
      const pending = transitioning || awaitingLogout !== null;
      return { user: pending ? null : source.user, loading: pending || source.loading,
        authReady: !pending && source.authReady, sessionKey: `chat2-host:${revision}` };
    },
    getScope() { if (closed) return 'disposed'; try { synchronize(); } catch { /* unavailable auth invalidated the prior scope */ } return `chat2-host:${revision}`; },
    hasAction(name) { try { return !transitioning && awaitingLogout === null && hasMethod(synchronize(), name); } catch { return false; } },
    async invoke(name, args) {
      const source = synchronize();
      demand(!transitioning && awaitingLogout === null, 'AUTH_PENDING');
      demand(hasMethod(source, name), 'MISSING_DEPENDENCY');
      const changesSession = ['login', 'register', 'logout'].includes(name);
      const started = identity(source);
      if (changesSession) { transitioning = true; invalidate(); }
      try {
        const result = await source[name](...args);
        // A resolved logout is not proof that React has published the signed-out snapshot.
        if (!closed && name === 'logout' && result === true && identity(raw()) === started) awaitingLogout = started;
        return result;
      } finally {
        if (changesSession) { transitioning = false; if (!closed) { synchronize(); invalidate(); } }
      }
    },
    dispose() { closed = true; transitioning = false; awaitingLogout = null; revision++; },
  });
}
