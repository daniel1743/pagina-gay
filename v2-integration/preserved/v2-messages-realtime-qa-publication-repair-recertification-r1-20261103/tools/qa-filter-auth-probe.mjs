#!/usr/bin/env node
/**
 * READ-ONLY delivery probe: does a filtered postgres_changes subscription
 * behave differently when the subscriber is an AUTHENTICATED user (JWT sent
 * in the phx_join payload, as supabase-js does) instead of anon?
 *
 * Rationale: `authenticated` has SELECT on public.messages; `anon` has no
 * grants. If Realtime's filter-column validation depends on the subscriber's
 * privileges, every anonymous probe would falsely fail.
 *
 * Creates ONE synthetic auth user, subscribes (no writes), deletes the user.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const TARGET_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../../..');
const env = Object.fromEntries(readFileSync(resolve(ROOT, '.env.qa-temp.local'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Za-z0-9_]+=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')]; }));
const anon = env.VITE_SUPABASE_ANON_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!String(env.VITE_SUPABASE_URL).includes(TARGET_REF)) throw new Error('REFUSED');
if (String(env.VITE_SUPABASE_URL).includes(PRODUCTION_REF)) throw new Error('REFUSED: production');

const AUTH = `https://${TARGET_REF}.supabase.co/auth/v1`;
const runId = `rtauth-${Date.now()}`;
const email = `${runId}@chactivo-qa.invalid`;
const password = `Rq!${randomBytes(12).toString('base64url')}`;

const adminHeaders = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' };
const created = await fetch(`${AUTH}/admin/users`, {
  method: 'POST', headers: adminHeaders,
  body: JSON.stringify({ email, password, email_confirm: true }),
});
const createdBody = await created.json().catch(() => null);
const userId = createdBody?.id;
if (!userId) {
  writeFileSync(resolve(HERE, '../FILTER_AUTH_PROBE.json'), JSON.stringify({ probe: 'FILTER_AUTH_PROBE', error: 'USER_CREATE_FAILED', status: created.status, body: createdBody }, null, 2));
  console.log('USER_CREATE_FAILED', created.status);
  process.exit(1);
}
const sign = await fetch(`${AUTH}/token?grant_type=password`, {
  method: 'POST', headers: { apikey: anon, 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
const signBody = await sign.json().catch(() => null);
const token = signBody?.access_token;
if (!token) {
  await fetch(`${AUTH}/admin/users/${userId}`, { method: 'DELETE', headers: adminHeaders });
  writeFileSync(resolve(HERE, '../FILTER_AUTH_PROBE.json'), JSON.stringify({ probe: 'FILTER_AUTH_PROBE', error: 'SIGNIN_FAILED', status: sign.status }, null, 2));
  console.log('SIGNIN_FAILED', sign.status);
  process.exit(1);
}

const variants = [
  { name: 'auth-messages-insert-filter-room', cfg: { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' } },
  { name: 'auth-messages-update-filter-room', cfg: { event: 'UPDATE', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' } },
  { name: 'auth-messages-insert-nofilter', cfg: { event: 'INSERT', schema: 'public', table: 'messages' } },
  { name: 'auth-messages-combined-filter-room', cfg: { event: '*', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' } },
  { name: 'auth-notifications-insert-nofilter', cfg: { event: 'INSERT', schema: 'public', table: 'notifications' } },
  { name: 'auth-notifications-insert-filter-user', cfg: { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` } },
  { name: 'auth-notifications-update-filter-user', cfg: { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` } },
];

const out = await new Promise((resolveProbe) => {
  const ws = new WebSocket(`wss://${TARGET_REF}.supabase.co/realtime/v1/websocket?apikey=${encodeURIComponent(anon)}&vsn=1.0.0`);
  const results = variants.map((v) => ({ ...v, topic: null, join_status: null, system_error: null, accepted: null }));
  let ref = 0;
  const timer = setTimeout(() => finish('timeout'), 20000);
  function finish(reason) {
    clearTimeout(timer);
    try { ws.close(); } catch {}
    resolveProbe({ reason, results });
  }
  ws.onopen = () => {
    for (const v of variants) {
      ref += 1;
      const topic = `realtime:rt-filter-auth:${v.name}`;
      results.find((r) => r.name === v.name).topic = topic;
      ws.send(JSON.stringify({
        topic,
        event: 'phx_join',
        payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [v.cfg] }, access_token: token },
        ref: String(ref),
        join_ref: String(ref),
      }));
    }
  };
  ws.onmessage = (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (m.event === 'phx_reply' && m.ref) {
      const r = results.find((x) => x.topic === m.topic);
      if (r) r.join_status = m.payload?.status ?? null;
    }
    if (m.event === 'system' && m.payload?.status === 'error') {
      const r = results.find((x) => x.topic === m.topic);
      if (r) r.system_error = String(m.payload.message || '');
    }
  };
  ws.onerror = () => {};
  const settle = setInterval(() => {
    if (results.every((r) => r.join_status !== null)) {
      clearInterval(settle);
      setTimeout(() => finish('settled'), 5000);
    }
  }, 200);
});

for (const r of out.results) r.accepted = r.join_status === 'ok' && !r.system_error;
const report = {
  probe: 'FILTER_AUTH_PROBE',
  target_ref: TARGET_REF,
  captured_at: new Date().toISOString(),
  attempt_reason: out.reason,
  subscriber: { user_id: userId, role: 'authenticated', has_jwt: true },
  results: out.results,
};

// Cleanup: delete the synthetic user by exact id.
const del = await fetch(`${AUTH}/admin/users/${userId}`, { method: 'DELETE', headers: adminHeaders });
report.cleanup = { user_id: userId, delete_status: del.status };
let left = null;
try { left = await fetch(`${AUTH}/admin/users/${userId}`, { headers: adminHeaders }); } catch {}
report.cleanup.get_after = left?.status ?? null;

writeFileSync(resolve(HERE, '../FILTER_AUTH_PROBE.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
