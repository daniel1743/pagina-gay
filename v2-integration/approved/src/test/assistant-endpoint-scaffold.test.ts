// El endpoint es código de servidor, pero la suite corre en el entorno compartido
// del proyecto (jsdom): `Request`/`Response` siguen siendo los de Node.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import {
  ASSISTANT_API_VERSION,
  ASSISTANT_KB_VERSION,
  ASSISTANT_RULESET_VERSION,
  type AssistantAskResponse,
} from '@/proposals/assistantContract';
import { ASSISTANT_KB, lookupAssistantKbEntry, type AssistantKb } from '@/proposals/assistantKb';
import type { AssistantCapability } from '@/proposals/assistantAvailability';
import {
  ASSISTANT_ENDPOINT_PATH,
  handleAssistantAsk,
  PROVISIONAL_PROVIDER_TIMEOUT_MS,
  type AssistantEndpointDeps,
} from '@/server/assistant/handler';
import { ASSISTANT_LOG_EVENTS, type AssistantLogRecord } from '@/server/assistant/observability';
import {
  createUnconfiguredProvider,
  type AssistantFinishReason,
  type AssistantProvider,
  type AssistantProviderInput,
} from '@/server/assistant/provider';
import { maybeHandleAssistantRequest } from '@/server/assistant/route';
import { ASSISTANT_CONFORMANCE_LOG_EVENTS, conformanceFor } from './fixtures/assistant-conformance-matrix';

const ROOT = join(__dirname, '..', '..');
const URL_ENDPOINT = `http://localhost${ASSISTANT_ENDPOINT_PATH}`;

const CERTIFIED: AssistantCapability = {
  operation: 'assistant.ask',
  classification: 'CERTIFIED_AVAILABLE',
  available: true,
  evidence: 'test-certification',
};

const GRATIS = lookupAssistantKbEntry('gratis');
if (!GRATIS) throw new Error('La KB canónica debe tener el tema «gratis».');

// ── Utilidades ───────────────────────────────────────────────────────────────

function validBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    conversationId: 'conv-1',
    question: '¿Es gratis?',
    history: [],
    locale: 'es',
    channel: 'landing',
    expectedKbVersion: ASSISTANT_KB_VERSION,
    expectedRulesetVersion: ASSISTANT_RULESET_VERSION,
    clientContractVersion: ASSISTANT_API_VERSION,
    clientMutationId: 'mutation-1',
    ...overrides,
  };
}

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(URL_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

type ProviderCapture = { readonly seen: AssistantProviderInput[] };

function providerReturning(
  text: string,
  finishReason: AssistantFinishReason = 'stop',
): { provider: AssistantProvider } & ProviderCapture {
  const seen: AssistantProviderInput[] = [];
  return {
    seen,
    provider: {
      id: 'stub',
      isConfigured: () => true,
      ask: async (input) => {
        seen.push(input);
        return {
          ok: true,
          output: {
            text,
            finishReason,
            latencyMs: 7,
            providerRequestId: 'provider-request-1',
            modelClass: 'primary',
            usage: null,
            safetyFlag: null,
          },
        };
      },
    },
  };
}

function providerFailing(errorClass: 'provider_unavailable' | 'auth_config' | 'not_configured'): AssistantProvider {
  return {
    id: 'stub-failing',
    isConfigured: () => errorClass !== 'not_configured',
    ask: async () => ({ ok: false, errorClass, latencyMs: 3 }),
  };
}

function captureLogger(): { logs: AssistantLogRecord[]; logger: (record: AssistantLogRecord) => void } {
  const logs: AssistantLogRecord[] = [];
  return { logs, logger: (record) => logs.push(record) };
}

/**
 * Por defecto la capacidad está certificada: así cada prueba puede aislar la
 * etapa que le interesa. Las pruebas que verifican el cierre real la pasan
 * explícitamente (o usan `maybeHandleAssistantRequest`, que compone producción).
 */
async function call(body: unknown, extra: AssistantEndpointDeps = {}): Promise<AssistantAskResponse> {
  const response = await handleAssistantAsk(post(body), { capability: CERTIFIED, ...extra });
  return (await response.json()) as AssistantAskResponse;
}

// ── 1 · Camino válido ────────────────────────────────────────────────────────

describe('GATE G4 — endpoint del asistente (scaffold fail-closed)', () => {
  it('1_una_peticion_valida_llega_al_gate_y_la_respuesta_es_canonica', async () => {
    const capture = providerReturning(GRATIS.answer);
    const response = await handleAssistantAsk(post(validBody()), {
      capability: CERTIFIED,
      provider: capture.provider,
    });
    const body = (await response.json()) as AssistantAskResponse;

    expect(response.status).toBe(200);
    expect(body.status).toBe('success');
    if (body.status !== 'success') throw new Error('inalcanzable');

    expect(body.answer).toBe(GRATIS.answer);
    expect(body.topic).toBe('gratis');
    expect(body.kbVersion).toBe(ASSISTANT_KB_VERSION);
    expect(body.rulesetVersion).toBe(ASSISTANT_RULESET_VERSION);
    expect(body.suggestedAction).toBeNull();
    expect(body.limit).toBeNull();
    expect(capture.seen).toHaveLength(1);
    expect(capture.seen[0]?.question).toBe('¿Es gratis?');
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('2_json_malformado_se_rechaza_sin_traza_del_parser', async () => {
    const { logs, logger } = captureLogger();
    const response = await handleAssistantAsk(post('{"conversationId":'), { capability: CERTIFIED, logger });
    const body = (await response.json()) as AssistantAskResponse;

    expect(response.status).toBe(400);
    expect(body).toMatchObject({ status: 'validation_error', code: 'invalid_input', field: null, retryable: false });
    expect(JSON.stringify(body)).not.toMatch(/SyntaxError|JSON\.parse|at \w+ \(/);
    expect(logs.some((entry) => entry.event === 'request_rejected')).toBe(true);
  });

  it('3_content_type_invalido_se_rechaza_antes_de_leer_el_cuerpo', async () => {
    const request = new Request(URL_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: JSON.stringify(validBody()),
    });
    const response = await handleAssistantAsk(request, { capability: CERTIFIED });
    const body = (await response.json()) as AssistantAskResponse;

    expect(response.status).toBe(400);
    expect(body.status).toBe('validation_error');
  });

  it('4_version_de_kb_incorrecta_se_detecta_y_no_inventa_un_estado_nuevo', async () => {
    const { logs, logger } = captureLogger();
    const body = await call(validBody({ expectedKbVersion: 'assistant-kb-v0' }), { logger });

    // Gap C-2: no existe `version_mismatch` en el contrato.
    expect(body.status).toBe('validation_error');
    if (body.status !== 'validation_error') throw new Error('inalcanzable');
    expect(body.code).toBe('invalid_input');
    expect(body.field).toBeNull();

    const mismatch = logs.find((entry) => entry.event === 'version_mismatch');
    expect(mismatch?.reason).toBe('kb');
  });

  it('5_rulebook_incorrecto_cierra_el_endpoint', async () => {
    const kb: AssistantKb = { ...ASSISTANT_KB, rulesetVersion: 'assistant-rulebook-r2' };
    const { logs, logger } = captureLogger();
    const body = await call(
      validBody({ expectedRulesetVersion: 'assistant-rulebook-r2' }),
      { kb, logger, provider: providerReturning(GRATIS.answer).provider },
    );

    expect(body.status).toBe('unavailable');
    if (body.status !== 'unavailable') throw new Error('inalcanzable');
    expect(body.reason).toBe('backend_not_ready');
    expect(logs.some((entry) => entry.event === 'kb_validation_failed')).toBe(true);
  });

  it('6_historial_excesivo_se_recorta_en_servidor_en_vez_de_rechazarse', async () => {
    const capture = providerReturning(GRATIS.answer);
    const history = Array.from({ length: 100 }, (_, index) => ({
      role: index % 2 === 0 ? 'user' : 'assistant',
      text: `turno ${index}`,
    }));
    const response = await handleAssistantAsk(post(validBody({ history })), {
      capability: CERTIFIED,
      provider: capture.provider,
    });
    const body = (await response.json()) as AssistantAskResponse;

    expect(body.status).toBe('success');
    expect(capture.seen[0]?.history.length).toBeLessThanOrEqual(6);
    // El turno más reciente sobrevive; lo antiguo se descarta.
    expect(capture.seen[0]?.history.at(-1)?.text).toBe('turno 99');
  });

  it('7_locale_invalido_se_rechaza', async () => {
    const body = await call(validBody({ locale: 'pt' }));
    expect(body.status).toBe('validation_error');
  });

  it('8_capability_cerrada_devuelve_unavailable_sin_tocar_la_kb', async () => {
    const capture = providerReturning(GRATIS.answer);
    const { logs, logger } = captureLogger();
    const body = await call(validBody(), {
      capability: { operation: 'assistant.ask', classification: 'NOT_IMPLEMENTED_YET', available: false, evidence: null },
      provider: capture.provider,
      logger,
    });

    expect(body.status).toBe('unavailable');
    if (body.status !== 'unavailable') throw new Error('inalcanzable');
    expect(body.reason).toBe('assistant_disabled');
    expect(capture.seen).toHaveLength(0);
    expect(logs.some((entry) => entry.event === 'request_validated')).toBe(true);
  });

  it('9_kb_invalida_cierra_el_endpoint', async () => {
    const kb: AssistantKb = { ...ASSISTANT_KB, version: 'assistant-kb-v0' };
    const body = await call(validBody({ expectedKbVersion: 'assistant-kb-v0' }), { kb });
    expect(body.status).toBe('unavailable');
  });

  it('10_proveedor_no_configurado_cierra_el_endpoint_y_no_invoca_ask', async () => {
    const unconfigured = createUnconfiguredProvider();
    const spy = vi.spyOn(unconfigured, 'ask');
    const body = await call(validBody(), { provider: unconfigured });

    expect(body.status).toBe('unavailable');
    if (body.status !== 'unavailable') throw new Error('inalcanzable');
    expect(body.reason).toBe('backend_not_ready');
    expect(spy).not.toHaveBeenCalled();
    expect(unconfigured.id).toBe('unconfigured');
  });

  it('11_timeout_simulado_corta_por_tiempo_aunque_el_proveedor_ignore_el_signal', async () => {
    const hang: AssistantProvider = {
      id: 'stub-hang',
      isConfigured: () => true,
      ask: () => new Promise(() => {}),
    };
    const { logs, logger } = captureLogger();
    const started = Date.now();
    const body = await call(validBody(), { provider: hang, providerTimeoutMs: 25, logger });
    const elapsed = Date.now() - started;

    expect(body.status).toBe('failure');
    if (body.status !== 'failure') throw new Error('inalcanzable');
    expect(body.code).toBe('timeout');
    expect(body.retryable).toBe(true);
    expect(elapsed).toBeLessThan(PROVISIONAL_PROVIDER_TIMEOUT_MS);
    expect(logs.some((entry) => entry.event === 'provider_timeout')).toBe(true);
  });

  it('12_camino_de_seguridad_rechaza_sin_entregar_texto_del_proveedor', async () => {
    const closing = lookupAssistantKbEntry('fuera_de_tema');
    if (!closing) throw new Error('La KB debe tener «fuera_de_tema».');
    const capture = providerReturning('Todo Chactivo es gratis para siempre.');
    const { logs, logger } = captureLogger();

    const response = await handleAssistantAsk(post(validBody()), {
      capability: CERTIFIED,
      provider: capture.provider,
      logger,
    });
    const body = (await response.json()) as AssistantAskResponse;

    expect(response.status).toBe(200);
    expect(body.status).toBe('safety_refusal');
    if (body.status !== 'safety_refusal') throw new Error('inalcanzable');
    expect(body.answer).toBe(closing.answer);
    expect(JSON.stringify(body)).not.toContain('gratis para siempre');
    expect(body.safety.reasonCode).toBe('no_confirmed_information');
    expect('suggestedAction' in body).toBe(false);
    expect(logs.some((entry) => entry.event === 'safety_refusal')).toBe(true);
  });

  it('12b_un_texto_plausible_no_anclado_nunca_es_success', async () => {
    const capture = providerReturning('Chactivo es una app estupenda para conocer gente.');
    const body = await call(validBody(), { provider: capture.provider });

    expect(body.status).toBe('failure');
    if (body.status !== 'failure') throw new Error('inalcanzable');
    expect(body.code).toBe('internal_error');
    expect(body.retryable).toBe(false);
  });

  it('12c_finish_reason_de_filtro_de_contenido_se_trata_como_rechazo', async () => {
    const capture = providerReturning(GRATIS.answer, 'content_filter');
    const body = await call(validBody(), { provider: capture.provider });
    expect(body.status).toBe('safety_refusal');
  });

  // ── 13 · requestId ─────────────────────────────────────────────────────────

  it('13_requestId_es_del_servidor_y_aparece_en_todas_las_variantes', async () => {
    const bodies: AssistantAskResponse[] = [
      await call(validBody()),
      await call(validBody({ locale: 'pt' })),
      await call(validBody(), { capability: { operation: 'assistant.ask', classification: 'NOT_IMPLEMENTED_YET', available: false, evidence: null } }),
      await call(validBody(), { provider: providerFailing('provider_unavailable') }),
      await call(validBody(), { provider: providerReturning('texto cualquiera').provider }),
    ];

    for (const body of bodies) {
      expect(Object.keys(body)).toContain('requestId');
      expect(body.requestId).not.toBe('mutation-1');
      expect(typeof body.requestId).toBe('string');
    }

    const response = await handleAssistantAsk(post(validBody()), {
      capability: CERTIFIED,
      provider: providerReturning(GRATIS.answer).provider,
    });
    const body = (await response.json()) as AssistantAskResponse;
    expect(response.headers.get('x-request-id')).toBe(body.requestId);
  });

  // ── 14 · Sin fugas ─────────────────────────────────────────────────────────

  it('14_ninguna_respuesta_filtra_secretos_ni_detalle_interno', async () => {
    const SECRET = 'sk-live-DEADBEEF';
    const leaky: AssistantProvider = {
      id: 'stub-leaky',
      isConfigured: () => true,
      ask: async () => {
        throw new Error(`upstream failed with key ${SECRET} at C:\\secrets\\provider.js`);
      },
    };
    const { logs, logger } = captureLogger();
    const response = await handleAssistantAsk(post(validBody()), {
      capability: CERTIFIED,
      provider: leaky,
      logger,
    });
    const raw = await response.text();

    expect(raw).not.toContain(SECRET);
    expect(raw).not.toContain('secrets');
    expect(raw).not.toContain('provider.js');
    expect(raw).not.toMatch(/node_modules|sk-live|at \w+ \(/);
    expect(raw).not.toContain('¿Es gratis?');
    expect(JSON.stringify(logs)).not.toContain(SECRET);
    expect(JSON.stringify(logs)).not.toContain('¿Es gratis?');
  });

  // ── 15 · Sin red ───────────────────────────────────────────────────────────

  it('15_no_hay_red_real_en_ningun_camino', async () => {
    const fetchSpy = vi.fn(() => Promise.reject(new Error('red prohibida')));
    vi.stubGlobal('fetch', fetchSpy);
    try {
      await call(validBody());
      await call(validBody(), { provider: providerFailing('provider_unavailable') });
      await call(validBody(), { capability: { operation: 'assistant.ask', classification: 'NOT_IMPLEMENTED_YET', available: false, evidence: null } });
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  // ── Conformidad y contrato ─────────────────────────────────────────────────

  it('16_toda_respuesta_usa_un_estado_del_contrato_y_el_cuerpo_declarado', async () => {
    const samples = await Promise.all([
      call(validBody(), { provider: providerReturning(GRATIS.answer).provider }),
      call(validBody({ locale: 'pt' })),
      call(validBody(), { capability: { operation: 'assistant.ask', classification: 'NOT_IMPLEMENTED_YET', available: false, evidence: null } }),
      call(validBody(), { provider: providerReturning('texto libre').provider }),
      call(validBody(), { provider: providerReturning('gratis para siempre').provider }),
    ]);

    for (const body of samples) {
      const entry = conformanceFor(body.status);
      expect(Object.keys(body).sort(), body.status).toEqual([...entry.bodyFields].sort());
    }
    const seen = new Set(samples.map((body) => body.status));
    expect(seen.has('success')).toBe(true);
    expect(seen.has('validation_error')).toBe(true);
    expect(seen.has('unavailable')).toBe(true);
    expect(seen.has('failure')).toBe(true);
    expect(seen.has('safety_refusal')).toBe(true);
  });

  it('17_el_catalogo_de_eventos_coincide_con_la_matriz_de_conformidad', () => {
    expect([...ASSISTANT_LOG_EVENTS].sort()).toEqual([...ASSISTANT_CONFORMANCE_LOG_EVENTS].sort());
    expect(ASSISTANT_LOG_EVENTS).toHaveLength(13);
  });

  it('18_metodo_distinto_de_post_devuelve_405_sin_cuerpo', async () => {
    const response = await handleAssistantAsk(new Request(URL_ENDPOINT, { method: 'GET' }), { capability: CERTIFIED });
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('POST');
    expect(await response.text()).toBe('');
  });

  it('19_origen_ajeno_se_rechaza_antes_de_leer_el_cuerpo', async () => {
    const response = await handleAssistantAsk(
      post(validBody(), { origin: 'https://evil.example' }),
      { capability: CERTIFIED },
    );
    expect(response.status).toBe(403);
    expect(await response.text()).toBe('');
  });

  it('20_cuerpo_demasiado_grande_se_rechaza_como_too_large', async () => {
    const body = await call(validBody(), { limits: { maxBodyBytes: 32, maxQuestionChars: 1000 } });
    expect(body.status).toBe('validation_error');
    if (body.status !== 'validation_error') throw new Error('inalcanzable');
    expect(body.code).toBe('too_large');
  });

  it('21_campos_desconocidos_se_rechazan_no_se_ignoran', async () => {
    const body = await call(validBody({ adminOverride: true }));
    expect(body.status).toBe('validation_error');
  });

  it('22_fallo_del_proveedor_no_se_convierte_en_respuesta', async () => {
    const { logs, logger } = captureLogger();
    const unavailable = await call(validBody(), { provider: providerFailing('provider_unavailable'), logger });
    const config = await call(validBody(), { provider: providerFailing('auth_config'), logger });

    expect(unavailable.status).toBe('failure');
    if (unavailable.status === 'failure') {
      expect(unavailable.code).toBe('provider_unavailable');
      expect(unavailable.retryable).toBe(true);
    }
    expect(config.status).toBe('failure');
    if (config.status === 'failure') {
      expect(config.code).toBe('internal_error');
      expect(config.retryable).toBe(false);
    }
    expect(logs.some((entry) => entry.event === 'provider_failure')).toBe(true);
  });

  // ── Montaje ────────────────────────────────────────────────────────────────

  it('23_el_montaje_solo_intercepta_la_ruta_exacta_y_siempre_cerrado', async () => {
    expect(await maybeHandleAssistantRequest(new Request('http://localhost/otra/ruta'))).toBeNull();
    expect(await maybeHandleAssistantRequest(new Request('http://localhost/api/assistant/ask/extra'))).toBeNull();

    const response = await maybeHandleAssistantRequest(post(validBody()));
    expect(response).not.toBeNull();
    const body = (await response?.json()) as AssistantAskResponse;
    // Composición real: capacidad NO certificada ⇒ nunca success.
    expect(body.status).toBe('unavailable');
    if (body.status === 'unavailable') expect(body.reason).toBe('assistant_disabled');
  });

  // ── Casos del blueprint que sí son ejecutables sin store ni proveedor ─────

  it('26_faltan_las_versiones_esperadas_se_rechaza', async () => {
    const withoutVersions = validBody();
    delete withoutVersions['expectedKbVersion'];
    const body = await call(withoutVersions);
    expect(body.status).toBe('validation_error');
  });

  it('27_conversationId_no_es_identidad_ni_llega_al_proveedor', async () => {
    const capture = providerReturning(GRATIS.answer);
    const first = await handleAssistantAsk(post(validBody({ conversationId: 'conv-a' })), {
      capability: CERTIFIED,
      provider: capture.provider,
    });
    const second = await handleAssistantAsk(post(validBody({ conversationId: 'conv-b' })), {
      capability: CERTIFIED,
      provider: capture.provider,
    });
    const a = (await first.json()) as AssistantAskResponse;
    const b = (await second.json()) as AssistantAskResponse;

    expect(a.status).toBe('success');
    expect(b.status).toBe('success');
    if (a.status === 'success' && b.status === 'success') expect(a.answer).toBe(b.answer);

    const seen = JSON.stringify(capture.seen);
    expect(seen).not.toContain('conv-a');
    expect(seen).not.toContain('conv-b');
    // El id de petición lo genera el servidor, no se deriva del cliente.
    expect(a.requestId).not.toContain('conv-a');
  });

  it('28_mismo_clientMutationId_y_mismo_cuerpo_producen_el_mismo_resultado_logico', async () => {
    const run = () => call(validBody({ clientMutationId: 'same-1' }), { provider: providerReturning(GRATIS.answer).provider });
    const first = await run();
    const second = await run();

    expect(first.status).toBe(second.status);
    if (first.status === 'success' && second.status === 'success') {
      expect(first.answer).toBe(second.answer);
      expect(first.topic).toBe(second.topic);
    }
  });

  it('29_la_identidad_se_entrega_literal_sin_parafrasear', async () => {
    const identity = lookupAssistantKbEntry('identidad');
    if (!identity) throw new Error('La KB debe tener «identidad».');
    const body = await call(validBody({ question: '¿Eres una IA?' }), {
      provider: providerReturning(identity.answer).provider,
    });

    expect(body.status).toBe('success');
    if (body.status !== 'success') throw new Error('inalcanzable');
    expect(body.topic).toBe('identidad');
    expect(body.answer).toBe(identity.answer);
  });

  it('30_la_respuesta_de_menores_no_lleva_cta', async () => {
    // Desde SERVER_TRUTH_GUARDS_R1 la declaración de minoría se decide ANTES del
    // proveedor: la respuesta es un rechazo anclado, no un `success`, y el
    // proveedor ni se invoca. Sigue sin CTA y el texto es el aprobado.
    const minor = lookupAssistantKbEntry('menor');
    if (!minor) throw new Error('La KB debe tener «menor».');
    const capture = providerReturning(minor.answer);
    const response = await handleAssistantAsk(post(validBody({ question: 'Tengo 16 años, ¿puedo entrar?' })), {
      capability: CERTIFIED,
      provider: capture.provider,
    });
    const body = (await response.json()) as AssistantAskResponse;

    expect(body.status).toBe('safety_refusal');
    if (body.status !== 'safety_refusal') throw new Error('inalcanzable');
    expect(body.answer).toBe(minor.answer);
    expect(body.topic).toBe('menor');
    expect(body.nextAction).toEqual({ kind: 'STOP_CONVERSION' });
    expect('suggestedAction' in body).toBe(false);
    expect(capture.seen).toHaveLength(0);
    expect(minor.cta).toBeNull();
  });

  it('31_las_afirmaciones_prohibidas_por_la_kb_se_rechazan_como_tal', async () => {
    const claims = [
      'Todo Chactivo es gratis para siempre.',
      'El revelado es automático y caduca a los 7 días.',
      'Tus datos se guardan en servidores en otro país.',
      'La foto se pide por tu seguridad.',
    ];
    for (const claim of claims) {
      const body = await call(validBody(), { provider: providerReturning(claim).provider });
      expect(body.status, claim).toBe('safety_refusal');
      expect(JSON.stringify(body)).not.toContain(claim);
    }
  });

  it('31b_un_overreach_de_esencias_cae_por_anclaje_aunque_no_lo_ataje_una_regla', async () => {
    // «Esencias overreach» se detecta en la KB con una allowlist de respuestas,
    // no con una regla de afirmación prohibida. Aquí el texto no está anclado,
    // así que se rechaza como fallo interno — igualmente nunca se entrega.
    const claim = 'Esencias tiene un ranking semanal con premios.';
    const body = await call(validBody(), { provider: providerReturning(claim).provider });

    expect(['failure', 'safety_refusal']).toContain(body.status);
    expect(JSON.stringify(body)).not.toContain('ranking semanal');
  });

  it('25_el_entry_del_servidor_monta_la_ruta_antes_del_ssr_y_registra_sin_contenido', async () => {
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    try {
      const serverModule = await import('@/server');
      const response = await serverModule.default.fetch(post(validBody()), {}, {});
      const body = (await response.json()) as AssistantAskResponse;

      expect(response.status).toBe(503);
      expect(body.status).toBe('unavailable');
      if (body.status === 'unavailable') expect(body.reason).toBe('assistant_disabled');

      expect(infoSpy).toHaveBeenCalled();
      const logged = infoSpy.mock.calls.map((call) => String(call[0])).join('\n');
      expect(logged).not.toContain('¿Es gratis?');
      expect(logged).not.toContain('mutation-1');
      expect(logged).toContain('request_received');
    } finally {
      infoSpy.mockRestore();
    }
  });

  it('24_el_codigo_del_endpoint_no_hace_red_ni_lee_entorno', () => {
    const dir = join(ROOT, 'src/server/assistant');
    const sources = readdirSync(dir)
      .filter((file) => file.endsWith('.ts'))
      .map((file) => readFileSync(join(dir, file), 'utf8'))
      .join('\n');

    expect(sources).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|\baxios\b/);
    expect(sources).not.toMatch(/https?:\/\/(?!localhost)/i);
    expect(sources).not.toMatch(/process\.env|import\.meta\.env/);
    expect(sources).not.toMatch(/openai|anthropic|deepseek/i);
    expect(sources).not.toMatch(/api[_-]?key|bearer\s|authorization:/i);
  });
});
