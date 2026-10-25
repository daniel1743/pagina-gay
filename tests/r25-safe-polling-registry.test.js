import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSafePollingRegistrySnapshot,
  getSafePresenceList,
  getSafePresenceStateForUser,
  resetSafePollingRegistryForTests,
  subscribeSafePolling,
} from '../src/services/r25SafeReadService.js';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('shared registry keeps one timer per key and reuses the snapshot', async () => {
  resetSafePollingRegistryForTests();
  let loads = 0;
  let firstValue = null;
  let lateValue = null;
  const load = async () => { loads += 1; return `v${loads}`; };

  const stopFirst = subscribeSafePolling('room:principal', load, (value) => { firstValue = value; }, { intervalMs: 1000 });
  await flush();
  await flush();

  assert.equal(getSafePollingRegistrySnapshot().length, 1);
  assert.equal(loads, 1);
  assert.equal(firstValue, 'v1');

  const stopLate = subscribeSafePolling('room:principal', load, (value) => { lateValue = value; }, { intervalMs: 1000 });
  await flush();
  await flush();

  assert.equal(loads, 1, 'a late subscriber must not start a second request');
  assert.equal(lateValue, 'v1');
  assert.equal(getSafePollingRegistrySnapshot()[0].listeners, 2);

  stopLate();
  assert.equal(getSafePollingRegistrySnapshot()[0].listeners, 1);
  assert.equal(getSafePollingRegistrySnapshot()[0].hasTimer, true);

  stopFirst();
  assert.equal(getSafePollingRegistrySnapshot().length, 0, 'the last unsubscribe clears the timer');
  resetSafePollingRegistryForTests();
});

test('a slow load never overlaps the next tick', async () => {
  resetSafePollingRegistryForTests();
  let loads = 0;
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  // The adapter enforces a 1 s floor; the test waits past one full interval.
  const stop = subscribeSafePolling('overlap', async () => {
    loads += 1;
    if (loads === 1) await gate;
    return loads;
  }, () => {}, { intervalMs: 1 });

  await wait(1200);
  assert.equal(loads, 1, 'ticks are skipped while a load is in flight');

  release();
  await wait(1200);
  assert.ok(loads > 1, 'ticks resume once the load settles');
  stop();
  resetSafePollingRegistryForTests();
});

test('unsubscribe is idempotent and stops subsequent loads', async () => {
  resetSafePollingRegistryForTests();
  let loads = 0;
  const stop = subscribeSafePolling('idempotent', async () => { loads += 1; return loads; }, () => {}, { intervalMs: 5 });
  await wait(20);
  stop();
  stop();
  const before = loads;
  await wait(30);
  assert.equal(loads, before);
  assert.equal(getSafePollingRegistrySnapshot().length, 0);
  resetSafePollingRegistryForTests();
});

test('errors reach the error listener without killing the poller', async () => {
  resetSafePollingRegistryForTests();
  let errors = 0;
  let ok = null;
  let attempt = 0;
  const stop = subscribeSafePolling('errors', async () => {
    attempt += 1;
    if (attempt === 1) throw new Error('SAFE_RPC_FAILED');
    return 'recovered';
  }, (value) => { ok = value; }, { intervalMs: 1, onError: () => { errors += 1; } });

  await wait(1200);
  assert.equal(errors, 1);
  assert.equal(ok, 'recovered');
  stop();
  resetSafePollingRegistryForTests();
});

test('safe presence list keeps the strongest state per user', async () => {
  const client = {
    rpc: async () => ({
      data: [
        { user_id: 'a', presence_state: 'NO_STATUS' },
        { user_id: 'a', presence_state: 'ACTIVE_NOW' },
        { user_id: 'b', presence_state: 'ACTIVE_RECENTLY' },
        { user_id: 'c', last_seen_at: '2026-01-01T00:00:00Z' },
      ],
      error: null,
    }),
  };
  const rows = await getSafePresenceList(client, 'viewer');
  const byUser = new Map(rows.map((row) => [row.userId, row.state]));
  assert.equal(byUser.get('a'), 'ACTIVE_NOW');
  assert.equal(byUser.get('b'), 'ACTIVE_RECENTLY');
  assert.equal(byUser.get('c'), 'NO_STATUS');
  assert.deepEqual(Object.keys(rows[0]).sort(), ['state', 'userId'], 'no raw presence columns may be exposed');
  assert.equal(await getSafePresenceStateForUser(client, 'viewer', 'viewer'), 'NO_STATUS');
  assert.equal(await getSafePresenceStateForUser(client, 'viewer', 'b'), 'ACTIVE_RECENTLY');
});
