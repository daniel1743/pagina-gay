import { describe, expect, it } from 'vitest';
import type { MessageVM } from '@/contracts/models';
import { isSelectionLive, replyFor, replyPreview, selectReply } from '@/components/v2/chat-reply-selection';

const message = (over: Partial<MessageVM> = {}): MessageVM => ({
  id: 'm1',
  clientId: null,
  conversationId: 'c1',
  roomId: null,
  author: {
    authorDisplayName: 'Autora',
    authorAvatarPresentation: { kind: 'none', alt: '', photoVersion: null },
    authorProfileId: null,
    attribution: 'canonical',
    canOpenAuthorProfile: false,
    canRequestPrivateChat: false,
    canStartPrivateChat: false,
  },
  content: 'Hola',
  media: null,
  createdAt: '2026-10-22T00:00:00Z',
  editedAt: null,
  isOwn: false,
  canRemove: false,
  canReport: false,
  reply: null,
  receipt: 'unknown',
  ...over,
});

describe('reply selection scope', () => {
  it('keeps the selection while the actor scope and thread stay the same', () => {
    const selection = selectReply(message(), 'scope-1', 'thread-1');
    expect(isSelectionLive(selection, 'scope-1', 'thread-1')).toBe(true);
    expect(replyFor(selection, 'scope-1', 'thread-1')?.id).toBe('m1');
  });

  it('invalidates the selection when the scope changes', () => {
    const selection = selectReply(message(), 'scope-1', 'thread-1');
    expect(isSelectionLive(selection, 'scope-2', 'thread-1')).toBe(false);
    expect(replyFor(selection, 'scope-2', 'thread-1')).toBeNull();
  });

  it('invalidates the selection when the thread changes', () => {
    const selection = selectReply(message(), 'scope-1', 'thread-1');
    expect(replyFor(selection, 'scope-1', 'thread-2')).toBeNull();
  });
});

describe('composer reply preview', () => {
  it('uses the real content', () => {
    expect(replyPreview(message({ content: '  Texto real  ' }))).toBe('Texto real');
  });

  it('says "Imagen" only when the message actually carries media', () => {
    expect(
      replyPreview(
        message({
          content: null,
          media: { kind: 'image', presentationHandle: 'h1', alt: '' },
        }),
      ),
    ).toBe('Imagen');
  });

  it('stays honest when there is nothing to quote', () => {
    expect(replyPreview(message({ content: null, media: null }))).toBe('Mensaje no disponible');
  });
});
