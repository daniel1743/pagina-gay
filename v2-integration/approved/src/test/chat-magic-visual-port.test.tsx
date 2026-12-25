import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MessageVM } from '@/contracts/models';
import { ChatAvatar, ChatTabs, Composer, MessageList, ThreadHeader } from '@/components/v2/ChatParts';
import { PresenceControls } from '@/components/v2/PresenceControls';

/**
 * V2_CHAT_MAGIC_PATTERNS_VISUAL_PORT_R1 — el port es visual: Magic aporta la
 * forma, el contrato V2 sigue aportando el contenido y las acciones. Estas
 * pruebas fijan lo que NO se importó (datos mock, presencia, escritura, acuses,
 * media, contadores) y lo que sí (semántica de lista, foco, estado del envío).
 */
const state = vi.hoisted(() => ({
  opData: null as unknown,
  opCalls: [] as string[],
  pathname: '/chat/salas',
  caps: {} as Record<string, boolean>,
}));

vi.mock('@/v2/runtime', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/v2/runtime')>();
  return {
    ...actual,
    useOp: ((op: string) => {
      state.opCalls.push(op);
      return { status: 'populated', data: state.opData, error: null, scopeRevision: 's1' };
    }) as unknown as typeof actual.useOp,
    useMutation: (() => ({ run: vi.fn(), error: null, pending: false })) as unknown as typeof actual.useMutation,
    useApp: (() => ({ scopeRevision: 's1' })) as unknown as typeof actual.useApp,
  };
});

vi.mock('@/v2/capability', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/v2/capability')>();
  return {
    ...actual,
    useCapability: ((op: string) => ({ allowed: Boolean(state.caps[op]) })) as unknown as typeof actual.useCapability,
  };
});

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useLocation: () => ({ pathname: state.pathname }),
    // `Link` no se ejercita aquí: se renderiza como ancla neutra para poder
    // comprobar `aria-current` y el orden del foco sin levantar el router.
    Link: ({ to, children, ...rest }: { to: string; children?: React.ReactNode } & Record<string, unknown>) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  };
});

const ROOT = join(process.cwd(), 'src');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
const CHAT_FILES = [
  'components/v2/ChatParts.tsx',
  'components/v2/ChatShell.tsx',
  'components/v2/chat-format.ts',
  'routes/_app/chat/salas/$threadId.tsx',
  'routes/_app/chat/privados/$threadId.tsx',
];

const message = (over: Partial<MessageVM> = {}): MessageVM => ({
  id: 'm1',
  clientId: null,
  conversationId: null,
  roomId: 'r0',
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
  createdAt: '2026-10-22T10:30:00Z',
  editedAt: null,
  isOwn: false,
  canRemove: false,
  canReport: false,
  reply: null,
  receipt: 'unknown',
  ...over,
});

beforeEach(() => {
  state.opData = null;
  state.opCalls = [];
  state.pathname = '/chat/salas';
  state.caps = {};
});

describe('1 · el hilo se dibuja con datos V2, no con los mocks de Magic', () => {
  it('muestra exactamente el texto, la hora y la autoría que llegan del contrato', async () => {
    render(<MessageList messages={[message({ content: 'Texto del contrato' })]} />);
    expect(screen.getByText('Texto del contrato')).toBeInTheDocument();
    expect(screen.getByText('Autora')).toBeInTheDocument();
    const text = document.body.textContent ?? '';
    for (const magic of ['Activa', 'escribiendo', 'En línea', 'Reaccionar', '12 participantes']) {
      expect(text.toLowerCase()).not.toContain(magic.toLowerCase());
    }
  });
});

describe('2 · el composer sólo habla con la operación real', () => {
  it('una interacción produce una llamada con la forma exacta del payload', async () => {
    const send = vi.fn().mockResolvedValue(null);
    render(<Composer onSend={send} />);
    fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Hola' } });
    fireEvent.keyDown(screen.getByLabelText('Mensaje'), { key: 'Enter' });
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    const payload = send.mock.calls[0]![0];
    expect(Object.keys(payload).sort()).toEqual(['clientId', 'clientMutationId', 'content', 'replyToMessageId']);
    expect(payload.content).toBe('Hola');
    expect(payload.replyToMessageId).toBeNull();
  });
});

describe('3 · el envío se apaga según el estado real', () => {
  it('sin texto, sólo espacios o con la operación apagada el botón no envía', async () => {
    const send = vi.fn().mockResolvedValue(null);
    const { rerender } = render(<Composer onSend={send} />);
    const button = screen.getByRole('button', { name: 'Enviar' });
    expect(button).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: '   ' } });
    expect(button).toBeDisabled();
    fireEvent.keyDown(screen.getByLabelText('Mensaje'), { key: 'Enter' });
    expect(send).not.toHaveBeenCalled();

    rerender(<Composer onSend={send} disabled />);
    expect(screen.getByLabelText('Mensaje')).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Hola' } });
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled();
    expect(send).not.toHaveBeenCalled();
  });
});

describe('4 · el fallo real se ve y el borrador sobrevive', () => {
  it('muestra el error de la operación, conserva el texto y reintenta con los mismos ids', async () => {
    const send = vi.fn().mockResolvedValue({ ok: false, code: 'BACKEND_NOT_READY', message: 'No disponible', retryable: false });
    render(<Composer onSend={send} />);
    const area = screen.getByLabelText('Mensaje');
    fireEvent.change(area, { target: { value: 'Mensaje que no sale' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Tu mensaje no se envió');
    expect(area).toHaveValue('Mensaje que no sale');
    expect(area).toHaveAttribute('aria-invalid', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    expect(send.mock.calls[1]![0].clientMutationId).toBe(send.mock.calls[0]![0].clientMutationId);
    expect(send.mock.calls[1]![0].clientId).toBe(send.mock.calls[0]![0].clientId);
  });
});

describe('5 · privacidad de la foto: sólo bytes desenfocados', () => {
  it('pide `photo.readBlurred` y nunca el original ni un CSS blur', async () => {
    render(<ChatAvatar photo={{ kind: 'blurred', alt: 'Autora', photoVersion: 'v1', presentationHandle: 'h1', canRequestReveal: false, revealState: 'none', canOpenOriginal: true }} name="Autora" />);
    expect(state.opCalls).toEqual(['photo.readBlurred']);
    // Sin bytes el hueco son iniciales decorativas, no un panel de error.
    expect(screen.queryByRole('img')).toBeNull();
    expect(document.body.textContent).toContain('A');

    for (const file of CHAT_FILES) {
      const source = read(file);
      expect(source).not.toContain('photo.readOriginal');
      expect(source).not.toMatch(/filter\s*:\s*['"`]?blur/i);
      expect(source).not.toMatch(/blur\((?!0\))/);
      expect(source).not.toMatch(/backdrop-blur|blur-(sm|md|lg|xl)/);
    }
  });
});

describe('6 · nada de presencia inventada', () => {
  it('sin certificar, la presencia se anuncia y no se pinta ningún estado', async () => {
    render(<PresenceControls roomId="r0" />);
    expect(screen.getByText('La presencia en salas se activará cuando el servicio esté certificado.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Activar presencia' })).toBeNull();
    expect(screen.queryByTitle('En línea')).toBeNull();
    for (const file of CHAT_FILES) expect(read(file)).not.toMatch(/\bpresence=\{/);
  });

  it('el avatar del chat nunca recibe el punto de presencia del Avatar genérico', async () => {
    render(<ChatAvatar photo={{ kind: 'none', alt: '', photoVersion: null }} name="Autora" />);
    expect(screen.queryByTitle('En línea')).toBeNull();
    expect(screen.queryByText('En línea')).toBeNull();
  });
});

describe('7 · nada de «escribiendo…»', () => {
  it('ni el hilo ni el composer declaran un indicador de escritura', async () => {
    render(
      <>
        <MessageList messages={[message()]} />
        <Composer onSend={vi.fn()} />
      </>,
    );
    expect(document.body.textContent).not.toMatch(/escribiendo|typing/i);
    expect(document.querySelector('.animate-bounce')).toBeNull();
    // Marcadores de implementación: el comentario del componente puede nombrar
    // lo que no tiene; el texto visible ya se comprobó arriba en el DOM.
    for (const file of CHAT_FILES) {
      expect(read(file)).not.toMatch(/animate-bounce|TypingIndicator|<Typing|isTyping|typingDots/);
    }
  });
});

describe('8 · los acuses salen de `receipt`, no de un doble check decorativo', () => {
  it('cada estado del contrato tiene su texto y nada más', async () => {
    const shown = (receipt: MessageVM['receipt']) => {
      const { unmount } = render(<MessageList messages={[message({ isOwn: true, receipt })]} />);
      const bubble = screen.getByText('Hola').closest('li')!;
      const value = within(bubble).getByText(/Enviado|Entregado|Leído|Sin confirmación/).textContent;
      unmount();
      return value;
    };
    expect(shown('sent')).toBe('Enviado');
    expect(shown('delivered')).toBe('Entregado');
    expect(shown('read')).toBe('Leído');
    expect(shown('unknown')).toBe('Sin confirmación');

    const source = read('components/v2/ChatParts.tsx');
    expect(source).not.toContain('CheckCheck');
    // El doble check de la lista depende del acuse real, jamás de un contador.
    expect(read('components/v2/ChatShell.tsx')).toContain("last.receipt === 'read'");
  });
});

describe('9 · nada de media falsa', () => {
  it('un mensaje con media muestra el hueco honesto y no un visor ni un adjunto', async () => {
    render(
      <>
        <MessageList messages={[message({ content: null, media: { kind: 'image', presentationHandle: 'h', alt: 'x' } })]} />
        <Composer onSend={vi.fn()} />
      </>,
    );
    expect(screen.getByText('La imagen no se puede mostrar todavía.')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
    expect(screen.getByRole('button', { name: 'Adjuntar imagen' })).toBeDisabled();
    expect(screen.getByText('Adjuntar imágenes no está disponible todavía.')).toBeInTheDocument();
  });
});

describe('10 · invariantes de layout para 390×844 y 1280×800', () => {
  it('el hilo es una columna de altura fija con scroller propio y el composer queda anclado', () => {
    const shell = read('components/v2/ChatShell.tsx');
    expect(shell).toContain("fixed inset-0 z-overlay flex h-[100dvh]");
    expect(shell).toContain("hidden md:flex");
    expect(shell).toContain('bg-canvas');
    const parts = read('components/v2/ChatParts.tsx');
    expect(parts).toMatch(/pb-safe shrink-0 border-t/);
    expect(parts).toContain('min-h-11 flex-1 resize-none');
    expect(read('routes/_app/chat/salas/$threadId.tsx')).toContain('h-full overflow-y-auto');
    // Medición real de ambos viewports: evidence/chat-visual-port-r1/port.json
  });
});

describe('11 · accesibilidad del hilo y del composer', () => {
  it('semántica de lista, foco inicial del encabezado y orden de secciones', async () => {
    render(
      <>
        <ChatTabs />
        <ThreadHeader title="Sala" back="/chat/salas" />
        <MessageList messages={[message()]} />
      </>,
    );
    const list = screen.getByRole('list', { name: 'Mensajes' });
    const row = list.querySelector('li[data-message-id]')!;
    expect(row).toHaveAttribute('tabindex', '-1');
    expect(row.querySelector('[data-chat-bubble]')).not.toBeNull();
    expect(screen.getByRole('navigation', { name: 'Secciones de chat' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Salas' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { level: 1, name: 'Sala' })).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Volver' })).toHaveAttribute('href', '/chat/salas');
  });

  it('el composer etiqueta el campo, describe el envío por teclado y anuncia el error', async () => {
    const send = vi.fn().mockResolvedValue({ ok: false, code: 'BACKEND_NOT_READY', message: 'No disponible', retryable: false });
    render(<Composer onSend={send} />);
    const area = screen.getByLabelText('Mensaje');
    expect(area).toHaveAttribute('aria-describedby', 'composer-hint');
    expect(screen.getByText('Pulsa Enter para enviar y Mayús más Enter para escribir una línea nueva.')).toBeInTheDocument();
    fireEvent.change(area, { target: { value: 'Hola' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await screen.findByRole('alert');
    expect(area.getAttribute('aria-describedby')).toBe('composer-error composer-hint');
  });
});
