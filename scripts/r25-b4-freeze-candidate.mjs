/**
 * R2_5 Stage B4 — candidate freeze.
 *
 * Refuses to freeze unless every local QA artifact reports a pass. The
 * aggregate hash is sha256 over the sorted `path\0sha256\n` manifest so the
 * exact candidate can be re-derived without git.
 *
 * Output: R2_5_STAGE_B_CALLER_MIGRATION_CANDIDATE_V1.json
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const CANDIDATE_FILES = [
  'src/services/r25SafeReadService.js',
  'src/services/topParticipantsService.js',
  'src/services/supabasePresenceService.js',
  'src/services/userService.js',
  'src/services/supabaseProfileService.js',
  'src/services/chatStatesService.js',
  'src/services/supabaseBaulService.js',
  'src/services/supabaseOpinService.js',
  'src/services/esenciasService.js',
  'src/services/badgeService.js',
  'src/services/analyticsService.js',
  'src/services/eventosService.js',
  'src/services/supabaseChatService.js',
  'src/services/supabasePrivateChatService.js',
  'src/components/baul/BaulPromoCard.jsx',
  'src/components/chat/PrivateChatWindowV2.jsx',
  'R2_5_STAGE_B4_SAFE_TOP_PARTICIPANTS_LOCAL.sql',
  'tests/r25-stage-b4-contract.test.js',
  'tests/r25-stage-b4-local-e2e.test.js',
  'tests/r25-stage-b4-caller-migration-contract.test.js',
  'tests/r25-safe-polling-registry.test.js',
  'tests/supabase-migration-contract.test.js',
  'scripts/r25-b4-parity-harness.mjs',
  'scripts/r25-b4-raw-dependency-scan.mjs',
  'scripts/r25-b4-negative-controls.mjs',
];

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(process.cwd(), file), 'utf8'));
const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

const missing = CANDIDATE_FILES.filter((file) => !fs.existsSync(path.join(process.cwd(), file)));
if (missing.length) {
  console.error('CANDIDATE_FILE_MISSING', missing);
  process.exit(1);
}

const files = CANDIDATE_FILES.map((file) => ({
  path: file,
  sha256: sha256(fs.readFileSync(path.join(process.cwd(), file))),
}));

const manifest = files.map((entry) => `${entry.path}\0${entry.sha256}\n`).join('');
const aggregate = sha256(Buffer.from(manifest, 'utf8'));

const parity = readJson('R2_5_STAGE_B4_RANKING_PARITY.json');
const scan = readJson('R2_5_STAGE_B4_RAW_DEPENDENCY_SCAN_AFTER.json');
const negative = readJson('R2_5_STAGE_B4_NEGATIVE_CONTROLS.json');
const e2e = readJson('R2_5_STAGE_B4_LOCAL_E2E_RESULTS.json');
const tests = readJson('R2_5_STAGE_B4_TEST_RESULTS.json');
const build = readJson('R2_5_STAGE_B4_BUILD_RESULT.json');

const gates = {
  rankingParity: parity.summary?.verdict === 'PARITY_PASS',
  rawDependencyScan: scan.verdict === 'RAW_DEPENDENCY_SCAN_PASS' && scan.summary?.crossUserReferences === 0 && scan.summary?.rawRealtimeSubscriptions === 0,
  negativeControls: negative.summary?.verdict === 'NEGATIVE_CONTROLS_PASS',
  localE2E: e2e.result === 'PASS' && e2e.failed === 0,
  tests: tests.result === 'PASS' && tests.totals?.failed === 0,
  build: build.result === 'PASS' && build.exitCode === 0,
};

const allPassed = Object.values(gates).every(Boolean);

const candidate = {
  stage: 'R2_5_STAGE_B',
  stageName: 'STAGE_B_CALLER_MIGRATION',
  candidate: 'R2_5_STAGE_B_CALLER_MIGRATION_CANDIDATE_V1',
  status: allPassed ? 'FROZEN_LOCAL' : 'BLOCKED_NOT_FROZEN',
  frozenAt: new Date().toISOString(),
  mode: 'LOCAL_ONLY',
  gates,
  evidence: {
    rankingParity: { file: 'R2_5_STAGE_B4_RANKING_PARITY.json', verdict: parity.summary?.verdict, cases: parity.summary?.total, passed: parity.summary?.passed },
    rawDependencyScan: { file: 'R2_5_STAGE_B4_RAW_DEPENDENCY_SCAN_AFTER.json', verdict: scan.verdict, ...scan.summary },
    negativeControls: { file: 'R2_5_STAGE_B4_NEGATIVE_CONTROLS.json', verdict: negative.summary?.verdict, total: negative.summary?.total, passed: negative.summary?.passed },
    localE2E: { file: 'R2_5_STAGE_B4_LOCAL_E2E_RESULTS.json', result: e2e.result, tests: e2e.tests },
    tests: { file: 'R2_5_STAGE_B4_TEST_RESULTS.json', result: tests.result, total: tests.totals?.tests, failed: tests.totals?.failed },
    build: { file: 'R2_5_STAGE_B4_BUILD_RESULT.json', result: build.result, exitCode: build.exitCode },
  },
  hashMethod: 'sha256 over sorted "path\\0sha256\\n" manifest of candidate_files',
  aggregate_sha256: aggregate,
  candidate_files: files,
  backendDelta: {
    newRpcs: ['r25_safe_profile_list', 'r25_safe_top_participants'],
    existingRpcs: ['r25_safe_profile_read', 'r25_safe_presence_read'],
    unexpectedRpcs: [],
    productionApplied: false,
  },
  authorizations: {
    productionMutated: false,
    deployed: false,
    stageCExecuted: false,
    rawReadRetirementExecuted: false,
    stageARolledBack: false,
    committed: false,
    pushed: false,
    r3Implemented: false,
    r7Implemented: false,
  },
  emittedStates: allPassed ? [
    'R2_5_STAGE_B_REMAINING_CALLERS_MIGRATED_LOCAL',
    'R2_5_STAGE_B_RAW_CALLER_DEPENDENCY_RESOLVED',
    'R2_5_STAGE_B_LOCAL_QA_PASS',
    'READY_FOR_R2_5_STAGE_B2A_BACKEND_EXECUTABLE_PREPARATION',
  ] : [],
  notEmitted: [
    'R2_5_STAGE_B_DEPLOYED',
    'R2_5_STAGE_B_RUNTIME_PASS',
    'READY_FOR_R2_5_STAGE_C_PREPARATION',
    'R2_5_APPLIED',
    'R2_5_COMPLETE',
    'R2_COMPLETE',
    'PRIVATE_CHAT_READY',
    'PRODUCTION_READY',
  ],
};

fs.writeFileSync(path.join(process.cwd(), 'R2_5_STAGE_B_CALLER_MIGRATION_CANDIDATE_V1.json'), `${JSON.stringify(candidate, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: candidate.status, gates, aggregate_sha256: aggregate }, null, 2));
if (!allPassed) process.exitCode = 1;
