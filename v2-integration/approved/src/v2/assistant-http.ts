import { failure } from '@/contracts/runtime';
import type { AssistantAnswer, AssistantPorts } from '@/proposals/assistant';
import type {
  AssistantAskRequest,
  AssistantAskSuccess,
  AssistantAskSafetyRefusal,
} from '@/proposals/assistantContract';

const ENDPOINT = '/api/assistant/ask';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAnswer(value: unknown): value is AssistantAskSuccess | AssistantAskSafetyRefusal {
  if (!isRecord(value) || (value.status !== 'success' && value.status !== 'safety_refusal')) return false;
  return typeof value.answer === 'string' && (value.topic === null || typeof value.topic === 'string');
}

export function mapResponse(value: unknown): ReturnType<typeof failure> | { ok: true; data: AssistantAnswer } {
  if (!isRecord(value) || typeof value.status !== 'string') return failure('NOT_CONFIRMED');

  if (isAnswer(value)) {
    const limit = value.status === 'success' ? value.limit : null;
    const isStopConversion = value.nextAction?.kind === 'STOP_CONVERSION' || value.topic === 'menor' || value.status === 'safety_refusal';
    const suggestedAction = !isStopConversion && value.status === 'success' ? (value.suggestedAction ?? null) : null;
    const nextAction = value.nextAction ?? null;
    const data: AssistantAnswer = { answer: value.answer, topic: value.topic, suggestedAction, nextAction };
    if (limit) data.limit = limit;
    return {
      ok: true,
      data,
    };
  }

  if (value.status === 'unavailable') return failure('BACKEND_NOT_READY');
  if (value.status === 'rate_limited' || value.status === 'turn_limit') return failure('RATE_LIMITED', true);
  if (value.status === 'validation_error') return failure('INVALID_INPUT');
  if (value.status === 'failure') return failure('SERVICE_ERROR', value.retryable === true);
  return failure('NOT_CONFIRMED');
}

/** Cliente público del endpoint. No contiene credenciales ni datos de sesión. */
export function createAssistantHttpPorts(): AssistantPorts {
  return {
    ask: async (input: AssistantAskRequest) => {
      try {
        const response = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(input),
        });
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          return failure('NOT_CONFIRMED');
        }
        return mapResponse(payload);
      } catch {
        return failure('SERVICE_ERROR', true);
      }
    },
  };
}
