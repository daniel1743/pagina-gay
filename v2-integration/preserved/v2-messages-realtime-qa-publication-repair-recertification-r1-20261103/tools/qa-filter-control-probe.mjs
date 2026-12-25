#!/usr/bin/env node
/**
 * READ-ONLY control probe: does the filter-validation defect affect
 * public.notifications, which was ALREADY a supabase_realtime member before
 * the messages repair? Sends no writes. If notifications filters are rejected
 * as well, the defect predates/cannot be caused by this gate's repair.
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
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!String(env.VITE_SUPABASE_URL).includes(TARGET_REF)) throw new Error('REFUSED');
if (String(env.VITE_SUPABASE_URL).includes(PRODUCTION_REF)) throw new Error('REFUSED: production');

const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
async function firstId(table, select) {
  const r = await fetch(`https://${TARGET_REF}.supabase.co/rest/v1/${table}?select=${select}&limit=1`, { headers });
  const j = await r.json().catch(() => null);
  return Array.isArray(j) && j[0] ? j[0] : null;
}
const n = (await firstId('notifications', 'id,user_id')) || {};

const variants = [
  { name: 'messages-insert-nofilter', table: 'messages', cfg: { event: 'INSERT', schema: 'public', table: 'messages' } },
  { name: 'messages-insert-filter-room', table: 'messages', cfg: { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' } },
  { name: 'notifications-insert-nofilter', table: 'notifications', cfg: { event: 'INSERT', schema: 'public', table: 'notifications' } },
  ...(n.id ? [{ name: 'notifications-insert-filter-id', table: 'notifications', cfg: { event: 'INSERT', schema: 'public', table: 'notifications', filter: `id=eq.${n.id}` } }] : []),
  ...(n.user_id ? [{ name: 'notifications-insert-filter-user', table: 'notifications', cfg: { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${n.user_id}` } }] : []),
  { name: 'notifications-update-nofilter', table: 'notifications', cfg: { event: 'UPDATE', schema: 'public', table: 'notifications' } },
  ...(n.user_id ? [{ name: 'notifications-update-filter-user', table: 'notifications', cfg: { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `user_id=eq.${n.user_id}` } }] : []),
];

async function attempt(attemptNo) {
  return new Promise((resolveAttempt) => {
    const ws = new WebSocket(`wss://${TARGET_REF}.supabase.co/realtime/v1/websocket?apikey=${encodeURIComponent(anon)}&vsn=1.0.0`);
    const results = variants.map((v) => ({ ...v, topic: null, join_status: null, system_error: null, accepted: null }));
    const byName = new Map(results.map((r) => [r.name, r]));
    let ref = 0;
    let opened = false;
    const timer = setTimeout(() => finish('timeout'), 15000);
    function finish(reason) {
      clearTimeout(timer);
      try { ws.close(); } catch {}
      resolveAttempt({ reason, opened, results });
    }
    ws.onopen = () => {
      opened = true;
      for (const v of variants) {
        ref += 1;
        const topic = `realtime:rt-filter-control:${v.name}`;
        byName.get(v.name).topic = topic;
        ws.send(JSON.stringify({
          topic,
          event: 'phx_join',
          payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [v.cfg] } },
          ref: String(ref),
          join_ref: String(ref),
        }));
      }
    };
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.event === 'phx_reply' && m.ref) {
        const name = results.find((r) => r.topic === m.topic)?.name;
        if (name) byName.get(name).join_status = m.payload?.status ?? null;
      }
      if (m.event === 'system' && m.payload?.status === 'error') {
        const name = results.find((r) => r.topic === m.topic)?.name;
        if (name) byName.get(name).system_error = String(m.payload.message || '');
      }
    };
    ws.onerror = () => { if (!opened) finish('handshake_error'); };
    ws.onclose = () => { if (!opened) finish('handshake_close'); };
    // Settle window once open, then finish.
    const settle = setInterval(() => {
      if (opened && results.every((r) => r.join_status !== null)) {
        clearInterval(settle);
        setTimeout(() => finish('settled'), 4500);
      }
    }, 200);
  });
}

let last;
for (let i = 0; i < 4; i++) {
  last = await attempt(i + 1);
  if (last.opened) break;
}
for (const r of last.results) r.accepted = r.join_status === 'ok' && !r.system_error;
const out = {
  probe: 'FILTER_CONTROL_PROBE',
  target_ref: TARGET_REF,
  captured_at: new Date().toISOString(),
  attempt_reason: last.reason,
  opened: last.opened,
  notifications_sample: n,
  results: last.results,
};
const file = resolve(HERE, '../FILTER_CONTROL_PROBE.json');
writeFileSync(file, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
