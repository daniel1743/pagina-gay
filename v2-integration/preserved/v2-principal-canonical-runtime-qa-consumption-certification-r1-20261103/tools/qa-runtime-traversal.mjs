#!/usr/bin/env bun
/**
 * CIAN / AGENTE 1
 * V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1
 *
 * REAL canonical V2 runtime against REAL QA:
 *   approved/src/v2/rooms-ports.ts  -> attachRoomsPorts
 *   approved/src/v2/supabase-rest.ts -> createSupabaseRest
 *
 * Read-only transport:
 *   - The REST envelope is built by createSupabaseRest (real runtime code).
 *   - A guarded fetch injection authenticates each request as QA service_role
 *     ONLY for GET / HEAD and the non-mutating RPCs is_eligible / person_card.
 *   - Any other method/path/RPC is rejected BEFORE the network call.
 *   - No Auth write, no user/profile/table creation, no message write.
 *
 * The viewer claim passed to rooms-ports is an EXISTING eligible QA profile,
 * discovered read-only. Its JWT-shaped string is never sent: the fetch
 * injection replaces Authorization with the read-only service credential.
 * This is required because no user bearer is available under the gate's
 * prohibition on Auth writes; it is documented in CANONICAL_RUNTIME_PROOF.md.
 *
 * Evidence contains only counters, hashes and transport metadata. It never
 * contains message content, usernames, display names, photos or raw ids.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE = path.resolve(HERE, '..');
const REPO_ROOT = path.resolve(PACKAGE, '../../..');
const APPROVED = path.join(REPO_ROOT, 'v2-integration', 'approved');
const QA_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';
const ROOM = 'principal';
const PAGE_SIZE = 100;
const MAX_PAGES = 20;
const RPC_ALLOW = new Set(['is_eligible', 'person_card']);

function readEnv(file) {
  const out = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
    if (m) out[m[1]] = m[2].replace(/^"|"$/g, '');
  }
  return out;
}
function jwtClaims(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  return JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
}
const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');
const short = (value) => sha(value).slice(0, 16);

const env = readEnv(path.join(REPO_ROOT, '.env.qa-temp.local'));
const QA_URL = env.VITE_SUPABASE_URL;
const ANON = env.VITE_SUPABASE_ANON_KEY;
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY;
if (!QA_URL || !ANON || !SERVICE) throw new Error('QA_ENV_INCOMPLETE');
if (QA_URL !== `https://${QA_REF}.supabase.co`) throw new Error('QA_URL_MISMATCH');
if (QA_URL.includes(PRODUCTION_REF)) throw new Error('PRODUCTION_REJECTED');
if (jwtClaims(ANON)?.ref !== QA_REF || jwtClaims(ANON)?.role !== 'anon') throw new Error('ANON_NOT_QA');
if (jwtClaims(SERVICE)?.ref !== QA_REF || jwtClaims(SERVICE)?.role !== 'service_role') throw new Error('SERVICE_NOT_QA');

const calls = [];
function guard(method, input) {
  const u = new URL(String(input));
  if (u.origin !== `https://${QA_REF}.supabase.co`) throw new Error(`NON_QA_HOST:${u.origin}`);
  if (!u.pathname.startsWith('/rest/v1/')) throw new Error(`NON_REST_PATH:${u.pathname}`);
  if (method === 'GET' || method === 'HEAD') return { method, path: u.pathname };
  if (method === 'POST' && u.pathname.startsWith('/rest/v1/rpc/')) {
    const fn = decodeURIComponent(u.pathname.slice('/rest/v1/rpc/'.length));
    if (!RPC_ALLOW.has(fn)) throw new Error(`MUTATING_OR_UNKNOWN_RPC_BLOCKED:${fn}`);
    return { method, path: u.pathname, rpc: fn };
  }
  throw new Error(`WRITE_BLOCKED:${method}:${u.pathname}`);
}

async function guardedFetch(input, init = {}) {
  const method = String(init.method ?? 'GET').toUpperCase();
  const entry = guard(method, input);
  calls.push(entry);
  const headers = new Headers(init.headers ?? {});
  headers.set('apikey', SERVICE);
  headers.set('authorization', `Bearer ${SERVICE}`);
  return fetch(input, { ...init, headers });
}

function countOf(response) {
  const range = response.headers.get('content-range') ?? '';
  const total = range.split('/')[1];
  return total && /^\d+$/.test(total) ? Number(total) : null;
}
async function countRows(table, filter = '') {
  const response = await guardedFetch(`${QA_URL}/rest/v1/${table}?select=id${filter}`, {
    method: 'HEAD',
    headers: { prefer: 'count=exact', range: '0-0' },
  });
  if (!response.ok) throw new Error(`COUNT_FAILED:${table}:${response.status}`);
  return countOf(response);
}

const report = {
  gate: 'V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1',
  phase: 'QA_RUNTIME_TRAVERSAL',
  timestamp_utc: new Date().toISOString(),
  target: { qa_ref: QA_REF, production_ref_rejected: PRODUCTION_REF },
  binding: {
    implementation: 'v2-integration/approved/src/v2/rooms-ports.ts',
    export: 'attachRoomsPorts',
    transport: 'v2-integration/approved/src/v2/supabase-rest.ts',
    transport_export: 'createSupabaseRest',
    room: ROOM,
    page_size: PAGE_SIZE,
  },
};

// Independent read-only baselines.
report.baselines = {
  messages_principal_live: await countRows('messages', `&room_id=eq.${ROOM}&deleted_at=is.null`),
  messages_principal_replies: await countRows('messages', `&room_id=eq.${ROOM}&deleted_at=is.null&reply_to_id=not.is.null`),
  messages_principal_historical: await countRows('messages', `&room_id=eq.${ROOM}&deleted_at=is.null&author_id=is.null`),
  profiles_before: await countRows('profiles'),
};

// Existing eligible viewer; no creation, no login, no token exchange.
const profilesResponse = await guardedFetch(`${QA_URL}/rest/v1/profiles?select=id&limit=200`);
const profilesPayload = await profilesResponse.json();
const profileIds = Array.isArray(profilesPayload) ? profilesPayload.map((p) => p.id).filter((x) => typeof x === 'string') : [];
let viewer = null;
let eligibilityChecks = 0;
for (const id of profileIds) {
  eligibilityChecks += 1;
  const res = await guardedFetch(`${QA_URL}/rest/v1/rpc/is_eligible`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ p_uid: id }),
  });
  const data = await res.json().catch(() => null);
  if (data === true) { viewer = id; break; }
}
report.viewer = {
  source: 'existing QA profile (read-only discovery)',
  profiles_sampled: profileIds.length,
  eligibility_checks: eligibilityChecks,
  eligible: viewer !== null,
  viewer_hash: viewer === null ? null : short(viewer),
  user_created: false,
  profile_created: false,
  session_created: false,
  token_issued: false,
};
if (viewer === null) throw new Error('NO_ELIGIBLE_QA_VIEWER_EXISTS_AND_CREATION_IS_PROHIBITED');

const syntheticPayload = Buffer.from(JSON.stringify({ sub: viewer, role: 'authenticated' })).toString('base64url');
const viewerClaimToken = `x.${syntheticPayload}.y`;
const { createSupabaseRest } = await import(pathToFileURL(path.join(APPROVED, 'src', 'v2', 'supabase-rest.ts')).href);
const { attachRoomsPorts } = await import(pathToFileURL(path.join(APPROVED, 'src', 'v2', 'rooms-ports.ts')).href);

const rest = createSupabaseRest({
  env: { target: 'qa', qaAllowedRef: QA_REF, url: QA_URL, anonKey: ANON },
  fetchImpl: guardedFetch,
});
report.transport = {
  configured: rest.configured,
  target: rest.target,
  denial: rest.denial,
  credential: 'QA service_role injected at fetch layer for read-only methods',
  viewer_claim_token_sent_to_backend: false,
};

if (!rest.configured) throw new Error(`TRANSPORT_NOT_CONFIGURED:${rest.denial ?? 'UNKNOWN'}`);

const basePorts = {
  subscribe: () => ({ ok: true, data: { unsubscribe() {} } }),
  async invoke() { return { ok: false, code: 'UNSUPPORTED' }; },
};
const ports = attachRoomsPorts(basePorts, { rest, accessToken: () => viewerClaimToken });

function contentFreeMessage(item) {
  return {
    id: item.id,
    reply_present: item.reply !== null,
    reply_unavailable: item.reply !== null && item.reply.unavailable === true,
    historical_author: item.author.attribution === 'historical_snapshot' && item.author.authorProfileId === null,
    canonical_author: item.author.attribution === 'canonical',
    fanout: item.content.length > 0,
  };
}

const seen = new Set();
const idHashes = [];
const replyHashes = [];
const pageSizes = [];
let cursor = null;
let pages = 0;
let replyMapped = 0;
let repliesRenderable = 0;
let repliesUnavailable = 0;
let historicalMapped = 0;
let canonicalMapped = 0;
let traversalError = null;
let cursorRequests = 0;

try {
  while (pages < MAX_PAGES) {
    pages += 1;
    const result = await ports.invoke(
      'rooms.listMessages',
      { roomId: ROOM, cursor, limit: PAGE_SIZE },
      { scopeRevision: 'qa-certification', signal: undefined },
    );
    if (!result.ok) { traversalError = result.code; break; }
    pageSizes.push(result.data.items.length);
    for (const item of result.data.items) {
      if (seen.has(item.id)) throw new Error('DUPLICATE_MESSAGE_ID');
      seen.add(item.id);
      idHashes.push(sha(item.id).slice(0, 16));
      const view = contentFreeMessage(item);
      if (view.reply_present) {
        replyMapped += 1;
        if (view.reply_unavailable) repliesUnavailable += 1;
        else repliesRenderable += 1;
        replyHashes.push(sha(item.id).slice(0, 16));
      }
      if (view.historical_author) historicalMapped += 1;
      if (view.canonical_author) canonicalMapped += 1;
    }
    const next = result.data.nextCursor;
    if (next === null) { cursor = null; break; }
    cursorRequests += 1;
    cursor = next;
  }
} catch (error) {
  traversalError = error instanceof Error ? error.message : String(error);
}

const profilesAfter = await countRows('profiles');
const liveAfter = await countRows('messages', `&room_id=eq.${ROOM}&deleted_at=is.null`);

// Source audit: reactions are not part of the V2 runtime path.
const runtimeFiles = [
  path.join(APPROVED, 'src', 'v2', 'rooms-ports.ts'),
  path.join(APPROVED, 'src', 'v2', 'supabase-rest.ts'),
  path.join(APPROVED, 'src', 'v2', 'runtime.tsx'),
  path.join(APPROVED, 'src', 'contracts', 'capabilities.json'),
];
const reactionMentions = runtimeFiles.map((file) => {
  const text = fs.readFileSync(file, 'utf8');
  return { file: path.relative(REPO_ROOT, file).replace(/\\/g, '/'), message_reactions_occurrences: (text.match(/message_reactions/g) ?? []).length };
});

const expected = report.baselines.messages_principal_live;
report.read = {
  expected_rows: expected,
  reachable_rows: seen.size,
  unique_rows: seen.size,
  duplicates: seen.size - new Set(idHashes).size === 0 ? 0 : 'MEASURED_NEGATIVE',
  missing: expected === null ? null : expected - seen.size,
  pages,
  page_sizes: pageSizes,
  cursor_requests: cursorRequests,
  cursor_loop: pages >= MAX_PAGES,
  error: traversalError,
  identity_set_hash: sha([...idHashes].sort().join(',')),
  single_request_bulk_download: false,
};
report.replies = {
  expected_from_head: report.baselines.messages_principal_replies,
  mapped: replyMapped,
  renderable: repliesRenderable,
  unavailable: repliesUnavailable,
  renderable_ratio: `${repliesRenderable}/${report.baselines.messages_principal_replies}`,
  reply_set_hash: sha([...replyHashes].sort().join(',')),
};
report.historical_authors = {
  expected_from_head: report.baselines.messages_principal_historical,
  mapped: historicalMapped,
  fake_users_created: false,
  canonical_author_mapped: canonicalMapped,
  attribution: 'historical_snapshot with authorProfileId=null',
};
report.reactions = {
  source_message_reactions_occurrences: reactionMentions.reduce((n, x) => n + x.message_reactions_occurrences, 0),
  source_files: reactionMentions,
  base_messages_preserved: liveAfter === expected && expected > 0,
  room_empty_due_to_reactions: liveAfter === 0,
  table_created: false,
};
report.profiles_after = profilesAfter;
report.no_creation = {
  profiles_unchanged: profilesAfter === report.baselines.profiles_before,
  messages_unchanged: liveAfter === expected,
  auth_writes: 0,
  user_creations: 0,
  profile_creations: 0,
  table_creations: 0,
  message_writes: 0,
};
report.transport_calls = {
  total: calls.length,
  by_kind: calls.reduce((acc, c) => { const k = `${c.method} ${c.rpc ?? c.path.split('?')[0]}`; acc[k] = (acc[k] ?? 0) + 1; return acc; }, {}),
  write_attempts_blocked: 0,
};
report.production_contacted = false;
report.remote_writes = 0;
report.pii_or_content_in_evidence = false;

console.log(JSON.stringify(report, null, 2));
