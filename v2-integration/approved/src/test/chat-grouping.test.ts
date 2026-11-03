import { describe, expect, it } from 'vitest';
import type { MessageVM } from '@/contracts/models';
import { GROUP_WINDOW_MS, daySeparator, groupMessages } from '@/components/v2/chat-grouping';

const author = (name: string): MessageVM['author'] => ({
  authorDisplayName: name,
  authorAvatarPresentation: { kind: 'none', alt: '', photoVersion: null },
  authorProfileId: name,
  attribution: 'canonical',
  canOpenAuthorProfile: false,
  canRequestPrivateChat: false,
  canStartPrivateChat: false,
});

function msg(id: string, createdAt: string, opts: { name?: string; own?: boolean } = {}): MessageVM {
  return {
    id, clientId: null, conversationId: 'conversation-a', roomId: 'room-a',
    author: author(opts.name ?? 'Ana'), content: id, media: null, createdAt, editedAt: null,
    isOwn: opts.own ?? false, canRemove: false, canReport: false, reply: null, receipt: 'unknown',
  };
}

const NOW = new Date('2026-10-27T20:00:00');

describe('Visual grouping uses only contract fields', () => {
  it('groups consecutive messages by the same author inside the window', () => {
    const out = groupMessages([
      msg('a', '2026-10-27T18:00:00'),
      msg('b', '2026-10-27T18:01:00'),
    ], NOW);
    expect(out.map((g) => [g.groupStart, g.groupEnd])).toEqual([[true, false], [false, true]]);
    expect(out[0]?.dayLabel).toBe('Hoy');
    expect(out[1]?.dayLabel).toBeNull();
  });

  it('starts a new group when the window is exceeded', () => {
    const out = groupMessages([
      msg('a', '2026-10-27T18:00:00'),
      msg('b', new Date(new Date('2026-10-27T18:00:00').getTime() + GROUP_WINDOW_MS + 1000).toISOString()),
    ], NOW);
    expect(out.map((g) => [g.groupStart, g.groupEnd])).toEqual([[true, true], [true, true]]);
  });

  it('starts a new group when the author changes', () => {
    const out = groupMessages([
      msg('a', '2026-10-27T18:00:00', { name: 'Ana' }),
      msg('b', '2026-10-27T18:00:30', { name: 'Luis' }),
    ], NOW);
    expect(out.map((g) => [g.groupStart, g.groupEnd])).toEqual([[true, true], [true, true]]);
  });

  it('never groups across a day change and emits a separator', () => {
    const out = groupMessages([
      msg('a', '2026-10-26T23:59:00'),
      msg('b', '2026-10-27T00:01:00'),
    ], NOW);
    expect(out.map((g) => [g.groupStart, g.groupEnd])).toEqual([[true, true], [true, true]]);
    expect(out[1]?.dayLabel).toBe('Hoy');
  });

  it('labels days relative to the reference date', () => {
    expect(daySeparator('2026-10-27T09:00:00', NOW)).toBe('Hoy');
    expect(daySeparator('2026-10-26T09:00:00', NOW)).toBe('Ayer');
    expect(daySeparator('2026-10-20T09:00:00', NOW)).toBe('20 de octubre');
    expect(daySeparator('2025-12-31T09:00:00', NOW)).toContain('2025');
  });
});
