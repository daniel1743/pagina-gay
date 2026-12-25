import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { ParticipantsButton, ParticipantsDrawer } from '@/components/v2/ParticipantsDrawer';

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ParticipantsButton open={open} onClick={() => setOpen(true)} />
      <ParticipantsDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}

describe('participants drawer shell', () => {
  it('opens as a modal dialog with the honest empty state and nothing invented', async () => {
    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Participantes' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Participantes' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByText('La lista de personas no está disponible todavía.')).toBeInTheDocument();
    expect(within(dialog).getByText('La disponibilidad y el rol de cada persona tampoco se muestran todavía.')).toBeInTheDocument();

    // No list, no people and no invite action: there is no participant read.
    expect(within(dialog).queryByRole('list')).toBeNull();
    expect(within(dialog).queryByRole('listitem')).toBeNull();
    expect(within(dialog).queryByRole('button', { name: /invitar/i })).toBeNull();
  });

  it('traps focus inside the drawer and returns it to the trigger on Escape', async () => {
    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Participantes' });
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Participantes' });

    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it('closes when the backdrop is clicked', async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Participantes' }));
    await screen.findByRole('dialog', { name: 'Participantes' });
    const backdrop = document.querySelector('.bg-navy\\/60')!;
    fireEvent.click(backdrop);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
