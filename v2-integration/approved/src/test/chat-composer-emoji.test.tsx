import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Composer } from '@/components/v2/ChatParts';

describe('composer emoji picker', () => {
  it('inserts Unicode at the caret and submits the unchanged payload shape', async () => {
    const send = vi.fn().mockResolvedValue(null);
    render(<Composer onSend={send} />);
    const area = screen.getByLabelText('Mensaje') as HTMLTextAreaElement;
    fireEvent.change(area, { target: { value: 'hola' } });
    area.setSelectionRange(2, 2);
    fireEvent.select(area);

    fireEvent.click(screen.getByRole('button', { name: 'Emojis' }));
    const panel = await screen.findByRole('dialog', { name: 'Emojis' });
    expect(panel).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'corazón' }));

    await waitFor(() => expect(area).toHaveValue('ho❤️la'));
    await waitFor(() => expect(area).toHaveFocus());

    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    const payload = send.mock.calls[0]![0];
    expect(payload.content).toBe('ho❤️la');
    expect(Object.keys(payload).sort()).toEqual(['clientId', 'clientMutationId', 'content', 'replyToMessageId']);
    expect(payload.replyToMessageId).toBeNull();
  });

  it('closes with Escape and returns focus to the trigger', async () => {
    render(<Composer onSend={vi.fn()} />);
    const trigger = screen.getByRole('button', { name: 'Emojis' });
    fireEvent.click(trigger);
    expect(await screen.findByRole('dialog', { name: 'Emojis' })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Emojis' })).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('is fully operable with the keyboard', async () => {
    render(<Composer onSend={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Emojis' }));

    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'sonriente' })));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'risa' }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'con gafas de sol' }));
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'sonriente' }));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'saludo' }));
  });
});
