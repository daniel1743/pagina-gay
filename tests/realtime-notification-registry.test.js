/**
 * CH-01 A5.1 — Realtime notification channel lifecycle contract.
 *
 * Exercises the SHARED registry boundary:
 *   src/services/supabasePrivateChatService.subscribeToNotifications
 *
 * Fake Supabase client reproduces the real realtime-js contract:
 *  - client.channel(topic) returns the EXISTING channel for the same topic
 *  - channel.on('postgres_changes', ...) throws when the channel is already
 *    joining/joined -> "cannot add `postgres_changes` callbacks for
 *                       realtime:<topic> after `subscribe()`."
 *
 * No network, no remote writes, no product UI required.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const UID_A = '11111111-1111-4111-8111-111111111111';
const UID_B = '22222222-2222-4222-8222-222222222222';
const UID_C = '33333333-3333-4333-8333-333333333333';

const NOTIFICATION_ROW = {
  id: 'notif-1',
  user_id: UID_A,
  actor_id: UID_C,
  // Contrato canónico del remoto legacy (A5.2): resource_type/resource_id/message/is_read
  resource_type: 'private_message',
  resource_id: 'msg-1',
  type: 'private_message',
  message: 'hola A5.1',
  created_at: '2026-10-16T21:00:00.000Z',
  is_read: false,
  source: 'supabase',
};

const createFakeQuery = (rows) => {
  const builder = {
    select: () => builder,
    eq: () => builder,
    order: () => builder,
    limit: () => builder,
    in: () => builder,
    then: (resolve, reject) => Promise.resolve({ data: rows, error: null }).then(resolve, reject),
  };
  return builder;
};

const createFakeSupabase = () => {
  const state = {
    channels: [],
    channelsByTopic: new Map(),
    removeChannelCalls: 0,
    events: [],
    notificationRows: [NOTIFICATION_ROW],
  };

  const client = {
    channel(topic) {
      const existing = state.channelsByTopic.get(topic);
      if (existing) {
        state.events.push(`channel:reuse:${topic}`);
        return existing;
      }
      const channel = {
        topic,
        state: 'closed',
        onCalls: 0,
        subscribeCalls: 0,
        handlers: [],
        on(type, filter, handler) {
          if (this.state === 'joining' || this.state === 'joined') {
            throw new Error(
              `cannot add \`${type}\` callbacks for realtime:${this.topic} after \`subscribe()\`.`
            );
          }
          this.onCalls += 1;
          state.events.push(`on:${this.topic}`);
          this.handlers.push({ type, filter, handler });
          return this;
        },
        subscribe(callback) {
          this.subscribeCalls += 1;
          this.state = 'joining';
          state.events.push(`subscribe:${this.topic}`);
          if (typeof callback === 'function') callback('SUBSCRIBED');
          return this;
        },
        emit(payload) {
          this.handlers.forEach((entry) => entry.handler(payload));
        },
      };
      state.channels.push(channel);
      state.channelsByTopic.set(topic, channel);
      state.events.push(`channel:create:${topic}`);
      return channel;
    },
    removeChannel(channel) {
      state.removeChannelCalls += 1;
      state.channelsByTopic.delete(channel.topic);
      channel.state = 'closed';
      state.events.push(`removeChannel:${channel.topic}`);
      return Promise.resolve('ok');
    },
    from(table) {
      if (table === 'notifications') return createFakeQuery(state.notificationRows);
      if (table === 'profiles') {
        return createFakeQuery([
          { id: UID_C, username: 'A5 Otro', avatar_url: '', is_premium: false, verified: false, role: 'user', profile_role: 'user' },
        ]);
      }
      if (table === 'private_messages') return createFakeQuery([{ id: 'msg-1', conversation_id: 'conv-1' }]);
      return createFakeQuery([]);
    },
  };

  const reset = () => {
    state.channels.length = 0;
    state.channelsByTopic.clear();
    state.removeChannelCalls = 0;
    state.events.length = 0;
    state.notificationRows = [NOTIFICATION_ROW];
  };

  return { client, state, reset };
};

const harness = createFakeSupabase();
globalThis.__ch01A51FakeSupabase = harness.client;

vi.mock('@/config/supabase', () => ({ supabase: globalThis.__ch01A51FakeSupabase }));

const service = await import('@/services/supabasePrivateChatService');
const { subscribeToNotifications } = service;
const registrySnapshot = () => service.getNotificationSubscriptionRegistrySnapshot();
const releaseUser = (userId) => service.releaseNotificationSubscriptions(userId);

const TOPIC_A = `notifications:${UID_A}`;
const TOPIC_B = `notifications:${UID_B}`;

const flush = async () => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
};

const activeSubscriptions = [];

const subscribe = (userId, callback) => {
  const unsubscribe = subscribeToNotifications(userId, callback);
  activeSubscriptions.push(unsubscribe);
  return unsubscribe;
};

const makeRecorder = () => {
  const record = { calls: 0, payloads: [] };
  record.listener = (payload) => {
    record.calls += 1;
    record.payloads.push(payload);
  };
  record.reset = () => {
    record.calls = 0;
    record.payloads.length = 0;
  };
  return record;
};

beforeEach(() => {
  harness.reset();
  activeSubscriptions.length = 0;
});

afterEach(() => {
  while (activeSubscriptions.length) {
    const unsubscribe = activeSubscriptions.pop();
    try {
      unsubscribe();
    } catch {
      /* cleanup best-effort */
    }
  }
  [UID_A, UID_B, UID_C].forEach((userId) => {
    try {
      releaseUser(userId);
    } catch {
      /* pre-fix: helper may not exist */
    }
  });
});

describe('CH-01 A5.1 — shared notification channel registry', () => {
  it('C1 · first listener creates exactly one channel, one handler and one subscribe', async () => {
    const recorder = makeRecorder();
    subscribe(UID_A, recorder.listener);
    await flush();

    const channel = harness.state.channelsByTopic.get(TOPIC_A);
    expect(harness.state.channels).toHaveLength(1);
    expect(channel.topic).toBe(TOPIC_A);
    expect(channel.onCalls).toBe(1);
    expect(channel.subscribeCalls).toBe(1);
    expect(harness.state.events).toEqual([
      `channel:create:${TOPIC_A}`,
      `on:${TOPIC_A}`,
      `subscribe:${TOPIC_A}`,
    ]);
    expect(recorder.calls).toBe(1); // initial snapshot
  });

  it('C2 · second listener same uid/topic reuses the channel without re-registering', async () => {
    const recorderA = makeRecorder();
    const recorderB = makeRecorder();

    subscribe(UID_A, recorderA.listener);

    // Real defect (A5): this used to call channel.on() again on a subscribed channel.
    const beforeSecond = {
      channels: harness.state.channels.length,
      onCalls: harness.state.channels[0]?.onCalls,
      subscribeCalls: harness.state.channels[0]?.subscribeCalls,
    };
    // eslint-disable-next-line no-console
    console.log('[A5.1][C2] before second consumer', beforeSecond);

    expect(() => subscribe(UID_A, recorderB.listener)).not.toThrow();

    const channel = harness.state.channelsByTopic.get(TOPIC_A);
    const afterSecond = {
      channels: harness.state.channels.length,
      channelIdentityStable: channel === harness.state.channels[0],
      onCalls: channel.onCalls,
      subscribeCalls: channel.subscribeCalls,
      listeners: registrySnapshot().find((entry) => entry.key === TOPIC_A)?.listeners,
    };
    // eslint-disable-next-line no-console
    console.log('[A5.1][C2] after second consumer', afterSecond);

    expect(afterSecond.channels).toBe(1);
    expect(afterSecond.channelIdentityStable).toBe(true);
    expect(afterSecond.onCalls).toBe(1);
    expect(afterSecond.subscribeCalls).toBe(1);
    expect(afterSecond.listeners).toBe(2);

    await flush();
    expect(recorderA.calls).toBe(1);
    expect(recorderB.calls).toBe(1);
  });

  it('C3 · one Realtime event is delivered exactly once to every active listener', async () => {
    const recorderA = makeRecorder();
    const recorderB = makeRecorder();
    subscribe(UID_A, recorderA.listener);
    subscribe(UID_A, recorderB.listener);
    await flush();

    recorderA.reset();
    recorderB.reset();

    harness.state.channelsByTopic.get(TOPIC_A).emit({ eventType: 'INSERT', new: NOTIFICATION_ROW });
    await flush();

    expect(recorderA.calls).toBe(1);
    expect(recorderB.calls).toBe(1);
    expect(recorderA.payloads[0]).toHaveLength(1);
    expect(recorderA.payloads[0][0]).toMatchObject({
      id: 'notif-1',
      type: 'direct_message',
      chatId: 'conv-1',
      fromUsername: 'A5 Otro',
    });
    expect(recorderB.payloads[0]).toHaveLength(1);
  });

  it('C4 · unsubscribing one listener keeps the shared channel alive for the other', async () => {
    const recorderA = makeRecorder();
    const recorderB = makeRecorder();
    const unsubscribeA = subscribe(UID_A, recorderA.listener);
    subscribe(UID_A, recorderB.listener);
    await flush();

    recorderA.reset();
    recorderB.reset();

    unsubscribeA();
    await flush();

    const channel = harness.state.channelsByTopic.get(TOPIC_A);
    expect(channel).toBeTruthy();
    expect(channel.state).not.toBe('closed');
    expect(harness.state.removeChannelCalls).toBe(0);
    expect(registrySnapshot().find((entry) => entry.key === TOPIC_A)?.listeners).toBe(1);

    recorderB.reset();
    channel.emit({ eventType: 'INSERT', new: NOTIFICATION_ROW });
    await flush();
    expect(recorderB.calls).toBe(1);
    expect(recorderA.calls).toBe(0);
  });

  it('C5 · the last unsubscribe removes the channel once and deletes the registry entry', async () => {
    const recorderA = makeRecorder();
    const recorderB = makeRecorder();
    const unsubscribeA = subscribe(UID_A, recorderA.listener);
    const unsubscribeB = subscribe(UID_A, recorderB.listener);
    await flush();

    unsubscribeA();
    unsubscribeB();
    await flush();

    expect(harness.state.removeChannelCalls).toBe(1);
    expect(harness.state.channelsByTopic.has(TOPIC_A)).toBe(false);
    expect(registrySnapshot().some((entry) => entry.key === TOPIC_A)).toBe(false);
  });

  it('C6 · a later listener gets a fresh channel with the handler registered before subscribe', async () => {
    const recorderA = makeRecorder();
    const unsubscribeA = subscribe(UID_A, recorderA.listener);
    await flush();
    unsubscribeA();
    await flush();

    const recorderB = makeRecorder();
    subscribe(UID_A, recorderB.listener);
    await flush();

    expect(harness.state.channels).toHaveLength(2);
    const freshChannel = harness.state.channelsByTopic.get(TOPIC_A);
    expect(freshChannel).not.toBe(harness.state.channels[0]);
    expect(freshChannel.onCalls).toBe(1);
    expect(freshChannel.subscribeCalls).toBe(1);
    const order = harness.state.events.filter(
      (event) => event === `on:${TOPIC_A}` || event === `subscribe:${TOPIC_A}`
    );
    expect(order).toEqual([
      `on:${TOPIC_A}`,
      `subscribe:${TOPIC_A}`,
      `on:${TOPIC_A}`,
      `subscribe:${TOPIC_A}`,
    ]);
  });

  it('C7 · different uids use separate channels and never cross-deliver', async () => {
    const recorderA = makeRecorder();
    const recorderB = makeRecorder();
    subscribe(UID_A, recorderA.listener);
    subscribe(UID_B, recorderB.listener);
    await flush();

    expect(harness.state.channels).toHaveLength(2);
    expect(harness.state.channelsByTopic.get(TOPIC_A)).toBeTruthy();
    expect(harness.state.channelsByTopic.get(TOPIC_B)).toBeTruthy();
    expect(
      registrySnapshot().filter((entry) => entry.key === TOPIC_A || entry.key === TOPIC_B)
    ).toHaveLength(2);

    recorderA.reset();
    recorderB.reset();
    harness.state.channelsByTopic.get(TOPIC_A).emit({ eventType: 'INSERT', new: NOTIFICATION_ROW });
    await flush();

    expect(recorderA.calls).toBe(1);
    expect(recorderB.calls).toBe(0);
  });

  it('C8 · rapid mount/unmount around the initial subscription leaves no orphan channel', async () => {
    const recorder = makeRecorder();
    const unsubscribe = subscribe(UID_A, recorder.listener);
    unsubscribe(); // before the initial load resolves
    await flush();

    expect(harness.state.removeChannelCalls).toBe(1);
    expect(harness.state.channelsByTopic.has(TOPIC_A)).toBe(false);
    expect(registrySnapshot().some((entry) => entry.key === TOPIC_A)).toBe(false);
    expect(recorder.calls).toBe(0); // released before any snapshot landed

    const recorderAgain = makeRecorder();
    subscribe(UID_A, recorderAgain.listener);
    await flush();
    expect(harness.state.channels).toHaveLength(2);
    expect(harness.state.channelsByTopic.get(TOPIC_A).state).not.toBe('closed');
    expect(recorderAgain.calls).toBe(1);
  });

  it('C9 · logout/user switch cleans the old registry entry and never leaks deliveries', async () => {
    const recorderA = makeRecorder();
    const recorderB = makeRecorder();
    subscribe(UID_A, recorderA.listener);
    await flush();
    const staleChannel = harness.state.channelsByTopic.get(TOPIC_A);
    recorderA.reset();

    expect(releaseUser(UID_A)).toBe(true);
    await flush();

    expect(harness.state.channelsByTopic.has(TOPIC_A)).toBe(false);
    expect(registrySnapshot().some((entry) => entry.key === TOPIC_A)).toBe(false);

    subscribe(UID_B, recorderB.listener);
    await flush();
    recorderA.reset();
    recorderB.reset();

    // A stale event on the removed channel must not reach anybody.
    staleChannel.emit({ eventType: 'INSERT', new: NOTIFICATION_ROW });
    await flush();
    expect(recorderA.calls).toBe(0);
    expect(recorderB.calls).toBe(0);

    harness.state.channelsByTopic.get(TOPIC_B).emit({ eventType: 'INSERT', new: NOTIFICATION_ROW });
    await flush();
    expect(recorderB.calls).toBe(1);
    expect(recorderA.calls).toBe(0);
  });

  it('C10 · one backend event never produces duplicate local delivery or a second handler', async () => {
    const recorderA = makeRecorder();
    const recorderB = makeRecorder();
    subscribe(UID_A, recorderA.listener);
    subscribe(UID_A, recorderB.listener);
    await flush();
    recorderA.reset();
    recorderB.reset();

    const channel = harness.state.channelsByTopic.get(TOPIC_A);
    channel.emit({ eventType: 'INSERT', new: NOTIFICATION_ROW });
    await flush();

    expect(channel.onCalls).toBe(1);
    expect(channel.subscribeCalls).toBe(1);
    expect(channel.handlers).toHaveLength(1);
    expect(recorderA.calls).toBe(1);
    expect(recorderB.calls).toBe(1);
  });
});


