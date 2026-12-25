#!/usr/bin/env node
/**
 * ADAPTER_TESTS — offline, synthetic only.
 * No canonical export is read. No content, UID or PII is printed.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  transformChat,
  transformOpin,
  mapChatMessage,
  mapOpinPost,
  mapOpinComment,
  STATUS_MAP,
  ADAPTER_VERSION,
} from './CANONICAL_TO_RUNNER_ADAPTER.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const results = [];
function test(name, fn) {
  try { fn(); results.push({ name, ok: true }); } catch (error) { results.push({ name, ok: false, message: error.message }); }
}
function assert(condition, message) { if (!condition) throw new Error(message); }
function equal(actual, expected, label) { assert(actual === expected, `${label}: expected ${JSON.stringify(expected)} got ${JSON.stringify(actual)}`); }

const chatFixture = {
  messages: [
    {
      legacy_message_id: 'm-001', timestamp: '2026-01-01T00:00:00.000Z', content: 'hola',
      message_type: 'text', order_index: 0, legacy_author_uid: 'uid-a', author_type: 'ANONYMOUS_OR_UNMAPPED',
      historical_display_name: 'Anon', profile_clickable: false, author_snapshot_only: true,
      avatar_snapshot: '/avatar_por_defecto.jpeg', link_to_supabase_user: null,
      tombstone: false, tombstone_reason: null, media: null,
      reply: { message_id: 'm-000', usable: true, parent_in_window: true, display_name_snapshot: 'X', author_uid_present: true },
    },
    {
      legacy_message_id: 'm-002', timestamp: '2026-01-01T00:01:00.000Z', content: 'foto',
      message_type: 'text', order_index: 1, legacy_author_uid: 'uid-b', author_type: 'REGISTERED_MAPPED',
      historical_display_name: 'Reg', profile_clickable: true, author_snapshot_only: false,
      avatar_snapshot: '/a2.jpeg', link_to_supabase_user: '11111111-1111-4111-8111-111111111111',
      tombstone: true, tombstone_reason: 'deleted_by_author', media: { path: 'legacy/x.jpg', mime: 'image/jpeg' },
      reply: null,
    },
  ],
};

const opinFixture = {
  posts: [
    { legacy_doc_id: 'p1', text: 'post uno', title: '', color: 'purple', status: 'buscando', state: 'ACTIVE', type: 'crush', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', legacy_author_uid: 'uid-a', author_display_name_snapshot: 'Anon', pii_redactions: 0, contact_value: '', contact_method: 'chactivo', avatar_snapshot: null, expires_at: null, link_to_supabase_user: null },
    { legacy_doc_id: 'p2', text: 'post dos', title: 't', color: 'red', status: 'pausado', state: 'ACTIVE', type: null, created_at: '2026-01-01T00:00:01Z', updated_at: null, legacy_author_uid: 'uid-b', author_display_name_snapshot: 'Reg', pii_redactions: 1, contact_value: '', contact_method: null, avatar_snapshot: null, expires_at: null, link_to_supabase_user: null },
    { legacy_doc_id: 'p3', text: 'post tres', title: '', color: 'blue', status: null, state: 'EXPIRED', type: null, created_at: '2026-01-01T00:00:02Z', updated_at: null, legacy_author_uid: 'uid-c', author_display_name_snapshot: 'C', pii_redactions: 0, contact_value: '', contact_method: null, avatar_snapshot: null, expires_at: '2026-02-01T00:00:00Z', link_to_supabase_user: null },
    { legacy_doc_id: 'p4', text: 'post cuatro', title: '', color: 'blue', status: null, state: 'NO_EXPIRY', type: 'amistad', created_at: '2026-01-01T00:00:03Z', updated_at: null, legacy_author_uid: 'uid-d', author_display_name_snapshot: 'D', pii_redactions: 0, contact_value: '', contact_method: null, avatar_snapshot: null, expires_at: null, link_to_supabase_user: null },
    { legacy_doc_id: 'p5', text: 'post cinco', title: '', color: 'blue', status: 'estado_raro', state: 'ACTIVE', type: null, created_at: '2026-01-01T00:00:04Z', updated_at: null, legacy_author_uid: 'uid-e', author_display_name_snapshot: 'E', pii_redactions: 0, contact_value: '', contact_method: null, avatar_snapshot: null, expires_at: null, link_to_supabase_user: null },
  ],
  comments: [
    { legacy_doc_id: 'c1', legacy_post_id: 'p1', comment: 'comentario uno', created_at: '2026-01-01T00:00:05Z', legacy_author_uid: 'uid-f', author_display_name_snapshot: 'F', pii_redactions: 0, profile_clickable: false },
    { legacy_doc_id: 'c2', legacy_post_id: 'p1', comment: 'comentario dos', created_at: '2026-01-01T00:00:06Z', legacy_author_uid: 'uid-g', author_display_name_snapshot: 'G', pii_redactions: 0, profile_clickable: false },
  ],
};

test('T01 chat room made explicit as principal', () => {
  const out = transformChat(chatFixture).rows;
  equal(out[0].room_id, 'principal', 'room_id');
  equal(out[0].room_slug, 'principal', 'room_slug');
  equal(out[0].source_collection, 'rooms/principal/messages', 'source_collection');
});
test('T02 chat legacy id, timestamp and content preserved', () => {
  const r = transformChat(chatFixture).rows[0];
  equal(r.legacy_message_id, 'm-001', 'legacy_message_id');
  equal(r.createdAt, '2026-01-01T00:00:00.000Z', 'createdAt');
  equal(r.content, 'hola', 'content');
});
test('T03 chat reply mapped to reply_to', () => {
  const r = transformChat(chatFixture).rows[0];
  equal(r.reply_to, 'm-000', 'reply_to');
  equal(transformChat(chatFixture).rows[1].reply_to, null, 'null reply');
});
test('T04 chat media preserved', () => {
  const r = transformChat(chatFixture).rows[1];
  assert(r.legacy_media && r.legacy_media.path === 'legacy/x.jpg', 'media not preserved');
});
test('T05 chat tombstone preserved', () => {
  const rows = transformChat(chatFixture).rows;
  equal(rows[0].legacy_tombstone, false, 'tombstone false');
  equal(rows[1].legacy_tombstone, true, 'tombstone true');
  equal(rows[1].legacy_tombstone_reason, 'deleted_by_author', 'reason');
});
test('T06 chat order_index preserved', () => {
  const rows = transformChat(chatFixture).rows;
  equal(rows[0].legacy_order_index, 0, 'index 0');
  equal(rows[1].legacy_order_index, 1, 'index 1');
});
test('T07 chat avatar snapshot preserved', () => {
  equal(transformChat(chatFixture).rows[0].legacy_avatar_snapshot, '/avatar_por_defecto.jpeg', 'avatar');
});
test('T08 post canonical legacy_doc_id becomes legacy_post_id', () => {
  const posts = transformOpin(opinFixture).posts;
  equal(posts[0].legacy_post_id, 'p1', 'legacy_post_id');
});
test('T09 no contact_value / contact_method keys emitted', () => {
  const text = JSON.stringify(transformOpin(opinFixture));
  assert(!text.includes('contact_value'), 'contact_value leaked');
  assert(!text.includes('contact_method'), 'contact_method leaked');
});
test('T10 explicit statuses map one-to-one', () => {
  const posts = transformOpin(opinFixture).posts;
  equal(posts[0].status, 'buscando', 'buscando');
  for (const [source, target] of Object.entries(STATUS_MAP)) equal(target, source, `map ${source}`);
});
test('T11 pausado stays in quarantine', () => {
  const out = transformOpin(opinFixture);
  equal(out.posts[1].status, 'pausado', 'raw status passed through');
  assert(out.status_quarantine.some((q) => q.legacy_post_id === 'p2' && q.rule === 'status:pausado'), 'pausado not flagged');
});
test('T12 null status falls back to state mapping', () => {
  const posts = transformOpin(opinFixture).posts;
  equal(posts[2].status, 'expired', 'EXPIRED -> expired');
});
test('T13 NO_EXPIRY default quarantine, policy override importable', () => {
  const strict = transformOpin(opinFixture);
  assert(strict.status_quarantine.some((q) => q.legacy_post_id === 'p4' && q.rule === 'state:NO_EXPIRY'), 'NO_EXPIRY not quarantined');
  const relaxed = transformOpin(opinFixture, { noExpiryStatus: 'buscando' });
  equal(relaxed.posts[3].status, 'buscando', 'policy override');
  assert(!relaxed.status_quarantine.some((q) => q.legacy_post_id === 'p4'), 'policy still quarantined');
});
test('T14 comment id and parent id are distinct fields', () => {
  const rows = transformOpin(opinFixture).comments;
  equal(rows[0].legacy_comment_id, 'c1', 'comment id');
  equal(rows[0].parentPostId, 'p1', 'parent id');
  assert(rows[0].legacy_comment_id !== rows[1].legacy_comment_id, 'ids collapsed');
});
test('T15 comment body comes from canonical comment field', () => {
  equal(transformOpin(opinFixture).comments[0].content, 'comentario uno', 'body');
});
test('T16 transformation is deterministic', () => {
  equal(JSON.stringify(transformOpin(opinFixture)), JSON.stringify(transformOpin(opinFixture)), 'opin deterministic');
  equal(JSON.stringify(transformChat(chatFixture)), JSON.stringify(transformChat(chatFixture)), 'chat deterministic');
});
test('T17 source order preserved', () => {
  const rows = transformChat(chatFixture).rows;
  equal(rows[0].legacy_message_id, 'm-001', 'first');
  equal(rows[1].legacy_message_id, 'm-002', 'second');
  const comments = transformOpin(opinFixture).comments;
  equal(comments[0].legacy_comment_id, 'c1', 'c1 first');
  equal(comments[1].legacy_comment_id, 'c2', 'c2 second');
});
test('T18 unknown status quarantined', () => {
  const out = transformOpin(opinFixture);
  assert(out.status_quarantine.some((q) => q.legacy_post_id === 'p5'), 'unknown status not flagged');
});
test('T19 adapter source has no network or remote tokens', () => {
  const raw = readFileSync(join(HERE, 'CANONICAL_TO_RUNNER_ADAPTER.mjs'), 'utf8');
  // Comments mention the forbidden technologies by name; scan code only.
  const source = raw.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
  // Match actual remote/import usage, not provenance field names such as
  // `legacy_link_to_supabase_user` (a data field, not a dependency).
  const forbidden = [
    'fetch(', 'http.request', 'https.request', 'axios', 'createclient(',
    'child_process', 'new Pool(', 'postgres://',
    "from 'node:http'", "from 'node:https'", "from 'node:net'", "from 'node:tls'", "from 'node:dns'",
    "from 'firebase", "from '@supabase", "require('firebase", "require('@supabase",
  ];
  for (const token of forbidden) assert(!source.toLowerCase().includes(token.toLowerCase()), `forbidden token: ${token}`);
  assert(source.includes("from 'node:fs'"), 'fs import missing');
});
test('T20 shipped adapter declares the expected version', () => {
  equal(ADAPTER_VERSION, 'CANONICAL_TO_RUNNER_ADAPTER_R1', 'version');
});
test('T21 mapChatMessage is pure (no mutation of input)', () => {
  const clone = JSON.stringify(chatFixture);
  mapChatMessage(chatFixture.messages[0]);
  equal(JSON.stringify(chatFixture), clone, 'input mutated');
});
test('T22 mapOpinPost / mapOpinComment do not mutate input', () => {
  const clone = JSON.stringify(opinFixture);
  mapOpinPost(opinFixture.posts[0]);
  mapOpinComment(opinFixture.comments[0]);
  equal(JSON.stringify(opinFixture), clone, 'input mutated');
});

const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.ok ? '' : ` -> ${r.message}`}`);
console.log(JSON.stringify({ adapter: ADAPTER_VERSION, tests: results.length, passed: results.length - failed.length, failed: failed.length, remote_execution: false }, null, 2));
process.exitCode = failed.length ? 1 : 0;
