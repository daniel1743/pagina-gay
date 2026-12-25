#!/usr/bin/env node
/**
 * Cleanup proof for the Realtime gate: every fixture id created by any
 * certification attempt must be absent. QA ref only.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TARGET_REF = 'lbabocnkvdxjuddbaarn';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../../..');
const env = Object.fromEntries(readFileSync(resolve(ROOT, '.env.qa-temp.local'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Za-z0-9_]+=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')]; }));
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!String(env.VITE_SUPABASE_URL).includes(TARGET_REF)) throw new Error('REFUSED');
if (JSON.parse(Buffer.from(serviceKey.split('.')[1], 'base64url').toString()).ref !== TARGET_REF) throw new Error('REFUSED: key ref');

const REST = `https://${TARGET_REF}.supabase.co/rest/v1`;
const AUTH = `https://${TARGET_REF}.supabase.co/auth/v1`;
const H = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };

const fixtureUserIds = [
  'def383a4-7abb-41c0-836b-5e35395ca6d4', 'ec1690cb-01ed-4abd-a996-827fb80a18bd',
  '65e389ab-22d5-4aab-bbc5-1f95b462258d', '92c606f6-568c-48d2-9384-6f32e553d5d7',
  '70a393fb-684a-4395-a760-2ec58aaefbc1', '9298ae46-8535-436d-a7f5-2f457277276d',
  'b514c9f8-e34c-41f0-9b13-60645af7325f', '8bc47871-688f-4bca-b2e8-406f02e7e1ec',
  'ef99b2ca-52e7-403c-9dc1-d7c8644cc084', 'e4ba11e2-62db-433f-bedb-77e1317ada4e',
];
const fixtureMessageIds = [
  '8e1aa09c-fbf7-4d84-9315-8638938595e2', '67ad7c74-8428-4bfe-9dd9-05b64be67ee5',
  'e3e1fff4-1305-49b3-9b5d-665d5739282e', '802931d2-f294-4f69-94a7-b14ab999d585',
  '77530603-4b9f-4d27-87cc-fba6ef1949f3', '59ce28f7-bf9e-4f66-864f-f8db74af186c',
];
const fixturePhotoIds = ['eaa1ab71-8bcf-4a3b-9905-922e9bb0f0de', 'aaa1b183-4e5c-48ed-b2b5-7bdc30e4b815', '061f582d-7516-4a31-ab7f-ef12fb15d740', '989f1dad-45f5-4440-ac86-2872bd1e4845'];

async function rest(path) {
  const r = await fetch(`${REST}${path}`, { headers: H });
  const t = await r.text();
  let b; try { b = t ? JSON.parse(t) : null; } catch { b = t; }
  return { status: r.status, body: b };
}
async function authGet(path) {
  const r = await fetch(`${AUTH}${path}`, { headers: H });
  return { status: r.status };
}

const out = { gate: 'V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1', captured_at: new Date().toISOString(), target_ref: TARGET_REF, fixture_user_ids: fixtureUserIds.length, fixture_message_ids: fixtureMessageIds.length };

out.messages_by_fixture_id = (await rest(`/messages?select=id&id=in.(${fixtureMessageIds.join(',')})`));
out.messages_fixture_content = (await rest(`/messages?select=id,content&content=like.*QA realtime fixture*`));
out.profiles_by_fixture_id = (await rest(`/profiles?select=id&id=in.(${fixtureUserIds.join(',')})`));
out.onboarding_by_fixture_id = (await rest(`/onboarding_completions?select=user_id&user_id=in.(${fixtureUserIds.join(',')})`));
out.receipts_by_fixture_id = (await rest(`/onboarding_policy_receipts?select=user_id&user_id=in.(${fixtureUserIds.join(',')})`));
out.photo_versions_by_fixture_id = (await rest(`/profile_photo_versions?select=id&id=in.(${fixturePhotoIds.join(',')})`));
out.auth_users = {};
for (const id of fixtureUserIds) out.auth_users[id] = (await authGet(`/admin/users/${id}`)).status;

out.remaining = {
  messages: Array.isArray(out.messages_by_fixture_id.body) ? out.messages_by_fixture_id.body.length : null,
  messages_by_content: Array.isArray(out.messages_fixture_content.body) ? out.messages_fixture_content.body.length : null,
  profiles: Array.isArray(out.profiles_by_fixture_id.body) ? out.profiles_by_fixture_id.body.length : null,
  onboarding: Array.isArray(out.onboarding_by_fixture_id.body) ? out.onboarding_by_fixture_id.body.length : null,
  receipts: Array.isArray(out.receipts_by_fixture_id.body) ? out.receipts_by_fixture_id.body.length : null,
  photo_versions: Array.isArray(out.photo_versions_by_fixture_id.body) ? out.photo_versions_by_fixture_id.body.length : null,
  auth_users_present: Object.values(out.auth_users).filter((s) => s === 200).length,
};
out.pass = Object.values(out.remaining).every((n) => n === 0);

const file = resolve(HERE, '../CLEANUP_PROOF.json');
writeFileSync(file, JSON.stringify(out, null, 2));
console.log(JSON.stringify({ remaining: out.remaining, pass: out.pass, auth_users: out.auth_users, out: file }, null, 2));
process.exit(out.pass ? 0 : 1);
