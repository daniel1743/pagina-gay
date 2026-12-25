#!/usr/bin/env node
/**
 * READ-ONLY probe: which postgres_changes variants does the server accept now
 * that public.messages is a publication member?
 * Sends no message, writes nothing.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TARGET_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../../..');
const env = Object.fromEntries(readFileSync(resolve(ROOT, '.env.qa-temp.local'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Za-z0-9_]+=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')]; }));
const anon = env.VITE_SUPABASE_ANON_KEY;
if (!String(env.VITE_SUPABASE_URL).includes(TARGET_REF)) throw new Error('REFUSED');
if (String(env.VITE_SUPABASE_URL).includes(PRODUCTION_REF)) throw new Error('REFUSED: production');

// One real id, read-only, for the PK filter variant.
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const sample = await (await fetch(`https://${TARGET_REF}.supabase.co/rest/v1/messages?select=id&limit=1`, {
  headers: { apikey: key, Authorization: `Bearer ${key}` },
})).json();
const sampleId = sample?.[0]?.id || '00000000-0000-0000-0000-000000000000';

const variants = [
  { name: 'insert-nofilter', cfg: { event: 'INSERT', schema: 'public', table: 'messages' } },
  { name: 'insert-filter-room', cfg: { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' } },
  { name: 'insert-filter-id', cfg: { event: 'INSERT', schema: 'public', table: 'messages', filter: `id=eq.${sampleId}` } },
  { name: 'star-nofilter', cfg: { event: '*', schema: 'public', table: 'messages' } },
  { name: 'update-nofilter', cfg: { event: 'UPDATE', schema: 'public', table: 'messages' } },
  { name: 'update-filter-room', cfg: { event: 'UPDATE', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' } },
  { name: 'update-filter-id', cfg: { event: 'UPDATE', schema: 'public', table: 'messages', filter: `id=eq.${sampleId}` } },
  { name: 'delete-nofilter', cfg: { event: 'DELETE', schema: 'public', table: 'messages' } },
];

const ws = new WebSocket(`wss://${TARGET_REF}.supabase.co/realtime/v1/websocket?apikey=${encodeURIComponent(anon)}&vsn=1.0.0`);
const results = variants.map((v) => ({ ...v, join_status: null, system_error: null, accepted: null }));
const byName = new Map(results.map((r) => [r.name, r]));
const refToName = new Map();
const topicToName = new Map(variants.map((v) => [`realtime:rt-filter-probe:${v.name}`, v.name]));
let ref = 0;
const raw = [];

ws.onopen = () => {
  for (const v of variants) {
    ref += 1;
    refToName.set(String(ref), v.name);
    ws.send(JSON.stringify({
      topic: `realtime:rt-filter-probe:${v.name}`,
      event: 'phx_join',
      payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [v.cfg] } },
      ref: String(ref),
      join_ref: String(ref),
    }));
  }
};
ws.onmessage = (ev) => {
  let m; try { m = JSON.parse(ev.data); } catch { return; }
  if (m.event === 'phx_reply' && refToName.has(m.ref)) {
    byName.get(refToName.get(m.ref)).join_status = m.payload?.status ?? null;
  }
  if (m.event === 'system' && m.payload?.status === 'error') {
    const msg = String(m.payload.message || '');
    const n = topicToName.get(m.topic)
      || (msg.match(/rt-filter-probe:([a-z-]+)/) || [])[1]
      || (msg.match(/filters: \[(.*?)\]/) || [])[1]
      || null;
    if (n && byName.has(n)) byName.get(n).system_error = msg;
    raw.push({ name: n, topic: m.topic, message: msg });
  }
};
setTimeout(() => {
  for (const r of results) r.accepted = r.join_status === 'ok' && !r.system_error;
  const out = { probe: 'FILTER_VARIANT_PROBE', target_ref: TARGET_REF, captured_at: new Date().toISOString(), sample_id: sampleId, results, raw };
  const file = resolve(HERE, '../FILTER_VARIANT_PROBE.json');
  writeFileSync(file, JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  try { ws.close(); } catch {}
  process.exit(0);
}, 8000);
