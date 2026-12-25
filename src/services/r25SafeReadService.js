/**
 * R2_5 — Safe read adapters.
 *
 * Browser code may only read cross-user profile/presence data through the
 * approved `r25_safe_*` RPCs. There is deliberately no raw-table fallback in
 * this module: an RPC failure resolves to "unavailable"/empty, never to a raw
 * `profiles` or `room_presence` query.
 */

const SAFE_PROFILE_RPC = 'r25_safe_profile_read';
const SAFE_PROFILE_LIST_RPC = 'r25_safe_profile_list';
const SAFE_PRESENCE_RPC = 'r25_safe_presence_read';
const SAFE_TOP_PARTICIPANTS_RPC = 'r25_safe_top_participants';

export const HISTORICAL_AUTHOR_UNAVAILABLE_TEXT = 'Usuario no disponible';

const PRESENCE_STATES = Object.freeze(['ACTIVE_NOW', 'ACTIVE_RECENTLY', 'NO_STATUS']);
const PRESENCE_RANK = Object.freeze({ ACTIVE_NOW: 3, ACTIVE_RECENTLY: 2, NO_STATUS: 1 });

const requireClient = (client) => {
  if (!client || typeof client.rpc !== 'function') throw new Error('SAFE_READ_CLIENT_MISSING');
  return client;
};

const normalizePresenceState = (value) => {
  const state = String(value || '').toUpperCase();
  return PRESENCE_STATES.includes(state) ? state : 'NO_STATUS';
};

const normalizeProfile = (row) => {
  if (!row || typeof row !== 'object') return null;
  return {
    id: row.id,
    username: row.username || null,
    displayName: row.display_name || null,
    avatarUrl: row.avatar_url || null,
    pronouns: row.pronouns || null,
    ageRange: row.age_range || null,
    city: row.city || null,
    bio: row.bio || null,
    interests: Array.isArray(row.interests) ? row.interests : [],
  };
};

const normalizePresence = (row) => {
  if (!row || typeof row !== 'object') return null;
  return { userId: row.user_id || row.id || null, state: normalizePresenceState(row.presence_state || row.state) };
};

/** Identidad autenticada del viewer. Sin sesión no hay lectura cross-user. */
export const getSafeViewerId = async (client) => {
  if (!client || typeof client.auth?.getUser !== 'function') return null;
  try {
    const { data, error } = await client.auth.getUser();
    if (error) return null;
    return data?.user?.id || null;
  } catch {
    return null;
  }
};

export const getSafeProfile = async (client, viewerId, targetId = null) => {
  const api = requireClient(client);
  if (!viewerId) return null;
  const { data, error } = await api.rpc(SAFE_PROFILE_RPC, { viewer_id: viewerId, target_id: targetId });
  if (error) throw error;
  return normalizeProfile(Array.isArray(data) ? data[0] : data);
};

export const getSafeProfiles = async (client, viewerId, targetIds = []) => {
  const ids = [...new Set((Array.isArray(targetIds) ? targetIds : []).filter(Boolean))];
  const rows = await Promise.all(ids.map((id) => getSafeProfile(client, viewerId, id)));
  return rows.filter(Boolean);
};

/**
 * Batch hydration that always produces an entry for every requested id.
 * `null` means the safe surface refused (hidden/blocked/error); callers render
 * the unavailable placeholder. There is no raw fallback.
 */
export const getSafeProfileMap = async (client, viewerId, targetIds = [], options = {}) => {
  const failClosed = options?.failClosed !== false;
  const ids = [...new Set((Array.isArray(targetIds) ? targetIds : []).map((id) => String(id || '').trim()).filter(Boolean))];
  if (!viewerId || !ids.length) return new Map(ids.map((id) => [id, null]));
  const entries = await Promise.all(ids.map(async (id) => {
    try {
      return [id, await getSafeProfile(client, viewerId, id)];
    } catch (error) {
      if (!failClosed) throw error;
      return [id, null];
    }
  }));
  return new Map(entries);
};

export const listSafeProfiles = async (client, viewerId, options = {}) => {
  const api = requireClient(client);
  if (!viewerId) return { data: [], nextCursor: null };
  const pageSize = Math.max(1, Math.min(Number(options.pageSize) || 25, 100));
  const { data, error } = await api.rpc(SAFE_PROFILE_LIST_RPC, {
    viewer_id: viewerId,
    search_text: options.searchText || null,
    city_filter: options.city || null,
    after_username: options.afterUsername || null,
    after_id: options.afterId || null,
    page_size: pageSize,
  });
  if (error) throw error;
  const rows = (Array.isArray(data) ? data : []).map(normalizeProfile).filter(Boolean);
  const last = rows.at(-1);
  return { data: rows, nextCursor: last ? { username: last.username, id: last.id } : null };
};

/** Kept for backward compatibility: derives one presence state for the viewer. */
export const getSafePresence = async (client, userId) => {
  const api = requireClient(client);
  if (!userId) return null;
  const { data, error } = await api.rpc(SAFE_PRESENCE_RPC, { viewer_id: userId });
  if (error) throw error;
  return normalizePresence(Array.isArray(data) ? data[0] : data);
};

/** All visible, non-blocked peers with a derived state. Exact timestamps never leave the server. */
export const getSafePresenceList = async (client, viewerId) => {
  const api = requireClient(client);
  if (!viewerId) return [];
  const { data, error } = await api.rpc(SAFE_PRESENCE_RPC, { viewer_id: viewerId });
  if (error) throw error;
  const byUser = new Map();
  (Array.isArray(data) ? data : []).forEach((row) => {
    const normalized = normalizePresence(row);
    if (!normalized?.userId) return;
    const previous = byUser.get(normalized.userId);
    if (!previous || PRESENCE_RANK[normalized.state] > PRESENCE_RANK[previous.state]) {
      byUser.set(normalized.userId, normalized);
    }
  });
  return [...byUser.values()];
};

export const getSafePresenceStateForUser = async (client, viewerId, targetId) => {
  if (!viewerId || !targetId || viewerId === targetId) return 'NO_STATUS';
  const rows = await getSafePresenceList(client, viewerId);
  return rows.find((row) => row.userId === targetId)?.state || 'NO_STATUS';
};

export const getSafeTopParticipants = async (client, viewerId, roomId = 'principal', limit = 6) => {
  const api = requireClient(client);
  if (!viewerId) return [];
  const { data, error } = await api.rpc(SAFE_TOP_PARTICIPANTS_RPC, {
    viewer_id: viewerId,
    room_id: String(roomId || 'principal').slice(0, 80),
    result_limit: Math.max(1, Math.min(Number(limit) || 6, 20)),
  });
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map((row) => ({
    id: row.id,
    userId: row.id,
    username: row.username || 'Usuario',
    avatar: row.avatar_url || '',
    city: row.city || null,
    messagesCount: Number(row.messages_count || 0),
    activityScore: Number(row.activity_score || 0),
    presenceState: normalizePresenceState(row.presence_state),
    isActive: normalizePresenceState(row.presence_state) === 'ACTIVE_NOW',
  }));
};

const resolveAuthorFromProfile = (profile, authorId) => {
  if (!profile) {
    return { id: authorId || null, name: HISTORICAL_AUTHOR_UNAVAILABLE_TEXT, avatar: null, available: false };
  }
  return {
    id: profile.id || authorId || null,
    name: profile.displayName || profile.username || 'Usuario',
    avatar: profile.avatarUrl || null,
    available: true,
  };
};

/**
 * Historical author resolution. Messages keep their stored `author_id`; only
 * the live, safe, currently-visible profile may supply name/avatar. A blocked,
 * hidden or failed lookup renders the neutral placeholder and never performs a
 * presence lookup.
 */
export const resolveHistoricalAuthor = async (client, viewerId, authorId) => {
  if (!authorId) return resolveAuthorFromProfile(null, null);
  try {
    const profile = viewerId ? await getSafeProfile(client, viewerId, authorId) : null;
    return resolveAuthorFromProfile(profile, authorId);
  } catch {
    return resolveAuthorFromProfile(null, authorId);
  }
};

export const resolveHistoricalAuthors = async (client, viewerId, authorIds = []) => {
  const ids = [...new Set((Array.isArray(authorIds) ? authorIds : []).map((id) => String(id || '').trim()).filter(Boolean))];
  if (!viewerId) return new Map(ids.map((id) => [id, resolveAuthorFromProfile(null, id)]));
  const profiles = await getSafeProfileMap(client, viewerId, ids, { failClosed: true });
  return new Map(ids.map((id) => [id, resolveAuthorFromProfile(profiles.get(id), id)]));
};

/**
 * Legacy single-loader poller. Starts immediately, never overlaps ticks and
 * stops idempotently. Kept because it is the contracted public helper.
 */
export const createSafePolling = (load, intervalMs = 30000, options = {}) => {
  if (typeof load !== 'function') throw new Error('SAFE_POLLING_LOADER_MISSING');
  let stopped = false;
  let running = false;
  const tick = async () => {
    if (stopped || running) return;
    running = true;
    try {
      await load();
    } catch (error) {
      options?.onError?.(error);
    } finally {
      running = false;
    }
  };
  void tick();
  const timer = setInterval(() => { void tick(); }, Math.max(1000, Number(intervalMs) || 30000));
  if (typeof timer?.unref === 'function') timer.unref();
  return () => {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
  };
};

/**
 * Shared poller registry. One timer per key regardless of how many mounted
 * views subscribe; the last unsubscribe clears the timer. This is the guard
 * against duplicate polling timers and overlapping RPC requests.
 */
const sharedPollers = new Map();

export const subscribeSafePolling = (key, load, listener, options = {}) => {
  if (!key) throw new Error('SAFE_POLLING_KEY_MISSING');
  if (typeof load !== 'function') throw new Error('SAFE_POLLING_LOADER_MISSING');
  // A listener may be a plain function (`onValue`) or `{ onValue, onError }`.
  const onValue = typeof listener === 'function' ? listener : listener?.onValue;
  const onError = options?.onError ?? (listener && typeof listener === 'object' ? listener.onError : undefined);
  if (typeof onValue !== 'function') throw new Error('SAFE_POLLING_LISTENER_MISSING');

  let entry = sharedPollers.get(key);
  if (!entry) {
    entry = { key, load, listeners: new Set(), timer: null, running: false, stopped: false, lastValue: undefined, hasValue: false };
    sharedPollers.set(key, entry);

    const emit = (value) => {
      entry.lastValue = value;
      entry.hasValue = true;
      [...entry.listeners].forEach((registered) => {
        if (!entry.listeners.has(registered)) return;
        try {
          registered.onValue?.(value);
        } catch (error) {
          console.error('[SAFE_POLLING] listener error:', error);
        }
      });
    };

    const tick = async () => {
      if (entry.stopped || entry.running) return;
      entry.running = true;
      try {
        const value = await entry.load();
        if (!entry.stopped) emit(value);
      } catch (error) {
        if (!entry.stopped) {
          [...entry.listeners].forEach((registered) => {
            if (!entry.listeners.has(registered)) return;
            try {
              registered.onError?.(error);
            } catch (listenerError) {
              console.error('[SAFE_POLLING] error listener error:', listenerError);
            }
          });
        }
      } finally {
        entry.running = false;
      }
    };

    entry.tick = tick;
    if (options?.immediate !== false) void tick();
    entry.timer = setInterval(() => { void tick(); }, Math.max(1000, Number(options?.intervalMs) || 30000));
    if (typeof entry.timer?.unref === 'function') entry.timer.unref();
  } else if (options?.immediate !== false && entry.hasValue) {
    // A late subscriber receives the current shared snapshot without a new request.
    Promise.resolve().then(() => {
      if (entry.stopped || !entry.listeners.size) return;
      try {
        onValue(entry.lastValue);
      } catch (error) {
        console.error('[SAFE_POLLING] listener error:', error);
      }
    });
  }

  const registration = { onValue, onError };
  entry.listeners.add(registration);

  return () => {
    if (!entry.listeners.has(registration)) return;
    entry.listeners.delete(registration);
    if (entry.listeners.size > 0) return;
    entry.stopped = true;
    if (entry.timer) clearInterval(entry.timer);
    entry.timer = null;
    sharedPollers.delete(entry.key);
  };
};

/** Test-only diagnostics: never exposes loaders or callbacks. */
export const getSafePollingRegistrySnapshot = () => [...sharedPollers.values()].map((entry) => ({
  key: entry.key,
  listeners: entry.listeners.size,
  running: entry.running,
  hasTimer: Boolean(entry.timer),
  stopped: entry.stopped,
}));

/** Test-only reset so lifecycle tests do not leak timers between cases. */
export const resetSafePollingRegistryForTests = () => {
  sharedPollers.forEach((entry) => { if (entry.timer) clearInterval(entry.timer); });
  sharedPollers.clear();
};

export const SAFE_READ_RPC_NAMES = Object.freeze({
  profile: SAFE_PROFILE_RPC,
  profileList: SAFE_PROFILE_LIST_RPC,
  presence: SAFE_PRESENCE_RPC,
  topParticipants: SAFE_TOP_PARTICIPANTS_RPC,
});
