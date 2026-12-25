import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Composer } from '@/components/v2/ChatParts';

describe('blocked chat capabilities', () => {
  it('disables media upload with an explanation instead of pretending it works', () => {
    render(<Composer onSend={vi.fn()} />);
    const attach = screen.getByRole('button', { name: 'Adjuntar imagen' });
    expect(attach).toBeDisabled();
    const hint = document.getElementById(attach.getAttribute('aria-describedby') ?? '');
    expect(hint).toHaveTextContent('Adjuntar imágenes no está disponible todavía.');
  });

  it('offers no reactions or stickers: the contract has no operation for them', () => {
    render(<Composer onSend={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /reaccion|sticker/i })).toBeNull();
    expect(screen.queryByRole('dialog', { name: /sticker/i })).toBeNull();
  });

  it('keeps the send action gated while the composer is disabled', () => {
    render(<Composer onSend={vi.fn()} disabled />);
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Mensaje' })).toBeDisabled();
  });
});
