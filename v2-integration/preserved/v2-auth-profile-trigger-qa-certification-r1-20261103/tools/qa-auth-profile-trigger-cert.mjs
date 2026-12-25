#!/usr/bin/env node
/**
 * V2_AUTH_PROFILE_TRIGGER_QA_CERTIFICATION_R1
 *
 * Creates ONE disposable synthetic auth user through the authorized Auth admin
 * route, then IMMEDIATELY reads public.profiles through PostgREST (service
 * role) — no application bootstrap, no frontend code, no manual profile write.
 *
 * Certifies:
 *   exactly 1 profile row for the new auth user, id match, contract defaults,
 *   no duplicates, unrelated rows unchanged, exact cleanup.
 *
 * QA only. Production ref is hard-refused.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, createHash } from 'node:crypto';

const GATE = 'V2_AUTH_PROFILE_TRIGGER_QA_CERTIFICATION_R1';
const TARGET_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../../..');
const OUT = resolve(HERE, '../EVIDENCE.json');

function parseEnv(path) {
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}
const env = parseEnv(resolve(ROOT, '.env.qa-temp.local'));
const qaUrl = String(env.VITE_SUPABASE_URL || '');
const anonKey = env.VITE_SUPABASE_ANON_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
const claims = (k) => JSON.parse(Buffer.from(k.split('.')[1], 'base64url').toString('utf8'));
if (!qaUrl.includes(TARGET_REF)) throw new Error('REFUSED: QA URL missing target ref');
if (qaUrl.includes(PRODUCTION_REF)) throw new Error('REFUSED: production ref present');
if (claims(anonKey).ref !== TARGET_REF) throw new Error('REFUSED: anon key ref');
if (claims(serviceKey).ref !== TARGET_REF) throw new Error('REFUSED: service key ref');
if (claims(serviceKey).role !== 'service_role') throw new Error('REFUSED: service role');

const AUTH = `https://${TARGET_REF}.supabase.co/auth/v1`;
const REST = `https://${TARGET_REF}.supabase.co/rest/v1`;
const H = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
const HJ = { ...H, 'Content-Type': 'application/json' };
const runId = `${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}${randomBytes(3).toString('hex')}`;
const mixedEmail = `QaTrig.${runId}@Chactivo-QA.Invalid`;
const password = `Rq!${randomBytes(14).toString('base64url')}`;

const evidence = {
  gate: GATE,
  target_ref: TARGET_REF,
  started_at: new Date().toISOString(),
  synthetic_actor: { email_mixed_case: mixedEmail, metadata_supplied: false },
  steps: [],
  assertions: {},
  fatal: null,
  cleanup: {},
};
const step = (name, data = {}) => evidence.steps.push({ at: new Date().toISOString(), name, ...data });
const set = (name, pass, detail = {}) => { evidence.assertions[name] = { pass: Boolean(pass), ...detail }; return Boolean(pass); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path) {
  const r = await fetch(`${REST}${path}`, { headers: H });
  const text = await r.text();
  let data; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, data };
}
async function getCount(path) {
  const r = await fetch(`${REST}${path}`, { headers: { ...H, Prefer: 'count=exact', Range: '0-0', 'Range-Unit': 'items' } });
  const cr = r.headers.get('content-range');
  return { status: r.status, count: cr?.includes('/') ? Number(cr.split('/')[1]) : null };
}
async function authListUsers() {
  const users = [];
  for (let page = 1; page < 50; page++) {
    const r = await fetch(`${AUTH}/admin/users?page=${page}&per_page=1000`, { headers: H });
    if (r.status >= 300) return { status: r.status, users };
    const j = await r.json().catch(() => null);
    const batch = j?.users || [];
    users.push(...batch);
    if (batch.length < 1000) return { status: r.status, users };
  }
  return { status: 200, users };
}
const stableUserKey = (u) => JSON.stringify([u.id, u.email, u.created_at, u.user_metadata || null, u.app_metadata?.provider || null]);
const hashRows = (rows) => {
  const map = new Map();
  for (const row of rows) {
    const id = row.id || row.user_id;
    map.set(id, createHash('sha256').update(JSON.stringify(row, Object.keys(row).sort())).digest('hex'));
  }
  return map;
};
function diffHashes(before, after, excludeIds = new Set()) {
  let changed = 0, missing = 0;
  for (const [id, hash] of before) {
    if (excludeIds.has(id)) continue;
    if (!after.has(id)) missing++;
    else if (after.get(id) !== hash) changed++;
  }
  return { changed, missing };
}

let userId = null;
try {
  step('guards', { qa_ref: TARGET_REF, production_ref_present: false, service_role: claims(serviceKey).role });

  // -------- baseline (read-only) ----------------------------------------
  const baseProfiles = await get('/profiles?select=*');
  if (baseProfiles.status >= 300) throw new Error(`profiles baseline HTTP ${baseProfiles.status}`);
  const baseProfileHash = hashRows(baseProfiles.data || []);
  const baseProfileCount = (baseProfiles.data || []).length;
  const baseAuth = await authListUsers();
  if (baseAuth.status >= 300) throw new Error(`auth baseline HTTP ${baseAuth.status}`);
  const baseUserIds = new Set(baseAuth.users.map((u) => u.id));
  const baseUserHash = new Map(baseAuth.users.map((u) => [u.id, createHash('sha256').update(stableUserKey(u)).digest('hex')]));
  step('baseline', { profiles: baseProfileCount, auth_users: baseAuth.users.length });

  // -------- create the single synthetic actor ---------------------------
  const tCreate0 = Date.now();
  const createdRes = await fetch(`${AUTH}/admin/users`, {
    method: 'POST', headers: HJ,
    body: JSON.stringify({ email: mixedEmail, password, email_confirm: true }),
  });
  const createdBody = await createdRes.json().catch(() => null);
  const tCreate1 = Date.now();
  userId = createdBody?.id || null;
  step('AUTH_USER_CREATED', {
    status: createdRes.status,
    user_id: userId,
    email_returned: createdBody?.email || null,
    created_at: createdBody?.created_at || null,
    create_response_ms: tCreate1 - tCreate0,
    error: createdRes.status >= 300 ? createdBody : null,
  });
  if (!set('AUTH_USER_CREATED', createdRes.status < 300 && Boolean(userId), { status: createdRes.status })) {
    evidence.fatal = 'AUTH_USER_CREATE_FAILED';
    throw new Error(`auth user create failed: ${createdRes.status}`);
  }

  // -------- IMMEDIATE profile read (no bootstrap, no wait) --------------
  const tProf0 = Date.now();
  const prof = await get(`/profiles?select=*&id=eq.${encodeURIComponent(userId)}`);
  const tProf1 = Date.now();
  const rows = Array.isArray(prof.data) ? prof.data : [];
  const row = rows[0] || null;
  step('IMMEDIATE_PROFILE_READ', {
    http: prof.status,
    rows: rows.length,
    query_ms: tProf1 - tProf0,
    ms_since_create_response: tProf1 - tCreate1,
    row: row ? {
      id: row.id, username: row.username, email: row.email,
      display_name: row.display_name, profile_role: row.profile_role,
      is_guest: row.is_guest, community_policy_accepted_at: row.community_policy_accepted_at,
      community_policy_version: row.community_policy_version,
      created_at: row.created_at, updated_at: row.updated_at ?? null,
    } : null,
  });

  set('PROFILE_ROWS_FOR_USER_1', rows.length === 1, { rows: rows.length });
  set('PROFILE_ID_MATCHES_AUTH_ID', row?.id === userId, { profile_id: row?.id || null, auth_id: userId });

  // Contract defaults (no metadata supplied):
  const expectedUsernameTail = userId.replace(/-/g, '').slice(0, 8);
  const expectedEmail = mixedEmail.toLowerCase();
  const defaults = {
    email_lowercased: row?.email === expectedEmail,
    is_guest_false: row?.is_guest === false,
    username_fallback: row?.username === `Usuario_${expectedUsernameTail}`,
    display_name_null: row?.display_name === null,
    profile_role_null: row?.profile_role === null,
    community_policy_accepted_at_null: row?.community_policy_accepted_at === null,
    community_policy_version_null: row?.community_policy_version === null,
  };
  step('PROFILE_DEFAULTS_CHECK', {
    expected: { email: expectedEmail, username: `Usuario_${expectedUsernameTail}`, is_guest: false },
    observed: row ? {
      email: row.email, username: row.username, is_guest: row.is_guest,
      display_name: row.display_name, profile_role: row.profile_role,
      community_policy_accepted_at: row.community_policy_accepted_at,
      community_policy_version: row.community_policy_version,
    } : null,
    checks: defaults,
    row_columns: row ? Object.keys(row).sort() : [],
  });
  for (const [k, v] of Object.entries(defaults)) set(`DEFAULT_${k.toUpperCase()}`, v);

  // Side effects of the canonical function (informational).
  const priv = await get(`/profile_private_settings?select=*&user_id=eq.${encodeURIComponent(userId)}`);
  const prefs = await get(`/user_preferences?select=*&user_id=eq.${encodeURIComponent(userId)}`);
  step('TRIGGER_SIDE_ROWS', {
    profile_private_settings_http: priv.status,
    profile_private_settings_rows: Array.isArray(priv.data) ? priv.data.length : null,
    user_preferences_http: prefs.status,
    user_preferences_rows: Array.isArray(prefs.data) ? prefs.data.length : null,
  });

  // -------- idempotence --------------------------------------------------
  const dup = await getCount(`/profiles?select=id&id=eq.${encodeURIComponent(userId)}`);
  set('PROFILE_DUPLICATES_0', dup.count === 1, { count: dup.count });

  // A second read after 1s: profiles must not "appear later"; it is already there.
  await sleep(1000);
  const profLater = await get(`/profiles?select=id&id=eq.${encodeURIComponent(userId)}`);
  const laterRows = Array.isArray(profLater.data) ? profLater.data.length : null;
  set('PROFILE_STABLE_SAME_ROW_AFTER_1S', laterRows === 1, { rows: laterRows });

  // -------- isolation (unrelated rows) -----------------------------------
  const afterProfiles = await get('/profiles?select=*');
  const afterProfileHash = hashRows(afterProfiles.data || []);
  const profDiff = diffHashes(baseProfileHash, afterProfileHash, new Set([userId]));
  const afterAuth = await authListUsers();
  const afterUserHash = new Map(afterAuth.users.map((u) => [u.id, createHash('sha256').update(stableUserKey(u)).digest('hex')]));
  const authDiff = diffHashes(baseUserHash, afterUserHash, new Set([userId]));
  step('ISOLATION', {
    profiles: { baseline: baseProfileCount, after_create: (afterProfiles.data || []).length, unrelated_changed: profDiff.changed, unrelated_missing: profDiff.missing },
    auth_users: { baseline: baseAuth.users.length, after_create: afterAuth.users.length, unrelated_changed: authDiff.changed, unrelated_missing: authDiff.missing },
  });
  set('UNRELATED_PROFILES_CHANGED_0', profDiff.changed === 0 && profDiff.missing === 0, profDiff);
  set('UNRELATED_AUTH_USERS_CHANGED_0', authDiff.changed === 0 && authDiff.missing === 0, authDiff);

  evidence.verdict_eligible = Object.values(evidence.assertions).every((a) => a.pass);
} catch (error) {
  evidence.fatal = evidence.fatal || String(error?.message || error);
  step('fatal', { message: String(error?.message || error) });
} finally {
  try {
    if (userId) {
      const beforeDel = await get(`/profiles?select=id&id=eq.${encodeURIComponent(userId)}`);
      const profileExisted = Array.isArray(beforeDel.data) && beforeDel.data.length > 0;
      const delUser = await fetch(`${AUTH}/admin/users/${userId}`, { method: 'DELETE', headers: H });
      evidence.cleanup.auth_user_delete = { user_id: userId, status: delUser.status };

      // Post-delete residual checks (exact id only).
      const profLeft = await get(`/profiles?select=id&id=eq.${encodeURIComponent(userId)}`);
      let profileLeft = Array.isArray(profLeft.data) ? profLeft.data.length : null;
      evidence.cleanup.profile_after_user_delete = profileLeft;
      if (profileLeft !== 0) {
        const delProf = await fetch(`${REST}/profiles?id=eq.${encodeURIComponent(userId)}`, { method: 'DELETE', headers: { ...H, Prefer: 'return=representation' } });
        evidence.cleanup.profile_explicit_delete = { status: delProf.status };
        const again = await get(`/profiles?select=id&id=eq.${encodeURIComponent(userId)}`);
        profileLeft = Array.isArray(again.data) ? again.data.length : null;
      }
      const privLeft = await get(`/profile_private_settings?select=user_id&user_id=eq.${encodeURIComponent(userId)}`);
      const prefsLeft = await get(`/user_preferences?select=user_id&user_id=eq.${encodeURIComponent(userId)}`);
      let privN = Array.isArray(privLeft.data) ? privLeft.data.length : null;
      let prefsN = Array.isArray(prefsLeft.data) ? prefsLeft.data.length : null;
      if (privN !== 0) {
        await fetch(`${REST}/profile_private_settings?user_id=eq.${encodeURIComponent(userId)}`, { method: 'DELETE', headers: H });
        privN = (await get(`/profile_private_settings?select=user_id&user_id=eq.${encodeURIComponent(userId)}`)).data?.length ?? null;
      }
      if (prefsN !== 0) {
        await fetch(`${REST}/user_preferences?user_id=eq.${encodeURIComponent(userId)}`, { method: 'DELETE', headers: H });
        prefsN = (await get(`/user_preferences?select=user_id&user_id=eq.${encodeURIComponent(userId)}`)).data?.length ?? null;
      }
      evidence.cleanup.private_settings_remaining = privN;
      evidence.cleanup.user_preferences_remaining = prefsN;
      evidence.cleanup.profile_existed_before_delete = profileExisted;

      const authLeft = await fetch(`${AUTH}/admin/users/${userId}`, { headers: H });
      evidence.cleanup.auth_user_get_after = authLeft.status;

      // Global counts back to baseline.
      const finalProfiles = await get('/profiles?select=*');
      const finalProfileHash = hashRows(finalProfiles.data || []);
      const finalAuth = await authListUsers();
      const finalUserHash = new Map(finalAuth.users.map((u) => [u.id, createHash('sha256').update(stableUserKey(u)).digest('hex')]));
      evidence.cleanup.profiles_total_after = (finalProfiles.data || []).length;
      evidence.cleanup.auth_users_total_after = finalAuth.users.length;
      const postProfDiff = diffHashes(baseProfileHash, finalProfileHash, new Set([userId]));
      evidence.cleanup.unrelated_profiles_changed_after_cleanup = postProfDiff.changed;
      evidence.cleanup.unrelated_profiles_missing_after_cleanup = postProfDiff.missing;
      evidence.cleanup.unrelated_auth_changed_after_cleanup = diffHashes(baseUserHash, finalUserHash, new Set([userId])).changed;
      evidence.cleanup.profile_residual = profileLeft ?? (evidence.cleanup.profile_after_user_delete ?? null);
      evidence.cleanup.auth_residual = authLeft.status === 404 ? 0 : 1;
    }
  } catch (cleanupError) {
    evidence.cleanup.error = String(cleanupError?.message || cleanupError);
  }
  evidence.finished_at = new Date().toISOString();
  if (!userId) {
    evidence.cleanup.auth_residual = 0;
    evidence.cleanup.profile_residual = 0;
  }
  evidence.assertions.CLEANUP_AUTH_RESIDUAL_0 = { pass: evidence.cleanup.auth_residual === 0, value: evidence.cleanup.auth_residual ?? null };
  evidence.assertions.CLEANUP_PROFILE_RESIDUAL_0 = { pass: evidence.cleanup.profile_residual === 0, value: evidence.cleanup.profile_residual ?? null };
  writeFileSync(OUT, JSON.stringify(evidence, null, 2));
  console.log(JSON.stringify({
    gate: GATE,
    fatal: evidence.fatal,
    assertions: evidence.assertions,
    cleanup: evidence.cleanup,
    out: OUT,
  }, null, 2));
  process.exit(evidence.fatal ? 1 : 0);
}
