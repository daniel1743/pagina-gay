import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import type { MessageVM } from '@/contracts/models';
import { renderSettled } from './render-settled';
import { MessageBubble } from '@/components/v2/ChatParts';
import { CHAT_REACTION_EMOJIS } from '@/components/v2/ChatMessageReactions';

afterEach(async () => {
  vi.useRealTimers();
  await act(async () => {});
  cleanup();
});

function makeMessage(overrides: Partial<MessageVM> = {}): MessageVM {
  return {
    id: 'msg-1',
    clientId: null,
    conversationId: null,
    roomId: 'principal',
    author: {
      authorDisplayName: 'Luis',
      authorAvatarPresentation: { kind: 'none', alt: 'Luis', photoVersion: null },
      authorProfileId: 'user-2',
      attribution: 'canonical',
      canOpenAuthorProfile: true,
      canRequestPrivateChat: false,
      canStartPrivateChat: false,
      roleBadge: 'Vers. activo',
    },
    content: 'Hola, ¿cómo están?',
    media: null,
    reply: null,
    createdAt: '2027-01-01T11:30:00.000Z',
    editedAt: null,
    isOwn: false,
    receipt: 'delivered',
    canRemove: false,
    canReport: false,
    ...overrides,
  };
}

describe('ChatMessageReactions · 6 reacciones rápidas (Desktop hover + Móvil long-press)', () => {
  it('ofrece exactamente 6 emojis, aplica regla de 1 reacción por mensaje y permite toggle en 1 clic', async () => {
    expect(CHAT_REACTION_EMOJIS).toEqual(['🔥', '❤️', '😂', '😮', '👍', '😈']);

    const { container } = await renderSettled(
      <ul>
        <MessageBubble m={makeMessage()} />
      </ul>,
    );

    // Abrir desde botón Reaccionar (Desktop hover / toque directo)
    fireEvent.click(screen.getByRole('button', { name: 'Reaccionar al mensaje' }));
    const toolbar = screen.getByRole('toolbar', { name: 'Reacciones rápidas' });
    expect(toolbar.querySelectorAll('button')).toHaveLength(6);

    // Reaccionar con Fuego
    fireEvent.click(screen.getByRole('button', { name: 'Reaccionar con Fuego' }));
    expect(screen.queryByRole('toolbar', { name: 'Reacciones rápidas' })).toBeNull();
    expect(container.querySelector('[data-chat-reaction-pills]')?.textContent).toContain('🔥');
    expect(container.querySelector('[data-chat-reaction-pills]')?.textContent).toContain('1');

    // Cambiar a Me encanta reemplaza la reacción anterior (1 por usuario)
    fireEvent.click(screen.getByRole('button', { name: 'Reaccionar al mensaje' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reaccionar con Me encanta' }));
    expect(container.querySelector('[data-chat-reaction-pills]')?.textContent).toContain('❤️');
    expect(container.querySelector('[data-chat-reaction-pills]')?.textContent).not.toContain('🔥');

    // Tocar la píldora activa la quita (toggle)
    fireEvent.click(screen.getByRole('button', { name: 'Quitar reacción Me encanta' }));
    expect(container.querySelector('[data-chat-reaction-pills]')).toBeNull();
  });

  it('abre la píldora de 6 reacciones con long-press en móvil', async () => {
    vi.useFakeTimers();
    const { container } = await renderSettled(
      <ul>
        <MessageBubble m={makeMessage()} />
      </ul>,
    );

    const item = container.querySelector('li[data-message-id="msg-1"]')!;
    fireEvent.touchStart(item, { touches: [{ clientX: 100, clientY: 100 }] });
    await act(async () => {
      vi.advanceTimersByTime(400);
    });

    expect(screen.getByRole('toolbar', { name: 'Reacciones rápidas' })).toBeInTheDocument();
  });
});
