#!/usr/bin/env node
/**
 * Publication-state probe: join a postgres_changes subscription for
 * public.messages (room_id=eq.principal) and record the server's join reply.
 *
 * READ ONLY: no message is written. Uses the QA anon key.
 * In Supabase Realtime, a table absent from the publication is rejected at
 * join time with a system error; a published table joins successfully.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TARGET_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../../..');

function parseEnv(path) {
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}
const env = parseEnv(resolve(ROOT, '.env.qa-temp.local'));
if (!String(env.VITE_SUPABASE_URL).includes(TARGET_REF)) throw new Error('REFUSED');
if (String(env.VITE_SUPABASE_URL).includes(PRODUCTION_REF)) throw new Error('REFUSED: production');
const anon = env.VITE_SUPABASE_ANON_KEY;
const claims = JSON.parse(Buffer.from(anon.split('.')[1], 'base64url').toString('utf8'));
if (claims.ref !== TARGET_REF) throw new Error('REFUSED: anon key ref mismatch');

const TIMEOUT_MS = 15000;
const topic = 'realtime:public:messages:room_id=eq.principal';
const url = `wss://${TARGET_REF}.supabase.co/realtime/v1/websocket?apikey=${encodeURIComponent(anon)}&vsn=1.0.0`;
const started = Date.now();
const transcript = [];
let joined = false;
let joinReply = null;

const ws = new WebSocket(url);
const result = { gate: 'V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1', probe: 'PUBLICATION_JOIN', url_ref: TARGET_REF, started_at: new Date().toISOString(), transcript };

function finish(extra = {}) {
  Object.assign(result, extra, { finished_at: new Date().toISOString(), elapsed_ms: Date.now() - started });
  writeFileSync(resolve(HERE, '../PUBLICATION_PROBE.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  try { ws.close(); } catch {}
  process.exit(0);
}

const timer = setTimeout(() => finish({ join_reply: joinReply, outcome: joined ? 'JOINED_NO_REPLY' : 'JOIN_TIMEOUT' }), TIMEOUT_MS);

ws.onopen = () => {
  transcript.push({ t: Date.now() - started, dir: 'open' });
  const join = {
    topic,
    event: 'phx_join',
    payload: {
      config: {
        broadcast: { self: false },
        presence: { key: '' },
        postgres_changes: [
          { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' },
          { event: 'UPDATE', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' },
        ],
      },
    },
    ref: '1',
    join_ref: '1',
  };
  ws.send(JSON.stringify(join));
  transcript.push({ t: Date.now() - started, dir: 'send', event: 'phx_join' });
};

ws.onmessage = (ev) => {
  let msg; try { msg = JSON.parse(ev.data); } catch { return; }
  transcript.push({ t: Date.now() - started, dir: 'recv', event: msg.event, status: msg.payload?.status, response_keys: msg.payload?.response ? Object.keys(msg.payload.response) : null, error: msg.payload?.response?.postgres_changes?.map((x) => x.error) || undefined });
  if (msg.event === 'phx_reply' && msg.ref === '1') {
    joinReply = msg.payload;
    clearTimeout(timer);
    if (msg.payload?.status === 'ok') {
      joined = true;
      finish({ join_reply: joinReply, outcome: 'JOIN_OK' });
    } else {
      finish({ join_reply: joinReply, outcome: 'JOIN_REJECTED' });
    }
  }
  if (msg.event === 'system' && msg.payload?.status === 'error') {
    joinReply = joinReply || msg.payload;
    clearTimeout(timer);
    finish({ join_reply: joinReply, outcome: 'SYSTEM_ERROR' });
  }
};

ws.onerror = (e) => {
  transcript.push({ t: Date.now() - started, dir: 'error', message: String(e?.message || e?.type || 'ws_error') });
};
ws.onclose = (e) => {
  transcript.push({ t: Date.now() - started, dir: 'close', code: e.code, reason: e.reason });
  if (!joined) { clearTimeout(timer); finish({ join_reply: joinReply, outcome: 'CLOSED_BEFORE_REPLY' }); }
};
