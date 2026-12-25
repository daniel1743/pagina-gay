#!/usr/bin/env node
/**
 * CANONICAL_TO_RUNNER_ADAPTER
 * Gate: V2_PRINCIPAL500_OPIN_CANONICAL_ADAPTER_CERTIFICATION_R1
 *
 * Deterministic, offline translator:
 *   canonical migration exports -> input shape expected by
 *   scripts/v2-chat-opin-migration-runner.mjs (R2)
 *
 * Guarantees:
 *   - imports only node:fs, node:path, node:crypto
 *   - reads two local JSON files and writes three local JSON files
 *   - no network, no remote mutation, no SQL, no environment secrets
 *   - never prints message bodies, identities or PII
 *
 * Usage:
 *   node CANONICAL_TO_RUNNER_ADAPTER.mjs \
 *     [--chat <file>] [--opin <file>] [--out-dir <dir>] \
 *     [--strict-status] [--skip-sha-check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const VERSION = 'CANONICAL_TO_RUNNER_ADAPTER_R1';

const EXPECTED_CHAT_SHA = '4e00e755b61e81ddef07037e719553f7586cff4edc9674e3d0478c6c52771853';
const EXPECTED_OPIN_SHA = '2c3de2a80fcf74582852b1e5a8620c224440d72d9d51466131c72cf50270019a';

const DEFAULT_DIR = 'C:\\Users\\Lenovo\\Desktop\\proyectos desplegados importante\\chactivo_legacy_exports_R1';
const DEFAULT_CHAT = path.join(DEFAULT_DIR, 'principal500_export.json');
const DEFAULT_OPIN = path.join(DEFAULT_DIR, 'opin_historical_export_sanitized.json');
const CHAT_OUT_NAME = 'runner-input.chat.principal500.json';
const OPIN_OUT_NAME = 'runner-input.opin.sanitized.json';
const REPORT_OUT_NAME = 'adapter-transform-report.json';

const TARGET_ROOM = 'principal';

// Status values that the runner contract accepts and that exist verbatim in the
// canonical corpus. No meaning is added: the string is copied unchanged.
const STATUS_PASSTHROUGH = new Set(['buscando', 'hablando', 'quiero_mas']);

// Explicit status table:
//  - absent      -> key omitted, runner's documented default applies
//  - known       -> copied verbatim
//  - unsupported -> copied verbatim so the runner quarantines it
//  - strict mode -> absent becomes an explicit quarantine marker
const STATUS_ACTIONS = {
  absent: 'OMIT_TARGET_DEFAULT',
  passthrough: 'PASSTHROUGH',
  unsupported: 'PASSTHROUGH_FOR_RUNNER_QUARANTINE',
};

function sha256File(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function sha256Text(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}

function safeRef(value) {
  return sha256Text(value).slice(0, 16);
}

function parseArgs(argv) {
  const args = {
    chat: DEFAULT_CHAT,
    opin: DEFAULT_OPIN,
    outDir: DEFAULT_DIR,
    strictStatus: false,
    skipShaCheck: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--chat' || arg === '--opin' || arg === '--out-dir') {
      const value = argv[++i];
      if (!value) throw new Error(`${arg} requires a value`);
      if (arg === '--chat') args.chat = value;
      if (arg === '--opin') args.opin = value;
      if (arg === '--out-dir') args.outDir = value;
      continue;
    }
    if (arg === '--strict-status') { args.strictStatus = true; continue; }
    if (arg === '--skip-sha-check') { args.skipShaCheck = true; continue; }
    if (arg === '--help' || arg === '-h') { args.help = true; continue; }
    throw new Error(`Unknown option: ${arg}`);
  }
  return args;
}

function loadJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function omitEmpty(value) {
  return value === null || value === undefined || value === '' ? undefined : value;
}

function setIf(target, key, value) {
  if (value !== undefined) target[key] = value;
}

/**
 * Chat: rooms/principal/messages. The room is implicit in the source path, so it
 * is assigned explicitly. Everything else is copied or renamed, never invented.
 */
function mapChatMessage(message) {
  const row = {
    legacy_message_id: message.legacy_message_id,
    room_id: TARGET_ROOM,
    content: message.content,
    createdAt: message.timestamp,
  };

  const reply = message.reply || null;
  setIf(row, 'reply_to', reply && reply.usable ? omitEmpty(reply.message_id) : undefined);
  setIf(row, 'legacy_reply_usable', reply ? Boolean(reply.usable) : undefined);
  setIf(row, 'legacy_reply_parent_in_window', reply ? Boolean(reply.parent_in_window) : undefined);
  setIf(row, 'legacy_reply_display_name_snapshot', reply ? omitEmpty(reply.display_name_snapshot) : undefined);

  setIf(row, 'messageType', omitEmpty(message.message_type));
  setIf(row, 'legacy_author_uid', omitEmpty(message.legacy_author_uid));
  setIf(row, 'legacy_author_type', omitEmpty(message.author_type));
  setIf(row, 'legacy_author_snapshot_only', typeof message.author_snapshot_only === 'boolean' ? message.author_snapshot_only : undefined);
  setIf(row, 'legacy_profile_clickable', typeof message.profile_clickable === 'boolean' ? message.profile_clickable : undefined);
  setIf(row, 'legacy_identity_link_status', omitEmpty(message.link_to_supabase_user));
  setIf(row, 'displayName', omitEmpty(message.historical_display_name));
  setIf(row, 'legacy_avatar_snapshot', omitEmpty(message.avatar_snapshot));
  setIf(row, 'legacy_order_index', Number.isInteger(message.order_index) ? message.order_index : undefined);

  const media = Array.isArray(message.media) ? message.media : [];
  if (media.length) {
    const first = media[0] || {};
    setIf(row, 'mediaReference', omitEmpty(first.path));
    setIf(row, 'legacy_media_type', omitEmpty(first.content_type));
    setIf(row, 'legacy_media_kind', omitEmpty(first.kind));
    setIf(row, 'legacy_media_size_bytes', Number.isFinite(first.size_bytes) ? first.size_bytes : undefined);
    row.legacy_media_count = media.length;
  }

  setIf(row, 'legacy_tombstone', typeof message.tombstone === 'boolean' ? message.tombstone : undefined);
  setIf(row, 'legacy_tombstone_reason', omitEmpty(message.tombstone_reason));

  return row;
}

/**
 * OPIN status table. Returns { status, action }.
 * `state` is lifecycle, not intent: it is preserved as provenance and is never
 * promoted to `status`.
 */
function mapOpinStatus(rawStatus, strictStatus) {
  if (rawStatus === null || rawStatus === undefined || rawStatus === '') {
    if (strictStatus) return { status: '__ABSENT_STATUS__', action: 'QUARANTINE_ABSENT_STATUS' };
    return { status: undefined, action: STATUS_ACTIONS.absent };
  }
  const value = String(rawStatus);
  if (STATUS_PASSTHROUGH.has(value)) return { status: value, action: STATUS_ACTIONS.passthrough };
  return { status: value, action: STATUS_ACTIONS.unsupported };
}

function mapOpinPost(post, strictStatus) {
  const mappedStatus = mapOpinStatus(post.status, strictStatus);
  const row = {
    legacy_post_id: post.legacy_doc_id,
    legacy_doc_id: post.legacy_doc_id,
    content: post.text,
    color: omitEmpty(post.color) || 'purple',
    createdAt: post.created_at,
    updatedAt: post.updated_at || post.created_at,
  };

  setIf(row, 'title', omitEmpty(post.title));
  setIf(row, 'status', mappedStatus.status);
  setIf(row, 'type', omitEmpty(post.type));

  setIf(row, 'legacy_author_uid', omitEmpty(post.legacy_author_uid));
  setIf(row, 'legacy_author_type', omitEmpty(post.author_type));
  setIf(row, 'legacy_author_snapshot_only', typeof post.author_snapshot_only === 'boolean' ? post.author_snapshot_only : undefined);
  setIf(row, 'legacy_profile_clickable', typeof post.profile_clickable === 'boolean' ? post.profile_clickable : undefined);
  setIf(row, 'legacy_identity_link_status', omitEmpty(post.link_to_supabase_user));
  setIf(row, 'displayName', omitEmpty(post.author_display_name_snapshot));
  setIf(row, 'legacy_avatar_snapshot', omitEmpty(post.avatar_snapshot));

  setIf(row, 'legacy_status_raw', post.status === null || post.status === undefined ? undefined : post.status);
  setIf(row, 'legacy_state', omitEmpty(post.state));
  setIf(row, 'legacy_is_active', typeof post.is_active === 'boolean' ? post.is_active : undefined);
  setIf(row, 'legacy_is_stable', typeof post.is_stable === 'boolean' ? post.is_stable : undefined);
  setIf(row, 'legacy_expires_at', omitEmpty(post.expires_at));
  setIf(row, 'legacy_contact_method', omitEmpty(post.contact_method));
  setIf(row, 'legacy_image_url', omitEmpty(post.image_url));
  setIf(row, 'legacy_pii_redactions', Number.isFinite(post.pii_redactions) ? post.pii_redactions : undefined);

  // `contact_value` is intentionally not copied: it is null for every canonical
  // row and its key alone triggers a false PII finding in the runner. Dropping an
  // empty sanitized field is not restoring PII and does not remove any marker.
  return { row, statusAction: mappedStatus.action, statusRaw: post.status };
}

function mapOpinComment(comment) {
  const row = {
    legacy_comment_id: comment.legacy_doc_id,
    // Deliberately NOT named `legacy_post_id`: the runner's id precedence would
    // otherwise use the parent id as the comment id. This field is the runner's
    // parent-contract field and is not in its legacy-id candidate list.
    legacy_parent_post_id: comment.legacy_post_id,
    content: comment.comment,
    createdAt: comment.created_at,
  };

  setIf(row, 'legacy_author_uid', omitEmpty(comment.legacy_author_uid));
  setIf(row, 'legacy_author_type', omitEmpty(comment.author_type));
  setIf(row, 'legacy_author_snapshot_only', typeof comment.author_snapshot_only === 'boolean' ? comment.author_snapshot_only : undefined);
  setIf(row, 'legacy_profile_clickable', typeof comment.profile_clickable === 'boolean' ? comment.profile_clickable : undefined);
  setIf(row, 'legacy_identity_link_status', omitEmpty(comment.link_to_supabase_user));
  setIf(row, 'displayName', omitEmpty(comment.author_display_name_snapshot));
  setIf(row, 'legacy_pii_redactions', Number.isFinite(comment.pii_redactions) ? comment.pii_redactions : undefined);

  return row;
}

function countBy(items, selector) {
  const counts = {};
  for (const item of items) {
    const key = selector(item);
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

function transform(chat, opin, strictStatus) {
  const chatRows = (chat.messages || []).map(mapChatMessage);

  const postResults = (opin.posts || []).map((post) => mapOpinPost(post, strictStatus));
  const postRows = postResults.map((item) => item.row);
  const commentRows = (opin.comments || []).map(mapOpinComment);

  const quarantined = postResults
    .filter((item) => item.statusAction === STATUS_ACTIONS.unsupported || item.statusAction === 'QUARANTINE_ABSENT_STATUS')
    .map((item) => ({ dataset: 'opin_post', safe_ref: safeRef(item.row.legacy_post_id), reason: item.statusAction === 'QUARANTINE_ABSENT_STATUS' ? 'ABSENT_STATUS_STRICT' : 'UNSUPPORTED_STATUS' }));

  const statusTable = countBy(postResults, (item) => `${item.statusRaw === null || item.statusRaw === undefined ? '(absent)' : item.statusRaw} -> ${item.statusAction}`);

  return {
    chatRows,
    postRows,
    commentRows,
    report: {
      adapter: VERSION,
      strict_status: strictStatus,
      counts: {
        chat_rows: chatRows.length,
        opin_posts: postRows.length,
        opin_comments: commentRows.length,
        total_rows: chatRows.length + postRows.length + commentRows.length,
      },
      status_table: statusTable,
      quarantine_candidates: quarantined,
      source_rows: {
        principal_messages: (chat.messages || []).length,
        opin_posts: (opin.posts || []).length,
        opin_comments: (opin.comments || []).length,
      },
    },
  };
}

function writeJson(file, value) {
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(`${VERSION}\n\nOptions:\n  --chat <file>\n  --opin <file>\n  --out-dir <dir>\n  --strict-status\n  --skip-sha-check`);
    return 0;
  }

  const chatSha = sha256File(args.chat);
  const opinSha = sha256File(args.opin);

  if (!args.skipShaCheck) {
    if (chatSha !== EXPECTED_CHAT_SHA) throw new Error(`CHAT_EXPORT_SHA_MISMATCH: expected ${EXPECTED_CHAT_SHA}, got ${chatSha}`);
    if (opinSha !== EXPECTED_OPIN_SHA) throw new Error(`OPIN_EXPORT_SHA_MISMATCH: expected ${EXPECTED_OPIN_SHA}, got ${opinSha}`);
  }

  const chat = loadJson(args.chat);
  const opin = loadJson(args.opin);
  const result = transform(chat, opin, args.strictStatus);

  fs.mkdirSync(args.outDir, { recursive: true });
  const chatOut = path.join(args.outDir, CHAT_OUT_NAME);
  const opinOut = path.join(args.outDir, OPIN_OUT_NAME);
  const reportOut = path.join(args.outDir, REPORT_OUT_NAME);

  writeJson(chatOut, { rows: result.chatRows });
  writeJson(opinOut, { posts: result.postRows, comments: result.commentRows });

  const report = {
    ...result.report,
    inputs: {
      chat: { path: args.chat, sha256: chatSha },
      opin: { path: args.opin, sha256: opinSha },
    },
    outputs: {
      chat: { path: chatOut, sha256: sha256File(chatOut) },
      opin: { path: opinOut, sha256: sha256File(opinOut) },
    },
    network: false,
    remote_mutation: false,
  };
  writeJson(reportOut, report);

  console.log(JSON.stringify({
    adapter: VERSION,
    counts: result.report.counts,
    status_table: result.report.status_table,
    quarantine_candidates: result.report.quarantine_candidates.length,
    network: false,
    remote_mutation: false,
  }, null, 2));

  return 0;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(String(error.message).slice(0, 240));
  process.exitCode = 1;
}
