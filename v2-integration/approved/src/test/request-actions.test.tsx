import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import type { PersonVM, PrivateRequestVM } from '@/contracts/models';
import { AppProvider, ports } from '@/v2/runtime';
import { failure } from '@/contracts/runtime';
import { RequestActions } from '@/components/v2/RequestActions';
vi.mock('@/v2/capability', () => ({ useCapability: (_op: string, entity = true) => ({ allowed: entity }) }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span> }));
afterEach(async () => { await act(async () => {}); cleanup(); vi.restoreAllMocks(); });
const person: PersonVM = { id: 'test-person', displayName: 'Test only', bio: null, city: null, photo: { kind: 'none', alt: '', photoVersion: null }, presence: 'unknown', canOpenProfile: false, canRequestPrivateChat: false, canStartPrivateChat: false, canBlock: false, canReport: false };
const request: PrivateRequestVM = { id: 'received-request', direction: 'incoming', counterparty: person, status: 'pending', reasonCode: null, revision: 'server-revision', createdAt: '2026-10-22T00:00:00Z', expiresAt: null, conversationId: null, canAccept: true, canReject: true, canCancel: false };
describe('Request consent presentation', () => {
  it.each([['Aceptar', 'accept'], ['Rechazar', 'reject']])('sends %s with expected revision and mutation ID', async (label, decision) => {
    const invoke = vi.spyOn(ports, 'invoke').mockResolvedValue(failure('BACKEND_NOT_READY'));
    await renderSettled(<AppProvider><RequestActions request={request} refresh={() => {}} /></AppProvider>);
    fireEvent.click(screen.getByText(label ?? 'Aceptar'));
    await waitFor(() => expect(invoke.mock.calls.find(([op]) => op === 'requests.respond')?.[1]).toEqual(expect.objectContaining({ requestId: 'received-request', expectedRevision: 'server-revision', decision, clientMutationId: expect.any(String) })));
    expect(screen.queryByText('Abrir conversación')).not.toBeInTheDocument();
  });
  it('cancels only outgoing cancellable request', async () => {
    const invoke = vi.spyOn(ports, 'invoke').mockResolvedValue(failure('BACKEND_NOT_READY'));
    await renderSettled(<AppProvider><RequestActions request={{ ...request, direction: 'outgoing', canAccept: false, canReject: false, canCancel: true }} refresh={() => {}} /></AppProvider>);
    fireEvent.click(screen.getByText('Cancelar'));
    await waitFor(() => expect(invoke.mock.calls.find(([op]) => op === 'requests.cancel')?.[1]).toEqual(expect.objectContaining({ expectedRevision: 'server-revision', clientMutationId: expect.any(String) })));
  });
  it('does not expose conversation for pending status even with a supplied ID', async () => {
    await renderSettled(<AppProvider><RequestActions request={{ ...request, conversationId: 'unexpected-id' }} refresh={() => {}} /></AppProvider>);
    expect(screen.queryByText('Abrir conversación')).not.toBeInTheDocument();
  });
  it('opens only a legitimately accepted existing conversation', async () => {
    await renderSettled(<AppProvider><RequestActions request={{ ...request, status: 'accepted', conversationId: 'server-conversation', canAccept: false, canReject: false }} refresh={() => {}} /></AppProvider>);
    expect(screen.getByText('Abrir conversación')).toBeInTheDocument();
  });
});