import { describe, expect, it, vi } from 'vitest';
import { createUnavailablePorts } from '@/contracts/runtime';
import { createResourceRegistry } from '@/v2/resources';

describe('Resource stores', () => {
  it('shares one read and store for the same operation/input/scope', async () => {
    const adapter = createUnavailablePorts();
    const invoke = vi.spyOn(adapter, 'invoke');
    const registry = createResourceRegistry(adapter);
    const first = registry.get('app.getRules', undefined, 'scope-a', 'rules');
    const second = registry.get('app.getRules', undefined, 'scope-a', 'rules');
    expect(first).toBe(second);
    const close1 = first.subscribe(() => {}); const close2 = second.subscribe(() => {});
    await Promise.resolve();
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(first.snapshot().status).toBe('error');
    close1(); close2();
  });
  it('aborts and clears actor data on scope clear', () => {
    const adapter = createUnavailablePorts();
    const invoke = vi.spyOn(adapter, 'invoke');
    const registry = createResourceRegistry(adapter);
    const entry = registry.get('app.getRules', undefined, 'old', 'rules');
    entry.subscribe(() => {});
    registry.clear();
    expect(invoke.mock.calls[0]?.[2].signal?.aborted).toBe(true);
    expect(entry.snapshot().data).toBeNull();
    expect(registry.get('app.getRules', undefined, 'new', 'rules')).not.toBe(entry);
  });
});