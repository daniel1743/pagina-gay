import { failure } from '@/contracts/runtime';
import type { ProposalResult } from '@/v2/proposal';
import type {
  AssistantAskRequest,
  AssistantNextAction,
  AssistantSuggestedAction,
  AssistantTopicId,
  AssistantTurnLimit,
} from './assistantContract';
import { gateAssistantPorts } from './assistantAvailability';
import { createAssistantHttpPorts } from '@/v2/assistant-http';

/**
 * Superficie del asistente. Forma de transporte y reglas del intercambio en
 * `assistantContract.ts`; aquí sólo vive el puerto que la UI consume.
 *
 * `AssistantAnswer` es la vista que la UI necesita HOY (texto + tema + límite
 * opcional + acciones de conversión sugeridas). El adapter HTTP vive en `v2/assistant-http.ts`.
 */
export type AssistantAnswer = {
  answer: string;
  topic: AssistantTopicId | null;
  /** Límite decidido por el servidor. Ausente = sólo aplica el límite local. */
  limit?: AssistantTurnLimit;
  suggestedAction?: AssistantSuggestedAction | null;
  nextAction?: AssistantNextAction | null;
};

export interface AssistantPorts {
  ask(input: AssistantAskRequest): Promise<ProposalResult<AssistantAnswer>>;
}

export function createUnavailableAssistantPorts(): AssistantPorts {
  return { ask: () => Promise.resolve(failure('BACKEND_NOT_READY')) };
}

export const assistantPorts: AssistantPorts = gateAssistantPorts(createAssistantHttpPorts());

export const ASSISTANT_IDENTITY_STATEMENT =
  'Sí. Soy el asistente automatizado de Chactivo. Te explico cómo funciona la app, pero no soy una persona ni formo parte del equipo de moderación.';

export const ASSISTANT_TOPICS: { id: AssistantTopicId; label: string; question: string }[] = [
  { id: 'que_es', label: '¿Qué es Chactivo?', question: '¿Qué es Chactivo?' },
  { id: 'gratis', label: '¿Es gratis?', question: '¿Es gratis?' },
  { id: 'privacidad', label: '¿Cómo funciona la privacidad?', question: '¿Cómo funciona la privacidad?' },
  { id: 'blur', label: '¿Por qué la foto está desenfocada?', question: '¿Por qué la foto está desenfocada?' },
  { id: 'chat', label: '¿Cómo funciona el Chat?', question: '¿Cómo funciona el Chat?' },
  { id: 'opin', label: '¿Qué es OPIN?', question: '¿Qué es OPIN?' },
  { id: 'personas', label: '¿Qué es Personas?', question: '¿Qué es Personas?' },
  { id: 'esencias', label: '¿Qué es Esencias?', question: '¿Qué es Esencias?' },
];
