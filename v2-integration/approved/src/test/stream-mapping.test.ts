import { describe, expect, it, vi } from 'vitest';
import { streamForOperation, createStreamRegistry } from '@/v2/streams';
import { createUnavailablePorts } from '@/contracts/runtime';

describe('explicit resource → stream mapping', () => {
  it.each(['photo.getRules', 'photo.beginUpload', 'photo.upload', 'photo.getOperation', 'photo.activate', 'photo.cancel', 'photo.readBlurred', 'photo.readOriginal'] as const)(
    '%s never opens the reveal stream', (op) => {
      expect(streamForOperation(op, {})).toBeNull();
    },
  );
  it('photo.listRevealRequests maps to the reveal stream', () => {
    expect(streamForOperation('photo.listRevealRequests', { cursor: null, limit: 10, direction: 'incoming' })).toEqual({ kind: 'reveal' });
  });
  it('opin reads map to the opin stream', () => {
    expect(streamForOperation('opin.list', { cursor: null, limit: 10, mode: 'all' })).toEqual({ kind: 'opin' });
  });
  it('conversation and room messages map to their scoped streams', () => {
    expect(streamForOperation('privateChat.getMessages', { cursor: null, limit: 10, conversationId: 'c1' })).toEqual({ kind: 'conversation', conversationId: 'c1' });
    expect(streamForOperation('rooms.listMessages', { cursor: null, limit: 10, roomId: 'r1' })).toEqual({ kind: 'room', roomId: 'r1' });
  });
});

describe('unavailable stream never looks connected', () => {
  it('reveal stream unavailable means no fake connection and no events', () => {
    const registry = createStreamRegistry(createUnavailablePorts());
    const statuses: string[] = [];
    const onEvent = vi.fn();
    let error: string | null = null;
    registry.listen({ kind: 'reveal' }, 'scope-test', {
      onEvent,
      onStatus: (s) => statuses.push(s),
      onError: (e) => { error = e.code; },
    });
    expect(statuses).not.toContain('connected');
    expect(statuses).toContain('closed');
    expect(onEvent).not.toHaveBeenCalled();
    expect(error).toBe('BACKEND_NOT_READY');
  });
});
