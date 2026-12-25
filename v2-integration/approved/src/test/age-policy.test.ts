import { describe, expect, it } from 'vitest';
import { agePolicyComplete } from '@/v2/presentation-rules';
import type { OnboardingState } from '@/contracts/models';

function state(requirements: OnboardingState['requirements']): OnboardingState {
  return { stage: 'age_policy', requirements, photoOperationId: null, photoVersion: null, canRetry: true, canComplete: false, error: null };
}

describe('age and policy visual completion', () => {
  it('age_and_policy_both_required', () => {
    const both = state([
      { key: 'age', satisfied: true, requiredVersion: 'age-v1' },
      { key: 'policy', satisfied: true, requiredVersion: 'policy-v1' },
    ]);
    expect(agePolicyComplete(both)).toBe(true);
  });
  it('missing_age_means_pending', () => {
    expect(agePolicyComplete(state([{ key: 'policy', satisfied: true, requiredVersion: 'policy-v1' }]))).toBe(false);
  });
  it('missing_policy_means_pending', () => {
    expect(agePolicyComplete(state([{ key: 'age', satisfied: true, requiredVersion: 'age-v1' }]))).toBe(false);
  });
  it('missing_required_version_means_pending', () => {
    expect(agePolicyComplete(state([
      { key: 'age', satisfied: true, requiredVersion: null },
      { key: 'policy', satisfied: true, requiredVersion: 'policy-v1' },
    ]))).toBe(false);
  });
  it('unsatisfied requirement means pending', () => {
    expect(agePolicyComplete(state([
      { key: 'age', satisfied: false, requiredVersion: 'age-v1' },
      { key: 'policy', satisfied: true, requiredVersion: 'policy-v1' },
    ]))).toBe(false);
  });
});
