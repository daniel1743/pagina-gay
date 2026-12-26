import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { AppProvider, ports, useApp, useMutation } from '@/v2/runtime';
import { EligibilityGate } from '@/components/v2/EligibilityGate';
import { PhotoPipeline } from '@/components/v2/PhotoPipeline';
import { failure } from '@/contracts/runtime';
import type { AuthSession, PhotoOperation, PhotoPresentation } from '@/contracts/models';
import type { Ports } from '@/contracts/ports';
import { PhotoControls, BlurredAvatar } from '@/components/v2/PhotoPresentation';
import { useOp } from '@/v2/runtime';

const navigate = vi.fn();
/**
 * Las capacidades se encienden y se apagan por prueba: el estado apagado es el de
 * producción. `denied` permite apagar UNA operación y dejar el resto encendidas,
 * que es el único modo de comprobar los estados intermedios del servicio de foto.
 */
const capability = vi.hoisted(() => ({ allowed: true, denied: new Set<string>() }));
vi.mock('@/v2/capability', () => ({ useCapability: (op: string, entity = true) => ({ allowed: capability.allowed && entity && !capability.denied.has(op) }) }));
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  Link: ({ children, to }: { children: React.ReactNode; to?: string }) => (
    <button type="button" onClick={() => navigate({ to })}>{children}</button>
  ),
}));
afterEach(async () => { await act(async () => {}); capability.allowed = true; capability.denied.clear(); cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); navigate.mockClear(); });
const eligible: AuthSession = { status: 'eligible', ownProfileId: 'test-only', scopeRevision: 'server-1', onboarding: null };
describe('Auth gate flows (test-only adapter)', () => {
  it.each(['signed_out', 'anonymous_denied', 'bootstrap', 'error'] as const)('does not render business data for %s', async (status) => {
    vi.spyOn(ports, 'invoke').mockResolvedValue({ ok: true, data: { ...eligible, status } });
    await renderSettled(<AppProvider><EligibilityGate><p>PRIVATE_TEST_SENTINEL</p></EligibilityGate></AppProvider>);
    await waitFor(() => expect(screen.queryByLabelText('Cargando')).not.toBeInTheDocument());
    expect(screen.queryByText('PRIVATE_TEST_SENTINEL')).not.toBeInTheDocument();
    if (status === 'signed_out') expect(navigate).toHaveBeenCalledWith({ to: '/entrar', replace: true });
    if (status === 'bootstrap') expect(navigate).toHaveBeenCalledWith({ to: '/incorporacion', replace: true });
  });
  it('renders product only after eligible is confirmed', async () => {
    vi.spyOn(ports, 'invoke').mockResolvedValue({ ok: true, data: eligible });
    await renderSettled(<AppProvider><EligibilityGate><p>PRIVATE_TEST_SENTINEL</p></EligibilityGate></AppProvider>);
    expect(await screen.findByText('PRIVATE_TEST_SENTINEL')).toBeInTheDocument();
  });
});
describe('Stable retries and scoped failures', () => {
  it('retains mutation ID on retry for the same payload', async () => {
    const invoke = vi.spyOn(ports, 'invoke').mockResolvedValue(failure('SERVICE_ERROR', true));
    function Harness() { const m = useMutation('requests.cancel'); return <button onClick={() => { void m.run({ requestId: 'test-request', expectedRevision: 'real-revision' }); }}>Retry</button>; }
    await renderSettled(<AppProvider><Harness /></AppProvider>);
    fireEvent.click(screen.getByText('Retry'));
    await waitFor(() => expect(invoke.mock.calls.filter(([op]) => op === 'requests.cancel')).toHaveLength(1));
    fireEvent.click(screen.getByText('Retry'));
    await waitFor(() => expect(invoke.mock.calls.filter(([op]) => op === 'requests.cancel')).toHaveLength(2));
    const calls = invoke.mock.calls.filter(([op]) => op === 'requests.cancel');
    expect(calls[0]?.[1]).toEqual(calls[1]?.[1]);
    expect(calls[0]?.[1]).toEqual(expect.objectContaining({ expectedRevision: 'real-revision', clientMutationId: expect.any(String) }));
  });
});
describe('Photo pipeline (test-only certified-shaped responses)', () => {
  it('uploads bytes, activates in the same gesture and never re-activates from the ready screen', async () => {
    const photo: PhotoOperation = { operationId: 'server-operation', photoVersion: 'server-photo', state: 'pending_upload', presentation: { kind: 'none', alt: '', photoVersion: null }, error: null };
    const invoke = vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
      if (op === 'auth.getState') return { ok: true, data: eligible };
      if (op === 'photo.getRules') return { ok: true, data: { revision: 'test-rule', recipeVersion: 'test-recipe', mimeTypes: ['image/png'], maxBytes: 1000, minWidth: 1, minHeight: 1, maxPixels: 100 } };
      if (op === 'onboarding.getState') return { ok: true, data: { stage: 'photo', requirements: [], photoOperationId: null, photoVersion: 'previous-server-photo', canRetry: true, canComplete: false, error: null } };
      if (op === 'photo.beginUpload') return { ok: true, data: photo };
      if (op === 'photo.upload') return { ok: true, data: photo };
      if (op === 'photo.activate') return { ok: true, data: { ...photo, state: 'processing' } };
      if (op === 'photo.getOperation') return { ok: true, data: { ...photo, state: 'ready' } };
      return failure('BACKEND_NOT_READY');
    }) as Ports['invoke']);
    vi.stubGlobal('createImageBitmap', async () => ({ width: 2, height: 2, close: () => {} }));
    await renderSettled(<AppProvider><PhotoPipeline /></AppProvider>);
    const input = await screen.findByLabelText('Subir mi fotografía', { selector: 'input[type="file"]' });
    fireEvent.change(input, { target: { files: [new File(['test-bytes'], 'test.png', { type: 'image/png' })] } });
    await screen.findByText('test.png');
    expect(invoke.mock.calls.some(([op]) => op === 'photo.activate')).toBe(false);

    fireEvent.click(screen.getByText('Confirmar y subir fotografía'));
    await screen.findByText('Preparando versión desenfocada…');
    expect(screen.queryByText('Continuar')).not.toBeInTheDocument();
    expect(invoke.mock.calls.find(([op]) => op === 'photo.upload')?.[1]).toEqual(expect.objectContaining({ operationId: 'server-operation', bytes: expect.any(Blob) }));
    const order = invoke.mock.calls.map(([op]) => op).filter((op) => op === 'photo.upload' || op === 'photo.activate');
    expect(order).toEqual(['photo.upload', 'photo.activate']);
    expect(invoke.mock.calls.find(([op]) => op === 'photo.activate')?.[1]).toEqual(expect.objectContaining({ operationId: 'server-operation', expectedPhotoVersion: 'previous-server-photo' }));

    fireEvent.click(screen.getByText('Verificar estado'));
    fireEvent.click(await screen.findByText('Continuar'));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/chat/salas' }));
    // «Continuar» sólo confirma el `ready` ya obtenido: no reactiva con una
    // versión esperada que ya dejó de ser la vigente.
    expect(invoke.mock.calls.filter(([op]) => op === 'photo.activate')).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it('explains why the photo picker is off instead of leaving a silent disabled control', async () => {
    capability.allowed = false;
    vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
      if (op === 'auth.getState') return { ok: true, data: eligible };
      if (op === 'photo.getRules') return { ok: true, data: { revision: 'test-rule', recipeVersion: 'test-recipe', mimeTypes: ['image/png'], maxBytes: 7340032, minWidth: 400, minHeight: 400, maxPixels: 40000000 } };
      if (op === 'onboarding.getState') return { ok: true, data: { stage: 'photo', requirements: [], photoOperationId: null, photoVersion: null, canRetry: false, canComplete: false, error: null } };
      return failure('BACKEND_NOT_READY');
    }) as Ports['invoke']);
    await renderSettled(<AppProvider><PhotoPipeline /></AppProvider>);
    const notice = await screen.findByText('Esta opción se habilitará cuando el servicio de fotos esté disponible.');
    const picker = screen.getByRole('button', { name: 'Subir mi fotografía' });
    expect(picker).toBeDisabled();
    expect(picker).toHaveAttribute('aria-describedby', notice.id);
    // el control real (el input) describe igual: el lector de pantalla no depende del botón apagado
    expect(screen.getByLabelText('Subir mi fotografía', { selector: 'input[type="file"]' })).toHaveAttribute('aria-describedby', notice.id);
  });
});

describe('Cambio de foto (alguien que ya está dentro)', () => {
  const photoRules = { revision: 'test-rule', recipeVersion: 'test-recipe', mimeTypes: ['image/png'], maxBytes: 7340032, minWidth: 400, minHeight: 400, maxPixels: 40000000 };
  const complete = { stage: 'complete' as const, requirements: [], photoOperationId: null, photoVersion: 'v-old', canRetry: false, canComplete: true, error: null };

  it('no dice «aún no tienes foto» a quien sólo viene a cambiarla', async () => {
    vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
      if (op === 'photo.getRules') return { ok: true, data: photoRules };
      if (op === 'onboarding.getState') return { ok: true, data: complete };
      return failure('BACKEND_NOT_READY');
    }) as Ports['invoke']);
    await renderSettled(<AppProvider><PhotoPipeline /></AppProvider>);
    expect(await screen.findByText('Cambiar mi fotografía')).toBeInTheDocument();
    expect(screen.queryByText('Aún no tienes foto.')).not.toBeInTheDocument();
    expect(screen.queryByText('Sin foto no puedes entrar en Chactivo.')).not.toBeInTheDocument();
  });

  it('guarda la foto nueva y vuelve al perfil, no a la incorporación', async () => {
    const result: PhotoOperation = { operationId: 'change-op', photoVersion: 'v-new', state: 'ready', presentation: { kind: 'none', alt: '', photoVersion: null }, error: null };
    vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
      if (op === 'photo.getRules') return { ok: true, data: photoRules };
      if (op === 'onboarding.getState') return { ok: true, data: { ...complete, photoOperationId: 'change-op' } };
      if (op === 'photo.getOperation') return { ok: true, data: result };
      if (op === 'photo.activate') return { ok: true, data: result };
      return failure('BACKEND_NOT_READY');
    }) as Ports['invoke']);
    await renderSettled(<AppProvider><PhotoPipeline /></AppProvider>);
    expect(await screen.findByText('¡Tu nueva fotografía quedó guardada!')).toBeInTheDocument();
    expect(screen.queryByText('Tu foto está lista.')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Volver'));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/perfil' }));
    expect(navigate).not.toHaveBeenCalledWith(expect.objectContaining({ to: '/incorporacion' }));
  });
});

describe('Estado listo sin salida', () => {
  it('explica por qué no se puede continuar en vez de dejar la foto lista sin acción', async () => {
    capability.denied.add('photo.activate');
    const ready: PhotoOperation = { operationId: 'op-ready', photoVersion: 'v-new', state: 'ready', presentation: { kind: 'none', alt: '', photoVersion: null }, error: null };
    vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
      if (op === 'photo.getRules') return { ok: true, data: { revision: 'r', recipeVersion: 'r', mimeTypes: ['image/png'], maxBytes: 7340032, minWidth: 400, minHeight: 400, maxPixels: 40000000 } };
      if (op === 'onboarding.getState') return { ok: true, data: { stage: 'photo', requirements: [], photoOperationId: 'op-ready', photoVersion: null, canRetry: false, canComplete: false, error: null } };
      if (op === 'photo.getOperation') return { ok: true, data: ready };
      return failure('BACKEND_NOT_READY');
    }) as Ports['invoke']);
    await renderSettled(<AppProvider><PhotoPipeline /></AppProvider>);
    const note = await screen.findByText('Continuar se habilitará cuando el servicio de fotos esté disponible.');
    const button = screen.getByRole('button', { name: 'Continuar' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-describedby', note.id);
  });
});

describe('Photo handle lifecycle', () => {
  const photo: PhotoPresentation = { kind: 'blurred', alt: 'test-photo', photoVersion: 'v1', presentationHandle: 'opaque-test-handle', canRequestReveal: false, revealState: 'granted', canOpenOriginal: true };
  it('reads blur by handle and revokes its blob URL on version change and unmount', async () => {
    const create = vi.fn().mockReturnValue('blob:test-only');
    const revoke = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke });
    const invoke = vi.spyOn(ports, 'invoke').mockResolvedValue({ ok: true, data: new Blob(['test-only']) });
    const view = await renderSettled(<AppProvider><BlurredAvatar photo={photo} name="test" /></AppProvider>);
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(invoke.mock.calls.find(([op]) => op === 'photo.readBlurred')?.[1]).toEqual({ presentationHandle: 'opaque-test-handle', photoVersion: 'v1' });
    view.rerender(<AppProvider><BlurredAvatar photo={{ ...photo, photoVersion: 'v2', presentationHandle: 'new-opaque' }} name="test" /></AppProvider>);
    await waitFor(() => expect(revoke).toHaveBeenCalledWith('blob:test-only'));
    view.unmount();
    expect(invoke.mock.calls.some(([op]) => op === 'photo.readOriginal')).toBe(false);
  });
  it('never reads original until explicit action, and removes permission on revocation', async () => {
    vi.stubGlobal('URL', { createObjectURL: vi.fn().mockReturnValue('blob:original-test'), revokeObjectURL: vi.fn() });
    const invoke = vi.spyOn(ports, 'invoke').mockResolvedValue({ ok: true, data: new Blob(['test-only']) });
    const view = await renderSettled(<AppProvider><PhotoControls profileId="test-profile" photo={photo} refresh={() => {}} /></AppProvider>);
    expect(invoke.mock.calls.some(([op]) => op === 'photo.readOriginal')).toBe(false);
    fireEvent.click(screen.getByText('Ver foto original'));
    await waitFor(() => expect(invoke.mock.calls.some(([op]) => op === 'photo.readOriginal')).toBe(true));
    view.rerender(<AppProvider><PhotoControls profileId="test-profile" photo={{ ...photo, canOpenOriginal: false, revealState: 'none' }} refresh={() => {}} /></AppProvider>);
    expect(screen.queryByText('Ver foto original')).not.toBeInTheDocument();
    expect(screen.queryByAltText('test-photo')).not.toBeInTheDocument();
  });
});

describe('Actor isolation', () => {
  it('discards a populated resource immediately when host scope changes', async () => {
    vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => op === 'auth.getState' ? { ok: true, data: eligible } : { ok: true, data: { revision: 'actor-a-result' } }) as Ports['invoke']);
    function Harness() { const { bumpScope } = useApp(); const resource = useOp('app.getRules', undefined as never); return <><button onClick={bumpScope}>Change actor</button><span>{resource.data?.revision}</span></>; }
    await renderSettled(<AppProvider><Harness /></AppProvider>);
    await screen.findByText('actor-a-result');
    fireEvent.click(screen.getByText('Change actor'));
    expect(screen.queryByText('actor-a-result')).not.toBeInTheDocument();
    await act(async () => {});
  });
});
