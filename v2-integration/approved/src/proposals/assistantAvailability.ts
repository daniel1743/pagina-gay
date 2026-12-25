import { failure } from '@/contracts/runtime';
import type { AssistantPorts } from './assistant';

/**
 * Gate de disponibilidad del ASISTENTE (propuesta).
 *
 * La capacidad se mantiene en esta propuesta hasta incorporar la evidencia de
 * Fase 1 al manifiesto canónico. El gate conserva la misma regla que
 * `evaluateAvailability`: certificación explícita y evidencia no nula.
 *
 * Debe migrar al manifiesto canónico cuando ingeniería certifique la
 * integración real; mientras tanto es la única barrera que impide que un
 * adapter HTTP se active por el mero hecho de existir.
 */
export type AssistantCapability = {
  operation: 'assistant.ask';
  classification: 'NOT_IMPLEMENTED_YET' | 'CERTIFIED_AVAILABLE';
  available: boolean;
  evidence: string | null;
};

/** Fase 1: FAQ determinista, anclado a la KB y servido por el endpoint V2. */
export const ASSISTANT_CAPABILITY: AssistantCapability = {
  operation: 'assistant.ask',
  classification: 'CERTIFIED_AVAILABLE',
  available: true,
  evidence: 'F1 deterministic FAQ endpoint + KB/product-truth conformance tests',
};

export function assistantAllowed(capability: AssistantCapability = ASSISTANT_CAPABILITY): boolean {
  return capability.classification === 'CERTIFIED_AVAILABLE' && capability.available === true && capability.evidence !== null;
}

/**
 * Envuelve los puertos del asistente. Si la capacidad no está certificada, el
 * adapter interior nunca se invoca: no hay red, no hay resultado simulado.
 */
export function gateAssistantPorts(
  inner: AssistantPorts,
  capability: AssistantCapability = ASSISTANT_CAPABILITY,
): AssistantPorts {
  return {
    ask: (input) =>
      assistantAllowed(capability) ? inner.ask(input) : Promise.resolve(failure('BACKEND_NOT_READY')),
  };
}
