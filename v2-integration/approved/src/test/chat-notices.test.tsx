import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { MessageVM } from '@/contracts/models';
import { MessageList } from '@/components/v2/ChatParts';
import { messageNotice, NOTICE_TEXT } from '@/components/v2/chat-notices';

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

describe('messageNotice', () => {
  it('marks an edited message only when the contract carries editedAt', () => {
    expect(messageNotice(message({ editedAt: '2026-10-22T00:05:00Z' }))).toBe('edited');
    expect(messageNotice(message())).toBeNull();
  });

  it('treats a message with no content and no media as unavailable', () => {
    expect(messageNotice(message({ content: null }))).toBe('unavailable');
  });

  it('keeps a media-only message as a bubble, not a notice', () => {
    expect(messageNotice(message({ content: null, media: { kind: 'image', presentationHandle: 'h', alt: 'Foto' } }))).toBeNull();
  });

  it('knows only the notices the contract can express', () => {
    // No system-event kind exists in MessageVM: joins, leaves or room-state
    // notices have no source and must never be added here.
    expect(Object.keys(NOTICE_TEXT).sort()).toEqual(['edited', 'unavailable']);
  });
});

describe('system notices in the thread', () => {
  it('renders an edited marker after the bubble, announced as a system notice', () => {
    render(<MessageList messages={[message({ editedAt: '2026-10-22T00:05:00Z' })]} />);
    expect(screen.getByText('Hola')).toBeInTheDocument();
    const notice = screen.getByText('Mensaje editado').closest('li')!;
    expect(notice).toHaveAttribute('data-system-notice', 'edited');
    expect(notice).toHaveTextContent('Aviso del sistema:');
  });

  it('replaces an empty message with a notice that keeps its thread identity', () => {
    render(<MessageList messages={[message({ content: null })]} receivedIds={['m1']} />);
    expect(screen.queryByRole('button', { name: 'Responder al mensaje' })).toBeNull();
    const notice = screen.getByText('Mensaje no disponible').closest('li')!;
    expect(notice).toHaveAttribute('data-system-notice', 'unavailable');
    expect(notice).toHaveAttribute('data-message-id', 'm1');
    expect(notice).toHaveAttribute('data-received-id', 'm1');
    expect(notice).toHaveTextContent('Aviso del sistema:');
  });

  it('shows the honest media placeholder for a media-only message', () => {
    render(<MessageList messages={[message({ content: null, media: { kind: 'image', presentationHandle: 'h', alt: 'Foto' } })]} />);
    expect(screen.getByText('La imagen no se puede mostrar todavía.')).toBeInTheDocument();
    expect(screen.queryByText('Mensaje no disponible')).toBeNull();
  });
});
