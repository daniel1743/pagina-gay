#!/usr/bin/env node
/**
 * Read-only audit for the Principal500 retry package.
 * GET/HEAD only. No content is selected or printed. QA only.
 */

import fs from 'node:fs';

const QA_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';
const targetRef = process.env.TARGET_REF || QA_REF;
if (targetRef === PRODUCTION_REF) throw new Error('PRODUCTION_REF_REJECTED');
if (targetRef !== QA_REF) throw new Error('TARGET_REF_INVALID');
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) throw new Error('SERVICE_ROLE_KEY_MISSING');
const batch = process.argv[2];
const outFile = process.argv[3];
if (!batch) throw new Error('batch id required');

const base = `https://${QA_REF}.supabase.co/rest/v1`;
const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' };
const stats = { GET: 0, HEAD: 0 };
const writes = 0;

async function request(pathname, method = 'GET') {
  const upper = method.toUpperCase();
  if (upper !== 'GET' && upper !== 'HEAD') throw new Error('WRITE_METHOD_REFUSED');
  stats[upper] += 1;
  const response = await fetch(`${base}${pathname}`, { method: upper, headers });
  if (!response.ok) throw new Error(`REMOTE_HTTP_${response.status}`);
  return response;
}

async function count(table, filter = '') {
  const suffix = filter ? `&${filter}` : '';
  stats.HEAD += 1;
  const response = await fetch(`${base}/${table}?select=id${suffix}&limit=1`, {
    method: 'HEAD',
    headers: { ...headers, Prefer: 'count=exact' },
  });
  if (!response.ok) throw new Error(`REMOTE_HTTP_${response.status}`);
  return Number(String(response.headers.get('content-range')).split('/')[1]);
}

async function selectAll(pathname) {
  const out = [];
  for (let offset = 0; offset < 20000; offset += 1000) {
    const response = await request(`${pathname}&limit=1000&offset=${offset}`, 'GET');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('SELECT_NOT_ARRAY');
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
  throw new Error('SELECT_TOO_LARGE');
}

const rows = await selectAll(
  `/messages?select=id,room_id,author_id,client_id,created_at,edited_at,legacy_source,legacy_message_id,reply_to_id,import_batch&import_batch=eq.${encodeURIComponent(batch)}&order=created_at.asc`,
);
const ledger = await selectAll(
  `/import_ledger?select=legacy_id,payload_hash&import_batch=eq.${encodeURIComponent(batch)}&order=legacy_id.asc`,
);
const all = await selectAll(
  '/messages?select=id,room_id,import_batch&order=id.asc',
);
const rooms = await request('/rooms?select=id', 'GET').then((response) => response.json());
const roomCounts = {};
for (const room of rooms) {
  roomCounts[room.id] = await count('messages', `room_id=eq.${encodeURIComponent(room.id)}`);
}

const ids = new Set(rows.map((row) => row.id));
const replyRows = rows.filter((row) => row.reply_to_id !== null && row.reply_to_id !== undefined);
const createdAts = rows.map((row) => row.created_at).sort();

const output = {
  target_ref: QA_REF,
  production_ref_rejected: true,
  batch_id: batch,
  captured_at: new Date().toISOString(),
  http_method_counts: stats,
  writes,
  content_selected: false,
  batch: {
    rows: rows.length,
    distinct_legacy_ids: new Set(rows.map((row) => row.legacy_message_id)).size,
    rooms: [...new Set(rows.map((row) => row.room_id))],
    author_non_null: rows.filter((row) => row.author_id !== null && row.author_id !== undefined).length,
    client_id_non_null: rows.filter((row) => row.client_id !== null && row.client_id !== undefined).length,
    edited_at_non_null: rows.filter((row) => row.edited_at !== null && row.edited_at !== undefined).length,
    legacy_source_values: [...new Set(rows.map((row) => row.legacy_source))],
    min_created_at: createdAts[0] ?? null,
    max_created_at: createdAts[createdAts.length - 1] ?? null,
    distinct_created_at: new Set(createdAts).size,
    reply_rows: replyRows.length,
    self_replies: rows.filter((row) => row.reply_to_id && row.reply_to_id === row.id).length,
    replies_outside_batch: replyRows.filter((row) => !ids.has(row.reply_to_id)).length,
  },
  ledger: {
    rows: ledger.length,
    distinct_legacy_ids: new Set(ledger.map((row) => row.legacy_id)).size,
    valid_payload_hashes: ledger.filter((row) => /^[0-9a-f]{64}$/.test(row.payload_hash || '')).length,
  },
  counts: {
    messages_total: all.length,
    messages_excluding_batch: all.filter((row) => row.import_batch !== batch).length,
    room_counts: roomCounts,
    profiles: await count('profiles'),
    opin_posts: await count('opin_posts'),
    opin_comments: await count('opin_comments'),
    import_ledger_total: await count('import_ledger'),
    import_ledger_batch: await count('import_ledger', `import_batch=eq.${encodeURIComponent(batch)}`),
  },
};

const text = `${JSON.stringify(output, null, 2)}\n`;
if (outFile) fs.writeFileSync(outFile, text, 'utf8');
process.stdout.write(text);
