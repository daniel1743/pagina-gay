import { supabase } from '@/config/supabase';
import {
  getSafePresenceList,
  getSafeProfile,
  getSafeProfileMap,
  getSafeViewerId,
  subscribeSafePolling,
} from '@/services/r25SafeReadService';

const ensureClient = () => {
  if (!supabase) throw new Error('SUPABASE_NOT_CONFIGURED');
  return supabase;
};

const currentUser = async () => {
  const client = ensureClient();
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  if (!data.user?.id) throw new Error('NOT_AUTHENTICATED');
  return data.user;
};

const safeRoomId = (roomId) => String(roomId || '').trim().slice(0, 80);

// R7 will replace this safe polling with a certified safe realtime stream.
const SAFE_PRESENCE_POLL_MS = 30 * 1000;

const ACTIVE_STATE = 'ACTIVE_NOW';

const mapSafePresenceEntry = (userId, state, profile = null) => ({
  id: userId,
  userId,
  username: profile?.displayName || profile?.username || 'Usuario',
  avatar: profile?.avatarUrl || '',
  isPremium: false,
  profileRole: '',
  comuna: profile?.city || '',
  // The only presence information that may reach the browser is the derived
  // state. `isOnline` is a UI projection of ACTIVE_NOW, never a raw column.
  presenceState: state,
  isOnline: state === ACTIVE_STATE,
  estaOnline: state === ACTIVE_STATE,
  connectionStatus: state === ACTIVE_STATE ? 'online' : 'offline',
  // `available_for_chat` is not part of the safe surface; an ACTIVE_NOW peer is
  // the closest safe approximation and keeps the private-chat gate functional.
  availableForChat: state === ACTIVE_STATE,
  lastSeen: null,
  ultimaConexion: null,
  lastSeenMs: 0,
  lastSeenAt: null,
  joinedAt: null,
  source: 'r25_safe_presence_read',
});

export const joinRoom = async (roomId, userData = {}) => {
  const actor = await currentUser();
  const safeId = safeRoomId(roomId);
  if (!safeId) throw new Error('INVALID_ROOM');
  const client = ensureClient();
  const now = new Date().toISOString();
  const { error } = await client.from('room_presence').upsert({
    room_id: safeId,
    user_id: actor.id,
    is_online: true,
    connection_status: 'online',
    available_for_chat: userData.availableForChat === true,
    available_for_chat_expires_at: userData.availableForChat === true ? new Date(Date.now() + 10 * 60 * 1000).toISOString() : null,
    comuna: String(userData.comuna || '').slice(0, 80) || null,
    last_seen_at: now,
  }, { onConflict: 'room_id,user_id' });
  if (error) throw error;
  return { success: true, userId: actor.id };
};

export const leaveRoom = async (roomId) => {
  const actor = await currentUser();
  const { error } = await ensureClient().from('room_presence').update({ is_online: false, connection_status: 'offline', available_for_chat: false, last_seen_at: new Date().toISOString() }).eq('room_id', safeRoomId(roomId)).eq('user_id', actor.id);
  if (error) throw error;
  return { success: true };
};

export const updatePresenceFields = async (roomId, fields = {}) => {
  const actor = await currentUser();
  const safeFields = {};
  if (typeof fields.isOnline === 'boolean' || typeof fields.estaOnline === 'boolean') safeFields.is_online = fields.isOnline ?? fields.estaOnline;
  if (typeof fields.connectionStatus === 'string') safeFields.connection_status = fields.connectionStatus === 'connected' ? 'online' : fields.connectionStatus;
  if (typeof fields.availableForChat === 'boolean') {
    safeFields.available_for_chat = fields.availableForChat;
    safeFields.available_for_chat_expires_at = fields.availableForChat ? new Date(Date.now() + 10 * 60 * 1000).toISOString() : null;
  }
  if (typeof fields.comuna === 'string') safeFields.comuna = fields.comuna.slice(0, 80) || null;
  safeFields.last_seen_at = new Date().toISOString();
  const { error } = await ensureClient().from('room_presence').upsert({ room_id: safeRoomId(roomId), user_id: actor.id, ...safeFields }, { onConflict: 'room_id,user_id' });
  if (error) throw error;
  return { success: true };
};

export const updateUserActivity = async (roomId, options = {}) => updatePresenceFields(roomId, { isOnline: true, connectionStatus: 'online', ...(options || {}) });
export const setAvailabilityForConversation = async (roomId, enabled = true) => updatePresenceFields(roomId, { availableForChat: enabled });
export const setInPrivateChat = async (roomId, partnerId) => { const actor = await currentUser(); const { error } = await ensureClient().from('room_presence').update({ in_private_with: partnerId || null, last_seen_at: new Date().toISOString() }).eq('room_id', safeRoomId(roomId)).eq('user_id', actor.id); if (error) throw error; return { success: true }; };
export const clearInPrivateChat = async (roomId) => setInPrivateChat(roomId, null);

/**
 * Cross-user presence through the safe surface only: derived state plus the
 * allowlisted live profile. No raw `room_presence` read, no timestamp and no
 * `available_for_chat` column can reach this caller.
 */
export const getRoomPresenceUser = async (roomId, userId) => {
  const targetId = String(userId || '').trim();
  if (!targetId) return null;
  const client = ensureClient();
  const viewerId = await getSafeViewerId(client);
  if (!viewerId || viewerId === targetId) return null;
  const states = await getSafePresenceList(client, viewerId);
  const state = states.find((row) => row.userId === targetId)?.state || 'NO_STATUS';
  const profile = await getSafeProfile(client, viewerId, targetId).catch(() => null);
  if (!profile && state === 'NO_STATUS') return null;
  return mapSafePresenceEntry(targetId, state, profile);
};

export const validateUserAvailabilityInRoom = async (roomId, userId) => {
  const entry = await getRoomPresenceUser(roomId, userId);
  return Boolean(entry?.availableForChat);
};

/**
 * Safe 30-second polling replacement for the raw `room_presence` channel.
 * The RPC is viewer-scoped, so the room argument only keys the shared poller:
 * the returned list is every visible, non-blocked peer with an active state.
 * Room scoping and exact activity time are documented losses until R7.
 */
export const subscribeToRoomUsers = (roomId, callback, limitCount = 100) => {
  let active = true;
  let stopPolling = null;
  const roomKey = safeRoomId(roomId);
  const maxRows = Math.max(1, Math.min(Number(limitCount) || 100, 200));

  void (async () => {
    let client;
    let viewerId;
    try {
      client = ensureClient();
      viewerId = await getSafeViewerId(client);
    } catch {
      if (active) callback?.([]);
      return;
    }
    if (!active) return;
    if (!viewerId) {
      callback?.([]);
      return;
    }

    const load = async () => {
      const states = await getSafePresenceList(client, viewerId);
      const ranked = states
        .slice()
        .sort((a, b) => (b.state === ACTIVE_STATE ? 1 : 0) - (a.state === ACTIVE_STATE ? 1 : 0))
        .slice(0, maxRows);
      const profileMap = await getSafeProfileMap(client, viewerId, ranked.map((row) => row.userId));
      return ranked.map((row) => mapSafePresenceEntry(row.userId, row.state, profileMap.get(row.userId)));
    };

    stopPolling = subscribeSafePolling(
      `r25-room-users:${viewerId}:${roomKey}`,
      load,
      (users) => { if (active) callback?.(Array.isArray(users) ? users : []); },
      {
        intervalMs: SAFE_PRESENCE_POLL_MS,
        onError: () => { if (active) callback?.([]); },
      }
    );
  })();

  return () => {
    active = false;
    stopPolling?.();
    stopPolling = null;
  };
};

/**
 * Raw room-scoped presence counts are retired. There is no safe RPC that can
 * produce a per-room online count, so the safe behaviour is an explicit zero
 * rather than a raw count. Consumers of this function are currently disabled;
 * R7 owns the certified replacement.
 */
export const subscribeToMultipleRoomCounts = (roomIds = [], callback) => {
  const safeIds = (Array.isArray(roomIds) ? roomIds : []).map(safeRoomId).filter(Boolean);
  callback?.(Object.fromEntries(safeIds.map((roomId) => [roomId, 0])));
  return () => {};
};

export const subscribeToRoomUserCount = (roomId, callback) => subscribeToMultipleRoomCounts([roomId], (counts) => callback?.(counts[safeRoomId(roomId)] || 0));
export const cleanInactiveUsers = async () => ({ success: true, removed: 0 });
export const filterActiveUsers = (users = []) => users.filter((user) => user?.isOnline === true || user?.estaOnline === true);
export const subscribeToTypingUsers = () => { return () => {}; };
export const updateTypingStatus = async () => ({ success: true });
export const recordGlobalActivity = async () => ({ success: true });
export const subscribeToLastActivity = (callback) => { callback?.(null); return () => {}; };

export default { joinRoom, leaveRoom, updatePresenceFields, updateUserActivity, setAvailabilityForConversation, setInPrivateChat, clearInPrivateChat, getRoomPresenceUser, validateUserAvailabilityInRoom, subscribeToRoomUsers, subscribeToMultipleRoomCounts, subscribeToRoomUserCount, filterActiveUsers };
