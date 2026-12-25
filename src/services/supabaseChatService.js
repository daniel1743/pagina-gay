import { supabase } from '@/config/supabase';
import { refreshSignedMediaUrl } from '@/services/supabaseMediaService';
import {
  getSafeViewerId,
  resolveHistoricalAuthor,
  resolveHistoricalAuthors,
} from '@/services/r25SafeReadService';

const MAX_MESSAGE_LENGTH = 2000;
const MAX_IMAGE_SIZE = 140 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DEFAULT_REACTION_COUNTS = { like: 0, dislike: 0, fire: 0, heart: 0, devil: 0 };

const ensureClient = () => {
  if (!supabase) throw new Error('SUPABASE_NOT_CONFIGURED');
  return supabase;
};

const normalizeReplyTo = (value) => {
  if (!value || typeof value !== 'object') return null;
  const messageId = String(value.messageId || value.id || '').trim();
  if (!messageId) return null;
  return {
    messageId: messageId.slice(0, 120),
    username: String(value.username || 'Usuario').slice(0, 80),
    content: String(value.content || '').slice(0, 500),
    type: String(value.type || 'text').slice(0, 20),
  };
};

const normalizeReactionCounts = (rows = []) => {
  const counts = { ...DEFAULT_REACTION_COUNTS };
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const reaction = String(row?.reaction || '').trim();
    if (!reaction) return;
    counts[reaction] = (counts[reaction] || 0) + 1;
  });
  return counts;
};

const normalizeMessage = (row = {}, author = null, replyTarget = null) => {
  const safeAuthor = author || { name: 'Usuario no disponible', avatar: null, available: false };
  const mediaPath = row.media_path || null;
  const mediaBucket = row.media_bucket || null;
  const timestamp = row.created_at || row.timestamp || new Date().toISOString();

  const target = replyTarget || row.reply_message || null;
  const replyToId = row.reply_to_id || row.replyToId || (row.reply_to && typeof row.reply_to === 'object' && (row.reply_to.messageId || row.reply_to.id)) || null;

  let replyTo = null;
  if (replyToId) {
    const targetAuthor = target?.historical_author?.legacy_display_name || target?.username || 'Usuario';
    replyTo = {
      id: String(replyToId).slice(0, 120),
      messageId: String(replyToId).slice(0, 120),
      username: String(targetAuthor).slice(0, 80),
      content: String(target?.content || '').slice(0, 500),
      type: String(target?.message_type || target?.type || 'text').slice(0, 20),
    };
  } else if (row.reply_to || row.replyTo) {
    replyTo = normalizeReplyTo(row.reply_to || row.replyTo);
  }

  return {
    id: row.id,
    // A5.1G — `client_id` es la clave de correlación optimista/real que usa la sala
    // para no duplicar el mensaje propio cuando llega el eco de Realtime.
    clientId: row.client_id || row.clientId || null,
    client_id: row.client_id || row.clientId || null,
    roomId: row.room_id,
    room_id: row.room_id,
    userId: row.author_id || row.user_id || null,
    user_id: row.author_id || row.user_id || null,
    senderUid: row.author_id || row.user_id || null,
    sender_uid: row.author_id || row.user_id || null,
    username: safeAuthor.name,
    avatar: safeAuthor.available ? (safeAuthor.avatar || null) : null,
    authorAvailable: safeAuthor.available === true,
    content: row.content || '',
    type: row.message_type || row.type || 'text',
    messageType: row.message_type || row.type || 'text',
    mediaPath,
    mediaBucket,
    mediaMime: row.media_mime || null,
    mediaSize: row.media_size || null,
    timestamp,
    timestampMs: new Date(timestamp).getTime(),
    createdAt: timestamp,
    editedAt: row.edited_at || null,
    deletedAt: row.deleted_at || null,
    replyTo,
    reply_to: replyTo,
    reply_to_id: replyToId,
    reactions: normalizeReactionCounts(row.reactions || []),
  };
};

const hydrateMessageReactions = async (messages = []) => {
  const list = Array.isArray(messages) ? messages : [];
  const ids = [...new Set(list.map((message) => message?.id).filter(Boolean))];
  if (!ids.length) return list;
  try {
    const client = ensureClient();
    const { data, error } = await client
      .from('message_reactions')
      .select('message_id, reaction')
      .in('message_id', ids);
    if (error) {
      // Fail-soft: if table message_reactions is missing (e.g. PGRST205) or error in schema cache,
      // preserve base messages with neutral zero reaction counts.
      return list.map((message) => ({
        ...message,
        reactions: normalizeReactionCounts([]),
      }));
    }
    const byMessage = new Map();
    (data || []).forEach((row) => {
      const rows = byMessage.get(row.message_id) || [];
      rows.push(row);
      byMessage.set(row.message_id, rows);
    });
    return list.map((message) => ({
      ...message,
      reactions: normalizeReactionCounts(byMessage.get(message.id) || []),
    }));
  } catch (error) {
    return list.map((message) => ({
      ...message,
      reactions: normalizeReactionCounts([]),
    }));
  }
};

const hydrateMessageMediaUrl = async (message) => {
  if (!message || message.type !== 'image' || !message.mediaPath || !message.mediaBucket) return message;
  try {
    const url = await refreshSignedMediaUrl(message.mediaBucket, message.mediaPath, 60 * 60);
    return url ? { ...message, content: url } : message;
  } catch {
    return message;
  }
};

const getCurrentUser = async () => {
  const client = ensureClient();
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  return data.user;
};

const extractReplyToId = (input = {}) => {
  if (!input) return null;
  if (typeof input.reply_to_id === 'string' && input.reply_to_id.trim()) {
    return input.reply_to_id.trim();
  }
  const reply = input.replyTo || input.reply_to;
  if (reply && typeof reply === 'object') {
    const id = reply.messageId || reply.id || reply.message_id;
    if (typeof id === 'string' && id.trim()) return id.trim();
  }
  if (typeof reply === 'string' && reply.trim()) {
    return reply.trim();
  }
  return null;
};

const validateMessagePayload = (messageData = {}) => {
  const content = String(messageData.content ?? '').trim();
  const type = messageData.type === 'image' ? 'image' : 'text';
  const replyToId = extractReplyToId(messageData);
  if (type === 'text' && (!content || content.length > MAX_MESSAGE_LENGTH)) {
    throw new Error('INVALID_MESSAGE_CONTENT');
  }
  if (type === 'image') {
    const media = Array.isArray(messageData.media) ? messageData.media[0] : (messageData.media || {});
    const mime = String(messageData.mediaMime || messageData.mimeType || media.mediaMime || media.mimeType || media.contentType || '').toLowerCase();
    const size = Number(messageData.mediaSize || messageData.size || media.mediaSize || media.size || media.sizeBytes || 0);
    const path = String(messageData.mediaPath || messageData.path || media.mediaPath || media.path || '').trim();
    const bucket = String(messageData.mediaBucket || messageData.bucket || media.mediaBucket || media.bucket || 'chat-public').trim();
    if (!path || !ALLOWED_IMAGE_TYPES.has(mime) || !Number.isInteger(size) || size < 1 || size > MAX_IMAGE_SIZE) {
      throw new Error('INVALID_CHAT_IMAGE');
    }
    return {
      content: 'Imagen',
      message_type: 'image',
      media_path: path.slice(0, 500),
      media_bucket: bucket.slice(0, 80),
      media_mime: mime,
      media_size: size,
      reply_to_id: replyToId,
    };
  }
  return {
    content,
    message_type: 'text',
    media_path: null,
    media_bucket: null,
    media_mime: null,
    media_size: null,
    reply_to_id: replyToId,
  };
};

export const resolveReplyTargets = async (client, rows = []) => {
  const rowList = Array.isArray(rows) ? rows : [];
  const byId = new Map(rowList.map((r) => [r.id, r]));
  const missingIds = [];
  for (const row of rowList) {
    const replyId = row.reply_to_id;
    if (replyId && !row.reply_message && !byId.has(replyId)) {
      missingIds.push(replyId);
    }
  }
  if (missingIds.length > 0 && client) {
    try {
      const { data } = await client
        .from('messages')
        .select('*')
        .in('id', [...new Set(missingIds)]);
      (data || []).forEach((row) => byId.set(row.id, row));
    } catch {
      // Best-effort lookup: fail-soft if query fails
    }
  }
  return byId;
};

const selectMessage = '*, reply_message:messages!reply_to_id(*)';

/**
 * Resolves the stored `author_id` of every row through the safe surface only.
 * Messages, author_id and timestamps are never rewritten. A hidden, blocked or
 * unresolved author becomes the neutral placeholder.
 */
const resolveAuthorsForRows = async (rows = []) => {
  const client = ensureClient();
  const viewerId = await getSafeViewerId(client);
  const authors = await resolveHistoricalAuthors(
    client,
    viewerId,
    (Array.isArray(rows) ? rows : []).map((row) => row.author_id)
  );
  return { client, viewerId, authors };
};

export const sendMessage = async (roomId, messageData = {}) => {
  try {
    const client = ensureClient();
    const user = await getCurrentUser();
    if (!user?.id) throw new Error('NOT_AUTHENTICATED');
    const safeRoomId = String(roomId || '').trim().slice(0, 80);
    if (!safeRoomId) throw new Error('INVALID_ROOM');
    const payload = validateMessagePayload(messageData);
    const clientId = String(messageData.clientId || messageData.id || crypto.randomUUID()).slice(0, 160);

    const { data, error } = await client
      .from('messages')
      .insert({
        room_id: safeRoomId,
        author_id: user.id,
        client_id: clientId,
        ...payload,
      })
      .select(selectMessage)
      .single();
    if (error) throw error;
    const author = await resolveHistoricalAuthor(client, user.id, data.author_id || user.id);
    return { message: await hydrateMessageMediaUrl(normalizeMessage(data, author)), error: null };
  } catch (error) {
    return { message: null, error };
  }
};

const removeMediaAssets = async (assets = []) => {
  const client = ensureClient();
  const grouped = new Map();
  (Array.isArray(assets) ? assets : []).forEach((asset) => {
    if (!asset?.bucket || !asset?.path) return;
    const paths = grouped.get(asset.bucket) || [];
    paths.push(asset.path);
    grouped.set(asset.bucket, paths);
  });
  await Promise.all([...grouped.entries()].map(([bucket, paths]) => client.storage.from(bucket).remove(paths).catch(() => null)));
};

export const deleteMessageWithMedia = async (roomId, messageId, options = {}) => {
  const client = ensureClient();
  const user = await getCurrentUser();
  if (!user?.id || !messageId) throw new Error('INVALID_MESSAGE_DELETE');
  if (options?.isAdmin) {
    const { data, error } = await client.rpc('admin_delete_public_message', { target_room_id: String(roomId || '').trim(), target_message_id: messageId });
    if (error) throw error;
    await removeMediaAssets(data?.media || []);
    return { success: true, deletedCount: Number(data?.deletedCount || 0) };
  }
  const { data: message, error: readError } = await client.from('messages').select('id, author_id, media_path, media_bucket').eq('id', messageId).eq('room_id', String(roomId || '').trim()).maybeSingle();
  if (readError) throw readError;
  if (!message || message.author_id !== user.id) throw new Error('MESSAGE_DELETE_FORBIDDEN');
  const { error } = await client.from('messages').update({ deleted_at: new Date().toISOString() }).eq('id', messageId).eq('author_id', user.id);
  if (error) throw error;
  if (message.media_path && message.media_bucket) await client.storage.from(message.media_bucket).remove([message.media_path]).catch(() => {});
  return { success: true };
};

export const deleteMessagesByUser = async (roomId, targetUserId, options = {}) => {
  const client = ensureClient();
  if (!options?.isAdmin) throw new Error('ADMIN_REQUIRED');
  const { data, error } = await client.rpc('admin_delete_public_messages', { target_room_id: String(roomId || '').trim(), target_user_id: targetUserId, include_system: false });
  if (error) throw error;
  await removeMediaAssets(data?.media || []);
  return { success: true, deletedCount: Number(data?.deletedCount || 0) };
};

export const deleteAllMessages = async (roomId, options = {}) => {
  const client = ensureClient();
  if (!options?.isAdmin) throw new Error('ADMIN_REQUIRED');
  const { data, error } = await client.rpc('admin_delete_public_messages', { target_room_id: String(roomId || '').trim(), target_user_id: null, include_system: Boolean(options?.includeSystem) });
  if (error) throw error;
  await removeMediaAssets(data?.media || []);
  return { success: true, deletedCount: Number(data?.deletedCount || 0) };
};

export const getRoomMessages = async (roomId, limit = 50, cursor = null) => {
  try {
    const client = ensureClient();
    const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 500));
    let cursorIso = null;
    if (cursor) {
      if (typeof cursor === 'object') {
        const raw = cursor.cursor || cursor.beforeIso || cursor.before || cursor.createdAt || cursor.created_at || null;
        if (typeof raw === 'string') cursorIso = raw.includes('|') ? raw.split('|')[0] : raw;
      } else if (typeof cursor === 'string') {
        cursorIso = cursor.includes('|') ? cursor.split('|')[0] : cursor.trim();
      }
    }

    let query = client
      .from('messages')
      .select(selectMessage)
      .eq('room_id', String(roomId || '').trim())
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    if (cursorIso) {
      query = query.lt('created_at', cursorIso);
    }
    query = query.limit(safeLimit);

    let { data, error } = await query;
    if (error && selectMessage !== '*') {
      let fallbackQuery = client
        .from('messages')
        .select('*')
        .eq('room_id', String(roomId || '').trim())
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (cursorIso) {
        fallbackQuery = fallbackQuery.lt('created_at', cursorIso);
      }
      const fallbackResult = await fallbackQuery.limit(safeLimit);
      data = fallbackResult.data;
      error = fallbackResult.error;
    }
    if (error) throw error;
    const rows = data || [];
    const { authors } = await resolveAuthorsForRows(rows);
    const targetsById = await resolveReplyTargets(client, rows);
    const messages = await Promise.all(
      rows.map((row) => {
        const target = row.reply_message || targetsById.get(row.reply_to_id) || null;
        return hydrateMessageMediaUrl(normalizeMessage(row, authors.get(row.author_id), target));
      })
    );
    const hydrated = await hydrateMessageReactions(messages);
    const hasMore = rows.length === safeLimit;
    const oldestRow = rows.length ? rows[rows.length - 1] : null;
    const nextCursor = hasMore && oldestRow ? `${oldestRow.created_at}|${oldestRow.id}` : null;
    return { messages: hydrated.reverse(), nextCursor, hasMore, error: null };
  } catch (error) {
    return { messages: [], nextCursor: null, hasMore: false, error };
  }
};

export const getRoomMessagesPage = getRoomMessages;
export const listRoomMessages = getRoomMessages;
export const loadOlderMessages = (roomId, cursor, limit = 50) => getRoomMessages(roomId, limit, cursor);

export const subscribeToRoomMessages = (roomId, callback) => {
  let client;
  try {
    client = ensureClient();
  } catch {
    callback?.([]);
    return () => {};
  }

  let active = true;
  let currentMessages = [];
  const publish = () => {
    if (active) callback?.([...currentMessages]);
  };
  getRoomMessages(roomId, 100).then(({ messages }) => {
    if (!active) return;
    currentMessages = messages || [];
    publish();
  }).catch(() => {
    if (active) {
      currentMessages = [];
      publish();
    }
  });

  const channel = client
    .channel(`supabase:room:${roomId}:messages`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
      filter: `room_id=eq.${String(roomId || '').trim()}`,
    }, async (payload) => {
      if (!active) return;
      let row = payload.new;
      try {
        const { data } = await client.from('messages').select(selectMessage).eq('id', payload.new.id).maybeSingle();
        row = data || row;
      } catch {
        // El evento sigue siendo válido aunque la hidratación del autor falle.
      }
      const { authors } = await resolveAuthorsForRows([row]);
      const nextMessage = (await hydrateMessageReactions([await hydrateMessageMediaUrl(normalizeMessage(row, authors.get(row.author_id)))]))[0];
      currentMessages = [...currentMessages.filter((item) => item.id !== nextMessage.id), nextMessage]
        .sort((a, b) => (a.timestampMs || 0) - (b.timestampMs || 0))
        .slice(-100);
      publish();
    })
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'messages',
      filter: `room_id=eq.${String(roomId || '').trim()}`,
    }, async (payload) => {
      if (!active) return;
      const { authors } = await resolveAuthorsForRows([payload.new]);
      const updated = await hydrateMessageMediaUrl(normalizeMessage(payload.new, authors.get(payload.new.author_id)));
      const [hydrated] = await hydrateMessageReactions([updated]);
      if (!active) return;
      currentMessages = currentMessages.map((item) => item.id === hydrated.id ? hydrated : item);
      publish();
    })
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'message_reactions',
    }, async (payload) => {
      if (!active || !payload?.new?.message_id && !payload?.old?.message_id) return;
      const messageId = payload.new?.message_id || payload.old?.message_id;
      const current = currentMessages.find((item) => item.id === messageId);
      if (!current) return;
      try {
        const [hydrated] = await hydrateMessageReactions([current]);
        if (!active) return;
        currentMessages = currentMessages.map((item) => item.id === messageId ? hydrated : item);
        publish();
      } catch {
        // Un fallo de hidratación no debe derribar la suscripción del chat.
      }
    })
    .subscribe();

  return () => {
    active = false;
    client.removeChannel(channel);
  };
};

export const toggleMessageReaction = async (roomId, messageId, reaction) => {
  const client = ensureClient();
  const user = await getCurrentUser();
  const safeReaction = String(reaction || '').trim().slice(0, 40);
  if (!user?.id || !messageId || !safeReaction) throw new Error('INVALID_REACTION');
  const { data: existing, error: lookupError } = await client.from('message_reactions').select('reaction').eq('message_id', messageId).eq('user_id', user.id).eq('reaction', safeReaction).maybeSingle();
  if (lookupError) throw lookupError;
  if (existing) {
    const { error } = await client.from('message_reactions').delete().eq('message_id', messageId).eq('user_id', user.id).eq('reaction', safeReaction);
    if (error) throw error;
  } else {
    const { error } = await client.from('message_reactions').insert({ message_id: messageId, user_id: user.id, reaction: safeReaction });
    if (error) throw error;
  }
  const { data: rows, error } = await client.from('message_reactions').select('reaction').eq('message_id', messageId);
  if (error) throw error;
  const counts = {};
  (rows || []).forEach((row) => { counts[row.reaction] = (counts[row.reaction] || 0) + 1; });
  return { success: true, reacted: !existing, reactionCounts: counts };
};

export const markMessagesAsRead = async (roomId, currentUserId) => {
  const client = ensureClient();
  const user = await getCurrentUser();
  if (!user?.id || (currentUserId && currentUserId !== user.id)) throw new Error('AUTH_USER_MISMATCH');
  const { data: messages, error: messageError } = await client.from('messages').select('id').eq('room_id', String(roomId || '').trim()).neq('author_id', user.id).is('deleted_at', null).limit(100);
  if (messageError) throw messageError;
  const updates = (messages || []).map((message) => ({ message_id: message.id, user_id: user.id, delivered_at: new Date().toISOString(), read_at: new Date().toISOString() }));
  if (!updates.length) return { success: true, updated: 0 };
  const { error } = await client.from('message_receipts').upsert(updates, { onConflict: 'message_id,user_id' });
  if (error) throw error;
  return { success: true, updated: updates.length };
};

export const deleteMessage = async (messageId) => {
  try {
    const client = ensureClient();
    const user = await getCurrentUser();
    if (!user?.id) throw new Error('NOT_AUTHENTICATED');
    const { error } = await client
      .from('messages')
      .update({ deleted_at: new Date().toISOString(), content: '[Mensaje eliminado]' })
      .eq('id', messageId)
      .eq('author_id', user.id);
    if (error) throw error;
    return { error: null };
  } catch (error) {
    return { error };
  }
};

export const updateMessage = async (messageId, updates = {}) => {
  try {
    const client = ensureClient();
    const user = await getCurrentUser();
    if (!user?.id) throw new Error('NOT_AUTHENTICATED');
    const content = String(updates.content ?? '').trim();
    if (!content || content.length > MAX_MESSAGE_LENGTH) throw new Error('INVALID_MESSAGE_CONTENT');
    const { data, error } = await client
      .from('messages')
      .update({ content, edited_at: new Date().toISOString() })
      .eq('id', messageId)
      .eq('author_id', user.id)
      .select(selectMessage)
      .single();
    if (error) throw error;
    const author = await resolveHistoricalAuthor(client, user.id, data.author_id || user.id);
    return { message: await hydrateMessageMediaUrl(normalizeMessage(data, author)), error: null };
  } catch (error) {
    return { message: null, error };
  }
};

export default {
  deleteMessageWithMedia,
  sendMessage,
  subscribeToRoomMessages,
  getRoomMessages,
  deleteMessage,
  updateMessage,
  toggleMessageReaction,
  markMessagesAsRead,
  deleteMessagesByUser,
  deleteAllMessages,
};
