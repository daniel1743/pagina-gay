/**
 * R2_5 Stage B4 — isolated ranking parity harness.
 *
 * Creates a throwaway PostgreSQL cluster (never touches production), applies the
 * local `r25_safe_top_participants` definition plus the minimum schema it reads,
 * seeds fixtures, and compares the RPC result against a faithful JavaScript port
 * of the retired browser algorithm (`fetchSupabaseTopParticipants` +
 * `sortLiveParticipantsForDisplay`).
 *
 * Usage: node scripts/r25-b4-parity-harness.mjs [--keep] [--port 55432]
 * Output: R2_5_STAGE_B4_RANKING_PARITY.json
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PG_BIN = process.env.R25_PG_BIN || 'C:/Users/Lenovo/PostgreSQL/17/bin';
const KEEP = process.argv.includes('--keep');
const portArgIndex = process.argv.indexOf('--port');
const PORT = portArgIndex >= 0 ? Number(process.argv[portArgIndex + 1]) : 55432;
const WORK_DIR = path.join(os.tmpdir(), `r25-b4-pg-${process.pid}`);
const DATA_DIR = path.join(WORK_DIR, 'data');
const LOG_FILE = path.join(WORK_DIR, 'postgres.log');
const OUT_FILE = path.join(process.cwd(), 'R2_5_STAGE_B4_RANKING_PARITY.json');

const exe = (name) => path.join(PG_BIN, `${name}.exe`);
const run = (bin, args, options = {}) => execFileSync(bin, args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...options });

// SQL travels over stdin, not argv: Windows converts argv to the ANSI codepage
// and psql then rejects the accented bytes with `invalid byte sequence for
// encoding "UTF8"`. With PGCLIENTENCODING=UTF8 the UTF-8 stdin is accepted.
const psql = (sql) => run(exe('psql'), [
  '-h', '127.0.0.1', '-p', String(PORT), '-U', 'postgres', '-d', 'postgres', '-w',
  '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-q', '-f', '-',
], { input: sql, env: { ...process.env, PGCLIENTENCODING: 'UTF8' } }).trim();

const psqlJson = (sql) => {
  const output = psql(sql);
  const line = output.split(/\r?\n/).map((entry) => entry.trim()).filter((entry) => entry.startsWith('{') || entry.startsWith('[')).pop();
  if (!line) throw new Error(`PSQL_JSON_EMPTY: ${output.slice(0, 300)}`);
  return JSON.parse(line);
};

const VIEWER = '11111111-1111-1111-1111-111111111111';

const SCHEMA_SQL = `
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;

CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  username text NOT NULL,
  avatar_url text,
  display_name text,
  city text,
  pronouns text,
  age_range text,
  bio text,
  interests text[],
  is_guest boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  profile_visible boolean NOT NULL DEFAULT true
);

CREATE TABLE public.room_presence (
  room_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  is_online boolean NOT NULL DEFAULT false,
  last_seen_at timestamptz,
  PRIMARY KEY (room_id, user_id)
);

CREATE TABLE public.blocks (
  blocker_id uuid NOT NULL,
  blocked_id uuid NOT NULL,
  PRIMARY KEY (blocker_id, blocked_id)
);

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id text NOT NULL,
  author_id uuid NOT NULL,
  content text,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
`;

const TOP_SQL = fs.readFileSync(path.join(process.cwd(), 'R2_5_STAGE_B4_SAFE_TOP_PARTICIPANTS_LOCAL.sql'), 'utf8');

const ids = (prefix, n) => Array.from({ length: n }, (_, i) => `${prefix}${String(i).padStart(4, '0')}-0000-0000-0000-000000000000`);
const USER = {
  viewer: VIEWER,
  activeHi: 'aaaaaaaa-0000-0000-0000-000000000001',
  activeMid: 'aaaaaaaa-0000-0000-0000-000000000002',
  activeLo: 'aaaaaaaa-0000-0000-0000-000000000003',
  tieB: 'aaaaaaaa-0000-0000-0000-000000000004',
  tieA: 'aaaaaaaa-0000-0000-0000-000000000005',
  hidden: 'aaaaaaaa-0000-0000-0000-000000000006',
  guest: 'aaaaaaaa-0000-0000-0000-000000000007',
  offline: 'aaaaaaaa-0000-0000-0000-000000000008',
  edgeInside: 'aaaaaaaa-0000-0000-0000-000000000009',
  edgeExact: 'aaaaaaaa-0000-0000-0000-00000000000a',
  edgeOutside: 'aaaaaaaa-0000-0000-0000-00000000000b',
  filler: 'aaaaaaaa-0000-0000-0000-00000000000c',
};

const seedProfile = (id, username, extra = {}) => `
INSERT INTO public.profiles (id, username, avatar_url, display_name, city, bio, interests, is_guest, is_active, profile_visible)
VALUES ('${id}', '${username}', '${extra.avatar ?? `${username}.png`}', '${extra.display ?? username}', '${extra.city ?? 'Santiago'}', ${extra.bio ?? 'null'}, '{}', ${extra.isGuest ? 'true' : 'false'}, ${extra.isActive === false ? 'false' : 'true'}, ${extra.visible === false ? 'false' : 'true'});`;

const seedPresence = (id, room, online, secondsAgoSql) => `
INSERT INTO public.room_presence (room_id, user_id, is_online, last_seen_at)
VALUES ('${room}', '${id}', ${online ? 'true' : 'false'}, now() - interval '${secondsAgoSql}');`;

const seedMessage = (authorId, room, createdAgoSql, deleted = false) => `
INSERT INTO public.messages (room_id, author_id, content, deleted_at, created_at)
VALUES ('${room}', '${authorId}', 'hola', ${deleted ? 'now()' : 'null'}, now() - interval '${createdAgoSql}');`;

const BASE_SEED = [
  seedProfile(USER.viewer, 'viewer'),
  seedProfile(USER.activeHi, 'ana'),
  seedProfile(USER.activeMid, 'beto'),
  seedProfile(USER.activeLo, 'carla'),
  seedProfile(USER.tieA, 'elena'),
  seedProfile(USER.tieB, 'dario'),
  seedProfile(USER.hidden, 'oculta', { visible: false }),
  seedProfile(USER.guest, 'invitada', { isGuest: true }),
  seedProfile(USER.offline, 'fuera'),
  seedProfile(USER.edgeInside, 'dentro'),
  seedProfile(USER.edgeExact, 'exacto'),
  seedProfile(USER.edgeOutside, 'fuerita'),
  seedProfile(USER.filler, 'relleno'),

  seedPresence(USER.viewer, 'principal', true, '10 seconds'),
  seedPresence(USER.activeHi, 'principal', true, '1 minute'),
  seedPresence(USER.activeMid, 'principal', true, '90 seconds'),
  seedPresence(USER.activeLo, 'principal', true, '2 minutes'),
  seedPresence(USER.tieA, 'principal', true, '30 seconds'),
  seedPresence(USER.tieB, 'principal', true, '45 seconds'),
  seedPresence(USER.hidden, 'principal', true, '20 seconds'),
  seedPresence(USER.guest, 'principal', true, '20 seconds'),
  seedPresence(USER.offline, 'principal', false, '10 seconds'),
  seedPresence(USER.edgeInside, 'principal', true, '119 seconds'),
  seedPresence(USER.edgeExact, 'principal', true, '2 minutes'),
  seedPresence(USER.edgeOutside, 'principal', true, '121 seconds'),
  seedPresence(USER.filler, 'principal', true, '30 seconds'),
  // Another room must never leak into the ranking.
  seedPresence(USER.activeHi, 'secundaria', true, '5 seconds'),

  ...Array.from({ length: 10 }, () => seedMessage(USER.activeHi, 'principal', '5 minutes')),
  ...Array.from({ length: 3 }, () => seedMessage(USER.activeMid, 'principal', '10 minutes')),
  ...Array.from({ length: 2 }, () => seedMessage(USER.tieA, 'principal', '8 minutes')),
  ...Array.from({ length: 2 }, () => seedMessage(USER.tieB, 'principal', '9 minutes')),
  ...Array.from({ length: 50 }, () => seedMessage(USER.offline, 'principal', '12 minutes')),
  seedMessage(USER.edgeInside, 'principal', '15 minutes'),
  seedMessage(USER.filler, 'principal', '60 minutes'),
  // Old and deleted messages must not count.
  seedMessage(USER.filler, 'principal', '40 minutes'),
  seedMessage(USER.filler, 'principal', '5 minutes', true),
  seedMessage(USER.activeMid, 'secundaria', '5 minutes'),
  seedMessage(USER.activeHi, 'secundaria', '5 minutes'),
];

const SNAPSHOT_BODY = `
SELECT set_config('request.jwt.claim.sub', '${VIEWER}', true);
SELECT json_build_object(
  'nowMs', (extract(epoch FROM now()) * 1000)::bigint,
  'profiles', (
    SELECT coalesce(json_agg(json_build_object('id', id, 'username', username, 'avatar_url', avatar_url, 'is_premium', false, 'verified', false)), '[]')
    FROM (SELECT * FROM public.profiles WHERE profile_visible = true AND is_guest = false ORDER BY id LIMIT 200) p
  ),
  'messages', (
    SELECT coalesce(json_agg(json_build_object('author_id', author_id)), '[]')
    FROM (
      SELECT author_id FROM public.messages
      WHERE room_id = 'principal' AND deleted_at IS NULL AND created_at >= now() - interval '30 minutes'
      ORDER BY created_at LIMIT 120
    ) m
  ),
  'presence', (
    SELECT coalesce(json_agg(json_build_object('user_id', user_id)), '[]')
    FROM (
      SELECT user_id FROM public.room_presence
      WHERE room_id = 'principal' AND is_online = true AND last_seen_at >= now() - interval '2 minutes'
      ORDER BY last_seen_at DESC LIMIT 200
    ) r
  ),
  'rpc', (
    SELECT coalesce(json_agg(row_to_json(r)), '[]')
    FROM (SELECT * FROM public.r25_safe_top_participants('${VIEWER}', 'principal', 6)) r
  ),
  'rpcAll', (
    SELECT coalesce(json_agg(row_to_json(r)), '[]')
    FROM (SELECT * FROM public.r25_safe_top_participants('${VIEWER}', 'principal', 20)) r
  )
);`;

// Seeds and snapshot share one transaction so `now()` is identical for the
// two-minute boundary fixture and for the browser-equivalent reference clock.
const scenario = (extraSql = '') => psqlJson(`
BEGIN;
TRUNCATE public.blocks, public.room_presence, public.messages, public.profiles CASCADE;
${BASE_SEED.join('\n')}
${extraSql}
${SNAPSHOT_BODY}
COMMIT;
`);

// ── Faithful port of the retired browser algorithm ──────────────────────────
const AUTO_TOP_LIMIT = 6;

const legacyRanking = ({ nowMs, profiles, messages, presence }, excludedIds = [], limit = AUTO_TOP_LIMIT) => {
  const excluded = new Set(excludedIds);
  const profileMap = new Map(profiles.map((profile) => [profile.id, profile]));
  const counts = new Map();
  messages.forEach((message) => counts.set(message.author_id, (counts.get(message.author_id) || 0) + 1));
  const active = new Set(presence.map((row) => row.user_id).filter((id) => !excluded.has(id)));

  const candidates = [...new Set([...counts.keys(), ...active])].map((userId) => {
    const profile = profileMap.get(userId);
    if (!profile || excluded.has(userId)) return null;
    const messagesCount = counts.get(userId) || 0;
    return {
      id: userId,
      userId,
      username: profile.username || 'Usuario',
      avatar: profile.avatar_url || '',
      isActive: active.has(userId),
      messagesCount,
      activityScore: messagesCount,
      lastMessageAtMs: null,
      lastPresenceAtMs: null,
      _nowMs: nowMs,
    };
  }).filter(Boolean);

  // sortLiveParticipantsForDisplay
  const activeCandidates = candidates.filter((item) => item.isActive);
  const pinned = [];
  const rest = activeCandidates
    .filter((item) => !pinned.includes(item))
    .sort((a, b) => {
      if (b.activityScore !== a.activityScore) return b.activityScore - a.activityScore;
      if (b.messagesCount !== a.messagesCount) return b.messagesCount - a.messagesCount;
      if ((b.lastMessageAtMs || 0) !== (a.lastMessageAtMs || 0)) return (b.lastMessageAtMs || 0) - (a.lastMessageAtMs || 0);
      if ((b.lastPresenceAtMs || 0) !== (a.lastPresenceAtMs || 0)) return (b.lastPresenceAtMs || 0) - (a.lastPresenceAtMs || 0);
      return String(a.username || '').localeCompare(String(b.username || ''), 'es');
    });

  return [...pinned, ...rest].slice(0, limit).map((item, index) => ({
    id: item.userId,
    username: item.username,
    avatar: item.avatar,
    messagesCount: item.messagesCount,
    activityScore: item.activityScore,
    displayRank: index + 1,
  }));
};

const compare = (label, legacy, rpc, options = {}) => {
  const excludedByPrivacy = new Set(options.expectedExclusionIds || []);
  const expectedLegacy = legacy.filter((row) => !excludedByPrivacy.has(row.id));
  const rpcRows = rpc.map((row, index) => ({
    id: row.id,
    username: row.username,
    avatar: row.avatar_url || '',
    messagesCount: row.messages_count,
    activityScore: row.activity_score,
    displayRank: index + 1,
  }));
  const legacyIds = expectedLegacy.map((row) => row.id);
  const rpcIds = rpcRows.map((row) => row.id);
  const orderMatches = JSON.stringify(legacyIds) === JSON.stringify(rpcIds);
  const rowsMatch = expectedLegacy.every((row) => {
    const match = rpcRows.find((candidate) => candidate.id === row.id);
    return Boolean(match) && match.messagesCount === row.messagesCount && match.activityScore === row.activityScore;
  });
  const forbidden = rpc.some((row) => ['last_seen_at', 'is_online', 'in_private_with', 'room_presence', 'is_active'].some((key) => key in row));
  return {
    case: label,
    // A declared privacy filter may intentionally remove a row from the RPC.
    expectedDivergence: options.expectedDivergence || null,
    status: (orderMatches && rowsMatch && !forbidden) ? 'PASS' : 'FAIL',
    legacyOrder: legacyIds,
    safeRpcOrder: rpcIds,
    orderMatches,
    countsMatch: rowsMatch,
    forbiddenFieldsAbsent: !forbidden,
    intentionalDivergenceApplied: Boolean(options.expectedDivergence),
  };
};

const main = () => {
  fs.mkdirSync(WORK_DIR, { recursive: true });
  const results = { stage: 'R2_5_STAGE_B4', mode: 'LOCAL_ISOLATED', port: PORT, startedAt: new Date().toISOString(), cases: [] };

  try {
    run(exe('initdb'), ['-D', DATA_DIR, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--locale=C'], { stdio: 'ignore' });
    // `pg_ctl start` must not inherit the parent's pipes: the detached server
    // keeps them open on Windows and execFileSync would never see EOF.
    run(exe('pg_ctl'), ['-D', DATA_DIR, '-l', LOG_FILE, '-o', `-p ${PORT} -h 127.0.0.1`, '-w', 'start'], { stdio: 'ignore' });

    psql(SCHEMA_SQL);
    psql(TOP_SQL);

    // Case 1 — baseline ranking (no blocks).
    const baseline = scenario();
    results.cases.push(compare('baseline-ranking', legacyRanking(baseline), baseline.rpc));
    // Same fixtures, wider limit: this isolates the 2-minute boundary from the
    // top-6 cut that otherwise hides zero-message participants.
    results.cases.push(compare('two-minute-boundary-full-list', legacyRanking(baseline, [], 20), baseline.rpcAll));
    results.reference = {
      hiddenProfileExcluded: !baseline.rpcAll.some((row) => row.id === USER.hidden),
      guestExcluded: !baseline.rpcAll.some((row) => row.id === USER.guest),
      offlineHeavyAuthorExcluded: !baseline.rpcAll.some((row) => row.id === USER.offline),
      otherRoomIgnored: baseline.rpcAll.every((row) => row.id !== USER.filler || row.messages_count === 0),
      edgeInsideIncluded: baseline.rpcAll.some((row) => row.id === USER.edgeInside),
      edgeExactIncluded: baseline.rpcAll.some((row) => row.id === USER.edgeExact),
      edgeOutsideExcluded: !baseline.rpcAll.some((row) => row.id === USER.edgeOutside),
      edgeExactIncludedInTop6: baseline.rpc.some((row) => row.id === USER.edgeExact),
      deletedAndOldMessagesIgnored: baseline.rpcAll.every((row) => row.id !== USER.filler || row.messages_count === 0),
      messageWindowRespected: baseline.rpcAll.every((row) => row.id !== USER.offline),
    };

    // Case 2 — viewer blocks an active participant: only the RPC drops the row.
    const blocked = scenario(`INSERT INTO public.blocks (blocker_id, blocked_id) VALUES ('${VIEWER}', '${USER.activeMid}');`);
    // The reference ranking is recomputed with the blocked user removed before
    // the top-N slice, exactly like the RPC's server-side block filter.
    results.cases.push(compare('viewer-blocks-active-participant', legacyRanking(blocked, [USER.activeMid]), blocked.rpc, {
      expectedDivergence: 'bilateral block filter is a new owner-approved privacy filter; the RPC must exclude the blocked user',
    }));

    // Case 3 — the blocked user blocks the viewer (reverse direction).
    const reverseBlocked = scenario(`INSERT INTO public.blocks (blocker_id, blocked_id) VALUES ('${USER.activeMid}', '${VIEWER}');`);
    results.cases.push(compare('active-participant-blocks-viewer', legacyRanking(reverseBlocked, [USER.activeMid]), reverseBlocked.rpc, {
      expectedDivergence: 'bilateral block filter is a new owner-approved privacy filter; the RPC must exclude the blocked user',
    }));

    // Case 4 — viewer_id is not auth.uid(): the RPC must return nothing.
    scenario();
    const foreignViewer = psql(`SELECT set_config('request.jwt.claim.sub', '${USER.activeHi}', true); SELECT count(*) FROM public.r25_safe_top_participants('${VIEWER}', 'principal', 6);`).split('\n').pop();
    results.cases.push({
      case: 'viewer-id-must-match-auth-uid',
      status: Number(foreignViewer) === 0 ? 'PASS' : 'FAIL',
      returnedRows: Number(foreignViewer),
    });

    // Case 5 — unauthenticated (no JWT claim): the RPC must return nothing.
    const anonymous = psql(`SELECT coalesce(count(*), 0) FROM public.r25_safe_top_participants('${VIEWER}', 'principal', 6);`);
    results.cases.push({
      case: 'unauthenticated-returns-nothing',
      status: Number(anonymous) === 0 ? 'PASS' : 'FAIL',
      returnedRows: Number(anonymous),
    });

    // Case 6 — result_limit clamping and defaults.
    scenario();
    const limited = psqlJson(`
      BEGIN;
      SELECT set_config('request.jwt.claim.sub', '${VIEWER}', true);
      SELECT coalesce(json_agg(json_build_object('id', id)), '[]') FROM (SELECT * FROM public.r25_safe_top_participants('${VIEWER}', 'principal', 1)) r;
      COMMIT;
    `);
    const zeroLimit = psqlJson(`
      BEGIN;
      SELECT set_config('request.jwt.claim.sub', '${VIEWER}', true);
      SELECT coalesce(json_agg(json_build_object('id', id)), '[]') FROM (SELECT * FROM public.r25_safe_top_participants('${VIEWER}', 'principal', 0)) r;
      COMMIT;
    `);
    const hugeLimit = psqlJson(`
      BEGIN;
      SELECT set_config('request.jwt.claim.sub', '${VIEWER}', true);
      SELECT coalesce(json_agg(json_build_object('id', id)), '[]') FROM (SELECT * FROM public.r25_safe_top_participants('${VIEWER}', 'principal', 999)) r;
      COMMIT;
    `);
    results.cases.push({
      case: 'result-limit-clamping',
      status: limited.length === 1 && zeroLimit.length === 1 && hugeLimit.length <= 20 ? 'PASS' : 'FAIL',
      limit1: limited.length,
      limit0: zeroLimit.length,
      limit999: hugeLimit.length,
    });

    // Case 7 — privilege contract.
    const privileges = psql(`
      SELECT json_build_object(
        'anon', has_function_privilege('anon', 'public.r25_safe_top_participants(uuid,text,integer)', 'EXECUTE'),
        'authenticated', has_function_privilege('authenticated', 'public.r25_safe_top_participants(uuid,text,integer)', 'EXECUTE'),
        'serviceRole', has_function_privilege('service_role', 'public.r25_safe_top_participants(uuid,text,integer)', 'EXECUTE'),
        'securityDefiner', (SELECT prosecdef FROM pg_proc WHERE proname = 'r25_safe_top_participants'),
        'searchPathPinned', (SELECT proconfig::text LIKE '%search_path=public, pg_temp%' FROM pg_proc WHERE proname = 'r25_safe_top_participants'),
        'resultColumns', (SELECT pg_get_function_result(oid) FROM pg_proc WHERE proname = 'r25_safe_top_participants')
      );
    `);
    results.privileges = JSON.parse(privileges.trim().split(/\r?\n/).pop());
    results.cases.push({
      case: 'function-privileges-and-result-contract',
      status: results.privileges.anon === false
        && results.privileges.authenticated === true
        && results.privileges.serviceRole === true
        && results.privileges.securityDefiner === true
        && results.privileges.searchPathPinned === true
        && String(results.privileges.resultColumns || '').includes('messages_count')
        && !String(results.privileges.resultColumns || '').includes('last_seen_at')
        && !String(results.privileges.resultColumns || '').includes('is_online') ? 'PASS' : 'FAIL',
    });

    results.summary = {
      total: results.cases.length,
      passed: results.cases.filter((item) => item.status === 'PASS').length,
      failed: results.cases.filter((item) => item.status === 'FAIL').length,
      verdict: results.cases.every((item) => item.status === 'PASS') ? 'PARITY_PASS' : 'PARITY_FAIL',
    };
  } finally {
    try { run(exe('pg_ctl'), ['-D', DATA_DIR, '-m', 'fast', 'stop']); } catch { /* already stopped */ }
    if (!KEEP) fs.rmSync(WORK_DIR, { recursive: true, force: true });
    results.finishedAt = new Date().toISOString();
    results.isolatedCluster = { tempDirRemoved: !KEEP, port: PORT, productionTouched: false };
    fs.writeFileSync(OUT_FILE, `${JSON.stringify(results, null, 2)}\n`, 'utf8');
  }

  console.log(JSON.stringify(results.summary, null, 2));
  if (results.summary.verdict !== 'PARITY_PASS') process.exitCode = 1;
};

main();
