import type { Failure } from '@/contracts/models';
import type { Operation, Ports, Stream, StreamCallbacks } from '@/contracts/ports';

/**
 * Explicit resource → stream mapping. An operation only subscribes to the stream
 * of its own resource family; photo.* operations NEVER open the reveal stream
 * (only reveal-consent operations do). Stream availability is independent from
 * operation availability.
 */
const STREAM_BY_OPERATION: Partial<Record<Operation, Stream['kind']>> = {
  'opin.list': 'opin',
  'opin.get': 'opin',
  'opin.listComments': 'opin',
  'opin.listFavorites': 'opin',
  'requests.list': 'requests',
  'notifications.list': 'notifications',
  'photo.listRevealRequests': 'reveal',
};

export function streamForOperation(op: Operation, input: unknown): Stream | null {
  const values = input as Record<string, unknown> | undefined;
  if (op === 'privateChat.getMessages' && typeof values?.conversationId === 'string') {
    return { kind: 'conversation', conversationId: values.conversationId };
  }
  if (op === 'rooms.listMessages' && typeof values?.roomId === 'string') {
    return { kind: 'room', roomId: values.roomId };
  }
  const kind = STREAM_BY_OPERATION[op];
  return kind ? { kind } as Stream : null;
}

/** One adapter listener per scope and stream, with reference-counted consumers. */
export function createStreamRegistry(adapter: Ports) {
  const entries = new Map<string, { listeners: Set<StreamCallbacks>; close: () => void; error: Failure | null; status: Parameters<StreamCallbacks['onStatus']>[0] }>();
  return {
    listen(stream: Stream, scopeRevision: string, callbacks: StreamCallbacks) {
      const key = `${scopeRevision}:${JSON.stringify(stream)}`;
      let entry = entries.get(key);
      if (!entry) {
        entry = { listeners: new Set(), close: () => {}, error: null, status: 'connecting' };
        entries.set(key, entry);
        const current = entry;
        const result = adapter.subscribe(stream, {
          onEvent: (event) => { if (event.scopeRevision === scopeRevision) current.listeners.forEach((l) => l.onEvent(event)); },
          onStatus: (status) => { current.status = status; current.listeners.forEach((l) => l.onStatus(status)); },
          onError: (error) => { current.error = error; current.listeners.forEach((l) => l.onError(error)); },
        }, { scopeRevision });
        if (result.ok) current.close = () => result.data.unsubscribe();
        else { current.error = result; current.status = 'closed'; }
      }
      entry.listeners.add(callbacks);
      callbacks.onStatus(entry.status);
      if (entry.error) callbacks.onError(entry.error);
      return () => {
        entry?.listeners.delete(callbacks);
        if (entry?.listeners.size === 0) { entry.close(); if (entries.get(key) === entry) entries.delete(key); }
      };
    },
    clear() { entries.forEach((entry) => { entry.close(); entry.listeners.clear(); entry.close = () => {}; }); entries.clear(); },
  };
}