import { describe, expect, it } from 'vitest';
import { effectiveAvailability, evaluateAvailability, manifestFeature, type ManifestFeature } from '@/v2/capability';
import manifest from '@/contracts/capabilities.json';

const certified: ManifestFeature = {
  operation: 'test.operation',
  group: 'test',
  classification: 'CERTIFIED_AVAILABLE',
  available: true,
  reasonCode: null,
  evidence: 'test-evidence',
};

describe('centralized certified availability', () => {
  it('entity canLike true and operation unavailable means no operational like', () => {
    const feature: ManifestFeature = { ...certified, classification: 'NOT_IMPLEMENTED_YET', available: false, evidence: null };
    expect(evaluateAvailability(feature, { entityAllows: true }).allowed).toBe(false);
  });
  it('operation available and entity canLike false means no like', () => {
    const decision = evaluateAvailability(certified, { entityAllows: false });
    expect(decision).toEqual({ allowed: false, reason: 'entity_denied' });
  });
  it('operation and entity allowed means action visible in isolated test harness', () => {
    expect(evaluateAvailability(certified, { entityAllows: true, scopeValid: true })).toEqual({ allowed: true });
  });
  it('certified but missing evidence fails closed', () => {
    expect(evaluateAvailability({ ...certified, evidence: null }).allowed).toBe(false);
  });
  it('invalid scope fails closed', () => {
    expect(evaluateAvailability(certified, { entityAllows: true, scopeValid: false })).toEqual({ allowed: false, reason: 'invalid_scope' });
  });
  it('unknown operation fails closed', () => {
    expect(effectiveAvailability('not.a.real.operation').allowed).toBe(false);
  });
  // La regla que sobrevive a cualquier certificación: nada se vuelve operable
  // sin entrada certificada con evidencia. El conjunto abierto se fija aparte
  // para que ampliarlo exija decirlo aquí.
  it('static manifest keeps every canonical operation fail-closed unless certified with evidence', () => {
    for (const f of (manifest as { features: { operation: string }[] }).features) {
      const feature = manifestFeature(f.operation);
      expect(feature, f.operation).not.toBeNull();
      if (!effectiveAvailability(f.operation).allowed) continue;
      expect(feature?.classification, f.operation).toBe('CERTIFIED_AVAILABLE');
      expect(feature?.available, f.operation).toBe(true);
      expect(feature?.evidence, f.operation).not.toBeNull();
    }
  });

  it('only the operations certified by their own gate are operational', () => {
    const allowed = (manifest as { features: { operation: string }[] }).features
      .map((f) => f.operation)
      .filter((operation) => effectiveAvailability(operation).allowed);
    // `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1` certifica el ciclo de
    // foto completo; `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` certifica
    // sesión, reglas y onboarding con evidencia viva en QA.
    expect(allowed.sort()).toEqual([
      'app.getRules',
      'auth.getState',
      'auth.signIn',
      'auth.signOut',
      'auth.signUp',
      'onboarding.acceptPolicyAge',
      'onboarding.complete',
      'onboarding.getState',
      'people.list',
      'photo.activate',
      'photo.beginUpload',
      'photo.cancel',
      'photo.getOperation',
      'photo.getRules',
      'photo.readBlurred',
      'photo.readOriginal',
      'photo.upload',
      'profile.get',
      'profile.getOwn',
      'profile.updateOwn',
      'rooms.list',
      'rooms.listMessages',
      'rooms.send',
      'safety.block',
      'safety.report',
      'safety.unblock',
    ]);
  });
});
