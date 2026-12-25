#!/usr/bin/env node
/**
 * CHACTIVO V2 · CIAN / AGENTE 1
 * V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1
 *
 * Pure Production post-import verification checks. No I/O, no network.
 * Mirrors the reconciled QA verifier (25 checks) and adds Production-specific
 * checks that do NOT depend on a boolean historicity column:
 *   - authoritative author IDs instead of "all author_id NULL";
 *   - zero-state is NOT assumed;
 *   - pre-existing principal/other-room messages and profile IDs must be
 *     unchanged.
 */

import crypto from 'node:crypto';

export const VERIFIER_CHECKS_VERSION = 'PRINCIPAL500_PRODUCTION_VERIFIER_CHECKS_R1';

export function fingerprintByRoom(rows) {
  const byRoom = new Map();
  for (const row of rows) {
    if (!row || typeof row.room_id !== 'string') continue;
    if (!byRoom.has(row.room_id)) byRoom.set(row.room_id, []);
    byRoom.get(row.room_id).push(
      `${row.id}|${row.created_at}|${row.author_id ?? ''}|${row.reply_to_id ?? ''}`,
    );
  }
  const out = {};
  for (const [room, values] of byRoom) {
    values.sort();
    out[room] = crypto.createHash('md5').update(values.join(',')).digest('hex');
  }
  return out;
}

function check(ord, name, observed, expected, ok) {
  return {
    ord,
    check_name: name,
    observed,
    expected,
    status: ok ? 'PASS' : 'FAIL',
  };
}

function sumCounts(counts) {
  if (!counts || typeof counts !== 'object') return null;
  let total = 0;
  for (const value of Object.values(counts)) {
    if (typeof value === 'number' && Number.isFinite(value)) total += value;
  }
  return total;
}

export function computeVerification({
  rows,
  ledger,
  opinion,
  profiles,
  profilesFingerprint,
  allRows,
  pre,
  plan,
  batchId,
  allowedAuthorIds = [],
  contract,
}) {
  if (!Array.isArray(rows)) throw new Error('rows must be an array');
  if (!Array.isArray(ledger)) throw new Error('ledger must be an array');
  if (!Array.isArray(allRows)) throw new Error('allRows must be an array');
  if (!Array.isArray(plan?.operations)) throw new Error('plan.operations must be an array');
  if (!contract) throw new Error('contract is required');

  const batchRows = rows.length;
  const principalRows = rows.filter((row) => row && row.room_id === contract.room).length;
  const distinctLegacyIds = new Set(rows.map((row) => row && row.legacy_message_id)).size;
  const nullLegacyIds = rows.filter((row) => !row || typeof row.legacy_message_id !== 'string').length;
  const wrongLegacySource = rows.filter(
    (row) => !row || row.legacy_source !== contract.legacySource,
  ).length;
  const nullImportedAt = rows.filter((row) => !row || !row.imported_at).length;
  const nullCreatedAt = rows.filter((row) => !row || !row.created_at).length;
  const nullHistoricalAuthor = rows.filter((row) => !row || !row.historical_author).length;
  const historicalNotUnowned = rows.filter(
    (row) => row && row.historical_author && row.historical_author.identity_status !== 'LEGACY_UNOWNED',
  ).length;

  const allowed = new Set(allowedAuthorIds);
  const nonNullAuthors = rows.filter(
    (row) => row && row.author_id !== null && row.author_id !== undefined,
  );
  const unauthorizedAuthors = nonNullAuthors.filter((row) => !allowed.has(row.author_id)).length;

  const nonNullClientIds = rows.filter(
    (row) => row && row.client_id !== null && row.client_id !== undefined,
  ).length;
  const nonNullEditedAt = rows.filter(
    (row) => row && row.edited_at !== null && row.edited_at !== undefined,
  ).length;

  const withReplyTarget = rows.filter(
    (row) => row && row.reply_to_id !== null && row.reply_to_id !== undefined,
  ).length;
  const selfReplies = rows.filter(
    (row) => row && row.reply_to_id && row.reply_to_id === row.id,
  ).length;
  const remoteIds = new Set(rows.map((row) => row && row.id));
  const repliesOutsideBatch = rows.filter(
    (row) => row && row.reply_to_id && !remoteIds.has(row.reply_to_id),
  ).length;

  const planById = new Map(plan.operations.map((op) => [op.legacy_id, op]));
  const timestampsChanged = rows.filter((row) => {
    if (!row) return true;
    const op = planById.get(row.legacy_message_id);
    return !op || Number.isNaN(Date.parse(row.created_at)) || Date.parse(row.created_at) !== Date.parse(op.created_at);
  }).length;

  const excludingBatch = allRows.filter((row) => !row || row.import_batch !== batchId);
  const postExcludingCount = excludingBatch.length;
  const preExcludingCount =
    typeof pre?.messages_excluding_batch === 'number'
      ? pre.messages_excluding_batch
      : sumCounts(pre?.excluding_batch_room_counts);
  const preRoomCounts = pre?.excluding_batch_room_counts || {};
  const postRoomCounts = {};
  for (const row of excludingBatch) {
    if (!row || typeof row.room_id !== 'string') continue;
    postRoomCounts[row.room_id] = (postRoomCounts[row.room_id] || 0) + 1;
  }
  const postFingerprints = fingerprintByRoom(excludingBatch);
  const allRooms = new Set([...Object.keys(preRoomCounts), ...Object.keys(postRoomCounts)]);
  let otherRoomsChanged = 0;
  let principalPreexistingChanged = 0;
  for (const room of allRooms) {
    const countChanged = (preRoomCounts[room] || 0) !== (postRoomCounts[room] || 0);
    const fingerprintChanged =
      pre?.excluding_batch_fingerprints?.[room] !== postFingerprints[room];
    if (room === contract.room) {
      if (countChanged || fingerprintChanged) principalPreexistingChanged = 1;
    } else if (countChanged || fingerprintChanged) {
      otherRoomsChanged += 1;
    }
  }

  const preProfiles = typeof pre?.profiles === 'number' ? pre.profiles : null;
  const profilesChanged = preProfiles === null || profiles !== preProfiles;
  const profilesFingerprintKnown =
    typeof pre?.profiles_fingerprint === 'string' && typeof profilesFingerprint === 'string';
  const profileIdsChanged = profilesFingerprintKnown
    ? profilesFingerprint !== pre.profiles_fingerprint
    : true;

  const opinionPosts = Number(opinion?.posts || 0);
  const opinionComments = Number(opinion?.comments || 0);
  const opinionBatchRows = opinionPosts + opinionComments;
  const opinionPostsTotal = Number(opinion?.postsTotal ?? NaN);
  const opinionCommentsTotal = Number(opinion?.commentsTotal ?? NaN);
  const preOpinPosts = Number(pre?.opin?.postsTotal ?? NaN);
  const preOpinComments = Number(pre?.opin?.commentsTotal ?? NaN);
  const opinionTotalsKnown = [opinionPostsTotal, opinionCommentsTotal, preOpinPosts, preOpinComments].every(
    (value) => Number.isFinite(value),
  );
  const opinionTotalChanged = opinionTotalsKnown
    ? opinionPostsTotal !== preOpinPosts || opinionCommentsTotal !== preOpinComments
    : true;

  const ledgerRows = ledger.length;
  const ledgerDistinctIds = new Set(ledger.map((row) => row && row.legacy_id)).size;
  const ledgerValidHashes = ledger.filter(
    (row) => row && /^[0-9a-f]{64}$/.test(String(row.payload_hash || '')),
  ).length;
  const ledgerBatchMismatch = ledger.filter(
    (row) => !row || row.import_batch !== batchId,
  ).length;

  const checks = [
    check(1, 'BATCH_ROWS', batchRows, contract.rows, batchRows === contract.rows),
    check(2, 'PRINCIPAL_ROWS', principalRows, contract.rows, principalRows === contract.rows),
    check(
      3,
      'ROOM_ALL_PRINCIPAL',
      principalRows,
      batchRows,
      batchRows > 0 && principalRows === batchRows,
    ),
    check(
      4,
      'LEGACY_IDS_UNIQUE',
      distinctLegacyIds,
      contract.rows,
      distinctLegacyIds === contract.rows && nullLegacyIds === 0,
    ),
    check(5, 'DUPLICATES', batchRows - distinctLegacyIds, 0, batchRows - distinctLegacyIds === 0),
    check(6, 'LEGACY_SOURCE_MATCH', wrongLegacySource, 0, wrongLegacySource === 0),
    check(7, 'IMPORTED_AT_NON_NULL', nullImportedAt, 0, nullImportedAt === 0),
    check(8, 'CREATED_AT_NON_NULL', nullCreatedAt, 0, nullCreatedAt === 0),
    check(9, 'TIMESTAMPS_PRESERVED', timestampsChanged, 0, timestampsChanged === 0),
    check(10, 'HISTORICAL_AUTHOR_PRESENT', nullHistoricalAuthor, 0, nullHistoricalAuthor === 0),
    check(
      11,
      'HISTORICAL_AUTHOR_LEGACY_UNOWNED',
      historicalNotUnowned,
      0,
      historicalNotUnowned === 0,
    ),
    check(
      12,
      'AUTHOR_IDS_AUTHORIZED',
      unauthorizedAuthors,
      0,
      unauthorizedAuthors === 0,
    ),
    check(13, 'FABRICATED_UUIDS', unauthorizedAuthors, 0, unauthorizedAuthors === 0),
    check(14, 'CLIENT_ID_NON_NULL', nonNullClientIds, 0, nonNullClientIds === 0),
    check(15, 'EDITED_AT_NON_NULL', nonNullEditedAt, 0, nonNullEditedAt === 0),
    check(
      16,
      'REPLIES_RESOLVED',
      withReplyTarget,
      contract.replies,
      withReplyTarget === contract.replies,
    ),
    check(17, 'SELF_REPLIES', selfReplies, 0, selfReplies === 0),
    check(18, 'REPLIES_OUTSIDE_BATCH', repliesOutsideBatch, 0, repliesOutsideBatch === 0),
    check(
      19,
      'UNRELATED_MESSAGES_CHANGED',
      postExcludingCount,
      preExcludingCount === null ? 'MISSING_PRE' : preExcludingCount,
      preExcludingCount !== null && postExcludingCount === preExcludingCount,
    ),
    check(20, 'OTHER_ROOMS_CHANGED', otherRoomsChanged, 0, otherRoomsChanged === 0),
    check(
      21,
      'PREEXISTING_PRINCIPAL_CHANGED',
      principalPreexistingChanged,
      0,
      principalPreexistingChanged === 0,
    ),
    check(
      22,
      'PROFILES_CHANGED',
      profiles,
      preProfiles === null ? 'MISSING_PRE' : preProfiles,
      preProfiles !== null && profiles === preProfiles,
    ),
    check(
      23,
      'PROFILE_IDS_CHANGED',
      profilesFingerprintKnown ? (profileIdsChanged ? 1 : 0) : 'MISSING_FINGERPRINT',
      0,
      profilesFingerprintKnown && profileIdsChanged === false,
    ),
    check(24, 'OPIN_ROWS_IMPORTED', opinionBatchRows, 0, opinionBatchRows === 0),
    check(
      25,
      'OPIN_TOTAL_CHANGED',
      opinionTotalsKnown ? opinionPostsTotal + opinionCommentsTotal : 'MISSING_PRE',
      opinionTotalsKnown ? preOpinPosts + preOpinComments : 'MISSING_PRE',
      opinionTotalsKnown &&
        opinionPostsTotal === preOpinPosts &&
        opinionCommentsTotal === preOpinComments,
    ),
    check(26, 'LEDGER_ROWS', ledgerRows, contract.rows, ledgerRows === contract.rows),
    check(
      27,
      'LEDGER_IDS_UNIQUE',
      ledgerDistinctIds,
      ledgerRows,
      ledgerDistinctIds === ledgerRows,
    ),
    check(
      28,
      'LEDGER_HASHES_VALID',
      ledgerValidHashes,
      ledgerRows,
      ledgerValidHashes === ledgerRows,
    ),
    check(29, 'LEDGER_BATCH_MATCH', ledgerBatchMismatch, 0, ledgerBatchMismatch === 0),
    check(
      30,
      'PRE_SNAPSHOT_ZERO_STATE_ASSUMED',
      pre && pre.zero_state_assumed === true
        ? true
        : pre && pre.zero_state_assumed === false
          ? false
          : 'MISSING',
      false,
      pre?.zero_state_assumed === false,
    ),
    check(
      31,
      'PRE_SNAPSHOT_BATCH_MATCH',
      typeof pre?.batch_id === 'string' ? pre.batch_id : 'MISSING',
      batchId,
      pre?.batch_id === batchId,
    ),
  ];

  const failed = checks.filter((item) => item.status === 'FAIL');
  const verdict = failed.length === 0 ? 'PASS' : 'FAIL';
  checks.push({
    ord: 999,
    check_name: 'FINAL_VERDICT',
    observed: failed.length,
    expected: 0,
    status: verdict,
  });

  return {
    version: VERIFIER_CHECKS_VERSION,
    checks,
    failed_checks: failed.map((item) => item.check_name),
    summary: {
      checks_total: checks.length - 1,
      checks_passed: checks.length - 1 - failed.length,
      checks_failed: failed.length,
    },
    verdict,
  };
}
