import type { Resource } from '@/contracts/models';
import type { Input, Operation, Output, Ports } from '@/contracts/ports';
import { failure } from '@/contracts/runtime';

/** One read/store per adapter operation, input and host scope. Never persists actor data. */
export function createResourceRegistry(adapter: Ports) {
  const stores = new Map<string, { dispose: () => void; entry: unknown }>();
  return {
    get<K extends Operation>(op: K, input: Input<K>, scopeRevision: string, key: string) {
      const id = `${scopeRevision}:${key}`;
      type Snapshot = Resource<Output<K>>;
      type Entry = { snapshot: () => Snapshot; serverSnapshot: () => Snapshot; subscribe: (listener: () => void) => () => void; retry: () => Promise<void> };
      const existing = stores.get(id);
      if (existing) return existing.entry as Entry;
      const initial: Snapshot = { status: 'loading', data: null, error: null, scopeRevision };
      let state = initial;
      let controller: AbortController | null = null;
      let inFlight: Promise<void> | null = null;
      let disposed = false;
      const listeners = new Set<() => void>();
      const notify = () => listeners.forEach((listener) => listener());
      const retry = (): Promise<void> => {
        if (disposed || !listeners.size) return Promise.resolve();
        if (inFlight !== null && controller !== null && !controller.signal.aborted) return inFlight;
        const previousData = state.data;
        controller?.abort();
        const current = new AbortController(); controller = current;
        state = previousData === null
          ? initial
          : { status: 'loading', data: previousData, error: null, scopeRevision };
        notify();
        const run = adapter.invoke(op, input, { scopeRevision, signal: current.signal }).then((r) => {
          if (current.signal.aborted || disposed) return;
          if (!r.ok) state = { status: 'error', data: previousData, error: r, scopeRevision };
          else {
            const data = r.data;
            const empty = Array.isArray(data) ? data.length === 0 : data && typeof data === 'object' && 'items' in data && Array.isArray(data.items) && data.items.length === 0;
            state = { status: empty ? 'empty' : 'populated', data, error: null, scopeRevision };
          }
          notify();
        }).catch(() => {
          if (current.signal.aborted || disposed) return;
          state = { status: 'error', data: previousData, error: failure('SERVICE_ERROR', true), scopeRevision }; notify();
        }).finally(() => {
          if (inFlight === run) inFlight = null;
        });
        inFlight = run;
        return run;
      };
      const entry: Entry = {
        snapshot: () => state, serverSnapshot: () => initial, retry,
        subscribe(listener) {
          listeners.add(listener);
          if (listeners.size === 1) { disposed = false; retry(); }
          return () => {
            listeners.delete(listener);
            if (!listeners.size) {
              controller?.abort();
              controller = null;
              inFlight = null;
              state = initial;
              if (stores.get(id)?.entry === entry) stores.delete(id);
            }
          };
        },
      };
      stores.set(id, {
        entry,
        dispose: () => {
          disposed = true;
          controller?.abort();
          controller = null;
          inFlight = null;
          state = initial;
          listeners.clear();
        },
      });
      return entry;
    },
    clear() { stores.forEach((store) => store.dispose()); stores.clear(); },
  };
}
