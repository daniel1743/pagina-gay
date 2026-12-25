import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Composer } from '@/components/v2/ChatParts';
import type { MessageVM } from '@/contracts/models';

const reply: MessageVM = {
  id: 'received-42', clientId: null, conversationId: 'conversation-a', roomId: null,
  author: { authorDisplayName: 'Test author', authorAvatarPresentation: { kind: 'none', alt: '', photoVersion: null }, authorProfileId: null, attribution: 'canonical', canOpenAuthorProfile: false, canRequestPrivateChat: false, canStartPrivateChat: false },
  content: 'Original message', media: null, createdAt: '2026-10-22T00:00:00Z', editedAt: null,
  isOwn: false, canRemove: false, canReport: false, reply: null, receipt: 'unknown',
};
describe('Chat reply payload', () => {
  it('sends only the received message ID and preserves IDs and draft on failure', async () => {
    const send = vi.fn().mockResolvedValue({ ok: false, code: 'BACKEND_NOT_READY', message: 'Unavailable', retryable: true });
    render(<Composer onSend={send} reply={reply} />);
    fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Reply text' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    expect(send.mock.calls[0]?.[0].replyToMessageId).toBe('received-42');
    expect(send.mock.calls[1]?.[0]).toEqual(send.mock.calls[0]?.[0]);
    expect(send.mock.calls[0]?.[0]).not.toHaveProperty('reply');
    expect(screen.getByLabelText('Mensaje')).toHaveValue('Reply text');
  });
});