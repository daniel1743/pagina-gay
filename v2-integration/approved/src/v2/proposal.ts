import { useCallback, useEffect, useRef, useState } from 'react';
import type { Failure, Resource } from '@/contracts/models';
import { failure } from '@/contracts/runtime';
import { newMutationId, useApp } from './runtime';

/**
 * Runtime for PRESENTATION PROPOSALS (Esencias, asistente, álbum/pases).
 * These surfaces are not part of the canonical 2.0.0-design.1 contract: they
 * consume typed proposal adapters, and the production composition is always an
 * unavailable adapter that fails closed. No fixtures, no fake success.
 */
export type ProposalResult<T> = { ok: true; data: T } | Failure;

/**
 * A valid result that carries an empty collection is `empty`, never a populated list
 * with nothing in it. Same rule as the canonical resource registry (read ≠ empty).
 */
function isEmptyPayload(data: unknown): boolean {
  if (Array.isArray(data)) return data.length === 0;
  if (!data || typeof data !== 'object' || !('items' in data)) return false;
  const items = (data as { items: unknown }).items;
  return Array.isArray(items) && items.length === 0;
}

/** Read a proposal adapter as a scoped Resource. Error is never treated as empty. */
export function useProposalResource<T>(call: (signal: AbortSignal) => Promise<ProposalResult<T>>, deps: unknown[] = []) {
  const { scopeRevision } = useApp();
  const callRef = useRef(call);
  callRef.current = call;
  const [attempt, setAttempt] = useState(0);
  const [resource, setResource] = useState<Resource<T>>({ status: 'loading', data: null, error: null, scopeRevision });
  const depsKey = JSON.stringify(deps);
  useEffect(() => {
    const controller = new AbortController();
    setResource({ status: 'loading', data: null, error: null, scopeRevision });
    void callRef.current(controller.signal).then((r) => {
      if (controller.signal.aborted) return;
      if (r.ok) setResource({ status: isEmptyPayload(r.data) ? 'empty' : 'populated', data: r.data, error: null, scopeRevision });
      else setResource({ status: 'error', data: null, error: r, scopeRevision });
    });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeRevision, attempt, depsKey]);
  return { ...resource, retry: () => setAttempt((a) => a + 1) };
}

/**
 * Proposal mutation helper: keeps a stable clientMutationId per payload across
 * retries, preserves drafts on failure and never fakes confirmation.
 */
export function useProposalMutation<I extends object, O>(invoke: (input: I & { clientMutationId: string }) => Promise<ProposalResult<O>>) {
  const { scopeRevision } = useApp();
  const invokeRef = useRef(invoke);
  invokeRef.current = invoke;
  const idRef = useRef<string | null>(null);
  const lastPayload = useRef<string | null>(null);
  const running = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Failure | null>(null);
  const scopeRef = useRef(scopeRevision);
  scopeRef.current = scopeRevision;
  useEffect(() => { idRef.current = null; lastPayload.current = null; setError(null); setPending(false); running.current = false; }, [scopeRevision]);

  const run = useCallback(async (input: Omit<I, 'clientMutationId'>): Promise<ProposalResult<O>> => {
    if (running.current) return failure('CONFLICT');
    const key = JSON.stringify(input);
    if (lastPayload.current !== key || !idRef.current) {
      idRef.current = newMutationId();
      lastPayload.current = key;
    }
    setPending(true);
    running.current = true;
    setError(null);
    let r: ProposalResult<O>;
    try { r = await invokeRef.current({ ...input, clientMutationId: idRef.current } as I & { clientMutationId: string }); }
    catch { r = failure('SERVICE_ERROR', true); }
    if (scopeRef.current !== scopeRevision) return failure('SESSION_CHANGED');
    running.current = false;
    setPending(false);
    if (!r.ok) setError(r);
    else { idRef.current = null; lastPayload.current = null; }
    return r;
  }, [scopeRevision]);
  return { run, pending, error, reset: () => setError(null) };
}
