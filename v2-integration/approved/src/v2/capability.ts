import type { ReactNode } from 'react';
import { createElement, Fragment } from 'react';
import type { Operation } from '@/contracts/ports';
import { useApp } from './runtime';
import {
  effectiveAvailability,
  evaluateAvailability,
  manifestFeature,
  type AvailabilityDenial,
  type CapabilityDecision,
  type ManifestFeature,
} from './availability';
import { StatePanel } from '@/components/v2/ui/StatePanel';

/**
 * React bindings for the centralized certified-availability layer.
 * The pure gate (manifest lookup, effective rule, global port gating) lives in
 * `@/v2/availability`; this module adds scope-aware hooks and the UI gate.
 */
export { effectiveAvailability, evaluateAvailability, manifestFeature };
export type { AvailabilityDenial, CapabilityDecision, ManifestFeature };

/** React binding: crosses the static manifest with the entity capability and current scope. */
export function useCapability(operation: Operation, entityAllows?: boolean, input?: unknown): CapabilityDecision {
  const { scopeRevision } = useApp();
  return effectiveAvailability(operation, { input, entityAllows, scopeValid: typeof scopeRevision === 'string' && scopeRevision.length > 0 });
}

/**
 * Gate for operational actions. When the capability is not effective it renders
 * an honest pending state (or nothing when `hide`), and never lets children
 * call the port as if it were operational.
 */
export function CapabilityGate({
  operation,
  entityAllows,
  hide = false,
  children,
}: {
  operation: Operation;
  entityAllows?: boolean;
  hide?: boolean;
  children: ReactNode;
}) {
  const decision = useCapability(operation, entityAllows);
  if (decision.allowed) return createElement(Fragment, null, children);
  return hide ? null : createElement(StatePanel, { compact: true, kind: 'pending', title: 'Esto todavía no está listo.', description: 'Estamos terminando de habilitarlo. Preferimos no mostrarte algo a medias.' });
}
