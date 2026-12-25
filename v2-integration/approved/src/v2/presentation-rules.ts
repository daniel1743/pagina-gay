import type { AuthSession, MessageVM, OnboardingState } from '@/contracts/models';

export function sessionDestination(status: AuthSession['status']) {
  if (status === 'eligible' || status === 'read_only') return '/ahora';
  if (status === 'bootstrap') return '/incorporacion';
  if (status === 'signed_out') return '/entrar';
  return null;
}
/**
 * The "Edad y normas vigentes" step is visually complete only when BOTH real
 * requirements (`age` AND `policy`) are satisfied with a non-null required
 * version. Missing keys or versions mean pending; no invented combined key.
 */
export function agePolicyComplete(state: OnboardingState) {
  const age = state.requirements.find((r) => r.key === 'age');
  const policy = state.requirements.find((r) => r.key === 'policy');
  return Boolean(age?.satisfied && age.requiredVersion && policy?.satisfied && policy.requiredVersion);
}
export function policyVersions(state: OnboardingState) {
  const policyVersion = state.requirements.find((r) => r.key === 'policy')?.requiredVersion;
  const ageRuleVersion = state.requirements.find((r) => r.key === 'age')?.requiredVersion;
  return policyVersion && ageRuleVersion ? { policyVersion, ageRuleVersion } : null;
}
export function receivedIds(messages: MessageVM[], conversationId: string) {
  return [...new Set(messages.filter((m) => !m.isOwn && m.conversationId === conversationId).map((m) => m.id))];
}