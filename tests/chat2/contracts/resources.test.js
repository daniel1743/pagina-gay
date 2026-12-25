import test from 'node:test';
import assert from 'node:assert/strict';
import { createResourceController } from '../../../src/controllers/chat2/resources.js';
const deferred = () => { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; };

test('loading waits for actual data; repeated reads share pending promise', async () => {
  const task = deferred(); let calls = 0;
  const controller = createResourceController(() => { calls++; return task.promise; });
  assert.equal(controller.getSnapshot().status, 'idle');
  const first = controller.load(), second = controller.load(); assert.equal(first, second); assert.equal(calls, 1);
  assert.equal(controller.getSnapshot().status, 'loading');
  task.resolve({ ok: true, data: [] }); await first;
  assert.equal(controller.getSnapshot().status, 'empty');
});
test('errors are not empty results and there is no timer-driven recovery', async () => {
  let recover = false;
  const controller = createResourceController(async () => { if (!recover) throw new Error('secret'); return { ok: true, data: ['actual'] }; });
  const result = await controller.load(); assert.equal(result.ok, false);
  assert.equal(controller.getSnapshot().status, 'error'); assert.equal(controller.getSnapshot().data, null);
  recover = true; await Promise.resolve(); assert.equal(controller.getSnapshot().status, 'error');
  await controller.load(); assert.equal(controller.getSnapshot().status, 'populated');
});
test('scope change clears old data immediately on read and discards an old response', async () => {
  let scope = 'user-a'; const task = deferred();
  const controller = createResourceController(() => task.promise, { getScope: () => scope });
  const pending = controller.load(); scope = 'user-b';
  assert.deepEqual(controller.getSnapshot(), { status: 'idle', data: null, error: null });
  task.resolve({ ok: true, data: ['user-a-private'] });
  assert.equal((await pending).code, 'SESSION_CHANGED'); assert.equal(controller.getSnapshot().data, null);
});
test('clear/dispose prevent stale results from re-populating the resource', async () => {
  const task = deferred(), controller = createResourceController(() => task.promise);
  const pending = controller.load(); controller.clear(); controller.dispose(); task.resolve({ ok: true, data: ['stale'] });
  assert.equal((await pending).code, 'DISPOSED'); assert.equal((await controller.load()).code, 'DISPOSED');
  assert.equal(controller.getSnapshot().data, null);
});
test('invalid loader response and unsafe inherited codes are rejected', async () => {
  for (const value of [undefined, true, false, {}, { ok: true }, { ok: false, code: 'toString', message: 'secret' }]) {
    const controller = createResourceController(async () => value); const result = await controller.load();
    assert.equal(result.ok, false); assert.equal(typeof result.message, 'string'); assert.ok(!result.message.includes('secret'));
  }
});

test('empty predicate failure cannot leave a confirmed or permanently loading resource', async () => {
  const controller = createResourceController(async () => ({ ok: true, data: [] }), { isEmpty: () => { throw new Error('renderer secret'); } });
  assert.equal((await controller.load()).code, 'INVALID_RESPONSE');
  assert.equal(controller.getSnapshot().status, 'error');
});
