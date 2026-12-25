#!/usr/bin/env node
/**
 * READ-ONLY publication matrix.
 * Joins several postgres_changes variants on one socket and records whether
 * the server accepts or rejects each (system error "Unable to subscribe...").
 * Sends no message.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TARGET_REF = 'lbabocnkvdxjuddbaarn';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../../..');
const env = Object.fromEntries(readFileSync(resolve(ROOT, '.env.qa-temp.local'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Za-z0-9_]+=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')]; }));
const anon = env.VITE_SUPABASE_ANON_KEY;
if (!String(env.VITE_SUPABASE_URL).includes(TARGET_REF)) throw new Error('REFUSED');

const variants = [
  { topic: 'rt-probe:msgs-insert-nofilter', cfg: { event: 'INSERT', schema: 'public', table: 'messages' } },
  { topic: 'rt-probe:msgs-insert-filter', cfg: { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' } },
  { topic: 'rt-probe:msgs-star', cfg: { event: '*', schema: 'public', table: 'messages' } },
  { topic: 'rt-probe:rooms-insert', cfg: { event: 'INSERT', schema: 'public', table: 'rooms' } },
  { topic: 'rt-probe:profiles-insert', cfg: { event: 'INSERT', schema: 'public', table: 'profiles' } },
  { topic: 'rt-probe:notifications-insert', cfg: { event: 'INSERT', schema: 'public', table: 'notifications' } },
  { topic: 'rt-probe:opin_posts-insert', cfg: { event: 'INSERT', schema: 'public', table: 'opin_posts' } },
];

const url = `wss://${TARGET_REF}.supabase.co/realtime/v1/websocket?apikey=${encodeURIComponent(anon)}&vsn=1.0.0`;
const ws = new WebSocket(url);
const results = variants.map((v) => ({ ...v, join_status: null, join_error: null, system_error: null, accepted: null }));
const topicIndex = new Map(variants.map((v, i) => [`realtime:${v.topic}`, i]));
const errorsSeen = [];
let nextRef = 0;
const refToIndex = new Map();

ws.onopen = () => {
  for (let i = 0; i < variants.length; i++) {
    nextRef += 1;
    refToIndex.set(String(nextRef), i);
    ws.send(JSON.stringify({
      topic: `realtime:${variants[i].topic}`,
      event: 'phx_join',
      payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [variants[i].cfg] } },
      ref: String(nextRef),
      join_ref: String(nextRef),
    }));
  }
};

ws.onmessage = (ev) => {
  let msg; try { msg = JSON.parse(ev.data); } catch { return; }
  if (msg.event === 'phx_reply' && refToIndex.has(msg.ref)) {
    const i = refToIndex.get(msg.ref);
    results[i].join_status = msg.payload?.status;
    results[i].join_error = msg.payload?.response?.postgres_changes?.map((x) => x.error) || null;
  }
  if (msg.event === 'system' && msg.payload?.status === 'error') {
    errorsSeen.push(msg.payload);
    const idx = topicIndex.get(msg.topic);
    if (idx !== undefined) results[idx].system_error = msg.payload.message;
  }
};

setTimeout(() => {
  for (const r of results) r.accepted = r.join_status === 'ok' && !r.system_error;
  const out = { gate: 'V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1', probe: 'PUBLICATION_MATRIX', target_ref: TARGET_REF, captured_at: new Date().toISOString(), results, system_errors: errorsSeen };
  const file = resolve(HERE, '../PUBLICATION_MATRIX.json');
  writeFileSync(file, JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  try { ws.close(); } catch {}
  process.exit(0);
}, 2500);
