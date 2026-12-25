import { describe, expect, it, vi } from 'vitest';
import type { Ports } from '@/contracts/ports';
import type { SupabaseRest } from '@/v2/supabase-rest';
import { attachOnboardingPorts } from '@/v2/onboarding-ports';

function harness(response: unknown) {
  const rpc = vi.fn(async () => ({ ok: true as const, data: response }));
  const rest = { rpc, configured: true, target: null, denial: null, request: vi.fn() } as unknown as SupabaseRest;
  const base = {
    subscribe: vi.fn(),
    invoke: vi.fn(),
  } as unknown as Ports;
  return { ports: attachOnboardingPorts(base, { rest, accessToken: () => 'signed-token' }), rpc };
}

describe('legal receipt contract', () => {
  it('maps an independent server receipt without trusting client versions', async () => {
    const { ports, rpc } = harness({
      acceptance_id: 'receipt-1',
      document_type: 'terms',
      document_version: 'terms-v1',
      accepted_at: '2026-12-22T00:00:00.000Z',
    });

    const result = await ports.invoke('legal.acceptDocument', {
      documentType: 'terms',
      clientMutationId: 'mutation-1234',
    }, { scopeRevision: 'test' });

    expect(result).toEqual({
      ok: true,
      data: {
        acceptanceId: 'receipt-1',
        documentType: 'terms',
        documentVersion: 'terms-v1',
        acceptedAt: '2026-12-22T00:00:00.000Z',
      },
    });
    expect(rpc).toHaveBeenCalledWith('legal_accept_document', {
      p_document_type: 'terms',
      p_client_mutation_id: 'mutation-1234',
    }, 'signed-token', undefined);
  });

  it('rejects an unsupported document before touching the network', async () => {
    const { ports, rpc } = harness({});
    const result = await ports.invoke('legal.acceptDocument', {
      documentType: 'draft',
      clientMutationId: 'mutation-1234',
    } as never, { scopeRevision: 'test' });
    expect(result.ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});
