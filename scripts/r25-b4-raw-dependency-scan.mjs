/**
 * R2_5 Stage B4 — raw dependency scan (AFTER).
 *
 * Static scan of the browser bundle sources for any remaining direct access to
 * the retired raw surface (`profiles`, `room_presence`) or to the raw presence
 * fields (`last_seen_at`, `is_online`, `in_private_with`, `available_for_chat`,
 * `connection_status`).
 *
 * The scan does not blanket-fail on self-only writes: the owner-approved
 * `profile_getOwn` path keeps reading the caller's own row, and presence writes
 * are the caller's own heartbeat. Every remaining hit must therefore be
 * classified as self-only, and any cross-user read is a violation.
 *
 * Output: R2_5_STAGE_B4_RAW_DEPENDENCY_SCAN_AFTER.json
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(process.cwd(), 'src');
const OUT = path.join(process.cwd(), 'R2_5_STAGE_B4_RAW_DEPENDENCY_SCAN_AFTER.json');

const listFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) return listFiles(full);
  return /\.(js|jsx)$/.test(entry.name) ? [full] : [];
});

const relative = (file) => path.relative(process.cwd(), file).replaceAll('\\', '/');

const RAW_TABLE = /\.from\(['"](profiles|room_presence)['"]\)/;
const REALTIME_TABLE = /table:\s*['"](profiles|room_presence)['"]/;
const RAW_FIELD = /\b(last_seen_at|in_private_with|available_for_chat|connection_status)\b/;
// `is_online` is also the name of a derived boolean in adapters; only a raw
// select/embed counts here.
const RAW_SELECT = /\.select\([^)]*\b(last_seen_at|is_online|in_private_with|available_for_chat|connection_status)\b/;
const RAW_EMBED = /\b(?:author|owner|profiles)\s*:\s*profiles\s*\(/;

// Approved self-only sites. Anything outside this map is a violation.
const SELF_ONLY = {
  'src/services/supabaseProfileService.js': 'profile_getOwn: auth-bound self row (assertSelfProfileAccess)',
  'src/services/supabasePresenceService.js': 'own heartbeat writes (actor.id)',
  'src/services/supabaseBaulService.js': 'own heartbeat write while creating an automatic card (actor.id)',
};

const SELF_SCOPE = /actor\.id|selfId|assertSelfProfileAccess/;

const files = listFiles(SRC).sort();
const findings = [];
const violations = [];

files.forEach((file) => {
  const rel = relative(file);
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, index) => {
    if (line.trim().startsWith('//') || line.trim().startsWith('*')) return;
    const rawTable = line.match(RAW_TABLE);
    const realtime = line.match(REALTIME_TABLE);
    const rawSelect = line.match(RAW_SELECT);
    const rawEmbed = line.match(RAW_EMBED);
    if (!rawTable && !realtime && !rawSelect && !rawEmbed) return;

    // The call may be the head of a multi-line statement, so inspect a window
    // on both sides of it (e.g. `upsert({` with `user_id: actor.id` below).
    const before = lines.slice(Math.max(0, index - 25), index + 1).join('\n');
    const after = lines.slice(index, index + 11).join('\n');
    const selfOnly = Boolean(SELF_ONLY[rel]) && (SELF_SCOPE.test(before) || SELF_SCOPE.test(after));
    const kind = realtime ? 'raw_realtime_subscription'
      : rawTable ? 'raw_table_access'
        : rawEmbed ? 'raw_profile_embed'
          : 'raw_presence_column_select';

    const finding = {
      file: rel,
      line: index + 1,
      kind,
      table: rawTable?.[1] || realtime?.[1] || null,
      selfOnly,
      approval: selfOnly ? SELF_ONLY[rel] : null,
      excerpt: line.trim().slice(0, 160),
    };
    findings.push(finding);
    if (!selfOnly) violations.push(finding);
  });
});

const crossUser = findings.filter((finding) => !finding.selfOnly);
const rawRealtime = findings.filter((finding) => finding.kind === 'raw_realtime_subscription');
const rawReads = findings.filter((finding) => finding.kind !== 'raw_table_access' || /\.select|\.maybeSingle|\.single/.test(finding.excerpt));

const result = {
  stage: 'R2_5_STAGE_B4',
  scan: 'RAW_DEPENDENCY_SCAN_AFTER',
  generatedAt: new Date().toISOString(),
  scope: 'src/**/*.{js,jsx}',
  filesScanned: files.length,
  patterns: [
    ".from('profiles'|'room_presence')",
    "table: 'profiles'|'room_presence'",
    '.select(... raw presence columns ...)',
    'author|owner|profiles: profiles(...)',
  ],
  summary: {
    totalRawReferences: findings.length,
    selfOnlyReferences: findings.length - crossUser.length,
    crossUserReferences: crossUser.length,
    rawRealtimeSubscriptions: rawRealtime.length,
    rawCrossUserReads: rawReads.filter((finding) => !finding.selfOnly).length,
  },
  allowlistedSelfOnly: Object.entries(SELF_ONLY),
  findings,
  violations,
  verdict: violations.length === 0 && rawRealtime.length === 0 ? 'RAW_DEPENDENCY_SCAN_PASS' : 'RAW_DEPENDENCY_SCAN_FAIL',
};

fs.writeFileSync(OUT, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(result.summary, null, 2));
console.log(result.verdict);
if (result.verdict !== 'RAW_DEPENDENCY_SCAN_PASS') process.exitCode = 1;
