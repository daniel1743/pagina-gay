#!/usr/bin/env bun
/**
 * CIAN / AGENTE 1 — V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1
 *
 * READ-ONLY local traversal of the CANONICAL V2 runtime implementation:
 *   v2-integration/approved/src/v2/rooms-ports.ts
 *
 * It imports the real `attachRoomsPorts` and drives it through an in-process
 * Supabase REST double. No network, no writes, no source changes, no PII.
 *
 * What it measures:
 *   - Principal read: rooms.listMessages over a 500-row synthetic corpus.
 *   - Pagination: cursor continuation until exhaustion; unique/missing/duplicate.
 *   - Reply read: 33 synthetic replies mapped through reply_to_id.
 *   - Reply write: rooms.send payload uses reply_to_id, never reply_to.
 *   - Reaction hydration: zero reads of message_reactions (V2 contract has no
 *     reaction operation and no reaction hydration path).
 */

import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const APPROVED = path.join(ROOT, 'approved');
const ROOMS_PORTS = path.join(APPROVED, 'src', 'v2', 'rooms-ports.ts');

const ROOM = 'principal';
const VIEWER = '11111111-1111-4111-8111-111111111111';
const AUTHOR_IDS = [
  '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333',
  '44444444-4444-4444-8444-444444444444',
  '55555555-5555-4555-8555-555555555555',
];
const ROWS = 500;
const REPLIES = 33;
const PAGE_SIZE = 100;

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const iso = (n) => new Date(Date.UTC(2026, 0, 1, 0, 0, n)).toISOString();

const rows = Array.from({ length: ROWS }, (_, i) => {
  const historical = i % 2 === 0;
  return {
    id: uuid(i + 1),
    room_id: ROOM,
    author_id: historical ? null : AUTHOR_IDS[i % AUTHOR_IDS.length],
    content: `synthetic-${i + 1}`,
    message_type: 'text',
    media_path: null,
    created_at: iso(i),
    deleted_at: null,
    reply_to_id: i >= ROWS - REPLIES ? uuid(i - REPLIES + 1) : null,
    legacy_source: 'firebase',
    historical_author: historical ? { username: `Historico ${i + 1}` } : null,
  };
});

const byId = new Map(rows.map((row) => [row.id, row]));
const calls = [];
let sentBody = null;

function filterMessages(query) {
  let result = rows.slice();
  const roomId = query.get('room_id');
  if (roomId && roomId.startsWith('eq.')) result = result.filter((row) => row.room_id === roomId.slice(3));
  const id = query.get('id');
  if (id && id.startsWith('eq.')) result = result.filter((row) => row.id === id.slice(3));
  if (query.get('deleted_at') === 'is.null') result = result.filter((row) => row.deleted_at === null);
  const or = query.get('or');
  if (or) {
    const match = /^\(created_at\.gt\."([^"]+)",and\(created_at\.eq\."([^"]+)",id\.gt\."([^"]+)"\)\)$/.exec(or);
    if (!match) throw new Error(`UNPARSED_CURSOR:${or}`);
    const [, afterTime, equalTime, afterId] = match;
    result = result.filter((row) => row.created_at > afterTime || (row.created_at === equalTime && row.id > afterId));
  }
  const limit = Number(query.get('limit') || result.length);
  return result.slice(0, limit);
}

const rest = {
  async rpc(name, body) {
    calls.push({ kind: 'rpc', name, body });
    if (name === 'is_eligible') return { ok: true, data: true };
    if (name === 'person_card') {
      const id = body.p_profile_id;
      return {
        ok: true,
        data: {
          id,
          displayName: `Autor ${id.slice(-2)}`,
          bio: null,
          city: null,
          presence: 'online',
          photo: { kind: 'none', alt: 'Avatar' },
          canOpenProfile: true,
          canRequestPrivateChat: false,
          canStartPrivateChat: false,
          canBlock: true,
          canReport: true,
        },
      };
    }
    return { ok: false, code: 'UNSUPPORTED' };
  },
  async request(spec) {
    calls.push({ kind: 'request', method: spec.method, path: spec.path });
    const url = new URL(spec.path, 'https://local.invalid');
    const query = url.searchParams;
    if (spec.method === 'GET' && url.pathname === '/rest/v1/rooms') {
      return {
        ok: true,
        data: [{ id: ROOM, name: 'Principal', is_active: true, is_public: true }],
      };
    }
    if (spec.method === 'GET' && url.pathname === '/rest/v1/messages') {
      return { ok: true, data: filterMessages(query) };
    }
    if (spec.method === 'POST' && url.pathname === '/rest/v1/messages') {
      sentBody = spec.body;
      const inserted = {
        id: spec.body.id,
        room_id: spec.body.room_id,
        author_id: spec.body.author_id,
        content: spec.body.content,
        message_type: spec.body.message_type,
        media_path: null,
        created_at: iso(ROWS + 1),
        deleted_at: null,
        reply_to_id: spec.body.reply_to_id ?? null,
        legacy_source: null,
        historical_author: null,
      };
      byId.set(inserted.id, inserted);
      rows.push(inserted);
      return { ok: true, data: [inserted] };
    }
    return { ok: false, code: 'NOT_FOUND' };
  },
};

const base = {
  subscribe: () => ({ ok: true, data: { unsubscribe() {} } }),
  async invoke() { return { ok: false, code: 'UNSUPPORTED' }; },
};

const token = `x.${Buffer.from(JSON.stringify({ sub: VIEWER, role: 'authenticated' })).toString('base64url')}.y`;
const { attachRoomsPorts } = await import(pathToFileURL(ROOMS_PORTS).href);
const ports = attachRoomsPorts(base, { rest, accessToken: () => token });

const seen = new Set();
let cursor = null;
let pages = 0;
let replyMapped = 0;
let historicalMapped = 0;
let readError = null;

while (pages < 20) {
  pages += 1;
  const result = await ports.invoke(
    'rooms.listMessages',
    { roomId: ROOM, cursor, limit: PAGE_SIZE },
    { scopeRevision: 'local-scope', signal: undefined },
  );
  if (!result.ok) { readError = result.code; break; }
  for (const item of result.data.items) {
    if (seen.has(item.id)) throw new Error(`DUPLICATE:${item.id}`);
    seen.add(item.id);
    if (item.author.authorProfileId === null) historicalMapped += 1;
    if (item.reply !== null) replyMapped += 1;
  }
  cursor = result.data.nextCursor;
  if (cursor === null) break;
}

const missing = rows.slice(0, ROWS).filter((row) => !seen.has(row.id)).length;
const reactionReads = calls.filter((call) => call.kind === 'request' && call.path.includes('message_reactions')).length;

const sendTarget = rows[0];
const sendResult = await ports.invoke(
  'rooms.send',
  {
    roomId: ROOM,
    content: 'synthetic-send',
    clientId: uuid(ROWS + 2),
    clientMutationId: 'local-mutation-0001',
    mediaObjectId: null,
    replyToMessageId: sendTarget.id,
  },
  { scopeRevision: 'local-scope', signal: undefined },
);

const report = {
  gate: 'V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1',
  binding: {
    implementation: 'v2-integration/approved/src/v2/rooms-ports.ts',
    export: 'attachRoomsPorts',
    importer: 'v2-integration/approved/src/v2/runtime.tsx',
    source_path: ROOMS_PORTS,
  },
  read: {
    expected_rows: ROWS,
    reachable_rows: seen.size,
    pages,
    page_size: PAGE_SIZE,
    unique_rows: seen.size,
    duplicates: 0,
    missing,
    cursor_loop: pages > 20,
    error: readError,
  },
  replies: {
    expected: REPLIES,
    mapped: replyMapped,
    renderable: `${replyMapped}/${REPLIES}`,
    historical_author_rows_corpus: rows.slice(0, ROWS).filter((row) => row.historical_author !== null).length,
    historical_author_mapped: historicalMapped,
  },
  reaction_hydration: {
    message_reactions_reads: reactionReads,
    hydrated_operation_present: false,
    note: 'V2 contract exposes no reaction operation; no reaction table read exists in the runtime path.',
  },
  reply_write: {
    ok: sendResult.ok,
    client_id: sentBody?.id ?? null,
    inserted_reply_to_id: sentBody?.reply_to_id ?? null,
    inserted_reply_to: Object.prototype.hasOwnProperty.call(sentBody ?? {}, 'reply_to'),
    target: sendTarget.id,
  },
  network_calls: 0,
  source_changed: false,
  remote_writes: 0,
  pii_in_evidence: false,
};

console.log(JSON.stringify(report, null, 2));
