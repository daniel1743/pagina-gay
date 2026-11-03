import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { AppProvider, ports } from '@/v2/runtime';
import { failure } from '@/contracts/runtime';
import type { PhotoPresentation } from '@/contracts/models';
import type { Operation, Ports } from '@/contracts/ports';
import { BlurredAvatar, PhotoControls } from '@/components/v2/PhotoPresentation';
import { REVEAL_COPY, asRevealState, canOpenOriginal, isOwnPhoto, revealStateOf } from '@/components/v2/reveal-state';

afterEach(async () => { await act(async () => {}); cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const HANDLE = 'pv:11111111-1111-4111-8111-111111111111';
const VERSION = '11111111-1111-4111-8111-111111111111';

function photo(overrides: Partial<Extract<PhotoPresentation, { kind: 'blurred' }>> = {}): PhotoPresentation {
  return {
    kind: 'blurred', alt: 'Foto de Marta', photoVersion: VERSION, presentationHandle: HANDLE,
    canRequestReveal: false, revealState: 'none', canOpenOriginal: false, ...overrides,
  };
}

/** Sólo los dos bytes de foto responden; todo lo demás sigue cerrado. */
function serveBytes(override: Partial<Record<Operation, unknown>> = {}) {
  const invoke = vi.spyOn(ports, 'invoke').mockImplementation((async (op: Operation) => {
    if (op === 'photo.readBlurred' || op === 'photo.readOriginal') {
      return override[op] ?? { ok: true, data: new Blob(['bytes'], { type: 'image/jpeg' }) };
    }
    return failure('BACKEND_NOT_READY');
  }) as unknown as Ports['invoke']);
  vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:photo'), revokeObjectURL: vi.fn() });
  return invoke;
}

const originalCalls = (invoke: ReturnType<typeof serveBytes>) =>
  invoke.mock.calls.filter(([op]) => op === 'photo.readOriginal');

// ------------------------------------------------------------------ desenfoque

describe('Foto desenfocada', () => {
  it('reads the blur by handle and gives the image an accessible name', async () => {
    const invoke = serveBytes();
    await renderSettled(<AppProvider><BlurredAvatar photo={photo()} name="Marta" /></AppProvider>);
    const image = await screen.findByRole('img', { name: 'Foto de Marta' });
    expect(image).toBeInTheDocument();
    expect(invoke.mock.calls.find(([op]) => op === 'photo.readBlurred')?.[1]).toEqual({ presentationHandle: HANDLE, photoVersion: VERSION });
    // El desenfoque nunca pide el original por su cuenta.
    expect(originalCalls(invoke)).toHaveLength(0);
  });

  it('announces a failed blur instead of hiding it inside role="img"', async () => {
    serveBytes({ 'photo.readBlurred': failure('FORBIDDEN') });
    await renderSettled(<AppProvider><BlurredAvatar photo={photo()} name="Marta" /></AppProvider>);
    expect(await screen.findByText('Contenido no disponible')).toBeInTheDocument();
    // Sin bytes no hay imagen: el panel no queda dentro de un `role="img"` mudo.
    expect(screen.queryByRole('img', { name: 'Foto de Marta' })).not.toBeInTheDocument();
  });

  it('marks the blurred read as busy while it loads', async () => {
    vi.spyOn(ports, 'invoke').mockImplementation(((() => new Promise(() => {}))) as Ports['invoke']);
    await renderSettled(<AppProvider><BlurredAvatar photo={photo()} name="Marta" /></AppProvider>);
    // Otras regiones de la página también cargan; aquí se mira la de la foto.
    const image = screen.getByRole('img', { name: 'Foto de Marta' });
    expect(image.querySelector('[aria-label="Cargando"]')).toHaveAttribute('aria-busy', 'true');
  });
});

// ------------------------------------------------------------- original ajeno

describe('Original de otra persona', () => {
  it('offers nothing to open without a grant', async () => {
    const invoke = serveBytes();
    await renderSettled(<AppProvider><PhotoControls profileId="marta" photo={photo()} refresh={() => {}} /></AppProvider>);
    expect(screen.getByText('Foto privada')).toBeInTheDocument();
    expect(screen.queryByText('Ver foto original')).not.toBeInTheDocument();
    expect(originalCalls(invoke)).toHaveLength(0);
  });

  it('never opens while pending, even if the snapshot still says canOpenOriginal', async () => {
    const invoke = serveBytes();
    await renderSettled(<AppProvider><PhotoControls profileId="marta" photo={photo({ revealState: 'pending', canOpenOriginal: true })} refresh={() => {}} /></AppProvider>);
    expect(screen.getByText('Solicitud de foto pendiente')).toBeInTheDocument();
    expect(screen.queryByText('Ver foto original')).not.toBeInTheDocument();
    expect(originalCalls(invoke)).toHaveLength(0);
  });

  it('opens the original only after the explicit action that a grant enables', async () => {
    const invoke = serveBytes();
    await renderSettled(<AppProvider><PhotoControls profileId="marta" photo={photo({ revealState: 'granted', canOpenOriginal: true })} refresh={() => {}} /></AppProvider>);
    expect(screen.getByText('Permiso concedido')).toBeInTheDocument();
    expect(originalCalls(invoke)).toHaveLength(0);
    fireEvent.click(screen.getByText('Ver foto original'));
    await screen.findByRole('dialog', { name: 'Foto compartida' });
    await waitFor(() => expect(originalCalls(invoke)).toHaveLength(1));
  });

  it('names a revoked permission and never opens it', async () => {
    const invoke = serveBytes();
    await renderSettled(<AppProvider><PhotoControls profileId="marta" photo={photo({ revealState: 'revoked' as never, canOpenOriginal: true })} refresh={() => {}} /></AppProvider>);
    expect(screen.getByText('Permiso retirado')).toBeInTheDocument();
    expect(screen.queryByText('Ver foto original')).not.toBeInTheDocument();
    expect(originalCalls(invoke)).toHaveLength(0);
  });

  it('names an invalidated permission without pretending it was revoked', async () => {
    const invoke = serveBytes();
    await renderSettled(<AppProvider><PhotoControls profileId="marta" photo={photo({ revealState: 'invalidated' as never, canOpenOriginal: true })} refresh={() => {}} /></AppProvider>);
    expect(screen.getByText('Permiso no vigente')).toBeInTheDocument();
    expect(screen.queryByText('Permiso retirado')).not.toBeInTheDocument();
    expect(screen.queryByText('Ver foto original')).not.toBeInTheDocument();
    expect(originalCalls(invoke)).toHaveLength(0);
  });
});

// ------------------------------------------------------------ original propio

describe('Original propio (D-PHOTO-SELF-01)', () => {
  const own = photo({ revealState: 'none', canOpenOriginal: true, canRequestReveal: false });

  it('owner opens the own photo without any grant', async () => {
    const invoke = serveBytes();
    await renderSettled(<AppProvider><PhotoControls profileId="yo" photo={own} refresh={() => {}} /></AppProvider>);
    expect(screen.getByText('Tu foto')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Ver foto original'));
    const dialog = await screen.findByRole('dialog', { name: 'Tu foto' });
    await waitFor(() => expect(originalCalls(invoke)).toHaveLength(1));
    expect(await screen.findByRole('img', { name: 'Foto de Marta' })).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });

  it('does not describe the own photo as private', async () => {
    serveBytes();
    await renderSettled(<AppProvider><PhotoControls profileId="yo" photo={own} refresh={() => {}} /></AppProvider>);
    expect(screen.queryByText('Foto privada')).not.toBeInTheDocument();
  });

  it('invents no grant: the request mutation is never called', async () => {
    const invoke = serveBytes();
    await renderSettled(<AppProvider><PhotoControls profileId="yo" photo={own} refresh={() => {}} /></AppProvider>);
    fireEvent.click(screen.getByText('Ver foto original'));
    await waitFor(() => expect(originalCalls(invoke)).toHaveLength(1));
    expect(invoke.mock.calls.some(([op]) => op === 'photo.requestReveal')).toBe(false);
    expect(screen.queryByText('Solicitar ver foto')).not.toBeInTheDocument();
  });

  it('the self rule is exactly owner + no reveal, and it does not leak to viewers', () => {
    expect(isOwnPhoto(own)).toBe(true);
    expect(isOwnPhoto(photo({ revealState: 'none', canOpenOriginal: false }))).toBe(false);
    expect(canOpenOriginal(own)).toBe(true);
    expect(canOpenOriginal(photo({ revealState: 'granted', canOpenOriginal: true }))).toBe(true);
    for (const state of ['pending', 'rejected', 'revoked', 'invalidated', 'expired'] as const) {
      expect(canOpenOriginal(photo({ revealState: state as never, canOpenOriginal: true })), state).toBe(false);
    }
  });
});

// --------------------------------------------------- teclado y lector de pantalla

describe('Teclado y lector de pantalla', () => {
  it('the open action is a real focusable button and focus comes back after closing', async () => {
    serveBytes();
    await renderSettled(<AppProvider><PhotoControls profileId="yo" photo={photo({ revealState: 'none', canOpenOriginal: true })} refresh={() => {}} /></AppProvider>);
    const open = screen.getByRole('button', { name: 'Ver foto original' });
    expect(open.tagName).toBe('BUTTON');
    expect(open).not.toBeDisabled();
    open.focus();
    // Enter sobre un <button> nativo dispara click: es el mismo camino que el ratón.
    fireEvent.click(open);
    await screen.findByRole('dialog', { name: 'Tu foto' });
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    await waitFor(() => expect(document.activeElement).toBe(open));
  });

  it('keeps each state in the copy map distinct', () => {
    const labels = (['none', 'pending', 'granted', 'rejected', 'revoked', 'invalidated', 'expired'] as const).map((s) => REVEAL_COPY[s].label);
    expect(new Set(labels).size).toBe(7);
    expect(REVEAL_COPY.revoked.label).not.toBe(REVEAL_COPY.invalidated.label);
  });
});

// ---------------------------------------------------------------- siete estados

describe('Reconciliación de estados', () => {
  it('normalizes what the server sends and never guesses', () => {
    expect(asRevealState('granted')).toBe('granted');
    expect(asRevealState('invalidated')).toBe('invalidated');
    expect(asRevealState(undefined)).toBe('none');
    expect(asRevealState('algo_nuevo')).toBe('none');
  });

  it('derives expired from expiresAt because the server keeps the row granted', () => {
    const now = Date.parse('2026-10-29T12:00:00Z');
    expect(revealStateOf({ state: 'granted', expiresAt: '2026-10-28T12:00:00Z' }, now)).toBe('expired');
    expect(revealStateOf({ state: 'granted', expiresAt: '2026-10-30T12:00:00Z' }, now)).toBe('granted');
    // Sin `expiresAt` no se inventa caducidad: el contrato no lo declara todavía.
    expect(revealStateOf({ state: 'granted' }, now)).toBe('granted');
    expect(revealStateOf({ state: 'granted', expiresAt: 'no-es-fecha' }, now)).toBe('granted');
    expect(revealStateOf({ state: 'pending', expiresAt: '2026-10-01T00:00:00Z' }, now)).toBe('pending');
  });
});

// --------------------------------------------------------------- sin filtraciones

describe('Nada de la capa privada llega al DOM', () => {
  it('shows no signed URL, bucket or storage path in blur or original', async () => {
    serveBytes();
    await renderSettled(<AppProvider><PhotoControls profileId="yo" photo={photo({ revealState: 'none', canOpenOriginal: true })} refresh={() => {}} /></AppProvider>);
    fireEvent.click(screen.getByText('Ver foto original'));
    await screen.findByRole('dialog', { name: 'Tu foto' });
    await waitFor(() => expect(screen.getByRole('img', { name: 'Foto de Marta' })).toBeInTheDocument());
    const html = document.body.innerHTML;
    expect(html).not.toMatch(/profile-original|profile-blurred|supabase\.co|storage\/v1|signedURL|expiresIn/i);
    expect(html).not.toMatch(/token=[A-Za-z0-9._-]{20,}/);
    // El handle opaco sí puede aparecer; la ruta del objeto, no.
    expect(html).not.toMatch(/\.(jpe?g|png|webp)\b/i);
  });
});

// ------------------------------------------------------------------- 390 y 1280

describe('390 y 1280', () => {
  it.each([390, 1280])('renders the same accessible markup at %ipx with no fixed width', async (width) => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: width >= 640 && query.includes('min-width'), media: query, onchange: null,
      addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
    }));
    Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width });
    serveBytes();
    await renderSettled(<AppProvider><PhotoControls profileId="yo" photo={photo({ revealState: 'none', canOpenOriginal: true })} refresh={() => {}} /></AppProvider>);
    fireEvent.click(screen.getByText('Ver foto original'));
    await screen.findByRole('dialog', { name: 'Tu foto' });
    const img = await screen.findByRole('img', { name: 'Foto de Marta' });
    // Fluida: sin ancho fijo, contenida por alto y sin deformar.
    expect(img.className).toContain('w-full');
    expect(img.className).toContain('object-contain');
    expect(img.getAttribute('width')).toBeNull();
    expect(img.getAttribute('height')).toBeNull();
    expect(img.style.width).toBe('');
  });
});
