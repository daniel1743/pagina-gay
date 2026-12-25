import { describe, expect, it, vi } from 'vitest';
import { createUnavailablePorts } from '@/contracts/runtime';
import type { StreamCallbacks } from '@/contracts/ports';
import { createStreamRegistry } from '@/v2/streams';

describe('Scoped stream registry', () => {
  it('does not report connected for an unavailable stream', () => {
    const registry = createStreamRegistry(createUnavailablePorts());
    const callbacks = { onEvent: vi.fn(), onStatus: vi.fn(), onError: vi.fn() };
    const close = registry.listen({ kind: 'opin' }, 'scope-1', callbacks);
    expect(callbacks.onStatus).toHaveBeenCalledWith('closed');
    expect(callbacks.onStatus).not.toHaveBeenCalledWith('connected');
    expect(callbacks.onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'BACKEND_NOT_READY' }));
    close();
  });
  it('deduplicates listeners and cleans up the last consumer', () => {
    const adapter = createUnavailablePorts();
    const unsubscribe = vi.fn();
    const subscribe = vi.spyOn(adapter, 'subscribe').mockReturnValue({ ok: true, data: { unsubscribe } });
    const registry = createStreamRegistry(adapter);
    const cb = () => ({ onEvent: vi.fn(), onStatus: vi.fn(), onError: vi.fn() });
    const close1 = registry.listen({ kind: 'conversation', conversationId: 'a' }, 'scope-1', cb());
    const close2 = registry.listen({ kind: 'conversation', conversationId: 'a' }, 'scope-1', cb());
    expect(subscribe).toHaveBeenCalledTimes(1);
    close1(); expect(unsubscribe).not.toHaveBeenCalled();
    close2(); expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
  it('drops stale events and tears down on scope clear', () => {
    const adapter = createUnavailablePorts();
    let listener: StreamCallbacks | undefined;
    const unsubscribe = vi.fn();
    vi.spyOn(adapter, 'subscribe').mockImplementation((_stream, callbacks) => { listener = callbacks; return { ok: true, data: { unsubscribe } }; });
    const registry = createStreamRegistry(adapter);
    const onEvent = vi.fn();
    registry.listen({ kind: 'requests' }, 'new', { onEvent, onStatus: () => {}, onError: () => {} });
    listener?.onEvent({ kind: 'invalidate', scopeRevision: 'old', resourceId: null, revision: '1' });
    expect(onEvent).not.toHaveBeenCalled();
    registry.clear(); expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});