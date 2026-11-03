import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MessageVM } from '@/contracts/models';
import { MessageList } from '@/components/v2/ChatParts';

vi.mock('@/v2/runtime', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/v2/runtime')>();
  const rules = { reportCategories: ['Spam', 'Acoso'], pageLimitMax: 20 };
  return {
    ...actual,
    useMutation: (() => ({
      run: vi.fn().mockResolvedValue({ ok: false, code: 'BACKEND_NOT_READY', message: 'No disponible', retryable: false }),
      error: null,
      pending: false,
    })) as unknown as typeof actual.useMutation,
    useOp: (() => ({ status: 'populated', data: rules, error: null })) as unknown as typeof actual.useOp,
  };
});

// The dialog's own gate reads the manifest through the runtime; only the
// bubble/menu behaviour is under test here.
vi.mock('@/v2/capability', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/v2/capability')>();
  return { ...actual, useCapability: (() => ({ allowed: true })) as unknown as typeof actual.useCapability };
});

const writeText = vi.fn().mockResolvedValue(undefined);
beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
});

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
  canReport: true,
  reply: null,
  receipt: 'unknown',
  ...over,
});

const openMenu = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Acciones del mensaje' }));
  return screen.findByRole('menu', { name: 'Acciones del mensaje' });
};

describe('message actions menu', () => {
  it('offers exactly the actions the contract supports', async () => {
    render(<MessageList messages={[message()]} onReply={vi.fn()} />);
    const menu = await openMenu();
    const labels = within(menu)
      .getAllByRole('menuitem')
      .map((n) => n.textContent);
    expect(labels).toEqual(['Responder', 'Copiar texto', 'Denunciar']);
    expect(labels.join(' ')).not.toMatch(/reaccion|eliminar|editar|sticker/i);
  });

  it('keeps reply available as its own labelled button, not gesture-only', () => {
    const reply = vi.fn();
    render(<MessageList messages={[message()]} onReply={reply} />);
    fireEvent.click(screen.getByRole('button', { name: 'Responder al mensaje' }));
    expect(reply).toHaveBeenCalledTimes(1);
  });

  it('copies the real text and confirms it', async () => {
    render(<MessageList messages={[message({ content: 'Texto real' })]} onReply={vi.fn()} />);
    let menu = await openMenu();
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Copiar texto' }));
    expect(writeText).toHaveBeenCalledWith('Texto real');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    menu = await openMenu();
    expect(within(menu).getByRole('menuitem', { name: 'Texto copiado' })).toBeInTheDocument();
  });

  it('opens the report dialog for a reportable message', async () => {
    render(<MessageList messages={[message()]} onReply={vi.fn()} />);
    const menu = await openMenu();
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Denunciar' }));
    expect(await screen.findByRole('dialog', { name: 'Denunciar contenido' })).toBeInTheDocument();
  });

  it('renders no actions for a message without content, report or reply', () => {
    render(<MessageList messages={[message({ content: null, media: null, canReport: false })]} />);
    expect(screen.queryByRole('button', { name: 'Acciones del mensaje' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Responder al mensaje' })).toBeNull();
  });
});

describe('swipe-to-reply wiring', () => {
  it('triggers the same reply callback as the button', () => {
    const reply = vi.fn();
    render(<MessageList messages={[message()]} onReply={reply} />);
    const bubble = screen.getByText('Hola').closest('li')!;
    // The swipe target is also the focus target for "jump to latest".
    expect(bubble).toHaveAttribute('data-message-id', 'm1');
    expect(bubble).toHaveAttribute('tabindex', '-1');
    fireEvent.touchStart(bubble, { touches: [{ clientX: 10, clientY: 100 }] });
    fireEvent.touchMove(bubble, { touches: [{ clientX: 100, clientY: 104 }] });
    fireEvent.touchEnd(bubble, { changedTouches: [{ clientX: 100, clientY: 104 }] });
    expect(reply).toHaveBeenCalledTimes(1);
  });

  it('does not trigger on a vertical scroll', () => {
    const reply = vi.fn();
    render(<MessageList messages={[message()]} onReply={reply} />);
    const bubble = screen.getByText('Hola').closest('li')!;
    fireEvent.touchStart(bubble, { touches: [{ clientX: 10, clientY: 100 }] });
    fireEvent.touchMove(bubble, { touches: [{ clientX: 12, clientY: 220 }] });
    fireEvent.touchEnd(bubble, { changedTouches: [{ clientX: 12, clientY: 220 }] });
    expect(reply).not.toHaveBeenCalled();
  });

  it('does not trigger when the swipe is cancelled by the platform', () => {
    const reply = vi.fn();
    render(<MessageList messages={[message()]} onReply={reply} />);
    const bubble = screen.getByText('Hola').closest('li')!;
    fireEvent.touchStart(bubble, { touches: [{ clientX: 10, clientY: 100 }] });
    fireEvent.touchMove(bubble, { touches: [{ clientX: 100, clientY: 100 }] });
    fireEvent.touchCancel(bubble);
    fireEvent.touchEnd(bubble, { changedTouches: [{ clientX: 100, clientY: 100 }] });
    expect(reply).not.toHaveBeenCalled();
  });
});
