#!/usr/bin/env node
/**
 * READ-ONLY publication census for QA (lbabocnkvdxjuddbaarn).
 *
 * Uses the Realtime server as a membership oracle: a postgres_changes join is
 * accepted only when the table is a member of the publication consumed by
 * Realtime. Sends no message and writes nothing to the database.
 *
 * Output: PRE_PUBLICATION_CENSUS.json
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
if (!String(env.VITE_SUPABASE_URL).includes(TARGET_REF)) throw new Error('REFUSED: URL is not QA');
if (String(env.VITE_SUPABASE_URL).includes(PRODUCTION_REF)) throw new Error('REFUSED: production ref present');

const TABLES = [
  'baul_cards', 'blocks', 'conversation_members', 'conversations', 'import_ledger',
  'messages', 'notifications', 'onboarding_completions', 'onboarding_policy_receipts',
  'opin_comments', 'opin_posts', 'photo_reveal_events', 'photo_reveal_requests',
  'platform_settings', 'presence_leases', 'private_message_receipts', 'private_messages',
  'private_requests', 'product_rules', 'profile_photo_versions', 'profile_privacy',
  'profiles', 'qa_r1_policy_backup', 'qa_r1_room_state', 'reports', 'rooms', 'user_preferences',
];

const results = TABLES.map((t) => ({
  table: t,
  topic: `rt-census:${t}`,
  cfg: { event: 'INSERT', schema: 'public', table: t },
  join_status: null,
  system_error: null,
  accepted: null,
}));
const byTable = new Map(results.map((r) => [r.table, r]));

const url = `wss://${TARGET_REF}.supabase.co/realtime/v1/websocket?apikey=${encodeURIComponent(anon)}&vsn=1.0.0`;
const ws = new WebSocket(url);
const refToTable = new Map();
let nextRef = 0;
const rawSystem = [];

ws.onopen = () => {
  for (const r of results) {
    nextRef += 1;
    refToTable.set(String(nextRef), r.table);
    ws.send(JSON.stringify({
      topic: `realtime:${r.topic}`,
      event: 'phx_join',
      payload: { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [r.cfg] } },
      ref: String(nextRef),
      join_ref: String(nextRef),
    }));
  }
};

ws.onmessage = (ev) => {
  let msg; try { msg = JSON.parse(ev.data); } catch { return; }
  if (msg.event === 'phx_reply' && refToTable.has(msg.ref)) {
    const t = refToTable.get(msg.ref);
    const r = byTable.get(t);
    r.join_status = msg.payload?.status ?? r.join_status;
  }
  if (msg.event === 'system' && msg.payload?.status === 'error') {
    const message = String(msg.payload.message || '');
    const m = message.match(/table:\s*([a-zA-Z0-9_]+)/);
    const t = m ? m[1] : null;
    if (t && byTable.has(t)) byTable.get(t).system_error = message;
    rawSystem.push({ table: t, topic: msg.topic, message });
  }
};

const waitMs = Number(process.env.CENSUS_WAIT_MS || 10000);
setTimeout(() => {
  for (const r of results) r.accepted = r.join_status === 'ok' && !r.system_error;
  const accepted = results.filter((r) => r.accepted).map((r) => r.table);
  const rejected = results.filter((r) => r.accepted === false).map((r) => r.table);
  const undetermined = results.filter((r) => r.join_status === null).map((r) => r.table);
  const out = {
    gate: 'V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1',
    probe: 'PUBLICATION_CENSUS',
    method: 'FUNCTIONAL_REALTIME_ORACLE_READ_ONLY',
    target_ref: TARGET_REF,
    captured_at: new Date().toISOString(),
    tables_probed: TABLES.length,
    accepted_members_functional: accepted,
    rejected_non_members_functional: rejected,
    undetermined,
    messages_accepted: accepted.includes('messages'),
    notifications_control_accepted: accepted.includes('notifications'),
    results,
    system_errors: rawSystem,
  };
  const file = resolve(HERE, '../PRE_PUBLICATION_CENSUS.json');
  writeFileSync(file, JSON.stringify(out, null, 2));
  console.log(JSON.stringify({ accepted, rejected, undetermined, messages_accepted: out.messages_accepted, notifications_control_accepted: out.notifications_control_accepted, out: file }, null, 2));
  try { ws.close(); } catch {}
  process.exit(0);
}, waitMs);
