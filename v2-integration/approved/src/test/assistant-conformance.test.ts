import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { AssistantAskResponse } from '@/proposals/assistantContract';
import {
  ASSISTANT_CONFORMANCE_GAPS,
  ASSISTANT_CONFORMANCE_LOG_EVENTS,
  ASSISTANT_CONFORMANCE_MATRIX,
  ASSISTANT_CONFORMANCE_STATUSES,
  ASSISTANT_CONFORMANCE_VERSION,
  conformanceFor,
  type AssistantWireStatus,
} from './fixtures/assistant-conformance-matrix';

const ROOT = join(__dirname, '..', '..');

/** Un cuerpo de ejemplo por estado; el tipo obliga a que cada clave sea SU variante. */
type SampleByStatus = { readonly [K in AssistantWireStatus]: Extract<AssistantAskResponse, { status: K }> };

const SAMPLES: SampleByStatus = {
  success: {
    status: 'success',
    answer: 'Crear tu cuenta es gratis.',
    topic: 'gratis',
    kbVersion: 'assistant-kb-v2',
    rulesetVersion: 'assistant-rulebook-r3',
    productTruthVersion: 'product-truth-v1',
    knowledgeState: 'SUPPORTED',
    safety: { status: 'ok', risk: 'none', reasonCode: null },
    suggestedAction: null,
    nextAction: { kind: 'NONE' },
    limit: null,
    requestId: 'req-1',
  },
  unavailable: {
    status: 'unavailable',
    reason: 'assistant_disabled',
    message: 'El asistente no está disponible.',
    retryable: false,
    requestId: null,
  },
  turn_limit: {
    status: 'turn_limit',
    limit: { remaining: 0, limit: 4, resetAt: null },
    suggestedAction: { kind: 'create_account' },
    nextAction: { kind: 'CREATE_ACCOUNT' },
    message: 'Has alcanzado el límite de esta conversación.',
    requestId: 'req-2',
  },
  rate_limited: {
    status: 'rate_limited',
    code: 'too_many_requests',
    retryAfterSeconds: null,
    message: 'Demasiadas peticiones.',
    nextAction: { kind: 'NONE' },
    requestId: null,
  },
  validation_error: {
    status: 'validation_error',
    code: 'invalid_input',
    field: 'question',
    message: 'La pregunta no es válida.',
    retryable: false,
    requestId: null,
  },
  safety_refusal: {
    status: 'safety_refusal',
    answer: 'Eso queda fuera de lo que puedo contarte.',
    topic: 'fuera_de_tema',
    kbVersion: 'assistant-kb-v2',
    productTruthVersion: 'product-truth-v1',
    safety: { status: 'refused', risk: 'evasion', reasonCode: 'evasion' },
    nextAction: { kind: 'STOP_CONVERSION' },
    requestId: 'req-3',
  },
  failure: {
    status: 'failure',
    code: 'timeout',
    message: 'La respuesta tardó demasiado.',
    retryable: true,
    requestId: null,
  },
};

describe('GATE 6 — matriz de conformidad del endpoint', () => {
  it('1_cubre_exactamente_los_siete_estados_del_contrato', () => {
    expect(ASSISTANT_CONFORMANCE_VERSION).toBe('assistant-conformance-r1');
    expect([...ASSISTANT_CONFORMANCE_STATUSES].sort()).toEqual([
      'failure', 'rate_limited', 'safety_refusal', 'success', 'turn_limit', 'unavailable', 'validation_error',
    ]);
    // Cada entrada declara su propio status: la clave y el dato no pueden divergir.
    for (const status of ASSISTANT_CONFORMANCE_STATUSES) {
      expect(ASSISTANT_CONFORMANCE_MATRIX[status].status).toBe(status);
    }
  });

  it('2_los_gaps_siguen_fuera_del_contrato_y_no_se_disfrazan', () => {
    const wire = new Set<string>(ASSISTANT_CONFORMANCE_STATUSES);
    for (const gap of ASSISTANT_CONFORMANCE_GAPS) {
      expect(wire.has(gap), gap).toBe(false);
      expect(Object.keys(SAMPLES)).not.toContain(gap);
    }
    // C-1 salió de la lista porque el estado ya existe; C-2 sigue pendiente.
    expect(ASSISTANT_CONFORMANCE_GAPS).toEqual(['version_mismatch']);
  });

  it('3_solo_success_entrega_respuesta_y_todo_lo_demas_queda_cerrado', () => {
    for (const status of ASSISTANT_CONFORMANCE_STATUSES) {
      const entry = conformanceFor(status);
      if (status === 'success') {
        expect(entry.deliversAnswer).toBe(true);
        expect(entry.failClosed).toBe(false);
      } else {
        expect(entry.deliversAnswer, status).toBe(false);
        expect(entry.failClosed, status).toBe(true);
      }
    }
  });

  it('4_los_codigos_http_propuestos_son_coherentes', () => {
    expect(conformanceFor('success').http).toBe(200);
    expect(conformanceFor('safety_refusal').http).toBe(200);
    expect(conformanceFor('validation_error').http).toBe(400);
    expect(conformanceFor('turn_limit').http).toBe(429);
    expect(conformanceFor('unavailable').http).toBe(503);
    expect(conformanceFor('failure').http).toBe(503);
  });

  it('5_el_cuerpo_declarado_es_exactamente_el_del_contrato', () => {
    for (const status of ASSISTANT_CONFORMANCE_STATUSES) {
      const declared = [...conformanceFor(status).bodyFields].sort();
      const actual = Object.keys(SAMPLES[status]).sort();
      expect(declared, status).toEqual(actual);
    }
  });

  it('6_requestId_esta_presente_en_todas_las_respuestas', () => {
    for (const status of ASSISTANT_CONFORMANCE_STATUSES) {
      expect(conformanceFor(status).bodyFields, status).toContain('requestId');
      expect(Object.keys(SAMPLES[status]), status).toContain('requestId');
    }
  });

  it('7_reintento_y_cta_se_declaran_donde_corresponde', () => {
    expect(conformanceFor('success').retryable).toBe(false);
    expect(conformanceFor('validation_error').retryable).toBe(false);
    expect(conformanceFor('unavailable').retryable).toBe(false);
    expect(conformanceFor('turn_limit').retryable).toBe(false);
    expect(conformanceFor('failure').retryable).toBe('depends');
    expect(conformanceFor('turn_limit').bodyFields).toContain('suggestedAction');
    expect(conformanceFor('safety_refusal').bodyFields).not.toContain('suggestedAction');
  });

  it('8_los_eventos_de_log_pertenecen_al_catalogo_de_observabilidad', () => {
    const catalogue = new Set<string>(ASSISTANT_CONFORMANCE_LOG_EVENTS);
    expect(catalogue.size).toBe(13);
    for (const status of ASSISTANT_CONFORMANCE_STATUSES) {
      expect(catalogue.has(conformanceFor(status).logEvent), status).toBe(true);
    }
  });

  it('9_la_matriz_no_hace_red_ni_redefine_el_contrato', () => {
    const src = readFileSync(join(ROOT, 'src/test/fixtures/assistant-conformance-matrix.ts'), 'utf8');
    expect(src).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|\baxios\b|https?:\/\//i);
    expect(src).not.toMatch(/api[_-]?key|VITE_[A-Z_]*(KEY|SECRET|TOKEN)/i);
    expect(src).toMatch(/from '@\/proposals\/assistantContract'/);
    expect(src).not.toMatch(/export type AssistantAsk(Response|Success|Failure)\s*=/);
  });
});
