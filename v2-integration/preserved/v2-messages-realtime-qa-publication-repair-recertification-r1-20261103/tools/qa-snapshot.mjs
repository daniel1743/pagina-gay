#!/usr/bin/env node
/**
 * Read-only QA snapshot for the repair/recertification gate.
 * Hard ref guard: QA ref only. Writes SNAPSHOT_<LABEL>.json.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const GATE = 'V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1';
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
if (!String(env.VITE_SUPABASE_URL).includes(TARGET_REF)) throw new Error('REFUSED: not QA ref');
if (String(env.VITE_SUPABASE_URL).includes(PRODUCTION_REF)) throw new Error('REFUSED: production ref');
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const claims = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8'));
if (claims.ref !== TARGET_REF) throw new Error('REFUSED: key ref mismatch');

const base = `https://${TARGET_REF}.supabase.co/rest/v1`;
const H = { apikey: key, Authorization: `Bearer ${key}` };
const label = process.argv[2] || 'before';
const outFile = resolve(HERE, `../SNAPSHOT_${label.toUpperCase()}.json`);

async function get(path) {
  const r = await fetch(`${base}${path}`, { headers: H });
  const text = await r.text();
  let body; try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { status: r.status, body };
}
async function count(table, pk = 'id') {
  const r = await fetch(`${base}/${table}?select=${pk}`, { headers: { ...H, Prefer: 'count=exact', Range: '0-0' } });
  const cr = r.headers.get('content-range');
  return { status: r.status, count: cr?.includes('/') ? Number(cr.split('/')[1]) : null };
}

const snap = { gate: GATE, label, captured_at: new Date().toISOString(), target_ref: TARGET_REF };
snap.counts = {};
for (const [t, pk] of [
  ['messages', 'id'], ['profiles', 'id'], ['rooms', 'id'], ['opin_posts', 'id'],
  ['opin_comments', 'id'], ['import_ledger', 'id'], ['onboarding_completions', 'user_id'],
  ['profile_photo_versions', 'id'], ['reports', 'id'], ['private_messages', 'id'], ['notifications', 'id'],
]) {
  snap.counts[t] = await count(t, pk);
}
snap.rooms = (await get('/rooms?select=id,name,is_active,is_public,created_at&order=id.asc')).body;
snap.current_policy_version = (await get('/rpc/current_policy_version')).body;
snap.current_age_rule_version = (await get('/rpc/current_age_rule_version')).body;
const msg = (await get('/messages?select=id,room_id,author_id,created_at,import_batch,legacy_source,legacy_message_id,reply_to_id,deleted_at&order=created_at.asc&limit=2000')).body || [];
snap.messages = {
  rows: msg.length,
  principal_rows: msg.filter((m) => m.room_id === 'principal').length,
  legacy_batch_rows: msg.filter((m) => m.import_batch).length,
  import_batches: [...new Set(msg.map((m) => m.import_batch).filter(Boolean))],
  replies: msg.filter((m) => m.reply_to_id).length,
  duplicate_legacy_message_ids: msg.length - new Set(msg.map((m) => m.legacy_message_id).filter(Boolean)).size,
  fixture_marked_rows: msg.filter((m) => /realtime.qa|REALTIME_QA|realtime.recert|REALTIME_RECERT/i.test(String(m.legacy_source || ''))).length,
  ids: msg.map((m) => m.id),
};
const photoDef = (await get('/')).body?.definitions?.profile_photo_versions?.properties;
snap.profile_photo_versions_columns = photoDef ? Object.keys(photoDef) : null;
const onboardDef = (await get('/')).body?.definitions?.onboarding_completions?.properties;
snap.onboarding_completions_columns = onboardDef ? Object.keys(onboardDef) : null;

writeFileSync(outFile, JSON.stringify(snap, null, 2));
console.log(JSON.stringify({ label, out: outFile, counts: snap.counts, rooms: snap.rooms, policy: snap.current_policy_version, age_rule: snap.current_age_rule_version, messages: { ...snap.messages, ids: undefined } }, null, 2));
