#!/usr/bin/env node
/**
 * CANONICAL_TO_RUNNER_ADAPTER_R1
 * Gate: V2_PRINCIPAL500_OPIN_CANONICAL_ADAPTER_CERTIFICATION_R1
 *
 * Local-only, deterministic, read-only adapter:
 *   canonical migration exports  ->  runner input shape
 *
 * Guarantees:
 *  - reads two local JSON files, writes only inside --out;
 *  - no network, no SDK, no SQL, no Firebase, no Supabase, no QA, no Production;
 *  - never prints message/post/comment content, UIDs or PII;
 *  - refuses inputs whose SHA-256 does not match the frozen canonical exports;
 *  - does not emit the sanitized `contact_value` key (avoids the runner's
 *    name-based PII false positive without restoring or deleting any PII marker).
 *
 * Usage:
 *   node CANONICAL_TO_RUNNER_ADAPTER.mjs --chat <principal500_export.json> \
 *        --opin <opin_historical_export_sanitized.json> --out <dir> \
 *        [--no-expiry-status quarantine|buscando|active]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ADAPTER_VERSION = 'CANONICAL_TO_RUNNER_ADAPTER_R1';
export const MAPPING_VERSION = 'FIELD_MAPPING_R1';
export const STATUS_TABLE_VERSION = 'STATUS_MAPPING_R1';

/** Frozen canonical inputs (see SOURCE_CONTRACT.md). */
export const EXPECTED_SHA = {
  chat: '4e00e755b61e81ddef07037e719553f7586cff4edc9674e3d0478c6c52771853',
  opin: '2c3de2a80fcf74582852b1e5a8620c224440d72d9d51466131c72cf50270019a',
};

/** Explicit canonical -> runner status table. No invented meaning. */
export const STATUS_MAP = Object.freeze({
  buscando: 'buscando',
  hablando: 'hablando',
  quiero_mas: 'quiero_mas',
});

/** `state` is consulted only when canonical `status` is absent. */
export const STATE_MAP = Object.freeze({
  EXPIRED: 'expired',
  ACTIVE: 'active',
});

/** Statuses with no safe equivalence stay in quarantine (runner enum rejects them). */
export const STATUS_QUARANTINE = Object.freeze(['pausado']);

export const NO_EXPIRY_POLICIES = Object.freeze(['quarantine', 'buscando', 'active']);

const ROOM_ID = 'principal';
const SOURCE_COLLECTION = 'rooms/principal/messages';

export function sha256(value) {
  return createHash('sha256').update(typeof value === 'string' ? value : String(value)).digest('hex');
}

function str(value) {
  return value === null || value === undefined ? null : String(value);
}

/**
 * Canonical chat message -> runner chat row.
 * Room is implicit in the source collection; it is made explicit here.
 */
export function mapChatMessage(m) {
  return {
    legacy_message_id: m.legacy_message_id,
    room_id: ROOM_ID,
    room_slug: ROOM_ID,
    source_collection: SOURCE_COLLECTION,
    content: str(m.content) ?? '',
    createdAt: m.timestamp,
    messageType: m.message_type || 'text',
    reply_to: m.reply && m.reply.message_id ? m.reply.message_id : null,
    legacy_author_uid: m.legacy_author_uid || null,
    displayName: m.historical_display_name || null,
    // Provenance carried through the adapter (runner ignores unknown keys).
    legacy_order_index: m.order_index ?? null,
    legacy_author_type: m.author_type || null,
    legacy_tombstone: m.tombstone === true,
    legacy_tombstone_reason: m.tombstone_reason || null,
    legacy_media: m.media || null,
    legacy_avatar_snapshot: m.avatar_snapshot || null,
    legacy_profile_clickable: m.profile_clickable === true,
    legacy_author_snapshot_only: m.author_snapshot_only === true,
    legacy_link_to_supabase_user: m.link_to_supabase_user || null,
  };
}

export function transformChat(canonical) {
  const messages = Array.isArray(canonical?.messages) ? canonical.messages : [];
  return { rows: messages.map(mapChatMessage), source_rows: messages.length };
}

function resolveStatus(post, noExpiryStatus) {
  const rawStatus = post.status === undefined || post.status === null || post.status === '' ? null : String(post.status);
  if (rawStatus !== null) {
    if (STATUS_MAP[rawStatus]) return { status: STATUS_MAP[rawStatus], action: 'IMPORT', rule: `status:${rawStatus}` };
    return { status: rawStatus, action: 'QUARANTINE', rule: `status:${rawStatus}` };
  }
  const rawState = post.state === undefined || post.state === null || post.state === '' ? null : String(post.state);
  if (rawState !== null && STATE_MAP[rawState]) return { status: STATE_MAP[rawState], action: 'IMPORT', rule: `state:${rawState}` };
  if (rawState === 'NO_EXPIRY') {
    if (noExpiryStatus === 'quarantine') return { status: 'no_expiry', action: 'QUARANTINE', rule: 'state:NO_EXPIRY' };
    return { status: noExpiryStatus, action: 'IMPORT', rule: `state:NO_EXPIRY->${noExpiryStatus}` };
  }
  return { status: rawState ? rawState.toLowerCase() : 'unknown', action: 'QUARANTINE', rule: `state:${rawState ?? 'absent'}` };
}

/** Canonical OPIN post -> runner post row. */
export function mapOpinPost(p, noExpiryStatus = 'quarantine') {
  const resolved = resolveStatus(p, noExpiryStatus);
  return {
    legacy_post_id: p.legacy_doc_id,
    content: str(p.text) ?? '',
    title: p.title || '',
    color: p.color || 'purple',
    status: resolved.status,
    type: p.type || null,
    createdAt: p.created_at,
    updatedAt: p.updated_at || p.created_at,
    legacy_author_uid: p.legacy_author_uid || null,
    displayName: p.author_display_name_snapshot || null,
    // Provenance. `contact_value` / `contact_method` are deliberately NOT copied.
    legacy_status: p.status ?? null,
    legacy_state: p.state ?? null,
    legacy_pii_redactions: Number(p.pii_redactions || 0),
    legacy_avatar_snapshot: p.avatar_snapshot || null,
    legacy_expires_at: p.expires_at || null,
    legacy_link_to_supabase_user: p.link_to_supabase_user || null,
  };
}

/** Canonical OPIN comment -> runner comment row. */
export function mapOpinComment(c) {
  return {
    legacy_comment_id: c.legacy_doc_id,
    parentPostId: c.legacy_post_id,
    content: str(c.comment) ?? '',
    createdAt: c.created_at,
    legacy_author_uid: c.legacy_author_uid || null,
    displayName: c.author_display_name_snapshot || null,
    legacy_pii_redactions: Number(c.pii_redactions || 0),
  };
}

export function transformOpin(canonical, { noExpiryStatus = 'quarantine' } = {}) {
  if (!NO_EXPIRY_POLICIES.includes(noExpiryStatus)) throw new Error(`INVALID_NO_EXPIRY_POLICY: ${noExpiryStatus}`);
  const posts = Array.isArray(canonical?.posts) ? canonical.posts : [];
  const comments = Array.isArray(canonical?.comments) ? canonical.comments : [];
  const mappedPosts = posts.map((p) => mapOpinPost(p, noExpiryStatus));
  const quarantine = [];
  mappedPosts.forEach((row, index) => {
    const resolved = resolveStatus(posts[index], noExpiryStatus);
    if (resolved.action === 'QUARANTINE') {
      quarantine.push({ dataset: 'opin_post', legacy_post_id: row.legacy_post_id, rule: resolved.rule });
    }
  });
  return {
    posts: mappedPosts,
    comments: comments.map(mapOpinComment),
    source_rows: posts.length + comments.length,
    status_quarantine: quarantine,
  };
}

function parseArgs(argv) {
  const args = { no_expiry_status: 'quarantine' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') { args.help = true; continue; }
    if (['--chat', '--opin', '--out', '--no-expiry-status'].includes(arg)) {
      const value = argv[++i];
      if (!value) throw new Error(`${arg} requires a value`);
      args[arg.slice(2).replaceAll('-', '_')] = value;
      continue;
    }
    throw new Error(`Unknown option: ${arg}`);
  }
  return args;
}

function usage() {
  console.log(`${ADAPTER_VERSION}

Usage:
  node CANONICAL_TO_RUNNER_ADAPTER.mjs --chat <file> --opin <file> --out <dir> [--no-expiry-status quarantine|buscando|active]

Reads the frozen canonical exports and writes:
  <out>/runner-input.chat.json
  <out>/runner-input.opin.json
  <out>/adapter-output.manifest.json

No network. No SDK. No SQL. No remote target. Local transform only.`);
}

function readInput(file, role) {
  const path = resolve(file);
  if (!existsSync(path)) throw new Error(`INPUT_NOT_FOUND: ${role}: ${path}`);
  const text = readFileSync(path, 'utf8');
  const digest = sha256(text);
  const expected = EXPECTED_SHA[role];
  if (expected && digest !== expected) throw new Error(`INPUT_SHA_MISMATCH: ${role}: expected ${expected} got ${digest}`);
  let value;
  try { value = JSON.parse(text); } catch (error) { throw new Error(`INPUT_INVALID_JSON: ${role}: ${error.message}`); }
  return { path, text, digest, value, bytes: Buffer.byteLength(text, 'utf8') };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { usage(); return 0; }
  if (!args.chat || !args.opin || !args.out) throw new Error('EXIT_GUARD: --chat, --opin and --out are required');

  const chatInput = readInput(args.chat, 'chat');
  const opinInput = readInput(args.opin, 'opin');
  const chat = transformChat(chatInput.value);
  const opin = transformOpin(opinInput.value, { noExpiryStatus: args.no_expiry_status });

  const outDir = resolve(args.out);
  mkdirSync(outDir, { recursive: true });
  const chatOut = { rows: chat.rows };
  const opinOut = { posts: opin.posts, comments: opin.comments };
  const chatText = `${JSON.stringify(chatOut, null, 2)}\n`;
  const opinText = `${JSON.stringify(opinOut, null, 2)}\n`;

  const chatPath = join(outDir, 'runner-input.chat.json');
  const opinPath = join(outDir, 'runner-input.opin.json');
  writeFileSync(chatPath, chatText, 'utf8');
  writeFileSync(opinPath, opinText, 'utf8');

  const selfPath = fileURLToPath(import.meta.url);
  const adapterHash = sha256(readFileSync(selfPath, 'utf8'));

  const manifest = {
    adapter: ADAPTER_VERSION,
    mapping_version: MAPPING_VERSION,
    status_table_version: STATUS_TABLE_VERSION,
    adapter_path: selfPath,
    adapter_sha256: adapterHash,
    generated_at: new Date().toISOString(),
    remote: false,
    qa_import: false,
    production_import: false,
    no_expiry_policy: args.no_expiry_status,
    inputs: [
      { role: 'chat', path: chatInput.path, bytes: chatInput.bytes, sha256: chatInput.digest, rows: chat.source_rows },
      { role: 'opin', path: opinInput.path, bytes: opinInput.bytes, sha256: opinInput.digest, rows: opin.source_rows },
    ],
    outputs: [
      { role: 'chat', path: chatPath, bytes: Buffer.byteLength(chatText, 'utf8'), sha256: sha256(chatText), rows: chat.rows.length },
      { role: 'opin', path: opinPath, bytes: Buffer.byteLength(opinText, 'utf8'), sha256: sha256(opinText), rows: opin.posts.length + opin.comments.length },
    ],
    counts: {
      chat_messages: chat.rows.length,
      opin_posts: opin.posts.length,
      opin_comments: opin.comments.length,
      total_rows: chat.rows.length + opin.posts.length + opin.comments.length,
      status_quarantine: opin.status_quarantine.length,
    },
    status_quarantine: opin.status_quarantine,
  };
  writeFileSync(join(outDir, 'adapter-output.manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  console.log(JSON.stringify({
    adapter: ADAPTER_VERSION,
    counts: manifest.counts,
    chat_out: chatPath,
    opin_out: opinPath,
    remote: false,
  }, null, 2));
  return 0;
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (invokedDirectly) {
  try { process.exitCode = main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
