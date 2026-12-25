#!/usr/bin/env node
/**
 * CH-01 A5.2 — VERIFICACIÓN POST-MIGRACIÓN (READ-ONLY).
 *
 * Se ejecutará DESPUÉS de aplicar (con autorización) la migración de
 * reconciliación. Sólo GET: OpenAPI + SELECT/count. No escribe nada.
 *
 * Uso: node scripts/ch01-a52-post-verify.mjs [--expected-ref=uvggszuvxdrdbaaedqyr]
 * Exit: 0 = verificable OK, 5 = drift restante, 4 = entorno.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const readEnvFile = (file) => {
  const full = path.join(root, file);
  const out = {};
  if (!fs.existsSync(full)) return out;
  for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) out[match[1]] = match[2].trim();
  }
  return out;
};
const env = { ...readEnvFile('.env'), ...readEnvFile('.env.local') };
const url = env.VITE_SUPABASE_URL;
const anon = env.VITE_SUPABASE_ANON_KEY;
const service = env.SUPABASE_SERVICE_ROLE_KEY;
const expectedRef = (process.argv.find((a) => a.startsWith('--expected-ref=')) || '').split('=')[1] || 'uvggszuvxdrdbaaedqyr';

if (!url || !(service || anon)) {
  console.log(JSON.stringify({ ok: false, status: 'ENV_BLOCKED' }, null, 2));
  process.exit(4);
}
const projectRef = new URL(url).hostname.split('.')[0];
if (projectRef !== expectedRef) {
  console.log(JSON.stringify({ ok: false, status: 'ENV_BLOCKED', projectRef, expectedRef }, null, 2));
  process.exit(4);
}

const key = service || anon;
const headers = { apikey: key, authorization: `Bearer ${key}` };
const out = { ok: true, projectRef, checkedAt: new Date().toISOString(), checks: [] };

const get = async (query) => {
  const res = await fetch(`${url}${query}`, { headers });
  let body = null;
  const text = await res.text();
  try { body = text ? JSON.parse(text) : null; } catch { body = String(text).slice(0, 160); }
  return { status: res.status, body };
};
const check = (name, ok, detail) => out.checks.push({ name, ok: Boolean(ok), detail });

const specRes = await get('/rest/v1/');
const spec = specRes.status === 200 ? specRes.body : {};
const defs = spec.definitions || {};
const paths = Object.keys(spec.paths || {});

check('openapi_reachable', specRes.status === 200, `status=${specRes.status}`);

const requiredTables = ['profiles', 'messages', 'message_reactions', 'conversations', 'conversation_members', 'private_messages', 'private_message_receipts', 'room_presence', 'notifications'];
for (const table of requiredTables) check(`table:${table}`, Boolean(defs[table]), defs[table] ? 'present' : 'MISSING');

const columns = {
  messages: ['deleted_at', 'edited_at', 'media_path', 'media_bucket', 'media_mime', 'media_size', 'author_id', 'client_id'],
  profiles: ['is_premium', 'verified', 'role', 'profile_visible'],
  conversations: ['kind', 'direct_key', 'last_message_id', 'last_message_at', 'last_message_preview', 'last_message_type', 'last_message_sender_id'],
  conversation_members: ['left_at', 'muted'],
  private_messages: ['sender_id', 'client_id', 'reply_to', 'deleted_at', 'edited_at', 'media_path', 'media_bucket', 'media_mime', 'media_size'],
  private_message_receipts: ['private_message_id', 'user_id', 'delivered_at', 'read_at'],
  // Contrato canónico reconciliado del remoto legacy (A5.2).
  notifications: ['message', 'type', 'title', 'is_read', 'resource_type', 'resource_id', 'user_id', 'actor_id'],
  private_requests: ['from_user_id', 'to_user_id', 'conversation_id', 'status', 'message'],
};
for (const [table, cols] of Object.entries(columns)) {
  const props = defs[table]?.properties || {};
  const missing = cols.filter((column) => !props[column]);
  check(`columns:${table}`, missing.length === 0, missing.length ? `missing=${missing.join(',')}` : 'ok');
}

const requiredRpcs = ['get_or_create_direct_conversation', 'send_private_message', 'mark_private_message_receipts', 'mark_private_conversation_read', 'is_conversation_member', 'send_private_request', 'respond_private_request'];
for (const fn of requiredRpcs) check(`rpc:${fn}`, paths.includes(`/rpc/${fn}`), paths.includes(`/rpc/${fn}`) ? 'present' : 'MISSING');

// Embed author:profiles sólo funciona si existe la FK messages.author_id -> profiles
const embed = await get('/rest/v1/messages?select=id,author:profiles(id)&limit=1');
check('fk:messages.author_id->profiles', embed.status === 200, `status=${embed.status} body=${JSON.stringify(embed.body).slice(0, 120)}`);

const probes = [
  ['messages.deleted_at', '/rest/v1/messages?select=id,deleted_at&limit=1'],
  ['profiles.is_premium', '/rest/v1/profiles?select=id,is_premium&limit=1'],
  ['profiles.verified', '/rest/v1/profiles?select=id,verified&limit=1'],
  ['profiles.role', '/rest/v1/profiles?select=id,role&limit=1'],
  ['profiles.profile_visible', '/rest/v1/profiles?select=id,profile_visible&limit=1'],
  ['private_messages.sender_id', '/rest/v1/private_messages?select=id,sender_id&limit=1'],
  ['private_messages.client_id', '/rest/v1/private_messages?select=id,client_id&limit=1'],
  ['conversation_members.left_at', '/rest/v1/conversation_members?select=conversation_id,left_at&limit=1'],
  ['private_message_receipts', '/rest/v1/private_message_receipts?select=private_message_id&limit=1'],
  ['notifications.message', '/rest/v1/notifications?select=id,message&limit=1'],
  ['notifications.is_read', '/rest/v1/notifications?select=id,is_read&limit=1'],
  ['notifications.resource_type', '/rest/v1/notifications?select=id,resource_type&limit=1'],
  ['notifications.resource_id', '/rest/v1/notifications?select=id,resource_id&limit=1'],
  ['private_requests.from_user_id', '/rest/v1/private_requests?select=id,from_user_id&limit=1'],
  ['private_requests.to_user_id', '/rest/v1/private_requests?select=id,to_user_id&limit=1'],
  ['private_requests.conversation_id', '/rest/v1/private_requests?select=id,conversation_id&limit=1'],
];
for (const [name, query] of probes) {
  const res = await get(query);
  check(`probe:${name}`, res.status === 200, `status=${res.status}`);
}

// Integridad de datos: los sender_id siguen resolviendo a profiles
const rows = await get('/rest/v1/private_messages?select=id,sender_id&sender_id=not.is.null&limit=1000');
if (rows.status === 200 && Array.isArray(rows.body)) {
  const ids = [...new Set(rows.body.map((row) => row.sender_id))];
  if (!ids.length) {
    check('data:private_messages_sender_fk', true, 'no rows');
  } else {
    const profiles = await get(`/rest/v1/profiles?select=id&id=in.(${ids.map((id) => `"${id}"`).join(',')})&limit=1000`);
    const found = new Set((Array.isArray(profiles.body) ? profiles.body : []).map((row) => row.id));
    const missing = ids.filter((id) => !found.has(id));
    check('data:private_messages_sender_fk', missing.length === 0, `authors=${ids.length} missing=${missing.length}`);
  }
}

// Integridad de relaciones: conversations / conversation_members
const [conversationsRes, membersRes, privateMessagesRes] = await Promise.all([
  get('/rest/v1/conversations?select=id&limit=1000'),
  get('/rest/v1/conversation_members?select=conversation_id,user_id&limit=1000'),
  get('/rest/v1/private_messages?select=id,conversation_id&limit=1000'),
]);
const conversationIds = new Set(
  (Array.isArray(conversationsRes.body) ? conversationsRes.body : []).map((row) => row.id),
);
const memberOrphans = (Array.isArray(membersRes.body) ? membersRes.body : []).filter(
  (row) => row.conversation_id && !conversationIds.has(row.conversation_id),
);
const privateMessageOrphans = (Array.isArray(privateMessagesRes.body) ? privateMessagesRes.body : []).filter(
  (row) => row.conversation_id && !conversationIds.has(row.conversation_id),
);
check(
  'data:conversation_members_orphan_conversations',
  memberOrphans.length === 0,
  `orphans=${memberOrphans.length}`,
);
check(
  'data:private_messages_orphan_conversations',
  privateMessageOrphans.length === 0,
  `orphans=${privateMessageOrphans.length}`,
);

out.manual_checks_required = [
  'RLS/policies: verificar con SQL (pg_policies) o Management API.',
  'Índices/constraints exactos: verificar con SQL (pg_indexes / pg_constraint).',
  'Realtime: verificar pg_publication_tables para supabase_realtime.',
  'RLS no debe estar deshabilitado en ninguna tabla del contrato.',
  'Integridad de relaciones comprobada sobre muestras de 1000 filas; con más volumen, verificar por SQL.',
  'Contrato notifications canónico: message/resource_type/resource_id/is_read (no se usan content/entity_*/read_at).',
  'Trigger profiles_protect_system_fields debe existir (pg_trigger) y proteger role/verified/is_premium.',
];

out.failed = out.checks.filter((entry) => !entry.ok);
out.status = out.failed.length ? 'DRIFT_REMAINING' : 'VERIFIED_READ_ONLY';
console.log(JSON.stringify(out, null, 2));
process.exit(out.failed.length ? 5 : 0);

