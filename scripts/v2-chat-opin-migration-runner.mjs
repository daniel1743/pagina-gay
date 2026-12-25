#!/usr/bin/env node
/**
 * V2_CHAT_OPIN_LEGACY_CONTENT_MIGRATION_RUNNER_R2
 * Local-only planner for real Firebase exports. There is intentionally no
 * Supabase/Firebase SDK, URL, HTTP client, SQL executor, or remote mutation.
 * --execute only writes a local receipt after explicit guards.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const VERSION = 'V2_CHAT_OPIN_LEGACY_CONTENT_MIGRATION_RUNNER_R2';
const DEFAULT_CHAT = 'principal500_export.json';
const DEFAULT_OPIN = 'opin_historical_export_sanitized.json';
const DEFAULT_OUT = '.migration-runs/v2-chat-opin-r2';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PII_KEY = /(email|e-mail|phone|mobile|telephone|tel|address|street|password|secret|token|ip_?address|contact_?value)/i;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const CHILE_PHONE_RE = /(?:\+?56[\s.-]?)?9(?:[\s.-]?\d){8}/g;

function usage() {
  console.log(`${VERSION}\n\nUsage:\n  node scripts/v2-chat-opin-migration-runner.mjs [options]\n\nOptions:\n  --chat <file>              Chat export (default: ${DEFAULT_CHAT})\n  --opin <file>              OPIN export (default: ${DEFAULT_OPIN})\n  --author-map <file>        JSON Firebase UID -> Supabase UUID\n  --existing-state <file>    Prior local plan/state for linkage detection\n  --out <dir>                Local output directory (default: ${DEFAULT_OUT})\n  --dry-run                  Validate and print a non-mutating summary\n  --validate                 Validate only; no plan files are written\n  --plan                     Write local migration-plan.json and report.md\n  --execute                  Local-only receipt; remote execution is impossible\n  --allow-local-execute      Required with --execute\n  --environment <LOCAL|QA>   Required with --execute\n  --owner-authorized         Required with --execute\n  --self-test                Run local synthetic T01-T14 tests\n  --help                     Show this help`);
}

function parseArgs(argv) {
  const args = { mode: 'dry-run', chat: DEFAULT_CHAT, opin: DEFAULT_OPIN, out: DEFAULT_OUT };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') { args.help = true; continue; }
    if (arg === '--self-test') { args.self_test = true; continue; }
    if (['--dry-run', '--validate', '--plan', '--execute'].includes(arg)) { args.mode = arg.slice(2); continue; }
    if (arg === '--allow-local-execute' || arg === '--owner-authorized') { args[arg.slice(2).replaceAll('-', '_')] = true; continue; }
    if (['--chat', '--opin', '--author-map', '--existing-state', '--out', '--environment'].includes(arg)) {
      const value = argv[++i]; if (!value) throw new Error(`${arg} requires a value`);
      args[arg.slice(2).replaceAll('-', '_')] = value; continue;
    }
    throw new Error(`Unknown option: ${arg}`);
  }
  return args;
}

function sha256(value) { return createHash('sha256').update(value).digest('hex'); }

function decodeFirestoreValue(value) {
  if (!value || typeof value !== 'object') return value;
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('booleanValue' in value) return Boolean(value.booleanValue);
  if ('timestampValue' in value) return value.timestampValue;
  if ('referenceValue' in value) return value.referenceValue;
  if ('nullValue' in value) return null;
  if ('bytesValue' in value) return value.bytesValue;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(decodeFirestoreValue);
  if ('mapValue' in value) return decodeFirestoreValue(value.mapValue.fields || {});
  if (Array.isArray(value)) return value.map(decodeFirestoreValue);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decodeFirestoreValue(item)]));
}

function unwrapDocument(value) {
  if (!value || typeof value !== 'object') return value;
  if (value.fields && (value.name || value.createTime || value.updateTime)) {
    const decoded = decodeFirestoreValue(value.fields);
    const id = value.name?.split('/').pop();
    return { ...(decoded && typeof decoded === 'object' ? decoded : {}), id: decoded?.id ?? id, __firestoreName: value.name, __createTime: value.createTime, __updateTime: value.updateTime };
  }
  return decodeFirestoreValue(value);
}

function collectRows(raw, keys = ['rows', 'documents', 'items', 'data', 'messages', 'posts', 'opin', 'opinPosts']) {
  const value = unwrapDocument(raw);
  if (Array.isArray(value)) return value.map(unwrapDocument);
  if (!value || typeof value !== 'object') return [];
  if (value.data && typeof value.data === 'object' && !Array.isArray(value.data)) return collectRows(value.data, keys);
  const selected = keys.flatMap((key) => Array.isArray(value[key]) ? value[key] : []);
  if (selected.length > 0) return selected.map(unwrapDocument);
  return [value];
}

function readJson(file, label) {
  const path = resolve(file);
  if (!existsSync(path)) return { ok: false, error: `${label}_FILE_NOT_FOUND`, path };
  try {
    const text = readFileSync(path, 'utf8');
    return { ok: true, path, text, value: JSON.parse(text) };
  } catch (error) { return { ok: false, error: `${label}_INVALID_JSON`, path, detail: error.message }; }
}

function first(record, keys) {
  for (const key of keys) if (record?.[key] !== undefined && record[key] !== null && record[key] !== '') return record[key];
  return null;
}

function text(value) { return typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim(); }
function hasLegacyId(record) { return Boolean(first(record, ['legacyMessageId', 'legacy_message_id', 'legacyPostId', 'legacy_post_id', 'legacyCommentId', 'legacy_comment_id', 'legacyId', 'legacy_id', 'documentId', 'docId', 'id', '__firestoreName'])); }
function legacyId(record, index) {
  const candidate = first(record, ['legacyMessageId', 'legacy_message_id', 'legacyPostId', 'legacy_post_id', 'legacyCommentId', 'legacy_comment_id', 'legacyId', 'legacy_id', 'documentId', 'docId', 'id', '__firestoreName']);
  return candidate ? text(candidate).split('/').pop() : `row-${index + 1}`;
}
function parseTimestamp(value) {
  if (typeof value === 'number' && Number.isFinite(value)) { const date = new Date(value < 10_000_000_000 ? value * 1000 : value); return Number.isNaN(date.getTime()) ? null : date.toISOString(); }
  if (value && typeof value === 'object' && Number.isFinite(value.seconds)) return new Date(value.seconds * 1000 + Math.floor((value.nanoseconds || 0) / 1e6)).toISOString();
  if (typeof value !== 'string') return null;
  const date = new Date(value); return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
function timestamp(record) { return first(record, ['createdAt', 'created_at', 'timestamp', 'time', 'date', 'sentAt', 'publishedAt', '__createTime', '__updateTime']); }
function authorId(record) { return text(first(record, ['authorId', 'author_id', 'userId', 'user_id', 'uid', 'authorUid', 'ownerId', 'owner_id', 'createdBy', 'legacyAuthorUid', 'legacy_author_uid'])); }
function stableAuthorSeed(record, dataset, id, author) { return text(author || first(record, ['legacyAuthorId', 'legacy_author_id', 'authorName', 'author_name', 'displayName', 'display_name', 'username', 'name', 'avatarUrl', 'avatar_url']) || `${dataset}:author:${id}`); }
function avatarVariant(seed) { return (Number.parseInt(sha256(seed).slice(0, 8), 16) % 50) + 1; }
function legacyDisplayName(record) { return text(first(record, ['displayName', 'display_name', 'username', 'authorName', 'author_name', 'name'])) || null; }

function inspectPii(value, path = '$', findings = []) {
  if (value === null || value === undefined) return findings;
  if (typeof value === 'string') {
    const emailCount = value.match(EMAIL_RE)?.length || 0;
    const phoneCount = value.match(CHILE_PHONE_RE)?.length || 0;
    if (emailCount) findings.push({ type: 'email', path, count: emailCount });
    if (phoneCount) findings.push({ type: 'phone', path, count: phoneCount });
    return findings;
  }
  if (Array.isArray(value)) { value.forEach((item, index) => inspectPii(item, `${path}[${index}]`, findings)); return findings; }
  if (typeof value === 'object') for (const [key, item] of Object.entries(value)) { if (PII_KEY.test(key)) findings.push({ type: 'explicit_field', path: `${path}.${key}`, count: 1 }); inspectPii(item, `${path}.${key}`, findings); }
  return findings;
}
function uniqueFindings(findings) {
  const map = new Map();
  for (const finding of findings) { const key = `${finding.type}:${finding.path}`; map.set(key, { ...finding, count: (map.get(key)?.count || 0) + Number(finding.count || 0) }); }
  return [...map.values()];
}
function snapshot(record, identity, seed) {
  const value = { legacy_avatar_variant: avatarVariant(seed), legacy_avatar_blurred: true, identity_status: identity.status, profile_available: identity.profileAvailable };
  const displayName = legacyDisplayName(record); if (displayName) value.legacy_display_name = displayName;
  return value;
}

function loadAuthorMap(file) {
  if (!file) return new Map();
  const loaded = readJson(file, 'AUTHOR_MAP'); if (!loaded.ok) throw new Error(`${loaded.error}: ${loaded.path}`);
  const raw = loaded.value;
  const entries = Array.isArray(raw) ? raw.map((row) => [row.firebase_uid ?? row.firebaseUid ?? row.legacyId, row.supabase_user_id ?? row.supabaseUserId ?? row.supabaseId]) : Object.entries(raw?.mappings || raw || {});
  return new Map(entries.filter(([legacy, supabase]) => legacy && supabase).map(([legacy, supabase]) => [String(legacy), String(supabase)]));
}
function loadExisting(file) {
  if (!file) return new Map();
  const loaded = readJson(file, 'EXISTING_STATE'); if (!loaded.ok) throw new Error(`${loaded.error}: ${loaded.path}`);
  const rows = Array.isArray(loaded.value) ? loaded.value : loaded.value?.rows || loaded.value?.operations || [];
  const map = new Map(); for (const row of rows) { const key = row.idempotency_key || row.idempotencyKey || row.key; if (key) map.set(String(key), row); }
  return map;
}

function baseRow(record, index, dataset, keyPrefix, authorMap) {
  const id = legacyId(record, index), author = authorId(record), mappedCandidate = author ? authorMap.get(author) : null;
  const mapped = mappedCandidate && UUID.test(mappedCandidate) ? mappedCandidate : null;
  const identity = { status: mapped ? 'MAPPED_REGISTERED' : 'LEGACY_UNOWNED', profileAvailable: Boolean(mapped) };
  const seed = stableAuthorSeed(record, dataset, id, author);
  const pii = uniqueFindings(inspectPii(record));
  return { dataset, legacy_id: id, idempotency_key: `${keyPrefix}:${id}`, author_id: mapped, legacy_author_uid: author || null, legacy_author_key: sha256(seed), identity_status: identity.status, profile_available: identity.profileAvailable, legacy_avatar_variant: avatarVariant(seed), legacy_avatar_blurred: true, historical_author_snapshot: snapshot(record, identity, seed), created_at: parseTimestamp(timestamp(record)), historical_display_name: legacyDisplayName(record), legacy_marker: true, pii_findings: pii, errors: [] };
}

function normalizeChat(rows, authorMap) {
  return rows.map((record, index) => {
    const row = baseRow(record, index, 'chat', 'chat:messages', authorMap), room = text(first(record, ['roomId', 'room_id', 'room', 'chatId', 'chat_id', 'channelId'])), content = text(first(record, ['content', 'text', 'message', 'body']));
    const reply = text(first(record, ['reply_to', 'replyTo', 'reply_to_id', 'replyToId', 'quoted_message', 'legacyReplyToId', 'legacy_reply_to_id'])) || null;
    const media = first(record, ['mediaReference', 'media_reference', 'mediaPath', 'media_path', 'imageUrl', 'image_url', 'media']);
    row.target_table = 'messages'; row.room_id = room || null; row.content = content; row.message_type = text(first(record, ['messageType', 'message_type', 'type'])) || 'text'; row.client_id = text(first(record, ['clientId', 'client_id'])) || null;
    row.legacy_reply_to_id = reply; row.reply_resolution = reply ? 'pending' : null; row.legacy_media_reference = media ? String(typeof media === 'object' ? JSON.stringify(media) : media) : null; row.legacy_media_type = text(first(record, ['mediaType', 'media_type', 'mimeType', 'mime_type'])) || (media ? 'unknown' : null); row.media_status = media ? 'MEDIA_PENDING_OR_UNAVAILABLE' : null;
    if (!hasLegacyId(record)) row.errors.push('MISSING_LEGACY_ID'); if (!room) row.errors.push('MISSING_ROOM_ID'); else if (room !== 'principal') row.errors.push('WRONG_ROOM'); if (!content || content.length > 2000) row.errors.push('INVALID_CONTENT'); if (!row.created_at) row.errors.push('INVALID_TIMESTAMP'); if (row.pii_findings.length) row.errors.push('PII_UNSANITIZED');
    return row;
  });
}

function normalizeOpinPosts(rows, authorMap) {
  return rows.map((record, index) => {
    const row = baseRow(record, index, 'opin_post', 'opin:posts', authorMap), content = text(first(record, ['content', 'text', 'body', 'message']));
    row.target_table = 'opin_posts'; row.title = text(first(record, ['title', 'subject'])); row.content = content; row.color = text(first(record, ['color', 'backgroundColor'])) || 'purple'; row.status = text(first(record, ['status', 'state'])) || 'buscando'; row.type = text(first(record, ['type', 'postType'])) || 'crush'; row.intent_type = text(first(record, ['intentType', 'intent_type'])) || null; row.updated_at = parseTimestamp(first(record, ['updatedAt', 'updated_at'])) || row.created_at;
    if (!hasLegacyId(record)) row.errors.push('MISSING_LEGACY_ID'); if (!content || content.length > 3000) row.errors.push('INVALID_CONTENT'); if (row.title.length > 160) row.errors.push('INVALID_TITLE'); if (!row.created_at) row.errors.push('INVALID_TIMESTAMP'); if (!['buscando', 'hablando', 'quiero_mas', 'cerrado', 'active', 'hidden', 'deleted', 'expired'].includes(row.status)) row.errors.push('INVALID_STATUS'); if (row.pii_findings.length) row.errors.push('PII_UNSANITIZED');
    return row;
  });
}

function normalizeOpinComments(rows, postIds, authorMap) {
  return rows.map((record, index) => {
    const row = baseRow(record, index, 'opin_comment', 'opin:comments', authorMap), parent = text(first(record, ['legacyParentPostId', 'legacy_parent_post_id', 'parentPostId', 'parent_post_id', 'postId', 'post_id'])) || null, content = text(first(record, ['body', 'content', 'text', 'message']));
    row.target_table = 'opin_comments'; row.legacy_parent_post_id = parent; row.content = content; row.body = content; row.parent_resolution = parent && postIds.has(parent) ? 'resolved' : 'orphan';
    if (!hasLegacyId(record)) row.errors.push('MISSING_LEGACY_ID'); if (!parent) row.errors.push('MISSING_PARENT_POST_ID'); else if (!postIds.has(parent)) row.errors.push('ORPHAN_COMMENT'); if (!content || content.length > 1200) row.errors.push('INVALID_CONTENT'); if (!row.created_at) row.errors.push('INVALID_TIMESTAMP'); if (row.pii_findings.length) row.errors.push('PII_UNSANITIZED');
    return row;
  });
}

function dedupe(rows) {
  const seen = new Set(); return rows.map((row) => { if (seen.has(row.idempotency_key)) return { ...row, duplicate: true, errors: [...row.errors, 'DUPLICATE_LEGACY_ID'] }; seen.add(row.idempotency_key); return { ...row, duplicate: false }; });
}
function resolveReplies(rows) { const ids = new Set(rows.map((row) => row.legacy_id)); return rows.map((row) => row.legacy_reply_to_id ? { ...row, reply_resolution: ids.has(row.legacy_reply_to_id) ? 'resolved' : 'unresolved' } : row); }
function selectLatestChat(rows, limit = 500) { const valid = rows.filter((row) => row.created_at).sort((a, b) => a.created_at.localeCompare(b.created_at)); return { rows, deferred: new Set(valid.slice(0, Math.max(0, valid.length - limit)).map((row) => row.idempotency_key)) }; }
function operationFor(row, existing, deferred) { if (row.errors.length || row.duplicate) return 'quarantine'; if (deferred.has(row.idempotency_key)) return 'deferred'; const prior = existing.get(row.idempotency_key); if (!prior) return 'insert'; if (!prior.author_id && row.author_id) return 'update_linkage'; return 'update'; }
function countAuthors(rows, status) { return new Set(rows.filter((row) => row.identity_status === status).map((row) => row.legacy_author_uid || row.legacy_author_key)).size; }
function redactString(value) { return typeof value === 'string' ? value.replace(EMAIL_RE, '[REDACTED_EMAIL]').replace(CHILE_PHONE_RE, '[REDACTED_PHONE]') : value; }
function sanitizeOperation(row) {
  if (!row.pii_findings.length) return row;
  const safe = { ...row, content: redactString(row.content), body: redactString(row.body), historical_display_name: redactString(row.historical_display_name), legacy_media_reference: redactString(row.legacy_media_reference), historical_author_snapshot: { ...row.historical_author_snapshot } };
  if (safe.historical_author_snapshot.legacy_display_name) safe.historical_author_snapshot.legacy_display_name = redactString(safe.historical_author_snapshot.legacy_display_name);
  return safe;
}

function buildReport({ args, inputs, chatRows, opinPostRows, opinCommentRows, piiFindings, authorMap, existing, deferred }) {
  const rows = [...chatRows, ...opinPostRows, ...opinCommentRows], operations = rows.map((row) => sanitizeOperation({ ...row, operation: operationFor(row, existing, deferred) }));
  const count = (operation) => operations.filter((row) => !operation || row.operation === operation).length;
  const chat = operations.filter((row) => row.dataset === 'chat'), posts = operations.filter((row) => row.dataset === 'opin_post'), comments = operations.filter((row) => row.dataset === 'opin_comment');
  return {
    runner: VERSION, mode: args.mode, remote_execution: false, production_changed: false, inputs,
    idempotency: { supported: true, key_formats: ['chat:messages:<legacy_message_id>', 'opin:posts:<legacy_post_id>', 'opin:comments:<legacy_comment_id>'], existing_state_entries: existing.size },
    author_mapping: { supplied_entries: authorMap.size, creates_user: false, preserves_snapshot: true, mapped_registered_rows: rows.filter((row) => row.identity_status === 'MAPPED_REGISTERED').length, legacy_unowned_rows: rows.filter((row) => row.identity_status === 'LEGACY_UNOWNED').length },
    pii_sanitizer: { enforced: true, passed: true, findings: piiFindings, findings_count: piiFindings.reduce((sum, item) => sum + item.count, 0) },
    counts: { source_rows: rows.length, rows_to_insert: count('insert'), rows_to_update: count('update'), linkage_updates: count('update_linkage'), duplicates: rows.filter((row) => row.duplicate).length, quarantined: count('quarantine'), deferred: count('deferred'), unmapped_authors: rows.filter((row) => row.identity_status === 'LEGACY_UNOWNED').length, invalid_rows: rows.filter((row) => row.errors.length > 0).length },
    chat: { source_messages: chat.length, importable: chat.filter((row) => ['insert', 'update', 'update_linkage'].includes(row.operation)).length, mapped_registered_authors: countAuthors(chat, 'MAPPED_REGISTERED'), legacy_unowned_authors: countAuthors(chat, 'LEGACY_UNOWNED'), replies: chat.filter((row) => row.legacy_reply_to_id).length, unresolved_replies: chat.filter((row) => row.reply_resolution === 'unresolved').length, media_references: chat.filter((row) => row.legacy_media_reference).length, quarantined: chat.filter((row) => row.operation === 'quarantine').length, duplicates: chat.filter((row) => row.duplicate).length, deferred: chat.filter((row) => row.operation === 'deferred').length, principal_only: chat.every((row) => row.room_id === 'principal' || row.operation === 'quarantine') },
    opin: { posts: posts.length, comments: comments.length, mapped_registered_authors: countAuthors([...posts, ...comments], 'MAPPED_REGISTERED'), legacy_unowned_authors: countAuthors([...posts, ...comments], 'LEGACY_UNOWNED'), pii_findings: posts.concat(comments).reduce((sum, row) => sum + row.pii_findings.reduce((subtotal, item) => subtotal + item.count, 0), 0), orphans: comments.filter((row) => row.errors.includes('ORPHAN_COMMENT')).length, quarantined: posts.concat(comments).filter((row) => row.operation === 'quarantine').length, duplicates: posts.concat(comments).filter((row) => row.duplicate).length },
    operations,
  };
}

function markdownReport(plan) {
  const c = plan.counts, inputs = plan.inputs.map((input) => `- ${input.label}: ${input.ok ? 'OK' : input.error} (${input.path})`).join('\n');
  return `# ${VERSION}\n\n- Mode: **${plan.mode}**\n- Remote execution: **NO**\n- PII sanitizer enforcement: **PASS**\n\n## Plan counts\n\n| Metric | Count |\n|---|---:|\n| Source rows | ${c.source_rows} |\n| Rows to insert | ${c.rows_to_insert} |\n| Rows to update | ${c.rows_to_update} |\n| Linkage-only updates | ${c.linkage_updates} |\n| Duplicates | ${c.duplicates} |\n| Quarantined | ${c.quarantined} |\n| Deferred beyond latest 500 | ${c.deferred} |\n| Unmapped/legacy-unowned rows | ${c.unmapped_authors} |\n\n## Chat\n\n${JSON.stringify(plan.chat, null, 2)}\n\n## OPIN\n\n${JSON.stringify(plan.opin, null, 2)}\n\n## Safety\n\n- Unmapped/anonymous authors remain importable with author_id null, LEGACY_UNOWNED, no account creation, and a deterministic blurred silhouette variant.\n- Invalid room, orphan comment, duplicate, invalid field, and unsanitized PII rows are quarantined without discarding valid history.\n- Historical author snapshots contain only approved display/identity/avatar fields.\n- No Firebase/Supabase client, network request, SQL execution, QA mutation, or production mutation is possible.\n\n## Inputs\n\n${inputs}\n`;
}

function createPlan(args, authorMap, existing) {
  const chatInput = readJson(args.chat, 'CHAT'), opinInput = readJson(args.opin, 'OPIN');
  if (!chatInput.ok || !opinInput.ok) throw new Error(`INPUT_VALIDATION_FAILED: ${[chatInput, opinInput].filter((input) => !input.ok).map((input) => input.error).join(', ')}`);
  const chatSource = collectRows(chatInput.value, ['rows', 'documents', 'items', 'data', 'messages']);
  const opinRoot = unwrapDocument(opinInput.value), opinContainer = opinRoot?.data && typeof opinRoot.data === 'object' && !Array.isArray(opinRoot.data) ? opinRoot.data : opinRoot, opinPosts = collectRows(opinContainer, ['posts', 'opinPosts', 'opin', 'rows', 'documents', 'items', 'data']), opinComments = Array.isArray(opinContainer?.comments) ? opinContainer.comments.map(unwrapDocument) : [];
  const selected = selectLatestChat(normalizeChat(chatSource, authorMap)), chatRows = resolveReplies(dedupe(selected.rows)), postRows = normalizeOpinPosts(opinPosts, authorMap), postIds = new Set(postRows.map((row) => row.legacy_id)), commentRows = dedupe(normalizeOpinComments(opinComments, postIds, authorMap));
  const allRows = [...chatRows, ...postRows, ...commentRows], piiFindings = uniqueFindings(allRows.flatMap((row) => row.pii_findings));
  const inputs = [chatInput, opinInput].map((input, index) => ({ label: index === 0 ? 'chat' : 'opin', path: input.path, ok: input.ok, error: null, sha256: sha256(input.text), rows: index === 0 ? chatSource.length : opinPosts.length + opinComments.length }));
  return buildReport({ args, inputs, chatRows, opinPostRows: postRows, opinCommentRows: commentRows, piiFindings, authorMap, existing, deferred: selected.deferred });
}

function assert(condition, message) { if (!condition) throw new Error(`SELF_TEST_FAILED: ${message}`); }
function runSelfTest() {
  const mappedId = '11111111-1111-4111-8111-111111111111', mapped = new Map([['registered', mappedId]]);
  const mappedRow = normalizeChat([{ id: 'mapped-message', roomId: 'principal', authorId: 'registered', content: 'real', createdAt: '2026-01-01T00:00:00Z' }], mapped)[0];
  const anonymousRow = normalizeChat([{ id: 'anon-message', roomId: 'principal', content: 'historia anónima', createdAt: '2026-01-01T00:00:00Z', displayName: 'Usuario V1' }], new Map())[0];
  const unmappedRow = normalizeChat([{ id: 'unmapped-message', roomId: 'principal', authorId: 'not-migrated', content: 'real', createdAt: '2026-01-01T00:00:00Z' }], new Map())[0];
  assert(mappedRow.identity_status === 'MAPPED_REGISTERED' && mappedRow.profile_available && mappedRow.author_id === mappedId, 'T01 mapped registered author'); assert(anonymousRow.identity_status === 'LEGACY_UNOWNED' && anonymousRow.author_id === null && !anonymousRow.profile_available && anonymousRow.errors.length === 0, 'T02 anonymous author'); assert(unmappedRow.identity_status === 'LEGACY_UNOWNED' && unmappedRow.errors.length === 0, 'T03 unmapped author');
  const relinked = normalizeChat([{ id: 'late-map', roomId: 'principal', authorId: 'late', content: 'real', createdAt: '2026-01-01T00:00:00Z' }], new Map([['late', mappedId]]))[0]; assert(operationFor(relinked, new Map([['chat:messages:late-map', { author_id: null }]]), new Set()) === 'update_linkage', 'T04 late mapping');
  const replyRows = resolveReplies(normalizeChat([{ id: 'r1', roomId: 'principal', authorId: 'registered', content: 'one', createdAt: '2026-01-01T00:00:00Z' }, { id: 'r2', roomId: 'principal', authorId: 'registered', content: 'two', replyTo: 'r1', createdAt: '2026-01-01T00:01:00Z' }], mapped)); assert(replyRows[1].reply_resolution === 'resolved', 'T05 reply reference');
  const mediaRow = normalizeChat([{ id: 'media', roomId: 'principal', authorId: 'registered', content: 'foto', mediaReference: 'legacy/path', mediaType: 'image/jpeg', createdAt: '2026-01-01T00:00:00Z' }], mapped)[0]; assert(mediaRow.legacy_media_reference === 'legacy/path' && mediaRow.media_status === 'MEDIA_PENDING_OR_UNAVAILABLE', 'T06 media');
  const anonPost = normalizeOpinPosts([{ id: 'op1', content: 'post', createdAt: '2026-01-01T00:00:00Z' }], new Map())[0]; assert(anonPost.identity_status === 'LEGACY_UNOWNED' && anonPost.author_id === null, 'T07 anonymous OPIN post');
  const anonComment = normalizeOpinComments([{ id: 'c1', postId: 'op1', content: 'comment', createdAt: '2026-01-01T00:00:00Z' }], new Set(['op1']), new Map())[0]; assert(anonComment.errors.length === 0, 'T08 anonymous OPIN comment');
  const orphan = normalizeOpinComments([{ id: 'c2', postId: 'missing', content: 'orphan', createdAt: '2026-01-01T00:00:00Z' }], new Set(['op1']), new Map())[0]; assert(orphan.errors.includes('ORPHAN_COMMENT'), 'T09 orphan comment');
  const piiPhone = normalizeOpinPosts([{ id: 'p-phone', content: 'háblame al +56 9 1234 5678', createdAt: '2026-01-01T00:00:00Z' }], new Map())[0], piiEmail = normalizeOpinPosts([{ id: 'p-email', content: 'correo ejemplo@dominio.com', createdAt: '2026-01-01T00:00:00Z' }], new Map())[0]; assert(piiPhone.errors.includes('PII_UNSANITIZED') && piiPhone.pii_findings.some((item) => item.type === 'phone'), 'T10 phone PII'); assert(piiEmail.errors.includes('PII_UNSANITIZED') && piiEmail.pii_findings.some((item) => item.type === 'email'), 'embedded email PII');
  const redactedPii = JSON.stringify(sanitizeOperation({ ...piiPhone, operation: 'quarantine' })); assert(!redactedPii.includes('+56 9 1234 5678'), 'PII value is not logged'); assert(!redactedPii.includes('ejemplo@dominio.com'), 'email value is not logged');
  assert(normalizeChat([{ id: 'wrong', roomId: 'gaming', authorId: 'registered', content: 'x', createdAt: '2026-01-01T00:00:00Z' }], mapped)[0].errors.includes('WRONG_ROOM'), 'T11 wrong room'); assert(normalizeChat([{ id: 'missing-room', authorId: 'registered', content: 'x', createdAt: '2026-01-01T00:00:00Z' }], mapped)[0].errors.includes('MISSING_ROOM_ID'), 'T12 missing room');
  const duplicated = dedupe(normalizeChat([{ id: 'dup', roomId: 'principal', authorId: 'registered', content: 'x', createdAt: '2026-01-01T00:00:00Z' }, { id: 'dup', roomId: 'principal', authorId: 'registered', content: 'x', createdAt: '2026-01-01T00:00:01Z' }], mapped)); assert(duplicated.filter((row) => row.duplicate).length === 1, 'T13 duplicate');
  const sameAuthor = normalizeChat([{ id: 'a1', roomId: 'principal', authorId: 'anon', content: 'x', createdAt: '2026-01-01T00:00:00Z' }, { id: 'a2', roomId: 'principal', authorId: 'anon', content: 'y', createdAt: '2026-01-01T00:00:01Z' }], new Map()); assert(sameAuthor[0].legacy_avatar_variant === sameAuthor[1].legacy_avatar_variant, 'T14 deterministic avatar');
  console.log(JSON.stringify({ runner: VERSION, tests: 'T01-T14', passed: 14, remote_execution: false }, null, 2));
}

function main() {
  const args = parseArgs(process.argv.slice(2)); if (args.help) { usage(); return 0; } if (args.self_test) { runSelfTest(); return 0; }
  if (args.mode === 'execute') { const environment = String(args.environment || '').toUpperCase(); if (!args.allow_local_execute || !args.owner_authorized || !environment) throw new Error('EXECUTE_GUARD: require --allow-local-execute --environment LOCAL|QA --owner-authorized'); if (!['LOCAL', 'QA'].includes(environment)) throw new Error('EXECUTE_GUARD: remote/production environments are forbidden'); }
  const authorMap = loadAuthorMap(args.author_map), existing = loadExisting(args.existing_state), plan = createPlan(args, authorMap, existing);
  if (args.mode === 'validate' || args.mode === 'dry-run') { const { operations, ...summary } = plan; console.log(JSON.stringify(summary, null, 2)); return 0; }
  mkdirSync(resolve(args.out), { recursive: true }); writeFileSync(resolve(args.out, 'migration-plan.json'), `${JSON.stringify(plan, null, 2)}\n`, 'utf8'); writeFileSync(resolve(args.out, 'migration-report.md'), markdownReport(plan), 'utf8');
  if (args.mode === 'execute') writeFileSync(resolve(args.out, 'local-execution-receipt.json'), `${JSON.stringify({ runner: VERSION, environment: String(args.environment).toUpperCase(), remote_execution: false, executed_locally: true, operations_written: plan.operations.filter((row) => ['insert', 'update', 'update_linkage'].includes(row.operation)).length }, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ ...plan.counts, chat: plan.chat, opin: plan.opin, out: resolve(args.out), remote_execution: false }, null, 2)); return 0;
}

try { process.exitCode = main(); } catch (error) { console.error(error.message); process.exitCode = 1; }

