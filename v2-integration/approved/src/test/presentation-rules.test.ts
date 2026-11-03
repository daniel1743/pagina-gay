import { describe, expect, it } from 'vitest';
import type { MessageVM, OnboardingState } from '@/contracts/models';
import { policyVersions, receivedIds, sessionDestination } from '@/v2/presentation-rules';

describe('Eligibility presentation', () => {
  it('allows eligible and read-only to enter Ahora', () => expect(sessionDestination('eligible')).toBe('/ahora'));
  it('lets a read-only account browse Ahora', () => expect(sessionDestination('read_only')).toBe('/ahora'));
  it('sends signed out to entry', () => expect(sessionDestination('signed_out')).toBe('/entrar'));
  it('restricts bootstrap to own onboarding', () => expect(sessionDestination('bootstrap')).toBe('/incorporacion'));
  it.each(['loading', 'anonymous_denied', 'blocked', 'error'] as const)('never enters the product for %s', (state) => expect(sessionDestination(state)).toBeNull());
});
describe('Policy versions', () => {
  const state: OnboardingState = { stage: 'age_policy', requirements: [], photoOperationId: null, photoVersion: null, canRetry: false, canComplete: false, error: null };
  it('does not invent versions if missing', () => expect(policyVersions(state)).toBeNull());
  it('uses both required versions supplied by state', () => expect(policyVersions({ ...state, requirements: [{ key: 'policy', requiredVersion: 'policy-server-v3', satisfied: false }, { key: 'age', requiredVersion: 'age-server-v2', satisfied: false }] })).toEqual({ policyVersion: 'policy-server-v3', ageRuleVersion: 'age-server-v2' }));
});
describe('Receipt IDs', () => {
  const message: MessageVM = { id: 'received', clientId: null, conversationId: 'consented', roomId: null, author: { authorDisplayName: 'Test only', authorAvatarPresentation: { kind: 'none', alt: '', photoVersion: null }, authorProfileId: null, attribution: 'historical_snapshot', canOpenAuthorProfile: false, canRequestPrivateChat: false, canStartPrivateChat: false }, content: 'Test only', media: null, createdAt: '2026-10-22T00:00:00Z', editedAt: null, isOwn: false, canRemove: false, canReport: false, reply: null, receipt: 'unknown' };
  it('excludes own messages', () => expect(receivedIds([{ ...message, isOwn: true }], 'consented')).toEqual([]));
  it('excludes messages from other conversations', () => expect(receivedIds([message], 'other')).toEqual([]));
  it('only acknowledges received unique IDs', () => expect(receivedIds([message, message], 'consented')).toEqual(['received']));
});