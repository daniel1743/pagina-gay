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
      type Entry = { snapshot: () => Snapshot; serverSnapshot: () => Snapshot; subscribe: (listener: () => void) => () => void; retry: () => void };
      const existing = stores.get(id);
      if (existing) return existing.entry as Entry;
      const initial: Snapshot = { status: 'loading', data: null, error: null, scopeRevision };
      let state = initial;
      let controller: AbortController | null = null;
      let disposed = false;
      const listeners = new Set<() => void>();
      const notify = () => listeners.forEach((listener) => listener());
      const retry = () => {
        if (disposed || !listeners.size) return;
        controller?.abort();
        const current = new AbortController(); controller = current;
        state = initial; notify();
        adapter.invoke(op, input, { scopeRevision, signal: current.signal }).then((r) => {
          if (current.signal.aborted || disposed) return;
          if (!r.ok) state = { status: 'error', data: null, error: r, scopeRevision };
          else {
            const data = r.data;
            const empty = Array.isArray(data) ? data.length === 0 : data && typeof data === 'object' && 'items' in data && Array.isArray(data.items) && data.items.length === 0;
            state = { status: empty ? 'empty' : 'populated', data, error: null, scopeRevision };
          }
          notify();
        }).catch(() => {
          if (current.signal.aborted || disposed) return;
          state = { status: 'error', data: null, error: failure('SERVICE_ERROR', true), scopeRevision }; notify();
        });
      };
      const entry: Entry = {
        snapshot: () => state, serverSnapshot: () => initial, retry,
        subscribe(listener) {
          listeners.add(listener);
          if (listeners.size === 1) { disposed = false; retry(); }
          return () => {
            listeners.delete(listener);
            if (!listeners.size) { controller?.abort(); state = initial; if (stores.get(id)?.entry === entry) stores.delete(id); }
          };
        },
      };
      stores.set(id, { entry, dispose: () => { disposed = true; controller?.abort(); state = initial; listeners.clear(); } });
      return entry;
    },
    clear() { stores.forEach((store) => store.dispose()); stores.clear(); },
  };
}