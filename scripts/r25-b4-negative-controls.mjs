/**
 * R2_5 Stage B4 — negative controls (adversarial, local only).
 *
 * Each control attacks one promise of the migration and fails loudly if the
 * unsafe behaviour is observed:
 *   - a compromised RPC response must not leak raw presence columns;
 *   - an RPC failure must not fall back to the raw tables;
 *   - a hidden/blocked profile must render the neutral placeholder and must not
 *     trigger a presence lookup;
 *   - an unauthenticated viewer must get no cross-user data at all;
 *   - unknown presence states must degrade to NO_STATUS;
 *   - no browser module may subscribe to raw `profiles`/`room_presence`.
 *
 * SQL-level controls (anonymous execute denied, viewer_id must equal auth.uid,
 * blocked users excluded) are executed by `scripts/r25-b4-parity-harness.mjs`;
 * this script only asserts those recorded cases passed, so no database is
 * started here.
 *
 * Output: R2_5_STAGE_B4_NEGATIVE_CONTROLS.json
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  getSafePresenceList,
  getSafeProfileMap,
  getSafeTopParticipants,
  resolveHistoricalAuthor,
  HISTORICAL_AUTHOR_UNAVAILABLE_TEXT,
} from '../src/services/r25SafeReadService.js';

const PARITY_FILE = path.join(process.cwd(), 'R2_5_STAGE_B4_RANKING_PARITY.json');
const OUT = path.join(process.cwd(), 'R2_5_STAGE_B4_NEGATIVE_CONTROLS.json');

const VIEWER = '11111111-1111-1111-1111-111111111111';
const SECRET_ROW = {
  user_id: 'peer-1',
  id: 'peer-1',
  username: 'Ana',
  avatar_url: 'a.png',
  city: 'Santiago',
  messages_count: 5,
  activity_score: 5,
  presence_state: 'ACTIVE_NOW',
  last_seen_at: 'SECRET_LAST_SEEN',
  is_online: true,
  in_private_with: 'SECRET_PRIVATE',
  room_presence: 'SECRET_ROOM',
};

const controls = [];
const record = (name, passed, evidence) => controls.push({ control: name, status: passed ? 'PASS' : 'FAIL', evidence });

// NC1 — a malicious/over-broad RPC response is stripped to the safe contract.
{
  const client = {
    rpc: async (name) => ({ data: name === 'r25_safe_presence_read' ? [SECRET_ROW] : [SECRET_ROW], error: null }),
  };
  const top = await getSafeTopParticipants(client, VIEWER, 'principal', 6);
  const presence = await getSafePresenceList(client, VIEWER);
  const serialized = JSON.stringify({ top, presence });
  const leaked = ['SECRET_LAST_SEEN', 'SECRET_PRIVATE', 'SECRET_ROOM', 'last_seen_at', 'is_online', 'in_private_with', 'room_presence']
    .filter((needle) => serialized.includes(needle));
  record('nc1-raw-columns-stripped-from-safe-response', leaked.length === 0 && top[0]?.presenceState === 'ACTIVE_NOW', {
    leaked,
    topRow: top[0],
    presenceRow: presence[0],
  });
}

// NC2 — an RPC failure never opens a raw-table fallback.
{
  let rawAccess = 0;
  const client = {
    rpc: async () => ({ data: null, error: new Error('SAFE_RPC_DOWN') }),
    from: () => { rawAccess += 1; throw new Error('RAW_TABLE_ACCESS'); },
  };
  const author = await resolveHistoricalAuthor(client, VIEWER, 'peer-1');
  record('nc2-rpc-failure-fails-closed-without-raw-fallback', rawAccess === 0
    && author.name === HISTORICAL_AUTHOR_UNAVAILABLE_TEXT
    && author.avatar === null
    && author.available === false, { rawAccess, author });
}

// NC3 — hidden/blocked author: placeholder, no presence hydration.
{
  const calls = [];
  const client = {
    rpc: async (name, args) => {
      calls.push({ name, args });
      return { data: [], error: null };
    },
  };
  const author = await resolveHistoricalAuthor(client, VIEWER, 'blocked-1');
  const profiles = await getSafeProfileMap(client, VIEWER, ['blocked-1', 'blocked-2']);
  const presenceCalls = calls.filter((call) => call.name === 'r25_safe_presence_read');
  record('nc3-hidden-author-placeholder-without-presence', author.name === HISTORICAL_AUTHOR_UNAVAILABLE_TEXT
    && author.id === 'blocked-1'
    && profiles.get('blocked-1') === null
    && profiles.get('blocked-2') === null
    && presenceCalls.length === 0, { author, presenceCalls: presenceCalls.length });
}

// NC4 — unauthenticated viewer: zero cross-user calls, zero rows.
{
  let calls = 0;
  const client = {
    auth: { getUser: async () => ({ data: { user: null }, error: null }) },
    rpc: async () => { calls += 1; return { data: [SECRET_ROW], error: null }; },
    from: () => { throw new Error('RAW_TABLE_ACCESS'); },
  };
  const top = await getSafeTopParticipants(client, null, 'principal', 6);
  const presence = await getSafePresenceList(client, null);
  record('nc4-unauthenticated-viewer-gets-nothing', top.length === 0 && presence.length === 0 && calls === 0, { top: top.length, presence: presence.length, calls });
}

// NC5 — unknown / self presence never becomes a visible status.
{
  const client = {
    rpc: async () => ({ data: [{ user_id: 'peer-2', presence_state: 'TOTALLY_MADE_UP' }], error: null }),
  };
  const rows = await getSafePresenceList(client, VIEWER);
  record('nc5-unknown-presence-degrades-to-no-status', rows[0]?.state === 'NO_STATUS', { state: rows[0]?.state });
}

// NC6 — no raw realtime subscription survives anywhere in src.
{
  const violations = [];
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    if (!/\.(js|jsx)$/.test(entry.name)) return;
    fs.readFileSync(full, 'utf8').split(/\r?\n/).forEach((line, index) => {
      if (/table:\s*['"](profiles|room_presence)['"]/.test(line)) {
        violations.push({ file: path.relative(process.cwd(), full), line: index + 1 });
      }
    });
  });
  walk(path.join(process.cwd(), 'src'));
  record('nc6-no-raw-realtime-subscription', violations.length === 0, { violations });
}

// NC7 — the recorded SQL-level controls must have passed in the parity run.
{
  const parity = JSON.parse(fs.readFileSync(PARITY_FILE, 'utf8'));
  const byName = new Map(parity.cases.map((item) => [item.case, item]));
  const required = ['viewer-id-must-match-auth-uid', 'unauthenticated-returns-nothing', 'function-privileges-and-result-contract', 'viewer-blocks-active-participant', 'active-participant-blocks-viewer'];
  const missing = required.filter((name) => byName.get(name)?.status !== 'PASS');
  record('nc7-sql-level-controls-from-parity-harness', missing.length === 0 && parity.privileges?.anon === false, {
    missing,
    anonExecute: parity.privileges?.anon,
    verdict: parity.summary?.verdict,
  });
}

const result = {
  stage: 'R2_5_STAGE_B4',
  mode: 'LOCAL_NEGATIVE_CONTROLS',
  generatedAt: new Date().toISOString(),
  controls,
  summary: {
    total: controls.length,
    passed: controls.filter((item) => item.status === 'PASS').length,
    failed: controls.filter((item) => item.status === 'FAIL').length,
    verdict: controls.every((item) => item.status === 'PASS') ? 'NEGATIVE_CONTROLS_PASS' : 'NEGATIVE_CONTROLS_FAIL',
  },
  productionTouched: false,
};

fs.writeFileSync(OUT, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(result.summary, null, 2));
if (result.summary.verdict !== 'NEGATIVE_CONTROLS_PASS') process.exitCode = 1;
