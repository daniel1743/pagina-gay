import manifest from '@/contracts/capabilities.json';
import { failure } from '@/contracts/runtime';
import type { Operation, Ports, RequestContext, Stream } from '@/contracts/ports';
import type { Result } from '@/contracts/models';

/**
 * Centralized certified-availability layer (pure, no React).
 * While `app.getAvailability` is not certified, the STATIC manifest is the only
 * source of truth and everything fails closed. Never invents a remote endpoint.
 */
export type ManifestFeature = {
  operation: string;
  group: string;
  classification: 'CERTIFIED_AVAILABLE' | 'AVAILABLE_AFTER_BOUNDED_FIX' | 'NOT_IMPLEMENTED_YET' | 'NOT_NEEDED_V2';
  available: boolean;
  reasonCode: string | null;
  evidence: string | null;
};

const features = (manifest as { features: ManifestFeature[] }).features;
const byOperation = new Map(features.map((f) => [f.operation, f]));

export function manifestFeature(operation: string): ManifestFeature | null {
  return byOperation.get(operation) ?? null;
}

export type AvailabilityDenial =
  | 'unknown_operation'
  | 'not_certified'
  | 'unavailable'
  | 'no_evidence'
  | 'entity_denied'
  | 'invalid_scope';
export type CapabilityDecision = { allowed: true } | { allowed: false; reason: AvailabilityDenial };

/**
 * Effective rule: an action is operational only when the operation is
 * CERTIFIED_AVAILABLE with available=true and non-null evidence, the entity
 * capability allows the action, and the current scope is valid.
 */
export function evaluateAvailability(
  feature: ManifestFeature | null,
  options: { entityAllows?: boolean; scopeValid?: boolean } = {},
): CapabilityDecision {
  const { entityAllows = true, scopeValid = true } = options;
  if (!feature) return { allowed: false, reason: 'unknown_operation' };
  if (feature.classification !== 'CERTIFIED_AVAILABLE') return { allowed: false, reason: 'not_certified' };
  if (feature.available !== true) return { allowed: false, reason: 'unavailable' };
  if (feature.evidence == null) return { allowed: false, reason: 'no_evidence' };
  if (entityAllows !== true) return { allowed: false, reason: 'entity_denied' };
  if (!scopeValid) return { allowed: false, reason: 'invalid_scope' };
  return { allowed: true };
}

/** Manifest lookup + effective rule (fail-closed while remote availability is not certified). */
export type AvailabilityOptions = { entityAllows?: boolean; scopeValid?: boolean; input?: unknown };
export function requiredCapabilities(operation: string, input?: unknown): string[] {
  return operation === 'opin.list' && typeof input === 'object' && input !== null && 'mode' in input && input.mode === 'historical'
    ? ['opin.historical'] : [];
}
export function effectiveAvailability(
  operation: string,
  options: AvailabilityOptions = {},
  lookup: (name: string) => ManifestFeature | null = manifestFeature,
): CapabilityDecision {
  for (const name of [operation, ...requiredCapabilities(operation, options.input)]) {
    const decision = evaluateAvailability(lookup(name), options);
    if (!decision.allowed) return decision;
  }
  return { allowed: true };
}
export const realtimeCapability: Record<Stream['kind'], string> = {
  auth: 'realtime.auth', conversation: 'realtime.conversation', room: 'realtime.room',
  notifications: 'realtime.notifications', opin: 'realtime.opin', presence: 'realtime.presence',
  requests: 'realtime.requests', reveal: 'realtime.reveal',
};

/**
 * Global technical gate: wraps the production ports so EVERY operation, on
 * every surface (reads and mutations, including auth), fails closed unless the
 * manifest certifies it with evidence and the caller scope is valid. The
 * entity-capability check remains per surface (VM can* flags).
 */
export function gatePorts(inner: Ports, lookup: (name: string) => ManifestFeature | null = manifestFeature): Ports {
  return {
    ...inner,
    subscribe: (stream, callbacks, ctx) => {
      if (ctx.signal?.aborted) return failure('SESSION_CHANGED');
      const decision = effectiveAvailability(realtimeCapability[stream.kind], { scopeValid: ctx.scopeRevision.length > 0 }, lookup);
      if (!decision.allowed) return failure('BACKEND_NOT_READY');
      return inner.subscribe(stream, callbacks, ctx);
    },
    invoke: (op: Operation, input: never, ctx: RequestContext) => {
      // Session semantics take precedence over the availability gate.
      if (ctx?.signal?.aborted) return Promise.resolve(failure('SESSION_CHANGED') as Result<never>);
      const decision = effectiveAvailability(op, { input, scopeValid: typeof ctx?.scopeRevision === 'string' && ctx.scopeRevision.length > 0 }, lookup);
      if (!decision.allowed) return Promise.resolve(failure('BACKEND_NOT_READY') as Result<never>);
      return inner.invoke(op, input, ctx);
    },
  } as Ports;
}
