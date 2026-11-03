#!/usr/bin/env node
/**
 * CH-01 A5.2 — PREFLIGHT READ-ONLY del legacy remoto antes de una reconciliación.
 *
 * NO ESCRIBE NADA. Sólo GET (PostgREST / OpenAPI).
 * No imprime secretos, ni contenido de mensajes, ni emails/PII: únicamente conteos,
 * ids de relación (cuando hacen falta) y claves técnicas.
 *
 * Uso: node scripts/ch01-a52-legacy-preflight.mjs [--expected-ref=uvggszuvxdrdbaaedqyr]
 * Salida: JSON por stdout. Exit codes: 0 = sin bloqueos, 3 = bloqueos, 4 = entorno.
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

if (!url || !anon) {
  console.log(JSON.stringify({ ok: false, status: 'ENV_BLOCKED', reason: 'MISSING_SUPABASE_ENV' }, null, 2));
  process.exit(4);
}

const projectRef = new URL(url).hostname.split('.')[0];
if (projectRef !== expectedRef) {
  console.log(JSON.stringify({ ok: false, status: 'ENV_BLOCKED', reason: 'PROJECT_REF_MISMATCH', projectRef, expectedRef }, null, 2));
  process.exit(4);
}

const key = service || anon;
const headers = { apikey: key, authorization: `Bearer ${key}` };
const out = { ok: true, projectRef, checkedAt: new Date().toISOString(), checks: {}, blockers: [] };

const get = async (query, extraHeaders = {}) => {
  const res = await fetch(`${url}${query}`, { headers: { ...headers, ...extraHeaders } });
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = String(text).slice(0, 200); }
  return { status: res.status, body, contentRange: res.headers.get('content-range') };
};

const countOf = (contentRange) => {
  if (!contentRange) return null;
  const total = Number(String(contentRange).split('/')[1]);
  return Number.isFinite(total) ? total : null;
};

const countTable = async (table) => {
  const res = await get(`/rest/v1/${table}?select=*`, { prefer: 'count=exact', range: '0-0' });
  return { exists: res.status === 200 || res.status === 206, status: res.status, count: countOf(res.contentRange) };
};

const fetchAll = async (table, select, extra = '') => {
  const rows = [];
  const pageSize = 1000;
  for (let offset = 0; offset < 20000; offset += pageSize) {
    const res = await get(`/rest/v1/${table}?select=${encodeURIComponent(select)}${extra}&limit=${pageSize}&offset=${offset}`);
    if (res.status !== 200 && res.status !== 206) return { error: res.status, body: res.body, rows };
    rows.push(...(Array.isArray(res.body) ? res.body : []));
    if (!Array.isArray(res.body) || res.body.length < pageSize) break;
  }
  return { rows };
};
const tableNames = ['profiles', 'messages', 'private_messages', 'conversations', 'conversation_members', 'private_message_receipts', 'message_receipts', 'room_presence'];
out.checks.tables = {};
for (const table of tableNames) out.checks.tables[table] = await countTable(table);

const profileIds = new Set((await fetchAll('profiles', 'id')).rows.map((row) => row.id));

const messageAuthors = (await fetchAll('messages', 'id,author_id')).rows;
const messageAuthorIds = [...new Set(messageAuthors.map((row) => row.author_id).filter(Boolean))];
const orphanMessageAuthors = messageAuthorIds.filter((id) => !profileIds.has(id));

const privateMessages = (await fetchAll('private_messages', 'id,author_id,conversation_id,media')).rows;
const privateAuthorIds = [...new Set(privateMessages.map((row) => row.author_id).filter(Boolean))];
const orphanPrivateAuthors = privateAuthorIds.filter((id) => !profileIds.has(id));
const conversationRows = (await fetchAll('conversations', 'id,conversation_type')).rows;
const conversationIds = new Set(conversationRows.map((row) => row.id));
const orphanPrivateConversations = [...new Set(privateMessages.map((row) => row.conversation_id).filter(Boolean))].filter((id) => !conversationIds.has(id));
const legacyMediaRows = privateMessages.filter((row) => row.media !== null && row.media !== undefined).length;

const members = (await fetchAll('conversation_members', 'conversation_id,user_id,last_read_at')).rows;
const memberPairs = new Set();
const duplicateMemberPairs = [];
for (const row of members) {
  const pair = `${row.conversation_id}:${row.user_id}`;
  if (memberPairs.has(pair)) duplicateMemberPairs.push(pair);
  memberPairs.add(pair);
}
const orphanMemberUsers = [...new Set(members.map((row) => row.user_id).filter(Boolean))].filter((id) => !profileIds.has(id));
const orphanMemberConversations = [...new Set(members.map((row) => row.conversation_id).filter(Boolean))].filter((id) => !conversationIds.has(id));

const pairsByConversation = new Map();
for (const row of members) {
  const entry = pairsByConversation.get(row.conversation_id) || [];
  entry.push(row.user_id);
  pairsByConversation.set(row.conversation_id, entry);
}
const directCandidates = new Map();
const duplicateDirectPairs = [];
for (const conversation of conversationRows) {
  const ids = pairsByConversation.get(conversation.id) || [];
  if (ids.length !== 2) continue;
  const keyPair = [...ids].sort().join(':');
  if (directCandidates.has(keyPair)) duplicateDirectPairs.push(keyPair);
  directCandidates.set(keyPair, conversation.id);
}

out.checks.profiles = { count: profileIds.size };
out.checks.messages = {
  count: messageAuthors.length,
  distinctAuthors: messageAuthorIds.length,
  orphanAuthors: orphanMessageAuthors.length,
};
out.checks.privateMessages = {
  count: privateMessages.length,
  distinctAuthors: privateAuthorIds.length,
  orphanAuthors: orphanPrivateAuthors.length,
  orphanConversations: orphanPrivateConversations.length,
  legacyMediaRows,
  legacyMediaJsonTypes: [...new Set(privateMessages.map((row) => (row.media === null || row.media === undefined ? 'null' : typeof row.media)))],
};
out.checks.conversations = {
  count: conversationRows.length,
  directCandidates: directCandidates.size,
  duplicateDirectPairs: duplicateDirectPairs.length,
};
out.checks.conversationMembers = {
  count: members.length,
  duplicatePairs: duplicateMemberPairs.length,
  orphanUsers: orphanMemberUsers.length,
  orphanConversations: orphanMemberConversations.length,
};
out.checks.privateReceipts = { exists: out.checks.tables.private_message_receipts.exists, count: out.checks.tables.private_message_receipts.count };
out.checks.legacyPublicReceipts = { exists: out.checks.tables.message_receipts.exists, count: out.checks.tables.message_receipts.count };

const addBlocker = (name, detail) => out.blockers.push({ name, detail });
if (!out.checks.tables.profiles.exists) addBlocker('profiles_missing', null);
if (!out.checks.tables.messages.exists) addBlocker('messages_missing', null);
if (!out.checks.tables.private_messages.exists) addBlocker('private_messages_missing', null);
if (!out.checks.tables.conversations.exists) addBlocker('conversations_missing', null);
if (!out.checks.tables.conversation_members.exists) addBlocker('conversation_members_missing', null);
if (orphanMessageAuthors.length) addBlocker('messages_orphan_authors', orphanMessageAuthors.length);
if (orphanPrivateAuthors.length) addBlocker('private_messages_orphan_authors', orphanPrivateAuthors.length);
if (orphanPrivateConversations.length) addBlocker('private_messages_orphan_conversations', orphanPrivateConversations.length);
if (duplicateMemberPairs.length) addBlocker('conversation_members_duplicate_pairs', duplicateMemberPairs.length);
if (orphanMemberUsers.length) addBlocker('conversation_members_orphan_users', orphanMemberUsers.length);
if (orphanMemberConversations.length) addBlocker('conversation_members_orphan_conversations', orphanMemberConversations.length);
if (duplicateDirectPairs.length) addBlocker('duplicate_direct_conversation_pairs', duplicateDirectPairs.length);

out.status = out.blockers.length ? 'BLOCKED_BY_LEGACY_DATA' : 'CLEAN';
console.log(JSON.stringify(out, null, 2));
process.exit(out.blockers.length ? 3 : 0);

