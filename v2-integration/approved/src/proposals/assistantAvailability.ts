import { failure } from '@/contracts/runtime';
import type { AssistantPorts } from './assistant';

/**
 * Gate de disponibilidad del ASISTENTE (propuesta).
 *
 * Transitorio por diseño: `src/contracts/**` es contrato canónico y las
 * propuestas no lo modifican, así que la capacidad `assistant.ask` no puede
 * declararse todavía en `capabilities.json`. Este gate reproduce la misma regla
 * que `evaluateAvailability` (certificación + evidencia no nula) de forma local.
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

/** Fail-closed: sin certificación explícita, el asistente no responde. */
export const ASSISTANT_CAPABILITY: AssistantCapability = {
  operation: 'assistant.ask',
  classification: 'NOT_IMPLEMENTED_YET',
  available: false,
  evidence: null,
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
