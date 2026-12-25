/**
 * CH-01 A5 — Servidor fixture de Supabase (Auth + REST/RPC + Storage + Realtime).
 *
 * Se levanta en `https://localhost:<port>` con un certificado autofirmado local.
 * HTTPS es obligatorio para el dominio Media: `supabaseMediaService` exige que
 * la URL resultante de storage empiece por `https://`; con `http://` la prueba
 * daría un falso negativo causado por el harness.
 */
import https from 'node:https';
import { URL } from 'node:url';
import { createHmac } from 'node:crypto';
import { resolveWs } from './toolchain.mjs';
import {
  SELF_USER_ID, SELF_EMAIL, SELF_USERNAME, OTHER_USER_ID,
  iso, createFixtureStore, applyQuery, embedRelation, json, readJsonBody, readPfx, pseudoUuid,
} from './fixture-store.mjs';

export { SELF_USER_ID, SELF_EMAIL, SELF_PASSWORD, SELF_USERNAME, OTHER_USER_ID, THIRD_USER_ID } from './fixture-store.mjs';

/* ------------------------------------------------------------------ *
 * Realtime (protocolo Phoenix de supabase-realtime, subconjunto)
 * ------------------------------------------------------------------ */

const REALTIME_BINDING_STATE = (socketState, table, filter) => {
  const bindings = [];
  for (const [topic, channel] of socketState.channels) {
    for (const binding of channel.bindings) {
      if (String(binding.table) !== String(table)) continue;
      bindings.push({ topic, channel, binding });
    }
  }
  return bindings;
};

const sendRealtime = (ws, message) => {
  try {
    ws.send(JSON.stringify(message));
  } catch { /* noop */ }
};

const realtimeReply = (ws, format, topic, ref, joinRef, response) => {
  if (format === 'array') {
    sendRealtime(ws, [joinRef ?? null, ref ?? null, topic, 'phx_reply', { status: 'ok', response }]);
    return;
  }
  sendRealtime(ws, { topic, ref: ref ?? null, join_ref: joinRef ?? null, event: 'phx_reply', payload: { status: 'ok', response } });
};

const POSTGRES_COLUMN_TYPE = (value) => {
  if (typeof value === 'boolean') return 'bool';
  if (typeof value === 'number') return Number.isInteger(value) ? 'int8' : 'float8';
  if (value && typeof value === 'object') return 'jsonb';
  return 'text';
};

/** Forma real del wire de Realtime: `columns` + `record`/`old_record` (no sólo `new`/`old`). */
const toRealtimeColumns = (row = {}) => Object.keys(row).map((name) => ({ name, type: POSTGRES_COLUMN_TYPE(row[name]) }));

const broadcastChanges = (ctx, table, type, rows) => {
  if (!rows || !rows.length) return;
  const eventType = String(type || '').toUpperCase();
  for (const ws of ctx.realtime.sockets) {
    const socketState = ctx.realtime.socketState?.get(ws);
    if (!socketState) continue;
    const matches = REALTIME_BINDING_STATE(socketState, table);
    if (!matches.length) continue;
    for (const row of rows) {
      // Un cambio de Postgres se entrega UNA vez por canal, con los `ids` de los
      // bindings cuyo evento y filtro aplican (forma real del servidor). Enviar
      // un frame por binding, o incluir `ids` de bindings de otro evento, rompe
      // el filtrado del cliente (`payload.data.type`).
      const byTopic = new Map();
      for (const { topic, channel, binding } of matches) {
        const bindingEvent = String(binding.event || '*').toLowerCase();
        if (bindingEvent !== '*' && bindingEvent !== eventType.toLowerCase()) continue;
        const filter = String(binding.filter || '');
        const match = filter.match(/^([a-z_]+)=eq\.(.+)$/);
        if (match && String(row[match[1]]) !== String(match[2])) continue;
        const entry = byTopic.get(topic) || { channel, ids: [] };
        entry.ids.push(binding.id);
        byTopic.set(topic, entry);
      }
      for (const [topic, { channel, ids }] of byTopic) {
        if (!ids.length) continue;
        const payload = {
          ids,
          data: {
            schema: 'public',
            table,
            commit_timestamp: new Date().toISOString(),
            type: eventType,
            eventType,
            columns: toRealtimeColumns(row),
            record: eventType === 'DELETE' ? undefined : row,
            old_record: eventType === 'DELETE' ? row : undefined,
            new: eventType === 'DELETE' ? {} : row,
            old: eventType === 'DELETE' ? row : {},
            errors: null,
          },
        };
        if (channel.format === 'array') sendRealtime(ws, [channel.joinRef ?? null, null, topic, 'postgres_changes', payload]);
        else sendRealtime(ws, { topic, ref: null, join_ref: channel.joinRef ?? null, event: 'postgres_changes', payload });
      }
    }
  }
};

const onRealtimeMessage = (ctx, ws, socketState, raw) => {
  let parsed;
  try {
    parsed = JSON.parse(raw.toString('utf8'));
  } catch {
    return;
  }
  const arrayFormat = Array.isArray(parsed);
  const format = arrayFormat ? 'array' : 'object';
  const [joinRef, ref, topic, event, payload] = arrayFormat
    ? parsed
    : [parsed.join_ref, parsed.ref, parsed.topic, parsed.event, parsed.payload];

  ctx.record({ kind: 'realtime', event, topic, format, raw: event === 'phx_join' ? String(raw).slice(0, 400) : undefined });

  if (event === 'phx_join') {
    const config = payload?.config || {};
    const bindings = (config.postgres_changes || []).map((binding, index) => ({ ...binding, id: index + 1 }));
    const channel = { topic, bindings, format, joinRef: joinRef ?? null, presence: Boolean(config.presence) };
    socketState.channels.set(topic, channel);
    realtimeReply(ws, format, topic, ref, joinRef, bindings.length ? { postgres_changes: bindings } : {});
    if (channel.presence) {
      const key = String(config.presence?.key || 'fixture');
      const state = {};
      const sample = [
        { id: OTHER_USER_ID, username: 'A5 Otro', avatar: null },
        { id: SELF_USER_ID, username: 'A5 Self', avatar: null },
      ];
      sample.forEach((meta, index) => {
        state[`${key}-${index}`] = { metas: [{ phx_ref: `fixture-${key}-${index}`, ...meta }] };
      });
      // El payload de `presence_state` es el mapa de estado crudo (lo exige
      // `RealtimePresence.transformState`).
      const presencePayload = state;
      if (format === 'array') sendRealtime(ws, [joinRef ?? null, null, topic, 'presence_state', presencePayload]);
      else sendRealtime(ws, { topic, ref: null, join_ref: joinRef ?? null, event: 'presence_state', payload: presencePayload });
    }
    return;
  }

  if (event === 'phx_leave') {
    socketState.channels.delete(topic);
    realtimeReply(ws, format, topic, ref, joinRef, {});
    return;
  }

  if (event === 'access_token') return;

  realtimeReply(ws, format, topic, ref, joinRef, {});
};

const attachRealtime = (ctx, server, passphrase) => {
  const { WebSocketServer } = resolveWs().module;
  const wss = new WebSocketServer({ noServer: true });
  const socketState = new Map();
  ctx.realtime.socketState = socketState;

  server.on('upgrade', (req, socket, head) => {
    try {
      const url = new URL(req.url, ctx.origin);
      if (!url.pathname.startsWith('/realtime/v1/websocket')) {
        socket.destroy();
        return;
      }
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    ctx.realtime.sockets.add(ws);
    ctx.record({ kind: 'realtime', event: 'socket_open', topic: 'realtime' });
    socketState.set(ws, { channels: new Map() });
    ws.on('message', (raw) => onRealtimeMessage(ctx, ws, socketState.get(ws), raw));
    ws.on('close', () => {
      socketState.delete(ws);
      ctx.realtime.sockets.delete(ws);
      ctx.record({ kind: 'realtime', event: 'socket_close', topic: 'realtime' });
    });
    ws.on('error', () => { /* noop */ });
  });
};

const JWT_SECRET = 'ch01-a5-fixture-secret';

const b64url = (value) => Buffer.from(value).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** JWT decodificable por auth-js (no se valida la firma del lado cliente). */
export const signFixtureJwt = (user) => {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({
    sub: user.id,
    email: user.email,
    role: 'authenticated',
    aud: 'authenticated',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  }));
  const signature = createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${signature}`;
};

export const decodeFixtureJwt = (token) => {
  try {
    const [, payload] = String(token || '').split('.');
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
};

const authUser = (overrides = {}) => ({
  id: SELF_USER_ID,
  aud: 'authenticated',
  role: 'authenticated',
  email: SELF_EMAIL,
  email_confirmed_at: iso(-86400000),
  phone: '',
  confirmed_at: iso(-86400000),
  last_sign_in_at: iso(-1000),
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: { username: SELF_USERNAME, profile_role: 'user', comuna: 'Santiago' },
  identities: [],
  created_at: iso(-86400000),
  updated_at: iso(-1000),
  is_anonymous: false,
  ...overrides,
});

const sessionFor = (user) => {
  const nowSec = Math.floor(Date.now() / 1000);
  return {
    access_token: signFixtureJwt(user),
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: nowSec + 3600,
    refresh_token: `fixture-refresh-${user.id}`,
    user,
  };
};

export const createFixtureSupabase = async ({ pfxPath, passphrase, port = 54443, host = 'localhost' }) => {
  const store = createFixtureStore();
  const journal = [];
  const realtime = { sockets: new Set(), joins: [] };

  const record = (entry) => {
    journal.push({ at: new Date().toISOString(), ...entry });
  };

  const origin = `https://${host}:${port}`;
  const ctx = { store, journal, record, realtime, origin, port, host };

  const server = https.createServer({ pfx: readPfx(pfxPath), passphrase }, async (req, res) => {
    const url = new URL(req.url, origin);

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET,HEAD,POST,PATCH,PUT,DELETE,OPTIONS',
        'access-control-allow-headers': req.headers['access-control-request-headers'] || '*',
        'access-control-max-age': '600',
      });
      res.end();
      return;
    }

    const segments = url.pathname.split('/').filter(Boolean);
    const area = segments[0];
    try {
      if (area === 'health') {
        json(res, 200, { ok: true, fixture: 'ch01-a5', origin });
        return;
      }
      if (area === 'auth') {
        await handleAuth(ctx, req, res, url, segments);
        return;
      }
      if (area === 'rest') {
        await handleRest(ctx, req, res, url, segments);
        return;
      }
      if (area === 'storage') {
        await handleStorage(req, res, url, segments, ctx);
        return;
      }
      record({ kind: 'http', method: req.method, path: url.pathname, query: url.search, unhandled: true });
      json(res, 404, { message: 'fixture: ruta no emulada', path: url.pathname });
    } catch (error) {
      record({ kind: 'http', method: req.method, path: url.pathname, error: String(error && error.message) });
      json(res, 500, { message: 'fixture error', detail: String(error && error.message) });
    }
  });

  attachRealtime(ctx, server, passphrase);

  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));

  return {
    origin,
    port,
    store,
    journal,
    realtime,
    writes: () => journal.filter((entry) => entry.kind === 'http' && !['GET', 'HEAD', 'OPTIONS'].includes(String(entry.method))),
    close: () => new Promise((resolve) => {
      for (const socket of realtime.sockets) {
        try { socket.close(); } catch { /* noop */ }
      }
      server.close(() => resolve());
    }),
  };
};

/* ------------------------------------------------------------------ *
 * Auth (GoTrue subset)
 * ------------------------------------------------------------------ */

const FIXTURE_SETTINGS = {
  external: {},
  disable_signup: false,
  mailer_autoconfirm: true,
  phone_autoconfirm: true,
  saml_enabled: false,
};

const bearerToken = (req) => {
  const header = String(req.headers.authorization || '');
  return header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : null;
};

const handleAuth = async (ctx, req, res, url, segments) => {
  const endpoint = segments.slice(2).join('/');
  ctx.record({ kind: 'http', method: req.method, path: url.pathname, query: url.search, area: 'auth', table: `auth:${endpoint}` });

  if (endpoint === 'settings' && req.method === 'GET') {
    json(res, 200, FIXTURE_SETTINGS);
    return;
  }

  if (endpoint === 'signup' && req.method === 'POST') {
    const body = (await readJsonBody(req)) || {};
    const anonymous = !body.email && !body.password;
    const user = anonymous
      ? authUser({ id: pseudoUuid(), email: null, is_anonymous: true, user_metadata: {} })
      : authUser({ email: String(body.email), user_metadata: { ...authUser().user_metadata, ...(body.data || {}) } });
    json(res, 200, sessionFor(user));
    return;
  }

  if (endpoint === 'token' && req.method === 'POST') {
    const grantType = url.searchParams.get('grant_type') || '';
    if (grantType === 'refresh_token') {
      json(res, 200, sessionFor(authUser()));
      return;
    }
    const body = (await readJsonBody(req)) || {};
    const providedEmail = String(body.email || '').trim().toLowerCase();
    if (providedEmail && providedEmail !== SELF_EMAIL) {
      json(res, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' });
      return;
    }
    json(res, 200, sessionFor(authUser()));
    return;
  }

  if (endpoint === 'user' && req.method === 'GET') {
    const claims = decodeFixtureJwt(bearerToken(req));
    if (!claims) {
      json(res, 401, { message: 'fixture: token ausente o ilegible' });
      return;
    }
    json(res, 200, authUser({ id: claims.sub, email: claims.email, is_anonymous: !claims.email }));
    return;
  }

  if (endpoint === 'user' && req.method === 'PUT') {
    const body = (await readJsonBody(req)) || {};
    json(res, 200, authUser({ user_metadata: { ...authUser().user_metadata, ...(body.data || {}) } }));
    return;
  }

  if (endpoint === 'logout' && req.method === 'POST') {
    res.writeHead(204, { 'access-control-allow-origin': '*' });
    res.end();
    return;
  }

  if (['recover', 'resend', 'verify', 'otp', 'magiclink', 'factors', 'sso'].some((name) => endpoint.startsWith(name))) {
    json(res, 200, {});
    return;
  }

  json(res, 404, { message: `fixture: endpoint auth no emulado (${endpoint})` });
};

/* ------------------------------------------------------------------ *
 * REST / RPC (PostgREST subset)
 * ------------------------------------------------------------------ */

const RPC_RESULTS = {
  record_user_connection: { ok: true, connection_count: 2, last_connection_at: iso(0) },
  get_my_verification_status: { verified: false, connection_count: 2, last_connection_at: iso(0) },
  set_my_verification: { ok: true, verified: true },
  get_my_active_rewards: [],
  record_analytics_event: { ok: true },
  get_analytics_day: { day: new Date().toISOString().slice(0, 10), users: 3, messages: 12 },
  increment_my_event_participation: { ok: true, participation: 1 },
  toggle_forum_vote: { ok: true },
  increment_forum_view: { ok: true },
  get_my_moderation_state: { banned: false, muted: false, warnings: 0, can_post: true },
  is_conversation_member: true,
  record_opin_view: { ok: true },
  record_opin_profile_click: { ok: true },
};

const respondRows = (res, rows, wantSingle) => {
  if (!wantSingle) {
    json(res, 200, rows, { 'content-range': `0-${Math.max(rows.length - 1, 0)}/${rows.length}` });
    return;
  }
  if (rows.length !== 1) {
    json(res, 406, {
      code: 'PGRST116',
      details: `Results contain ${rows.length} rows`,
      hint: null,
      message: 'JSON object requested, multiple (or no) rows returned',
    });
    return;
  }
  json(res, 200, rows[0], { 'content-range': '0-0/1' });
};

const handleRest = async (ctx, req, res, url, segments) => {
  const resource = segments[2];
  const accept = String(req.headers.accept || '');
  const wantSingle = accept.includes('vnd.pgrst.object+json');
  const prefer = String(req.headers.prefer || '');

  if (resource === 'rpc') {
    const fnName = segments[3];
    const args = (await readJsonBody(req)) || {};
    ctx.record({ kind: 'http', method: req.method, path: url.pathname, area: 'rpc', table: `rpc:${fnName}`, args });

    // A5.1H — RPCs de privados con estado real (no stubs): el producto canónico usa
    // `get_or_create_direct_conversation` y `send_private_message`; devolver `{ok:true}`
    // hacía imposible abrir/enviar en el harness.
    const actorId = decodeFixtureJwt(bearerToken(req))?.sub || SELF_USER_ID;
    const conversations = ctx.store.ensure('conversations');
    const conversationMembers = ctx.store.ensure('conversation_members');
    const privateMessages = ctx.store.ensure('private_messages');

    if (fnName === 'get_or_create_direct_conversation') {
      const targetUserId = String(args.target_user_id || '');
      const existing = conversations.find((conversation) => {
        const ids = conversationMembers.filter((member) => member.conversation_id === conversation.id).map((member) => member.user_id);
        return ids.length === 2 && ids.includes(actorId) && ids.includes(targetUserId);
      });
      if (existing) {
        json(res, 200, { conversation_id: existing.id, created: false });
        return;
      }
      const now = new Date().toISOString();
      const conversation = {
        id: pseudoUuid(), created_at: now, updated_at: now, last_message_at: null,
        last_message_preview: null, last_message_type: null, last_message_sender_id: null,
      };
      conversations.push(conversation);
      for (const memberId of [actorId, targetUserId].filter(Boolean)) {
        conversationMembers.push({
          id: pseudoUuid(), conversation_id: conversation.id, user_id: memberId,
          member_role: 'member', joined_at: now, last_read_at: now, left_at: null,
        });
      }
      json(res, 200, { conversation_id: conversation.id, created: true });
      return;
    }

    if (fnName === 'send_private_message') {
      const conversationId = String(args.target_conversation_id || '');
      const conversation = conversations.find((item) => item.id === conversationId);
      if (!conversation || !actorId) {
        json(res, 404, { message: 'CONVERSATION_NOT_FOUND' });
        return;
      }
      const now = new Date().toISOString();
      const inserted = {
        id: pseudoUuid(), conversation_id: conversationId, sender_id: actorId,
        client_id: args.target_client_id || null,
        content: String(args.target_content || ''), message_type: args.target_message_type || 'text',
        media_path: args.target_media_path || null, media_bucket: args.target_media_bucket || null,
        media_mime: args.target_media_mime || null, media_size: args.target_media_size ?? null,
        reply_to: args.target_reply_to || null, read_at: null, deleted_at: null, created_at: now,
      };
      privateMessages.push(inserted);
      conversation.last_message_preview = inserted.content.slice(0, 140);
      conversation.last_message_type = inserted.message_type;
      conversation.last_message_sender_id = actorId;
      conversation.last_message_at = now;
      conversation.updated_at = now;
      broadcastChanges(ctx, 'private_messages', 'INSERT', [inserted]);
      json(res, 200, { message_id: inserted.id, client_id: inserted.client_id });
      return;
    }

    if (fnName === 'mark_private_message_receipts') {
      const receipts = ctx.store.ensure('private_message_receipts');
      const conversationId = String(args.target_conversation_id || '');
      const now = new Date().toISOString();
      for (const messageId of Array.isArray(args.target_message_ids) ? args.target_message_ids : []) {
        const existing = receipts.find((receipt) => receipt.private_message_id === messageId && receipt.user_id === actorId);
        if (existing) {
          existing.delivered_at = now;
          if (args.mark_read) existing.read_at = now;
        } else {
          receipts.push({
            id: pseudoUuid(), conversation_id: conversationId, private_message_id: messageId,
            user_id: actorId, delivered_at: now, read_at: args.mark_read ? now : null,
          });
        }
      }
      json(res, 200, { ok: true });
      return;
    }

    if (fnName === 'mark_private_conversation_read') {
      const member = conversationMembers.find((item) => item.conversation_id === String(args.target_conversation_id || '') && item.user_id === actorId);
      if (member) member.last_read_at = new Date().toISOString();
      json(res, 200, { ok: true });
      return;
    }

    const result = Object.prototype.hasOwnProperty.call(RPC_RESULTS, fnName) ? RPC_RESULTS[fnName] : { ok: true };
    json(res, 200, result);
    return;
  }

  const table = resource;
  const rows = ctx.store.ensure(table);
  ctx.record({
    kind: 'http',
    method: req.method,
    path: url.pathname,
    query: url.search,
    area: 'rest',
    table,
    write: !['GET', 'HEAD', 'OPTIONS'].includes(String(req.method)),
  });

  if (req.method === 'GET' || req.method === 'HEAD') {
    const select = url.searchParams.get('select') || '';
    const selected = applyQuery(rows, url.searchParams);
    let payload = selected.map((row) => embedRelation(row, select, ctx.store));
    const rangeHeader = req.headers.range;
    let status = 200;
    let contentRange = `0-${Math.max(payload.length - 1, 0)}/${payload.length}`;
    if (typeof rangeHeader === 'string' && /^\d+-\d*$/.test(rangeHeader)) {
      const [from, to] = rangeHeader.split('-');
      const start = Number(from);
      const end = to === '' ? payload.length - 1 : Number(to);
      const total = payload.length;
      payload = payload.slice(start, end + 1);
      status = payload.length === 0 ? 200 : 206;
      contentRange = payload.length === 0 ? `*/${total}` : `${start}-${start + payload.length - 1}/${total}`;
    }
    if (req.method === 'HEAD') {
      res.writeHead(200, { 'content-range': contentRange, 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range' });
      res.end();
      return;
    }
    if (wantSingle) {
      respondRows(res, payload, true);
      return;
    }
    json(res, status, payload, { 'content-range': contentRange });
    return;
  }

  if (req.method === 'POST') {
    const body = await readJsonBody(req);
    const incoming = Array.isArray(body) ? body : (body ? [body] : []);
    const inserted = incoming.map((item) => ({ id: item.id || pseudoUuid(), created_at: item.created_at || new Date().toISOString(), ...item }));
    for (const row of inserted) rows.push(row);
    broadcastChanges(ctx, table, 'INSERT', inserted);
    if (prefer.includes('return=representation')) {
      const payload = inserted.map((row) => embedRelation(row, url.searchParams.get('select') || '', ctx.store));
      json(res, 201, payload, { 'content-range': `0-${Math.max(payload.length - 1, 0)}/${payload.length}` });
      return;
    }
    res.writeHead(201, { 'access-control-allow-origin': '*', 'preference-applied': 'return=minimal' });
    res.end();
    return;
  }

  if (req.method === 'PATCH') {
    const body = (await readJsonBody(req)) || {};
    const target = applyQuery(rows, url.searchParams);
    const updated = [];
    for (const row of target) {
      Object.assign(row, body);
      updated.push(row);
    }
    broadcastChanges(ctx, table, 'UPDATE', updated);
    if (prefer.includes('return=representation')) {
      const payload = updated.map((row) => embedRelation(row, url.searchParams.get('select') || '', ctx.store));
      json(res, 200, payload, { 'content-range': `0-${Math.max(payload.length - 1, 0)}/${payload.length}` });
      return;
    }
    res.writeHead(204, { 'access-control-allow-origin': '*' });
    res.end();
    return;
  }

  if (req.method === 'DELETE') {
    const target = applyQuery(rows, url.searchParams);
    const removed = [];
    for (const row of target) {
      const index = rows.indexOf(row);
      if (index >= 0) {
        rows.splice(index, 1);
        removed.push(row);
      }
    }
    broadcastChanges(ctx, table, 'DELETE', removed);
    res.writeHead(204, { 'access-control-allow-origin': '*' });
    res.end();
    return;
  }

  json(res, 405, { message: `fixture: método no soportado (${req.method})` });
};

/* ------------------------------------------------------------------ *
 * Storage subset
 * ------------------------------------------------------------------ */

const TINY_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64');

const handleStorage = async (req, res, url, segments, ctx) => {
  const area = segments[2];
  const sub = segments[3];
  ctx.record({ kind: 'http', method: req.method, path: url.pathname, query: url.search, area: 'storage', table: `storage:${area}/${sub}`, write: !['GET', 'HEAD', 'OPTIONS'].includes(String(req.method)) });

  if (area === 'bucket' && req.method === 'GET') {
    json(res, 200, [
      { id: 'avatars', name: 'avatars', public: true },
      { id: 'card-media', name: 'card-media', public: false },
      { id: 'chat-public', name: 'chat-public', public: false },
      { id: 'chat-private', name: 'chat-private', public: false },
    ]);
    return;
  }

  if (area === 'object' && sub === 'public') {
    res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store' });
    res.end(TINY_PNG);
    return;
  }

  if (area === 'object' && sub === 'sign') {
    const bucket = segments[4];
    const objectPath = segments.slice(5).join('/');
    if (!objectPath) {
      const body = (await readJsonBody(req)) || {};
      const paths = Array.isArray(body.paths) ? body.paths : [];
      json(res, 200, paths.map((item) => ({ signedURL: `/object/sign/${bucket}/${item}?token=fixture-token`, path: item, error: null })));
      return;
    }
    json(res, 200, { signedURL: `/object/sign/${bucket}/${objectPath}?token=fixture-token` });
    return;
  }

  if (area === 'object' && sub === 'list') {
    json(res, 200, []);
    return;
  }

  if (area === 'object' && sub === 'info') {
    json(res, 200, { name: segments.slice(5).join('/'), bucket_id: segments[4], size: 1024, mimetype: 'image/webp', created_at: iso(0) });
    return;
  }

  if (area === 'object') {
    const bucket = sub;
    const objectPath = segments.slice(4).join('/');
    if (req.method === 'POST' || req.method === 'PUT') {
      json(res, 200, { Key: `${bucket}/${objectPath}`, Id: pseudoUuid() });
      return;
    }
    if (req.method === 'DELETE') {
      json(res, 200, { message: 'Successfully deleted' });
      return;
    }
  }

  json(res, 404, { message: `fixture: storage no emulado (${url.pathname})` });
};
