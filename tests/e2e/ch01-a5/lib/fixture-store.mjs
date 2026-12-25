/**
 * CH-01 A5 — Fixture Supabase local (harness): datos y utilidades PostgREST.
 *
 * Servidor HTTPS + WSS que emula el subconjunto de la API de Supabase que usa
 * Chatactivo: Auth (GoTrue), REST (PostgREST + RPC), Storage y Realtime
 * (protocolo Phoenix). Todos los datos viven en memoria y se reinician en cada
 * ejecución: **cero escrituras remotas**.
 */
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

export const SELF_USER_ID = '11111111-1111-4111-8111-111111111111';
export const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
export const THIRD_USER_ID = '33333333-3333-4333-8333-333333333333';
export const SELF_EMAIL = 'a5.self@ch01.invalid';
export const SELF_PASSWORD = 'a5-fixture-password';
export const SELF_USERNAME = 'A5 Self';
export const OTHER_USERNAME = 'A5 Otro';

export const iso = (msFromNow) => new Date(Date.now() + msFromNow).toISOString();

const profileRow = (id, username, extra = {}) => ({
  id,
  username,
  display_name: username,
  avatar_url: null,
  bio: `Fixture ${username}`,
  is_premium: false,
  is_guest: false,
  profile_visible: true,
  verified: false,
  badge: null,
  profile_role: 'user',
  comuna: 'Santiago',
  age: 30,
  age_verified: false,
  preferences: {},
  created_at: iso(-86400000 * 30),
  updated_at: iso(-3600000),
  ...extra,
});

export const createFixtureStore = () => {
  const tables = {
    profiles: [
      profileRow(SELF_USER_ID, SELF_USERNAME),
      profileRow(OTHER_USER_ID, OTHER_USERNAME, { avatar_url: 'https://localhost:54443/storage/v1/object/public/avatars/other.jpg' }),
      profileRow(THIRD_USER_ID, 'A5 Tercero'),
    ],
    profile_private_settings: [{ user_id: SELF_USER_ID, phone: null, show_phone: false }],
    profile_private_contacts: [],
    user_preferences: [{ user_id: SELF_USER_ID, preferences: {} }],
    rooms: [
      { id: 'principal', name: 'Sala principal', active: true, created_at: iso(-86400000) },
      { id: 'amistad', name: 'Amistad', active: true, created_at: iso(-86400000) },
      { id: 'evento_fixture', name: 'Evento fixture', active: true, created_at: iso(-86400000) },
    ],
    messages: [
      { id: 'aaaaaaa1-0000-4000-8000-000000000001', room_id: 'principal', author_id: OTHER_USER_ID, content: 'Mensaje fixture del adaptador Supabase (1)', message_type: 'text', reply_to: null, media_path: null, media_bucket: null, media_mime: null, media_size: null, edited_at: null, deleted_at: null, created_at: iso(-600000) },
      { id: 'aaaaaaa1-0000-4000-8000-000000000002', room_id: 'principal', author_id: THIRD_USER_ID, content: 'Segundo mensaje fixture del adaptador Supabase', message_type: 'text', reply_to: null, media_path: null, media_bucket: null, media_mime: null, media_size: null, edited_at: null, deleted_at: null, created_at: iso(-300000) },
    ],
    message_reactions: [],
    message_receipts: [],
    room_presence: [
      { id: 'b0000001-0000-4000-8000-000000000001', room_id: 'principal', user_id: OTHER_USER_ID, is_online: true, connection_status: 'online', available_for_chat: true, available_for_chat_expires_at: iso(600000), comuna: 'Santiago', last_seen_at: iso(-1000), created_at: iso(-600000) },
      { id: 'b0000001-0000-4000-8000-000000000002', room_id: 'principal', user_id: SELF_USER_ID, is_online: true, connection_status: 'online', available_for_chat: false, available_for_chat_expires_at: null, comuna: 'Santiago', last_seen_at: iso(-500), created_at: iso(-600000) },
      { id: 'b0000001-0000-4000-8000-000000000003', room_id: 'principal', user_id: THIRD_USER_ID, is_online: true, connection_status: 'online', available_for_chat: true, available_for_chat_expires_at: iso(600000), comuna: 'Santiago', last_seen_at: iso(-1500), created_at: iso(-600000) },
    ],
    conversations: [
      { id: 'c0000001-0000-4000-8000-000000000001', created_at: iso(-7200000), updated_at: iso(-60000), last_message_at: iso(-60000), last_message_preview: 'Mensaje privado fixture' },
    ],
    conversation_members: [
      { id: 'd0000001-0000-4000-8000-000000000001', conversation_id: 'c0000001-0000-4000-8000-000000000001', user_id: SELF_USER_ID, created_at: iso(-7200000), last_read_at: iso(-60000) },
      { id: 'd0000001-0000-4000-8000-000000000002', conversation_id: 'c0000001-0000-4000-8000-000000000001', user_id: OTHER_USER_ID, created_at: iso(-7200000), last_read_at: iso(-60000) },
    ],
    private_messages: [
      { id: 'e0000001-0000-4000-8000-000000000001', conversation_id: 'c0000001-0000-4000-8000-000000000001', sender_id: OTHER_USER_ID, content: 'Mensaje privado fixture', message_type: 'text', read_at: null, created_at: iso(-60000) },
    ],
    private_requests: [],
    private_typing: [],
    private_message_receipts: [],
    notifications: [
      { id: 'f0000001-0000-4000-8000-000000000001', user_id: SELF_USER_ID, title: 'Notificacion fixture', body: 'Cargada desde el fixture Supabase local', type: 'system', read_at: null, created_at: iso(-120000) },
      { id: 'f0000001-0000-4000-8000-000000000002', user_id: SELF_USER_ID, title: 'Notificacion fixture leida', body: 'Segunda notificacion', type: 'system', read_at: iso(-60000), created_at: iso(-300000) },
    ],
    events: [
      { id: 'a0000001-0000-4000-8000-000000000001', name: 'Evento fixture', description: 'Evento del fixture Supabase local', room_id: 'principal', starts_at: iso(3600000), ends_at: iso(7200000), duration_minutes: 60, active: true, status: 'programado', created_by: OTHER_USER_ID, created_at: iso(-3600000) },
      { id: 'a0000001-0000-4000-8000-000000000002', name: 'Evento fixture sala evento', description: 'Evento ligado a la sala evento_fixture', room_id: 'evento_fixture', starts_at: iso(1800000), ends_at: iso(5400000), duration_minutes: 60, active: true, status: 'programado', created_by: OTHER_USER_ID, created_at: iso(-1800000) },
    ],
    event_attendees: [{ id: 'a0000002-0000-4000-8000-000000000001', event_id: 'a0000001-0000-4000-8000-000000000001', user_id: OTHER_USER_ID, created_at: iso(-1800000) }],
    user_rewards: [
      { id: 'a0000003-0000-4000-8000-000000000001', user_id: SELF_USER_ID, reward_type: 'chat_photo_access', reason: 'top_active', status: 'active', expires_at: iso(86400000 * 7), created_at: iso(-120000), metadata: {} },
    ],
    forum_threads: [
      { id: 'a0000004-0000-4000-8000-000000000001', author_id: OTHER_USER_ID, anonymous_id: 'anon_0001', author_display: 'Usuario Anonimo #0001', title: 'Hilo fixture', content: 'Contenido del hilo fixture', category: 'general', views: 3, likes: 1, created_at: iso(-900000) },
    ],
    forum_replies: [
      { id: 'a0000005-0000-4000-8000-000000000001', thread_id: 'a0000004-0000-4000-8000-000000000001', author_id: SELF_USER_ID, anonymous_id: 'anon_0002', author_display: 'Usuario Anonimo #0002', content: 'Respuesta fixture', likes: 0, created_at: iso(-600000) },
    ],
    user_verifications: [{ id: 'a0000006-0000-4000-8000-000000000001', user_id: SELF_USER_ID, verified: false, connection_count: 1, last_connection_at: iso(-1000), created_at: iso(-86400000) }],
    analytics_events: [
      { id: 'a0000007-0000-4000-8000-000000000001', user_id: SELF_USER_ID, session_id: 'fixture-session', event_type: 'page_view', event_date: new Date().toISOString().slice(0, 10), metadata: {}, created_at: iso(-1000) },
    ],
    blocks: [],
    reports: [],
    moderation_actions: [],
    media_objects: [],
    esencias: [],
    badges: [],
    featured_ads: [],
    tickets: [],
    ticket_messages: [],
    ticket_logs: [],
    daily_usage: [],
  };

  return {
    tables,
    /** Crea la tabla al vuelo si el producto consulta algo que no sembramos. */
    ensure(table) {
      if (!tables[table]) tables[table] = [];
      return tables[table];
    },
  };
};

/* ------------------------------------------------------------------ *
 * PostgREST helpers
 * ------------------------------------------------------------------ */

const DEFAULT_LIMIT = 1000;

export const parseFilterValue = (raw) => {
  const value = String(raw ?? '');
  if (value.startsWith('not.')) return parseFilterValue(value.slice(4));
  if (value.startsWith('eq.')) return { op: 'eq', value: value.slice(3) };
  if (value.startsWith('neq.')) return { op: 'neq', value: value.slice(4) };
  if (value.startsWith('gte.')) return { op: 'gte', value: value.slice(4) };
  if (value.startsWith('lte.')) return { op: 'lte', value: value.slice(4) };
  if (value.startsWith('gt.')) return { op: 'gt', value: value.slice(3) };
  if (value.startsWith('lt.')) return { op: 'lt', value: value.slice(3) };
  if (value.startsWith('is.')) return { op: 'is', value: value.slice(3) };
  if (value.startsWith('in.')) {
    const inner = value.slice(3).replace(/^\(/, '').replace(/\)$/, '');
    const items = inner.length ? inner.split(',').map((item) => item.replace(/^"|"$/g, '')) : [];
    return { op: 'in', value: items };
  }
  if (value.startsWith('ilike.')) return { op: 'ilike', value: value.slice(6).replace(/%/g, '') };
  if (value.startsWith('like.')) return { op: 'like', value: value.slice(5).replace(/%/g, '') };
  return null;
};

const matchesFilter = (row, key, spec) => {
  const current = row[key];
  switch (spec.op) {
    case 'eq': return spec.value === 'null' ? current === null || current === undefined : String(current) === String(spec.value);
    case 'neq': return String(current) !== String(spec.value);
    case 'gte': return current !== null && current !== undefined && String(current) >= String(spec.value);
    case 'lte': return current !== null && current !== undefined && String(current) <= String(spec.value);
    case 'gt': return current !== null && current !== undefined && String(current) > String(spec.value);
    case 'lt': return current !== null && current !== undefined && String(current) < String(spec.value);
    case 'is': return spec.value === 'null' ? current === null || current === undefined : String(current) === String(spec.value);
    case 'in': return spec.value.some((item) => (item === 'null' ? current === null || current === undefined : String(current) === String(item)));
    case 'like':
    case 'ilike': return String(current ?? '').toLowerCase().includes(spec.value.toLowerCase());
    default: return true;
  }
};

/** Aplica filtros / orden / limit / offset de los query params de PostgREST. */
export const applyQuery = (rows, params) => {
  const reserved = new Set(['select', 'order', 'limit', 'offset', 'columns', 'on_conflict', 'apikey']);
  let result = [...rows];

  for (const [key, raw] of params.entries()) {
    if (reserved.has(key)) continue;
    const spec = parseFilterValue(raw);
    if (spec) result = result.filter((row) => matchesFilter(row, key, spec));
  }

  const order = params.get('order');
  if (order) {
    const [column, direction = 'asc'] = String(order).split('.');
    const factor = direction.startsWith('desc') ? -1 : 1;
    result.sort((a, b) => {
      const left = a[column];
      const right = b[column];
      if (left === right) return 0;
      if (left === null || left === undefined) return 1;
      if (right === null || right === undefined) return -1;
      return left > right ? factor : -factor;
    });
  }

  const offset = Number(params.get('offset') || 0);
  const limit = Number(params.get('limit') || DEFAULT_LIMIT);
  const start = Number.isFinite(offset) && offset > 0 ? offset : 0;
  const size = Number.isFinite(limit) && limit > 0 ? limit : DEFAULT_LIMIT;
  return result.slice(start, start + size);
};

/** Resuelve embeds tipo `profile:profiles(...)` / `author:profiles(...)`. */
export const embedRelation = (row, select, store) => {
  if (!select || typeof select !== 'string') return row;
  const match = select.match(/(?:^|,)\s*([a-z_]+):profiles\s*\(/i);
  if (!match) return row;
  const alias = match[1];
  const fkColumn = row.author_id ? 'author_id' : (row.sender_id ? 'sender_id' : (row.user_id ? 'user_id' : null));
  if (!fkColumn) return row;
  const profile = store.ensure('profiles').find((item) => item.id === row[fkColumn]);
  return { ...row, [alias]: profile || null };
};

export const json = (res, status, body, extraHeaders = {}) => {
  const payload = body === undefined ? '' : JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*',
    'access-control-expose-headers': 'content-range, content-profile, x-supabase-api-version',
    ...extraHeaders,
  });
  res.end(payload);
};

export const readBody = (req) => new Promise((resolve) => {
  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', () => resolve(Buffer.concat(chunks)));
});

export const readJsonBody = async (req) => {
  const buffer = await readBody(req);
  if (!buffer.length) return null;
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch {
    return null;
  }
};

export const readPfx = (pfxPath) => readFileSync(pfxPath);

export const pseudoUuid = () => randomUUID();
