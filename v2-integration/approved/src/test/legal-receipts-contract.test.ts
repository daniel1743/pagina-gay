import { describe, expect, it, vi } from 'vitest';
import type { Ports } from '@/contracts/ports';
import type { SupabaseRest } from '@/v2/supabase-rest';
import { attachOnboardingPorts, reconcileRegistrationLegal } from '@/v2/onboarding-ports';

const token = `h.${Buffer.from(JSON.stringify({ role: 'authenticated', sub: 'user-a' })).toString('base64url')}.s`;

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
      document_version: '1.0',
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
        documentVersion: '1.0',
        acceptedAt: '2026-12-22T00:00:00.000Z',
      },
    });
    expect(rpc).toHaveBeenCalledWith('legal_accept_document', {
      p_document_type: 'terms',
      p_acceptance_source: 'onboarding',
      p_client_mutation_id: 'mutation-1234',
    }, 'signed-token', undefined);
  });

  it('maps the canonical state and reconciles norms to community_policy', async () => {
    const { ports, rpc } = harness({
      documents: [
        { documentType: 'norms', required: true, currentVersion: '1.0', declared: true, accepted: true },
        { documentType: 'terms', required: true, currentVersion: '1.0', declared: true, accepted: false },
      ],
      complete: false,
    });
    const result = await ports.invoke('legal.getAcceptanceState', undefined, { scopeRevision: 'test' });
    expect(result).toEqual({
      ok: true,
      data: {
        documents: [
          { documentType: 'community_policy', required: true, currentVersion: '1.0', declared: true, accepted: true },
          { documentType: 'terms', required: true, currentVersion: '1.0', declared: true, accepted: false },
        ],
        complete: false,
      },
    });
    expect(rpc).toHaveBeenCalledWith('legal_acceptance_state', {}, 'signed-token', undefined);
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

  it('reconciles pending registration with server versions, bearer identity and idempotent ids', async () => {
    const ageState = {
      stage: 'age_policy',
      requirements: [
        { key: 'age', satisfied: true, requiredVersion: 'age-v2' },
        { key: 'policy', satisfied: false, requiredVersion: 'policy-v3' },
      ],
      photoOperationId: null,
      photoVersion: null,
      canRetry: true,
      canComplete: false,
      error: null,
      sessionState: 'BOOTSTRAP',
    };
    const legalState = {
      documents: [
        { documentType: 'terms', required: true, currentVersion: '1.0', declared: true, accepted: true },
        { documentType: 'privacy', required: true, currentVersion: '1.0', declared: true, accepted: true },
        { documentType: 'community_policy', required: true, currentVersion: '1.0', declared: true, accepted: true },
      ],
      complete: true,
    };
    const rpc = vi.fn(async (name: string, body?: Record<string, unknown>) => {
      if (name === 'onboarding_get_state') return { ok: true as const, data: { ...ageState, requirements: ageState.requirements.map((item) => ({ ...item, satisfied: false })) } };
      if (name === 'onboarding_accept_policy_age') return { ok: true as const, data: ageState };
      if (name === 'legal_accept_document') return { ok: true as const, data: { acceptance_id: `receipt-${String(body?.p_document_type)}`, document_type: body?.p_document_type, document_version: '1.0', accepted_at: '2026-12-27T00:00:00.000Z' } };
      if (name === 'legal_acceptance_state') return { ok: true as const, data: legalState };
      return { ok: false as const, code: 'NOT_FOUND' as const, message: 'unexpected', retryable: false };
    });
    const rest = { rpc, configured: true, target: null, denial: null, request: vi.fn() } as unknown as SupabaseRest;

    const result = await reconcileRegistrationLegal(rest, token, {
      schema: 1,
      nonce: 'nonce-1234567890',
      adult: true,
      documents: ['terms', 'privacy', 'community_policy'],
    });

    expect(result).toEqual({ ok: true, data: { confirmed: true } });
    expect(rpc).toHaveBeenNthCalledWith(1, 'onboarding_get_state', {}, token, undefined);
    expect(rpc).toHaveBeenNthCalledWith(2, 'onboarding_accept_policy_age', {
      p_policy_version: 'policy-v3',
      p_age_rule_version: 'age-v2',
      p_age_attestation: true,
      p_client_mutation_id: 'registration:user-a:nonce-1234567890:age',
    }, token, undefined);
    expect(rpc).toHaveBeenNthCalledWith(3, 'legal_accept_document', expect.objectContaining({ p_document_type: 'terms', p_acceptance_source: 'registration', p_client_mutation_id: 'registration:user-a:nonce-1234567890:terms' }), token, undefined);
    expect(rpc).toHaveBeenNthCalledWith(4, 'legal_accept_document', expect.objectContaining({ p_document_type: 'privacy', p_acceptance_source: 'registration', p_client_mutation_id: 'registration:user-a:nonce-1234567890:privacy' }), token, undefined);
    expect(rpc).toHaveBeenNthCalledWith(5, 'legal_accept_document', expect.objectContaining({ p_document_type: 'community_policy', p_acceptance_source: 'registration', p_client_mutation_id: 'registration:user-a:nonce-1234567890:community_policy' }), token, undefined);
    expect(rpc).toHaveBeenNthCalledWith(6, 'legal_acceptance_state', {}, token, undefined);
  });
});
