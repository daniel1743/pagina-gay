#!/usr/bin/env node
/**
 * ADAPTER_TESTS_R1 — offline certification suite for the canonical adapter.
 *
 * Scope:
 *   - static audit of the adapter source (imports, forbidden tokens)
 *   - synthetic fixtures only (no canonical export is read)
 *   - end-to-end: synthetic canonical files -> adapter CLI -> real R2 runner
 *     (--validate / --plan twice) inside a temporary directory
 *
 * The suite never prints message bodies, identities or PII. Fixture values are
 * synthetic and are only compared, never echoed.
 *
 * Usage:
 *   node ADAPTER_TESTS_CANDIDATE_R1.mjs [adapterPath]
 *   (default adapterPath: ./CANONICAL_TO_RUNNER_ADAPTER.mjs)
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
const ADAPTER = resolve(process.argv[2] || join(HERE, 'CANONICAL_TO_RUNNER_ADAPTER.mjs'));
const RUNNER = resolve(HERE, '..', '..', '..', 'scripts', 'v2-chat-opin-migration-runner.mjs');

const results = [];
function test(name, fn) {
  try { fn(); results.push({ name, ok: true }); }
  catch (error) { results.push({ name, ok: false, message: String(error.message).slice(0, 300) }); }
}
function assert(condition, message) { if (!condition) throw new Error(message); }
function equal(actual, expected, label) { assert(actual === expected, `${label}: expected ${JSON.stringify(expected)} got ${JSON.stringify(actual)}`); }
function sha(text) { return createHash('sha256').update(text).digest('hex'); }
function readJson(file) { return JSON.parse(readFileSync(file, 'utf8')); }

// ---------------------------------------------------------------------------
// Synthetic fixtures (invented, non-sensitive)
// ---------------------------------------------------------------------------
const CHAT = {
  meta: { dataset: 'principal500', synthetic: true },
  messages: [
    {
      legacy_message_id: 'sint-m1', order_index: 0, timestamp: '2026-01-01T00:00:00.000Z',
      content: 'sintetico uno', historical_display_name: 'Nombre Uno', legacy_author_uid: 'sint-uid-1',
      author_type: 'ANONYMOUS_OR_UNMAPPED', author_snapshot_only: true, profile_clickable: false,
      link_to_supabase_user: null, message_type: 'text', reply: null, media: null,
      tombstone: false, tombstone_reason: null, avatar_snapshot: '/av1.jpeg',
    },
    {
      legacy_message_id: 'sint-m2', order_index: 1, timestamp: '2026-01-01T00:01:00.000Z',
      content: 'sintetico dos', historical_display_name: 'Nombre Dos', legacy_author_uid: 'sint-uid-2',
      author_type: 'REGISTERED_MAPPED', author_snapshot_only: false, profile_clickable: true,
      link_to_supabase_user: 'PENDING_MAPPING', message_type: 'text',
      reply: { message_id: 'sint-m1', author_uid_present: false, display_name_snapshot: 'Nombre Uno', usable: true, parent_in_window: true },
      media: null, tombstone: false, tombstone_reason: null, avatar_snapshot: '/av2.jpeg',
    },
    {
      legacy_message_id: 'sint-m3', order_index: 2, timestamp: '2026-01-01T00:02:00.000Z',
      content: 'sintetico tres', historical_display_name: 'Nombre Tres', legacy_author_uid: 'sint-uid-3',
      author_type: 'ANONYMOUS_OR_UNMAPPED', author_snapshot_only: true, profile_clickable: false,
      link_to_supabase_user: null, message_type: 'text',
      reply: { message_id: 'sint-outside', author_uid_present: true, display_name_snapshot: 'Fuera', usable: false, parent_in_window: false },
      media: [{ path: 'legacy/media/sint.jpg', content_type: 'image/jpeg', kind: 'image', size_bytes: 12345 }],
      tombstone: true, tombstone_reason: 'deleted_by_author', avatar_snapshot: '/av3.jpeg',
    },
  ],
};

const OPIN = {
  meta: { dataset: 'opin', synthetic: true },
  posts: [
    { legacy_doc_id: 'sint-p1', text: 'post sintetico uno', title: '', type: 'crush', status: 'buscando', state: 'ACTIVE', color: 'purple', contact_method: 'chactivo', contact_value: null, created_at: '2026-01-01T00:00:00Z', updated_at: null, expires_at: '2026-02-01T00:00:00Z', is_active: true, is_stable: false, legacy_author_uid: 'sint-uid-1', author_display_name_snapshot: 'Nombre Uno', author_type: 'ANONYMOUS_OR_UNMAPPED', author_snapshot_only: true, profile_clickable: false, link_to_supabase_user: 'PENDING_MAPPING', avatar_snapshot: null, pii_redactions: 0 },
    { legacy_doc_id: 'sint-p2', text: 'post sintetico dos', title: '', type: null, status: 'pausado', state: 'EXPIRED', color: 'blue', contact_method: null, contact_value: null, created_at: '2026-01-01T00:00:01Z', updated_at: null, expires_at: null, is_active: false, is_stable: false, legacy_author_uid: 'sint-uid-2', author_display_name_snapshot: 'Nombre Dos', author_type: 'ANONYMOUS_OR_UNMAPPED', author_snapshot_only: true, profile_clickable: false, link_to_supabase_user: 'PENDING_MAPPING', avatar_snapshot: null, pii_redactions: 0 },
    { legacy_doc_id: 'sint-p3', text: 'post sintetico tres', title: 'Titulo', type: 'amistad', status: null, state: 'NO_EXPIRY', color: 'red', contact_method: null, contact_value: null, created_at: '2026-01-01T00:00:02Z', updated_at: null, expires_at: null, is_active: true, is_stable: true, legacy_author_uid: 'sint-uid-3', author_display_name_snapshot: 'Nombre Tres', author_type: 'ANONYMOUS_OR_UNMAPPED', author_snapshot_only: true, profile_clickable: false, link_to_supabase_user: 'PENDING_MAPPING', avatar_snapshot: null, pii_redactions: 1 },
    { legacy_doc_id: 'sint-p4', text: 'post sintetico cuatro', title: '', type: null, status: 'raro', state: 'ACTIVE', color: 'purple', contact_method: null, contact_value: null, created_at: '2026-01-01T00:00:03Z', updated_at: null, expires_at: null, is_active: true, is_stable: false, legacy_author_uid: 'sint-uid-4', author_display_name_snapshot: 'Nombre Cuatro', author_type: 'ANONYMOUS_OR_UNMAPPED', author_snapshot_only: true, profile_clickable: false, link_to_supabase_user: 'PENDING_MAPPING', avatar_snapshot: null, pii_redactions: 0 },
  ],
  comments: [
    { legacy_doc_id: 'sint-c1', legacy_post_id: 'sint-p1', comment: 'comentario sintetico uno', created_at: '2026-01-01T00:00:04Z', legacy_author_uid: 'sint-uid-5', author_display_name_snapshot: 'Nombre Cinco', author_snapshot_only: true, profile_clickable: false, pii_redactions: 0 },
    { legacy_doc_id: 'sint-c2', legacy_post_id: 'sint-p1', comment: 'comentario sintetico dos', created_at: '2026-01-01T00:00:05Z', legacy_author_uid: 'sint-uid-6', author_display_name_snapshot: 'Nombre Seis', author_snapshot_only: true, profile_clickable: false, pii_redactions: 0 },
  ],
};

const WORK = mkdtempSync(join(tmpdir(), 'adapter-cert-r1-'));
const CHAT_IN = join(WORK, 'synthetic.chat.json');
const OPIN_IN = join(WORK, 'synthetic.opin.json');
writeFileSync(CHAT_IN, `${JSON.stringify(CHAT, null, 2)}\n`, 'utf8');
writeFileSync(OPIN_IN, `${JSON.stringify(OPIN, null, 2)}\n`, 'utf8');

function runAdapter(outDir) {
  return spawnSync(process.execPath, [ADAPTER, '--chat', CHAT_IN, '--opin', OPIN_IN, '--out-dir', outDir, '--skip-sha-check'], { encoding: 'utf8' });
}
function runRunner(args) {
  return spawnSync(process.execPath, [RUNNER, ...args], { encoding: 'utf8' });
}

let outA = null;
let outB = null;
let adapterB = null;
try {
  mkdirSync(join(WORK, 'out-a'), { recursive: true });
  mkdirSync(join(WORK, 'out-b'), { recursive: true });
  adapterB = runAdapter(join(WORK, 'out-a'));
  const adapterSecond = runAdapter(join(WORK, 'out-b'));
  outA = {
    stdout: adapterB.stdout,
    chat: readJson(join(WORK, 'out-a', 'runner-input.chat.principal500.json')).rows,
    opin: readJson(join(WORK, 'out-a', 'runner-input.opin.sanitized.json')),
    report: readJson(join(WORK, 'out-a', 'adapter-transform-report.json')),
    chatBytes: readFileSync(join(WORK, 'out-a', 'runner-input.chat.principal500.json'), 'utf8'),
    opinBytes: readFileSync(join(WORK, 'out-a', 'runner-input.opin.sanitized.json'), 'utf8'),
  };
  outB = {
    chatBytes: readFileSync(join(WORK, 'out-b', 'runner-input.chat.principal500.json'), 'utf8'),
    opinBytes: readFileSync(join(WORK, 'out-b', 'runner-input.opin.sanitized.json'), 'utf8'),
    status: adapterSecond.status,
  };
  var runnerValidate = runRunner(['--validate', '--chat', join(WORK, 'out-a', 'runner-input.chat.principal500.json'), '--opin', join(WORK, 'out-a', 'runner-input.opin.sanitized.json')]);
  var runnerPlan1 = runRunner(['--plan', '--chat', join(WORK, 'out-a', 'runner-input.chat.principal500.json'), '--opin', join(WORK, 'out-a', 'runner-input.opin.sanitized.json'), '--out', join(WORK, 'run1')]);
  var runnerPlan2 = runRunner(['--plan', '--chat', join(WORK, 'out-a', 'runner-input.chat.principal500.json'), '--opin', join(WORK, 'out-a', 'runner-input.opin.sanitized.json'), '--existing-state', join(WORK, 'run1', 'migration-plan.json'), '--out', join(WORK, 'run2')]);
} catch (error) {
  console.error(`SETUP_FAILED: ${String(error.message).slice(0, 300)}`);
  rmSync(WORK, { recursive: true, force: true });
  process.exit(1);
}

function jsonOut(result) {
  try { return JSON.parse(result.stdout); } catch { throw new Error(`runner stdout not JSON (status ${result.status}): ${String(result.stderr).slice(0, 160)}`); }
}

// ---------------------------------------------------------------------------
// A. Static audit
// ---------------------------------------------------------------------------
test('A01 adapter imports only node:fs, node:path, node:crypto', () => {
  const source = readFileSync(ADAPTER, 'utf8');
  const imports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
  assert(imports.length > 0, 'no imports found');
  for (const spec of imports) assert(['node:fs', 'node:path', 'node:crypto'].includes(spec), `unexpected import: ${spec}`);
});
test('A02 no network / remote / SQL / secret tokens in adapter code', () => {
  const raw = readFileSync(ADAPTER, 'utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((line) => !line.trim().startsWith('//')).join('\n').toLowerCase();
  const forbidden = [
    'fetch(', 'axios', 'node:http', 'node:https', 'node:net', 'node:tls', 'node:dns',
    'child_process', 'postgres', 'pg://', 'createclient', 'service_role',
    'process.env', 'dotenv', '.env', 'sql', 'insert into', 'http://', 'https://',
    '@supabase', 'supabaseurl', 'supabase.from', 'supabase.auth', 'supabase.storage',
    'supabase_key', 'supabase_service', '@firebase', 'firebase-admin', 'firebase/app', 'initializeapp',
  ];
  for (const token of forbidden) assert(!code.includes(token), `forbidden token: ${token}`);
  // `link_to_supabase_user` is a canonical *data field*, not a dependency: the
  // adapter reads it and renames it to `legacy_identity_link_status`.
  assert(!/supabase(?!_user)/.test(code.replaceAll('link_to_supabase_user', '')), 'unexpected supabase reference');
});
test('A03 adapter refuses inputs whose SHA does not match the frozen exports', () => {
  const result = spawnSync(process.execPath, [ADAPTER, '--chat', CHAT_IN, '--opin', OPIN_IN, '--out-dir', join(WORK, 'out-sha')], { encoding: 'utf8' });
  assert(result.status !== 0, 'tampered/unknown input was accepted');
  assert(/CHAT_EXPORT_SHA_MISMATCH/.test(result.stderr), 'no explicit mismatch error');
});
test('A04 adapter is local-only per its transform report', () => {
  equal(outA.report.network, false, 'network');
  equal(outA.report.remote_mutation, false, 'remote_mutation');
});

// ---------------------------------------------------------------------------
// B. Chat mapping
// ---------------------------------------------------------------------------
test('B01 room made explicit, never inferred at import time', () => {
  assert(outA.chat.every((row) => row.room_id === 'principal'), 'a chat row lacks room_id=principal');
});
test('B02 legacy id, timestamp, content, display name preserved verbatim', () => {
  const r = outA.chat[0];
  equal(r.legacy_message_id, CHAT.messages[0].legacy_message_id, 'legacy_message_id');
  equal(r.createdAt, CHAT.messages[0].timestamp, 'createdAt');
  equal(r.content, CHAT.messages[0].content, 'content');
  equal(r.displayName, CHAT.messages[0].historical_display_name, 'displayName');
});
test('B03 usable reply becomes reply_to; usable=false keeps no link', () => {
  equal(outA.chat[1].reply_to, 'sint-m1', 'usable reply');
  assert(!('reply_to' in outA.chat[2]), 'unusable reply produced a link');
  equal(outA.chat[2].legacy_reply_usable, false, 'reply usability provenance');
  equal(outA.chat[2].legacy_reply_parent_in_window, false, 'parent window provenance');
});
test('B04 media reference preserved', () => {
  equal(outA.chat[2].mediaReference, 'legacy/media/sint.jpg', 'mediaReference');
  equal(outA.chat[2].legacy_media_type, 'image/jpeg', 'media type');
  equal(outA.chat[2].legacy_media_size_bytes, 12345, 'media size');
});
test('B05 tombstone state and reason preserved', () => {
  equal(outA.chat[2].legacy_tombstone, true, 'tombstone');
  equal(outA.chat[2].legacy_tombstone_reason, 'deleted_by_author', 'tombstone reason');
  equal(outA.chat[0].legacy_tombstone, false, 'tombstone false');
});
test('B06 author provenance preserved without inventing identity', () => {
  equal(outA.chat[0].legacy_author_type, 'ANONYMOUS_OR_UNMAPPED', 'author type');
  equal(outA.chat[0].legacy_author_snapshot_only, true, 'snapshot only');
  equal(outA.chat[0].legacy_profile_clickable, false, 'clickable');
  equal(outA.chat[0].legacy_author_uid, 'sint-uid-1', 'uid preserved as provenance');
  assert(!('author_id' in outA.chat[0]) && !('authorId' in outA.chat[0]), 'adapter fabricated an author id');
});
test('B07 avatar snapshot and order index preserved', () => {
  equal(outA.chat[0].legacy_avatar_snapshot, '/av1.jpeg', 'avatar');
  equal(outA.chat[1].legacy_order_index, 1, 'order index');
});

// ---------------------------------------------------------------------------
// C. OPIN posts
// ---------------------------------------------------------------------------
test('C01 canonical legacy_doc_id becomes the runner legacy_post_id', () => {
  assert(outA.opin.posts.every((p, i) => p.legacy_post_id === OPIN.posts[i].legacy_doc_id), 'post id mapping');
});
test('C02 canonical text becomes runner content', () => {
  assert(outA.opin.posts.every((p, i) => p.content === OPIN.posts[i].text), 'content mapping');
});
test('C03 contact_value and contact_method are not emitted', () => {
  const keyScan = (value) => {
    if (Array.isArray(value)) return value.some(keyScan);
    if (!value || typeof value !== 'object') return false;
    return Object.keys(value).some((key) => ['contact_value', 'contact_method'].includes(key) || keyScan(value[key]));
  };
  assert(!keyScan(outA.opin), 'sanitized contact fields leaked');
  assert(!outA.opinBytes.includes('"contact_value"'), 'contact_value key in output file');
  assert(!outA.opinBytes.includes('"contact_method"'), 'contact_method key in output file');
});
test('C04 explicit status table maps only verbatim known values', () => {
  equal(outA.opin.posts[0].status, 'buscando', 'buscando');
  equal(outA.opin.posts[1].status, 'pausado', 'pausado passed through for runner quarantine');
  equal(outA.opin.posts[3].status, 'raro', 'unknown status passed through, not invented');
});
test('C05 absent status omits the key so the runner contract default applies', () => {
  assert(!('status' in outA.opin.posts[2]), 'absent status was invented');
});
test('C06 node lifecycle is not promoted to intent status', () => {
  assert(!('state' in outA.opin.posts[0]), 'state promoted to a runner-read field');
  equal(outA.opin.posts[0].legacy_state, 'ACTIVE', 'state preserved as provenance');
  equal(outA.opin.posts[1].legacy_state, 'EXPIRED', 'expired preserved as provenance');
});
test('C07 title, type, color, timestamps preserved', () => {
  equal(outA.opin.posts[2].title, 'Titulo', 'title');
  equal(outA.opin.posts[2].type, 'amistad', 'type');
  equal(outA.opin.posts[0].color, 'purple', 'color');
  equal(outA.opin.posts[0].createdAt, OPIN.posts[0].created_at, 'createdAt');
});

// ---------------------------------------------------------------------------
// D. OPIN comments
// ---------------------------------------------------------------------------
test('D01 comment legacy id and parent id are distinct fields', () => {
  assert(outA.opin.comments.every((c, i) => c.legacy_comment_id === OPIN.comments[i].legacy_doc_id), 'comment id');
  assert(outA.opin.comments.every((c, i) => c.legacy_parent_post_id === OPIN.comments[i].legacy_post_id), 'parent id');
  assert(!outA.opin.comments.some((c) => 'legacy_post_id' in c), 'comment reused legacy_post_id');
  assert(new Set(outA.opin.comments.map((c) => c.legacy_comment_id)).size === outA.opin.comments.length, 'comment ids collapsed');
});
test('D02 comment body comes from the canonical comment field', () => {
  assert(outA.opin.comments.every((c, i) => c.content === OPIN.comments[i].comment), 'comment body');
});

// ---------------------------------------------------------------------------
// E. Determinism / safety of stdout
// ---------------------------------------------------------------------------
test('E01 two runs produce byte-identical outputs', () => {
  equal(outB.status, 0, 'second run status');
  equal(sha(outA.chatBytes), sha(outB.chatBytes), 'chat output determinism');
  equal(sha(outA.opinBytes), sha(outB.opinBytes), 'opin output determinism');
});
test('E02 adapter stdout does not leak content, names, uids or PII', () => {
  const stdout = outA.stdout.toLowerCase();
  for (const token of ['sintetico uno', 'sintetico dos', 'nombre uno', 'sint-uid-1', 'comentario sintetico']) {
    assert(!stdout.includes(token), `stdout leaked: ${token}`);
  }
});

// ---------------------------------------------------------------------------
// F. Real R2 runner contract on the transformed synthetic output
// ---------------------------------------------------------------------------
test('F01 runner --validate accepts adapter output and quarantines only unsafe rows', () => {
  equal(runnerValidate.status, 0, `runner validate status ${runnerValidate.status}: ${runnerValidate.stderr}`);
  const summary = jsonOut(runnerValidate);
  equal(summary.counts.source_rows, 9, 'source rows (3 chat + 4 posts + 2 comments)');
  equal(summary.counts.rows_to_insert, 7, 'importable rows');
  equal(summary.counts.quarantined, 2, 'quarantined rows (pausado + unknown status)');
  equal(summary.counts.duplicates, 0, 'duplicates');
  equal(summary.counts.deferred, 0, 'deferred');
  equal(summary.pii_sanitizer.findings_count, 0, 'PII findings');
  equal(summary.chat.replies, 1, 'usable replies');
  equal(summary.chat.unresolved_replies, 0, 'unresolved replies');
  equal(summary.chat.media_references, 1, 'media references');
  equal(summary.opin.orphans, 0, 'orphan comments');
  equal(summary.opin.comments, 2, 'comments');
});
test('F02 runner --plan then --plan again creates zero new inserts and zero duplicates', () => {
  equal(runnerPlan1.status, 0, `plan1 status: ${runnerPlan1.stderr}`);
  equal(runnerPlan2.status, 0, `plan2 status: ${runnerPlan2.stderr}`);
  const one = jsonOut(runnerPlan1), two = jsonOut(runnerPlan2);
  equal(one.rows_to_insert, 7, 'run1 inserts');
  equal(two.rows_to_insert, 0, 'run2 new inserts');
  equal(two.rows_to_update, 7, 'run2 updates');
  equal(two.duplicates, 0, 'run2 duplicates');
  equal(two.quarantined, 2, 'run2 quarantine stable');
});
test('F03 runner plan keeps comment ids distinct from parent ids', () => {
  const plan = readJson(join(WORK, 'run1', 'migration-plan.json'));
  const comments = plan.operations.filter((row) => row.dataset === 'opin_comment');
  equal(comments.length, 2, 'comments in plan');
  equal(new Set(comments.map((c) => c.legacy_id)).size, 2, 'unique comment ids');
  assert(comments.every((c) => c.legacy_id !== c.legacy_parent_post_id), 'comment id equals parent id');
  assert(comments.every((c) => c.parent_resolution === 'resolved'), 'unresolved parent');
});
test('F04 runner plan does not fabricate authors', () => {
  const plan = readJson(join(WORK, 'run1', 'migration-plan.json'));
  assert(plan.operations.every((row) => row.author_id === null), 'author_id fabricated');
  assert(plan.operations.every((row) => row.identity_status === 'LEGACY_UNOWNED'), 'identity status invented');
});

const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.ok ? '' : ` -> ${r.message}`}`);
console.log(JSON.stringify({
  suite: 'ADAPTER_TESTS_R1',
  adapter: ADAPTER,
  adapter_sha256: sha(readFileSync(ADAPTER, 'utf8')),
  tests: results.length,
  passed: results.length - failed.length,
  failed: failed.length,
  remote_execution: false,
  canonical_exports_read: false,
}, null, 2));

rmSync(WORK, { recursive: true, force: true });
process.exitCode = failed.length ? 1 : 0;
