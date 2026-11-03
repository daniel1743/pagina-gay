import { fail } from '../../contracts/chat2/result.js';

/** Async state only: no backend, timers, optimistic success, or React dependency. */
export function createResourceController(load, { getScope = () => 'public', isEmpty = (data) => Array.isArray(data) && data.length === 0 } = {}) {
  let scope = getScope(), revision = 0, disposed = false, pending = null;
  let state = { status: 'idle', data: null, error: null };
  const listeners = new Set();
  const notify = () => { for (const listener of listeners) { try { listener({ ...state }); } catch { /* consumer callback is not a service outcome */ } } };
  const resetScope = () => {
    const next = getScope();
    if (scope !== next) { scope = next; revision++; pending = null; state = { status: 'idle', data: null, error: null }; notify(); }
  };
  return Object.freeze({
    getSnapshot() { resetScope(); return { ...state }; },
    subscribe(listener) {
      if (typeof listener !== 'function' || disposed) return () => {};
      resetScope(); listeners.add(listener); listener({ ...state });
      return () => listeners.delete(listener);
    },
    load(input) {
      if (disposed) return Promise.resolve(fail('DISPOSED'));
      resetScope();
      if (pending) return pending;
      const token = ++revision;
      state = { status: 'loading', data: null, error: null }; notify();
      const request = (async () => {
        let result;
        try { result = await load(input); } catch { result = fail('SERVICE_ERROR'); }
        resetScope();
        if (disposed || token !== revision) return fail(disposed ? 'DISPOSED' : 'SESSION_CHANGED');
        if (!result || typeof result.ok !== 'boolean' || (result.ok === true && !Object.hasOwn(result, 'data'))) result = fail('INVALID_RESPONSE');
        if (result.ok) {
          try { state = { status: isEmpty(result.data) ? 'empty' : 'populated', data: result.data, error: null }; }
          catch { result = fail('INVALID_RESPONSE'); }
        }
        if (!result.ok) {
          const safe = fail(result.code); // Do not trust a raw error message supplied by a loader.
          result = safe; state = { status: 'error', data: null, error: { code: safe.code, message: safe.message } };
        }
        pending = null; notify(); return result;
      })();
      pending = request;
      return request;
    },
    clear() { if (disposed) return; revision++; pending = null; state = { status: 'idle', data: null, error: null }; notify(); },
    dispose() { disposed = true; revision++; pending = null; state = { status: 'idle', data: null, error: null }; listeners.clear(); },
  });
}

