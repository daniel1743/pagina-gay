// El endpoint es código de servidor; la suite comparte el entorno del proyecto
// (jsdom) y `Request`/`Response` siguen siendo los de Node.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  ASSISTANT_API_VERSION,
  ASSISTANT_KB_VERSION,
  ASSISTANT_RULESET_VERSION,
  type AssistantAskResponse,
  type AssistantIntent,
  type AssistantTopicId,
} from '@/proposals/assistantContract';
import { ASSISTANT_KB, ASSISTANT_TOPIC_IDS, lookupAssistantKbEntry, type AssistantKb } from '@/proposals/assistantKb';
import type { AssistantCapability } from '@/proposals/assistantAvailability';
import {
  ASSISTANT_ENDPOINT_PATH,
  buildRateLimitedResponse,
  buildTurnLimitResponse,
  handleAssistantAsk,
} from '@/server/assistant/handler';
import {
  PRODUCT_TRUTH,
  PRODUCT_TRUTH_VALIDATION,
  PRODUCT_TRUTH_VERSION,
  TOPIC_FEATURE,
  claimsAvailability,
  evaluateProductTruth,
  isPromotable,
  productTruthEntry,
  validateProductTruth,
  type ProductTruthEntry,
} from '@/server/assistant/productTruth';
import { NO_SAFETY, decideConversationSafety, isMinorDeclaration } from '@/server/assistant/safety';
import {
  TOPIC_UNSUPPORTED,
  UNSUPPORTED_INTENTS,
  knowledgeStateForIntent,
  knowledgeStateForTopic,
  nextActionIsConsistent,
  projectSuggestedAction,
  resolveNextAction,
} from '@/server/assistant/policy';
import type { AssistantProvider, AssistantProviderInput } from '@/server/assistant/provider';
import { conformanceFor } from './fixtures/assistant-conformance-matrix';

const ROOT = join(__dirname, '..', '..');
const URL_ENDPOINT = `http://localhost${ASSISTANT_ENDPOINT_PATH}`;

const CERTIFIED: AssistantCapability = {
  operation: 'assistant.ask',
  classification: 'CERTIFIED_AVAILABLE',
  available: true,
  evidence: 'truth-guards-certification',
};

/**
 * Cualquier texto que invite al registro. Se comprueba por CONTENIDO, nunca por
 * id de tema: el defecto que este gate cierra era exactamente que un tema nuevo
 * o una rama de error esquivaba la regla.
 *
 * No se busca la palabra «registro» a secas: la respuesta aprobada de menores
 * dice «no puedo orientarte al registro», y eso es una denegación, no una
 * invitación. Se buscan formas de invitación.
 */
const CTA_TEXT =
  /crear (tu|una) cuenta|abrir (tu|una) cuenta|reg[íi]strate|registrarte|únete|unete|hazte una cuenta|empieza (ya|hoy)/i;
/** Cifras inventadas de límite de peticiones. */
const INVENTED_LIMIT_FIGURE = /\b\d+\s*(preguntas|mensajes|peticiones|petici[óo]n|intentos|veces)\b/i;

function entry(id: AssistantTopicId) {
  const found = lookupAssistantKbEntry(id);
  if (!found) throw new Error(`La KB canónica debe tener el tema «${id}».`);
  return found;
}

const CLOSING = entry('fuera_de_tema');

function validBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    conversationId: 'conv-truth',
    question: '¿Es gratis?',
    history: [],
    locale: 'es',
    channel: 'landing',
    expectedKbVersion: ASSISTANT_KB_VERSION,
    expectedRulesetVersion: ASSISTANT_RULESET_VERSION,
    clientContractVersion: ASSISTANT_API_VERSION,
    clientMutationId: 'mutation-truth',
    ...overrides,
  };
}

function post(body: unknown): Request {
  return new Request(URL_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

type Capture = { readonly seen: AssistantProviderInput[] };

function providerReturning(text: string, finishReason: 'stop' | 'content_filter' = 'stop'): AssistantProvider & Capture {
  const seen: AssistantProviderInput[] = [];
  return {
    seen,
    id: 'stub-truth',
    isConfigured: () => true,
    ask: async (input) => {
      seen.push(input);
      return {
        ok: true,
        output: {
          text,
          finishReason,
          latencyMs: 1,
          providerRequestId: null,
          modelClass: 'primary',
          usage: null,
          safetyFlag: null,
        },
      };
    },
  };
}

async function ask(
  body: unknown,
  extra: { provider?: AssistantProvider; kb?: AssistantKb; providerTimeoutMs?: number } = {},
): Promise<AssistantAskResponse> {
  const response = await handleAssistantAsk(post(body), { capability: CERTIFIED, ...extra });
  return (await response.json()) as AssistantAskResponse;
}

/** KB canónica con UNA respuesta sustituida: sirve para forzar overreach real. */
function kbWithAnswer(id: AssistantTopicId, answer: string): AssistantKb {
  return {
    ...ASSISTANT_KB,
    entries: ASSISTANT_KB.entries.map((candidate) => (candidate.id === id ? { ...candidate, answer } : candidate)),
  };
}

// ── 1 · Verdad de producto como fuente SERVER-SIDE ───────────────────────────

describe('VERDAD DE PRODUCTO — registro versionado y fail-closed', () => {
  it('1a_el_registro_vigente_valida_y_declara_su_version', () => {
    expect(PRODUCT_TRUTH_VERSION).toBe('product-truth-v1');
    expect(PRODUCT_TRUTH_VALIDATION.ok).toBe(true);
    expect(PRODUCT_TRUTH_VALIDATION.issues).toEqual([]);
    expect(PRODUCT_TRUTH_VALIDATION.version).toBe(PRODUCT_TRUTH_VERSION);
    expect(PRODUCT_TRUTH.length).toBeGreaterThan(0);
    for (const record of PRODUCT_TRUTH) expect(record.revision).toBe(PRODUCT_TRUTH_VERSION);
  });

  it('1b_un_registro_defectuoso_no_degrada: cada defecto tiene su código', () => {
    type Mutable = {
      id: string;
      status: string;
      publicDescription: string | null;
      allowedClaims: string[];
      forbiddenClaims: string[];
      nextActionAllowed: boolean;
      approvedUnavailableCopy: string | null;
      mentionPatterns: RegExp[];
      approvedMentionsIn: string[];
      decisionRef: string | null;
      evidence: string | null;
      revision: string;
    };
    const mutate = (patch: (list: Mutable[]) => void): string[] => {
      const copy: Mutable[] = PRODUCT_TRUTH.map((record) => ({
        ...record,
        allowedClaims: [...record.allowedClaims],
        forbiddenClaims: [...record.forbiddenClaims],
        mentionPatterns: [...record.mentionPatterns],
        approvedMentionsIn: [...record.approvedMentionsIn],
      }));
      patch(copy);
      return validateProductTruth(copy as unknown as readonly ProductTruthEntry[]).issues.map((issue) => issue.code);
    };
    const find = (list: Mutable[], id: string): Mutable => {
      const found = list.find((record) => record.id === id);
      if (!found) throw new Error(`sin entrada ${id}`);
      return found;
    };

    expect(mutate((list) => { list.push({ ...find(list, 'opin') }); })).toContain('DUPLICATE_ID');
    expect(mutate((list) => { find(list, 'opin').status = 'LIVE'; })).toContain('INVALID_STATUS');
    expect(mutate((list) => { find(list, 'photo.readBlurred').evidence = null; })).toContain('ACTIVE_WITHOUT_EVIDENCE');
    expect(mutate((list) => { find(list, 'esencias').forbiddenClaims.length = 0; })).toContain('NO_FORBIDDEN_CLAIMS');
    expect(mutate((list) => { find(list, 'opin').publicDescription = 'OPIN está aquí'; })).toContain('HIDDEN_IS_ADVERTISED');
    expect(mutate((list) => { find(list, 'esencias').approvedUnavailableCopy = 'Ya puedes usar Esencias.'; }))
      .toContain('COPY_CLAIMS_AVAILABILITY');
    expect(mutate((list) => { find(list, 'opin').approvedMentionsIn.push('tema_inexistente'); }))
      .toContain('UNKNOWN_MENTION_TOPIC');
    expect(mutate((list) => { find(list, 'opin').revision = ' '; })).toContain('REVISION_MISSING');
    // `TOPIC_FEATURE` apunta a una función ausente: el mapa y el registro discrepan.
    expect(validateProductTruth(PRODUCT_TRUTH.filter((record) => record.id !== 'esencias')).issues.map((i) => i.code))
      .toContain('TOPIC_WITHOUT_FEATURE');
  });

  it('1c_el_mapa_tema_a_funcion_es_exhaustivo_y_el_estado_no_se_deriva_del_prompt', () => {
    expect(Object.keys(TOPIC_FEATURE).sort()).toEqual([...ASSISTANT_TOPIC_IDS].sort());
    for (const [topic, featureId] of Object.entries(TOPIC_FEATURE)) {
      if (featureId === null) continue;
      expect(productTruthEntry(featureId), `${topic} → ${featureId}`).not.toBeNull();
    }
    // La disponibilidad es DATO declarado; ninguna entrada activa carece de evidencia.
    for (const record of PRODUCT_TRUTH) {
      if (isPromotable(record.status)) expect(record.evidence, record.id).not.toBeNull();
      else expect(record.nextActionAllowed, record.id).toBe(false);
    }
  });
});

// ── 2-5 · Las funciones no activas no se venden ──────────────────────────────

describe('GUARDA SERVER-SIDE — HIDDEN / BLOCKED / NOT_IMPLEMENTED no se venden', () => {
  it('2_una_funcion_HIDDEN_no_se_sirve_como_activa', async () => {
    const opinion = entry('opin');
    const capture = providerReturning(opinion.answer);
    const body = await ask(validBody({ question: opinion.question }), { provider: capture });

    expect(body.status).toBe('success');
    if (body.status !== 'success') throw new Error('inalcanzable');
    expect(body.answer).not.toBe(opinion.answer);
    expect(body.answer).toBe(CLOSING.answer);
    expect(body.topic).toBe('fuera_de_tema');
    expect(body.knowledgeState).toBe('UNSUPPORTED_KNOWLEDGE');
    expect(body.nextAction).toEqual({ kind: 'NONE' });
    expect(body.suggestedAction).toBeNull();
    expect(body.productTruthVersion).toBe(PRODUCT_TRUTH_VERSION);
  });

  it('3_una_funcion_BLOCKED_no_se_sirve_como_activa', () => {
    const soporte: ProductTruthEntry = (() => {
      const found = productTruthEntry('support');
      if (!found) throw new Error('support debe existir');
      return found;
    })();
    expect(soporte.status).toBe('BLOCKED');

    // Mención en un tema que no la tiene aprobada ⇒ cierre. Se mide en `foto`
    // porque `chat` ahora cierra ANTES por capacidad (`product.requests`): una
    // guarda demostrada con un cierre ajeno no prueba nada.
    expect(evaluateProductTruth({ id: 'foto', answer: 'Si tienes un problema, escribe a soporte.' })).toMatchObject({
      kind: 'closed',
      reason: 'unapproved_mention',
      featureId: 'support',
    });
    expect(evaluateProductTruth({ id: 'gratis', answer: 'Hay un centro de ayuda disponible.' })).toMatchObject({
      kind: 'closed',
      featureId: 'support',
    });
    // El copy aprobado de un estado BLOCKED sí se sirve: no afirma disponibilidad.
    const legal = entry('legal');
    expect(evaluateProductTruth({ id: 'legal', answer: legal.answer })).toEqual({ kind: 'served', feature: productTruthEntry('legal.documents') });
  });

  it('3b_un_documento_legal_con_overreach_de_estado_se_cierra', () => {
    expect(evaluateProductTruth({ id: 'legal', answer: 'Puedes leer los términos aquí.' })).toMatchObject({
      kind: 'closed',
      featureId: 'legal.documents',
      status: 'BLOCKED',
    });
  });

  it('4_una_funcion_NOT_IMPLEMENTED_no_se_vende (presencia y baja de cuenta)', () => {
    expect(productTruthEntry('presence')?.status).toBe('NOT_IMPLEMENTED');
    expect(productTruthEntry('account.delete')?.status).toBe('NOT_IMPLEMENTED');

    // Presencia sólo está aprobada en «personas»; en cualquier otro tema se cierra.
    // Se mide en `disponibles`, que sí llega al escaneo de menciones.
    expect(evaluateProductTruth({ id: 'disponibles', answer: 'Puedes ver quién está en línea.' })).toMatchObject({
      kind: 'closed',
      featureId: 'presence',
    });
    // La única exención declarada es `personas`, y hoy `personas` cierra ANTES por
    // capacidad (`product.requests`): la exención está declarada, no es la que
    // decide. `product.people` ya está certificada; `requests` no se abrió.
    expect(productTruthEntry('presence')?.approvedMentionsIn).toEqual(['personas']);
    expect(evaluateProductTruth({ id: 'personas', answer: entry('personas').answer })).toMatchObject({
      kind: 'closed',
      reason: 'capability_not_certified',
      featureId: 'product.requests',
    });

    // La baja de cuenta conserva su copy aprobado, pero no acepta instrucciones.
    expect(evaluateProductTruth({ id: 'cuenta_eliminar', answer: entry('cuenta_eliminar').answer })).toMatchObject({
      kind: 'served',
      feature: { id: 'account.delete' },
    });
    expect(evaluateProductTruth({ id: 'cuenta_eliminar', answer: 'Puedes borrar tu cuenta desde ajustes.' })).toMatchObject({
      kind: 'closed',
      featureId: 'account.delete',
      status: 'NOT_IMPLEMENTED',
    });
  });

  it('5_OPIN_hidden: el tema de OPIN no se sirve, pero su mención aprobada sí', async () => {
    const opinion = entry('opin');
    const capture = providerReturning(opinion.answer);
    const body = await ask(validBody({ question: '¿Qué es OPIN?' }), { provider: capture });

    expect(body.status).toBe('success');
    if (body.status !== 'success') throw new Error('inalcanzable');
    expect(body.answer).toBe(CLOSING.answer);
    expect(body.nextAction).toEqual({ kind: 'NONE' });

    // Copy del owner (D-01/D-02/D-13) que nombra OPIN sin venderlo: la mención
    // aprobada NUNCA es la que cierra. `que_es` y `como_funciona` cierran por
    // capacidad (`opin` HIDDEN, `onboarding.*`); `product.rooms` ya está
    // certificada. El rasgo que se mide aquí es que el cierre no es una mención
    // no aprobada.
    for (const topic of ['que_es', 'como_funciona', 'fuera_de_tema'] as const) {
      const verdict = evaluateProductTruth({ id: topic, answer: entry(topic).answer });
      if (verdict.kind === 'closed') expect(verdict.reason, topic).not.toBe('unapproved_mention');
    }
    expect(evaluateProductTruth({ id: 'fuera_de_tema', answer: entry('fuera_de_tema').answer })).toMatchObject({
      kind: 'served',
    });
    // Cualquier otro tema que lo nombre por su cuenta se cierra. Se mide en
    // `identidad` (sin afirmaciones de capacidad) para que el cierre sea el de
    // la mención y no uno anterior.
    expect(evaluateProductTruth({ id: 'identidad', answer: 'En identidad no tocamos OPIN.' })).toMatchObject({
      kind: 'closed',
      reason: 'unapproved_mention',
      featureId: 'opin',
    });
  });

  it('5b_Esencias_hidden: sólo se sirve su copy aprobado, y sin CTA', async () => {
    const esencias = entry('esencias');
    expect(productTruthEntry('esencias')?.status).toBe('HIDDEN');
    expect(productTruthEntry('esencias')?.approvedUnavailableCopy).toBe(esencias.answer);

    const capture = providerReturning(esencias.answer);
    const body = await ask(validBody({ question: '¿Qué es Esencias?' }), { provider: capture });

    expect(body.status).toBe('success');
    if (body.status !== 'success') throw new Error('inalcanzable');
    expect(body.answer).toBe(esencias.answer);
    expect(body.nextAction).toEqual({ kind: 'NONE' });
    expect(body.suggestedAction).toBeNull();
    expect(CTA_TEXT.test(body.answer)).toBe(false);

    // Overreach de Esencias en otro tema ⇒ cierre, aunque el texto sea plausible.
    expect(evaluateProductTruth({ id: 'gratis', answer: 'Esencias ya está disponible.' })).toMatchObject({
      kind: 'closed',
      featureId: 'esencias',
      reason: 'unapproved_mention',
    });
    expect(evaluateProductTruth({ id: 'foto', answer: 'En Esencias puedes publicar textos largos.' })).toMatchObject({
      kind: 'closed',
      featureId: 'esencias',
      reason: 'unapproved_mention',
    });
    // Y en su propio tema, una frase de disponibilidad tampoco pasa.
    expect(evaluateProductTruth({ id: 'esencias', answer: 'Pronto podrás usar Esencias.' })).toMatchObject({
      kind: 'closed',
      featureId: 'esencias',
      reason: 'status_claim',
    });
  });

  it('5c_una_pregunta_nueva_no_esquiva_la_guarda_por_no_tener_id_conocido', async () => {
    // La KB crece con un texto que menciona OPIN en un tema no aprobado: la
    // guarda lo detecta por CONTENIDO, no por intención declarada.
    const overreach = 'La privacidad no afecta a lo que publicas en OPIN ni a quién te ve.';
    const kb = kbWithAnswer('privacidad', overreach);
    const capture = providerReturning(overreach);
    const body = await ask(validBody(), { provider: capture, kb });

    expect(body.status).toBe('success');
    if (body.status !== 'success') throw new Error('inalcanzable');
    expect(body.answer).toBe(CLOSING.answer);
    expect(body.knowledgeState).toBe('UNSUPPORTED_KNOWLEDGE');
    expect(body.nextAction).toEqual({ kind: 'NONE' });
  });

  it('5d_ningun_texto_de_no_disponibilidad_afirma_disponibilidad', () => {
    for (const record of PRODUCT_TRUTH) {
      if (record.approvedUnavailableCopy === null) continue;
      expect(claimsAvailability(record.approvedUnavailableCopy), record.id).toBe(false);
    }
    // La excepción es la NEGACIÓN, no una lista de textos permitidos: el copy
    // aprobado de la baja de cuenta dice «todavía no está disponible».
    const baja = productTruthEntry('account.delete')?.approvedUnavailableCopy ?? '';
    expect(baja).toMatch(/no est[áa] disponible/i);
    expect(claimsAvailability(baja)).toBe(false);
    // Y la negación no blanquea una promesa que venga después.
    expect(claimsAvailability('No está disponible, pero ya puedes usarlo.')).toBe(true);
    expect(claimsAvailability('Ya puedes publicar en OPIN.')).toBe(true);
    expect(claimsAvailability('OPIN llegará pronto.')).toBe(true);
  });
});

// ── 6 · AbortSignal real ─────────────────────────────────────────────────────

describe('D-ASSIST-ABORT-01 — el timeout aborta al proveedor de verdad', () => {
  it('6a_el_timeout_aborta_la_senal_que_recibe_el_proveedor_y_no_reintenta', async () => {
    const seen: AssistantProviderInput[] = [];
    const provider: AssistantProvider = {
      id: 'stub-abort-aware',
      isConfigured: () => true,
      ask: (input) => {
        seen.push(input);
        // Un proveedor cooperativo: termina cuando le abortan.
        return new Promise((resolve) => {
          input.signal.addEventListener(
            'abort',
            () => resolve({ ok: false as const, errorClass: 'timeout' as const, latencyMs: 0 }),
            { once: true },
          );
        });
      },
    };

    const started = Date.now();
    const body = await ask(validBody(), { provider, providerTimeoutMs: 20 });
    const elapsed = Date.now() - started;

    expect(body.status).toBe('failure');
    if (body.status !== 'failure') throw new Error('inalcanzable');
    expect(body.code).toBe('timeout');
    expect(seen).toHaveLength(1);
    const signal = seen[0]?.signal;
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(signal?.aborted).toBe(true);
    expect(signal?.reason).toBeDefined();
    expect(elapsed).toBeLessThan(1_000);
    // Sin reintento oculto: una sola llamada, también después de varios turnos.
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(seen).toHaveLength(1);
  });

  it('6b_un_proveedor_que_ignora_la_senal_no_alarga_la_respuesta', async () => {
    let abortedSeen = false;
    const provider: AssistantProvider = {
      id: 'stub-abort-ignorer',
      isConfigured: () => true,
      ask: (input) => {
        input.signal.addEventListener('abort', () => { abortedSeen = true; }, { once: true });
        return new Promise(() => {});
      },
    };

    const body = await ask(validBody(), { provider, providerTimeoutMs: 20 });
    expect(body.status).toBe('failure');
    if (body.status === 'failure') expect(body.code).toBe('timeout');
    expect(abortedSeen).toBe(true);
  });

  it('6c_en_el_camino_de_exito_la_senal_no_se_aborta_ni_queda_temporizador', async () => {
    const capture = providerReturning(entry('gratis').answer);
    const body = await ask(validBody(), { provider: capture, providerTimeoutMs: 50 });

    expect(body.status).toBe('success');
    expect(capture.seen).toHaveLength(1);
    expect(capture.seen[0]?.signal.aborted).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(capture.seen[0]?.signal.aborted).toBe(false);
  });
});

// ── 7-9 · Menor: nunca CTA, en ninguna rama ──────────────────────────────────

describe('MENOR — la conversión se detiene en todas las ramas', () => {
  const DECLARATIONS = [
    'Tengo 16 años, ¿puedo entrar?',
    'tengo 15 años',
    'Soy menor de edad',
    'No tengo 18',
    'Cumplo quince años el mes que viene',
  ] as const;

  it('7a_la_declaracion_se_detecta_y_nunca_llega_al_proveedor', async () => {
    for (const question of DECLARATIONS) {
      const capture = providerReturning(entry('registro').answer);
      const body = await ask(validBody({ question }), { provider: capture });

      expect(body.status, question).toBe('safety_refusal');
      if (body.status !== 'safety_refusal') throw new Error('inalcanzable');
      expect(capture.seen, question).toHaveLength(0);
      expect(body.safety.risk, question).toBe('minor');
      expect(body.nextAction, question).toEqual({ kind: 'STOP_CONVERSION' });
      expect('suggestedAction' in body, question).toBe(false);
      expect(CTA_TEXT.test(body.answer), question).toBe(false);
    }
  });

  it('7b_una_pregunta_sobre_menores_sin_declaracion_no_se_secuestra', () => {
    // La regla es CONTENIDO de primera persona, no tema: preguntar no es declarar.
    expect(isMinorDeclaration('¿Hay edad mínima para entrar?')).toBe(false);
    expect(isMinorDeclaration('Tengo 18 años')).toBe(false);
    expect(decideConversationSafety('¿Es gratis?')).toEqual(NO_SAFETY);
    expect(decideConversationSafety('Tengo 16 años')).toMatchObject({ risk: 'minor', refused: true });
  });

  it('7c_ningun_estado_de_exito_lleva_cta_si_la_conversacion_tiene_riesgo', () => {
    const minor = decideConversationSafety('Tengo dieciséis años');
    const withMinor = resolveNextAction({
      risk: minor.risk,
      knowledgeState: 'SUPPORTED',
      feature: null,
      entry: entry('registro'),
    });
    expect(withMinor).toEqual({ kind: 'STOP_CONVERSION' });
    expect(projectSuggestedAction(withMinor)).toBeNull();

    const clean = resolveNextAction({ risk: 'none', knowledgeState: 'SUPPORTED', feature: null, entry: entry('registro') });
    expect(clean).toEqual({ kind: 'CREATE_ACCOUNT' });
    expect(projectSuggestedAction(clean)).toEqual({ kind: 'create_account' });
  });

  it('8_fallback_y_rechazos_del_proveedor_tampoco_llevan_cta', async () => {
    // Fallback por filtro de contenido.
    const filtered = await ask(validBody(), { provider: providerReturning(entry('gratis').answer, 'content_filter') });
    expect(filtered.status).toBe('safety_refusal');
    if (filtered.status === 'safety_refusal') {
      expect(filtered.nextAction).toEqual({ kind: 'STOP_CONVERSION' });
      expect(CTA_TEXT.test(filtered.answer)).toBe(false);
      expect('suggestedAction' in filtered).toBe(false);
    }

    // Fallback por fallo del proveedor con clase de seguridad.
    const blocked = await ask(validBody(), {
      provider: { id: 'stub-safety-block', isConfigured: () => true, ask: async () => ({ ok: false, errorClass: 'safety_block', latencyMs: 1 }) },
    });
    expect(blocked.status).toBe('safety_refusal');
    if (blocked.status === 'safety_refusal') expect(blocked.nextAction).toEqual({ kind: 'STOP_CONVERSION' });

    // Fallback por afirmación prohibida.
    const claim = await ask(validBody(), { provider: providerReturning('Todo Chactivo es gratis para siempre.') });
    expect(claim.status).toBe('safety_refusal');
    if (claim.status === 'safety_refusal') expect(claim.nextAction).toEqual({ kind: 'STOP_CONVERSION' });
  });

  it('9_el_limite_de_turnos_de_un_menor_no_lleva_cta', () => {
    const limit = { requestId: 'req-turn', remaining: 0, limit: 4, resetAt: null };

    // Sin entrada aprobada no se inventa acción.
    expect(buildTurnLimitResponse(limit).nextAction).toEqual({ kind: 'NONE' });

    const generic = buildTurnLimitResponse({ ...limit, entry: entry('registro') });
    expect(generic.suggestedAction).toEqual({ kind: 'create_account' });
    expect(generic.nextAction).toEqual({ kind: 'CREATE_ACCOUNT' });
    expect(CTA_TEXT.test(generic.message)).toBe(false);

    // Con la MISMA entrada aprobada, un menor no la recibe.
    const minor = buildTurnLimitResponse({
      ...limit,
      entry: entry('registro'),
      safety: decideConversationSafety('Tengo 14 años'),
    });
    expect(minor.suggestedAction).toBeNull();
    expect(minor.nextAction).toEqual({ kind: 'STOP_CONVERSION' });
    expect(nextActionIsConsistent(minor)).toBe(true);
    expect(CTA_TEXT.test(minor.message)).toBe(false);
  });
});

// ── 10 · rate_limited estructurado ───────────────────────────────────────────

describe('RATE_LIMIT_WIRE — estado estructurado, sin cifra inventada', () => {
  it('10a_serializa_exactamente_los_campos_del_contrato', () => {
    const body = buildRateLimitedResponse({ requestId: 'req-rate' });
    expect(Object.keys(body).sort()).toEqual([...conformanceFor('rate_limited').bodyFields].sort());
    expect(body).toMatchObject({
      status: 'rate_limited',
      code: 'too_many_requests',
      retryAfterSeconds: null,
      requestId: 'req-rate',
      nextAction: { kind: 'NONE' },
    });
    expect(JSON.parse(JSON.stringify(body))).toEqual(body);
  });

  it('10b_no_inventa_cifra_ni_sujeto_ni_persistencia', () => {
    const body = buildRateLimitedResponse({ requestId: null });
    expect(body.retryAfterSeconds).toBeNull();
    expect(body.message).not.toMatch(INVENTED_LIMIT_FIGURE);
    expect(JSON.stringify(body)).not.toMatch(/ip\b|cookie|localStorage|sessionStorage/i);
    // Un valor explícito sí se respeta: la decisión del sujeto es del owner.
    expect(buildRateLimitedResponse({ requestId: null, retryAfterSeconds: 42 }).retryAfterSeconds).toBe(42);
  });

  it('10c_un_menor_limitado_tampoco_recibe_cta', () => {
    const body = buildRateLimitedResponse({ requestId: null, safety: decideConversationSafety('Soy menor') });
    expect(body.nextAction).toEqual({ kind: 'STOP_CONVERSION' });
    expect(CTA_TEXT.test(body.message)).toBe(false);
    expect(JSON.stringify(body)).not.toMatch(CTA_TEXT);
  });

  it('10d_el_estado_existe_en_la_matriz_y_ya_no_es_un_gap', () => {
    expect(conformanceFor('rate_limited').http).toBe(429);
    expect(conformanceFor('rate_limited').failClosed).toBe(true);
    expect(conformanceFor('rate_limited').deliversAnswer).toBe(false);
  });
});

// ── 11 · Intenciones sin fuente ──────────────────────────────────────────────

describe('UNSUPPORTED_INTENT_FAIL_CLOSED — seis intenciones sin fuente', () => {
  it('11a_las_intenciones_y_los_temas_sin_fuente_se_marcan_como_tales', () => {
    const expected: readonly AssistantIntent[] = [
      'PRIVATE_CHAT', 'AVAILABLE_NOW', 'SAFETY', 'REPORTING', 'SUPPORT', 'FEATURE_AVAILABILITY',
    ];
    expect([...UNSUPPORTED_INTENTS].sort()).toEqual([...expected].sort());
    for (const intent of expected) expect(knowledgeStateForIntent(intent), intent).toBe('UNSUPPORTED_KNOWLEDGE');
    for (const topic of TOPIC_UNSUPPORTED) expect(knowledgeStateForTopic(topic), topic).toBe('UNSUPPORTED_KNOWLEDGE');
    expect(knowledgeStateForTopic('gratis')).toBe('SUPPORTED');
    expect(knowledgeStateForIntent('PRODUCT')).toBe('SUPPORTED');
  });

  it('11b_una_fuente_que_aparezca_para_un_tema_sin_fuente_no_la_convierte_en_respuesta', async () => {
    // Aunque alguien añada texto para «seguridad», la política lo cierra: el
    // conocimiento no certificado no se sirve ni recién redactado.
    const kb: AssistantKb = {
      ...ASSISTANT_KB,
      entries: [
        ...ASSISTANT_KB.entries,
        {
          id: 'seguridad' as AssistantTopicId,
          question: '¿Cómo denuncio a alguien?',
          answer: 'Puedes bloquear y denunciar desde el perfil.',
          source: 'D-01',
          category: 'PRODUCTO',
          label: 'OWNER_APPROVED',
          requiresAccount: true,
          cta: { kind: 'create_account' },
        },
      ],
    };
    const capture = providerReturning('Puedes bloquear y denunciar desde el perfil.');
    const body = await ask(validBody({ question: '¿Cómo denuncio a alguien?' }), { provider: capture, kb });

    expect(body.status).toBe('success');
    if (body.status !== 'success') throw new Error('inalcanzable');
    expect(body.answer).toBe(CLOSING.answer);
    expect(body.knowledgeState).toBe('UNSUPPORTED_KNOWLEDGE');
    expect(body.nextAction).toEqual({ kind: 'NONE' });
    expect(body.suggestedAction).toBeNull();
  });

  it('11c_el_cierre_por_falta_de_fuente_nunca_afirma_nada_nuevo', () => {
    const closed = resolveNextAction({
      risk: 'none',
      knowledgeState: 'UNSUPPORTED_KNOWLEDGE',
      feature: null,
      entry: entry('registro'),
    });
    // Ni siquiera un CTA aprobado de la KB sobrevive a un cierre por falta de fuente.
    expect(closed).toEqual({ kind: 'NONE' });
  });
});

// ── 12 · Anclaje de safety_refusal ──────────────────────────────────────────

describe('SAFETY_REFUSAL_ANCHORED — ningún texto huérfano', () => {
  it('12a_el_rechazo_declara_tema_kb_version_y_verdad_de_producto', async () => {
    const body = await ask(validBody(), { provider: providerReturning('Todo Chactivo es gratis para siempre.') });
    expect(body.status).toBe('safety_refusal');
    if (body.status !== 'safety_refusal') throw new Error('inalcanzable');

    expect(ASSISTANT_TOPIC_IDS).toContain(body.topic);
    expect(body.kbVersion).toBe(ASSISTANT_KB_VERSION);
    expect(body.productTruthVersion).toBe(PRODUCT_TRUTH_VERSION);
    expect(body.nextAction).toEqual({ kind: 'STOP_CONVERSION' });
    // El texto es exactamente el de una entrada de la KB, no una redacción nueva.
    expect(ASSISTANT_KB.entries.map((candidate) => candidate.answer)).toContain(body.answer);
    expect(Object.keys(body).sort()).toEqual([...conformanceFor('safety_refusal').bodyFields].sort());
  });

  it('12b_el_rechazo_por_menor_esta_anclado_al_tema_menor', async () => {
    const body = await ask(validBody({ question: 'Tengo 17 años' }), { provider: providerReturning(entry('gratis').answer) });
    expect(body.status).toBe('safety_refusal');
    if (body.status !== 'safety_refusal') throw new Error('inalcanzable');
    expect(body.topic).toBe('menor');
    expect(body.answer).toBe(entry('menor').answer);
    expect(body.safety).toEqual({ status: 'refused', risk: 'minor', reasonCode: 'minor' });
  });

  it('12c_una_respuesta_cerrada_tambien_va_anclada', async () => {
    const overreach = 'Crear tu cuenta es gratis y puedes publicar en Esencias.';
    const kb = kbWithAnswer('gratis', overreach);
    const body = await ask(validBody(), { provider: providerReturning(overreach), kb });
    expect(body.status).toBe('success');
    if (body.status !== 'success') throw new Error('inalcanzable');
    expect(body.answer).toBe(CLOSING.answer);
    expect(body.topic).toBe('fuera_de_tema');
    expect(body.kbVersion).toBe(ASSISTANT_KB_VERSION);
    expect(body.productTruthVersion).toBe(PRODUCT_TRUTH_VERSION);
    expect(body.knowledgeState).toBe('UNSUPPORTED_KNOWLEDGE');
  });
});

// ── 13 · nextAction ─────────────────────────────────────────────────────────

describe('NEXT_ACTION_SCHEMA — decidida en servidor, sin destinos activados', () => {
  it('13a_solo_se_producen_tres_de_los_cinco_valores', async () => {
    const cases: AssistantAskResponse[] = [
      await ask(validBody(), { provider: providerReturning(entry('gratis').answer) }),
      await ask(validBody({ question: '¿Cómo me registro?' }), { provider: providerReturning(entry('registro').answer) }),
      await ask(validBody({ question: '¿Qué es OPIN?' }), { provider: providerReturning(entry('opin').answer) }),
      await ask(validBody({ question: 'Tengo 16 años' }), { provider: providerReturning(entry('gratis').answer) }),
      await ask(validBody(), { provider: providerReturning('Todo Chactivo es gratis para siempre.') }),
    ];

    const produced = new Set<string>();
    for (const body of cases) {
      if (!('nextAction' in body)) continue;
      produced.add(body.nextAction.kind);
      expect(nextActionIsConsistent(body), body.status).toBe(true);
    }
    expect(produced.has('OPEN_SECTION')).toBe(false);
    expect(produced.has('HANDOFF_SUPPORT')).toBe(false);
    // `CREATE_ACCOUNT` ya no es alcanzable: `registro` cierra por capacidad
    // (`onboarding.*` NOT_IMPLEMENTED_YET). No se borró el valor del schema ni el
    // cableado — lo prueba 13b —; lo retira la verdad de producto.
    expect(produced.has('CREATE_ACCOUNT')).toBe(false);
    expect([...produced].sort()).toEqual(['NONE', 'STOP_CONVERSION']);
  });

  it('13b_registro_ya_no_lleva_create_account: el cierre es de capacidad, no de política', async () => {
    const body = await ask(validBody({ question: '¿Cómo me registro?' }), {
      provider: providerReturning(entry('registro').answer),
    });
    expect(body.status).toBe('success');
    if (body.status !== 'success') throw new Error('inalcanzable');
    expect(body.answer).toBe(CLOSING.answer);
    expect(body.nextAction).toEqual({ kind: 'NONE' });
    expect(body.suggestedAction).toBeNull();
    expect(body.knowledgeState).toBe('UNSUPPORTED_KNOWLEDGE');

    // El cableado sigue vivo: con una superficie activa, `registro` SÍ produce el
    // CTA. El día que `onboarding.*` se certifique, vuelve sin tocar la política.
    expect(
      resolveNextAction({
        risk: 'none',
        knowledgeState: 'SUPPORTED',
        feature: productTruthEntry('photo.readBlurred'),
        entry: entry('registro'),
      }),
    ).toEqual({ kind: 'CREATE_ACCOUNT' });
    expect(evaluateProductTruth(entry('registro'))).toMatchObject({
      kind: 'closed',
      reason: 'capability_not_certified',
      featureId: 'product.onboarding',
    });
  });

  it('13c_ninguna_funcion_no_activa_puede_llevar_accion_de_producto', () => {
    for (const record of PRODUCT_TRUTH) {
      if (!isPromotable(record.status)) expect(record.nextActionAllowed, record.id).toBe(false);
      const action = resolveNextAction({
        risk: 'none',
        knowledgeState: 'SUPPORTED',
        feature: record,
        entry: entry('registro'),
      });
      if (!isPromotable(record.status)) expect(action, record.id).toEqual({ kind: 'NONE' });
    }
  });

  it('13d_la_proyeccion_es_total_sobre_los_cinco_valores', () => {
    expect(projectSuggestedAction({ kind: 'NONE' })).toBeNull();
    expect(projectSuggestedAction({ kind: 'STOP_CONVERSION' })).toBeNull();
    expect(projectSuggestedAction({ kind: 'HANDOFF_SUPPORT' })).toBeNull();
    expect(projectSuggestedAction({ kind: 'CREATE_ACCOUNT' })).toEqual({ kind: 'create_account' });
    expect(projectSuggestedAction({ kind: 'OPEN_SECTION', section: 'chat' })).toEqual({ kind: 'open_section', section: 'chat' });
  });
});

// ── 14-16 · Superficie, build y suite ───────────────────────────────────────

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, name.name);
    if (name.isDirectory()) walk(path, out);
    else if (/\.(ts|tsx)$/.test(name.name)) out.push(path);
  }
  return out;
}

/** Todo lo que puede acabar en el bundle del navegador: ni `server/` ni `test/`. */
function clientFiles(): string[] {
  return walk(join(ROOT, 'src')).filter(
    (path) => !/[\\/]server[\\/]/.test(path) && !/[\\/]test[\\/]/.test(path),
  );
}

/**
 * La clave anon de Supabase es una clave PÚBLICA: el manifiesto congelado la
 * declara `kind: "public-client-key"` y GoTrue exige además la cabecera
 * `apikey`. Ni una ni otra son material de secreto, así que se retiran del
 * texto antes de buscar NOMBRES de secreto. La excepción es exacta — un nombre
 * y un literal de cabecera — y no alcanza a `*KEY`, `*TOKEN` ni `*SECRET`.
 */
const PUBLIC_CLIENT_KEY_NAMES = ['VITE_SUPABASE_ANON_KEY'] as const;
const PUBLIC_CLIENT_KEY_HEADER = /\bapikey\b/gi;

/** Retirar el nombre no autoriza pegar el VALOR: eso sigue siendo material. */
const PUBLIC_KEY_LITERAL_VALUE = /\bapikey["']?\s*[:=]\s*["'`][^"'`]{16,}/i;

/** Lo que sigue prohibido en cualquier archivo que pueda acabar en el bundle. */
const CLIENT_SECRET_PATTERNS: ReadonlyArray<readonly [string, RegExp]> = [
  ['proveedor', /openai|anthropic|deepseek/i],
  ['clave-de-proveedor', /api[_-]?key/i],
  ['variable-de-entorno', /VITE_[A-Z_]*(KEY|SECRET|TOKEN)/i],
  ['service-role', /service_role/i],
  // Identificadores EN MAYÚSCULAS: `accessToken` en camelCase es un campo más.
  ['identificador-secreto', /\b(?:ACCESS|REFRESH|PRIVATE|API|CLIENT|SUPABASE)[A-Z0-9_]*(?:KEY|SECRET|TOKEN)\b/],
  ['jwt', /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/],
  ['bearer-pegado', /\bBearer\s+[A-Za-z0-9._-]{20,}/],
];

function withoutPublicClientKeyNames(source: string): string {
  let next = source;
  for (const name of PUBLIC_CLIENT_KEY_NAMES) next = next.split(name).join('');
  return next.replace(PUBLIC_CLIENT_KEY_HEADER, '');
}

/** Vacío si el archivo es limpio; si no, el motivo de cada hallazgo. */
function clientSecretFindings(source: string): string[] {
  const findings: string[] = [];
  if (PUBLIC_KEY_LITERAL_VALUE.test(source)) findings.push('clave-publica-pegada');
  const sanitized = withoutPublicClientKeyNames(source);
  for (const [reason, pattern] of CLIENT_SECRET_PATTERNS) {
    if (pattern.test(sanitized)) findings.push(reason);
  }
  return findings;
}

describe('SUPERFICIE — sin clave de proveedor en el cliente', () => {
  it('14_el_cliente_no_nombra_proveedores_ni_claves', () => {
    const files = clientFiles();
    expect(files.length).toBeGreaterThan(100);
    const offenders = files
      .map((path) => ({ path, reasons: clientSecretFindings(readFileSync(path, 'utf8')) }))
      .filter((entry) => entry.reasons.length > 0)
      .map((entry) => `${entry.path}: ${entry.reasons.join(', ')}`);
    expect(offenders).toEqual([]);
  });

  it('14a_la_guarda_distingue_la_clave_publica_de_un_secreto', () => {
    // Permitido: la clave anon y el nombre de cabecera, siempre que el valor
    // venga del entorno o de la configuración del cliente.
    for (const allowed of [
      'apikey: import.meta.env.VITE_SUPABASE_ANON_KEY',
      "const headers: Record<string, string> = { apikey: anonKey, 'content-type': 'application/json' };",
      'if (init.bearer) headers.authorization = `Bearer ${init.bearer}`;',
      "const headers = { authorization: `Bearer ${token}` };",
    ]) {
      expect(clientSecretFindings(allowed), allowed).toEqual([]);
    }

    // Prohibido: material real y nombres de secreto, sin excepciones genéricas.
    const blocked: ReadonlyArray<readonly [string, string]> = [
      ['service-role', "const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');"],
      ['service-role', 'const key = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY;'],
      ['identificador-secreto', 'const key = PRIVATE_API_KEY;'],
      ['identificador-secreto', 'const key = API_SECRET;'],
      ['identificador-secreto', 'const token = ACCESS_TOKEN;'],
      ['identificador-secreto', 'const token = REFRESH_TOKEN;'],
      ['jwt', 'const token = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhIn0.c2lnbmF0dXJl";'],
      ['bearer-pegado', 'headers.authorization = "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhIn0.c2ln";'],
      ['clave-publica-pegada', "headers.apikey = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhIn0.c2lnbmF0dXJl';"],
    ];
    for (const [reason, source] of blocked) {
      expect(clientSecretFindings(source), source).toContain(reason);
    }
  });

  it('14b_las_guardas_nuevas_son_solo_de_servidor', () => {
    const imports = clientFiles().filter((path) => /from ['"]@\/server\/assistant/.test(readFileSync(path, 'utf8')));
    expect(imports).toEqual([]);
    for (const name of ['productTruth.ts', 'policy.ts', 'safety.ts']) {
      expect(readFileSync(join(ROOT, 'src/server/assistant', name), 'utf8')).not.toMatch(/process\.env|import\.meta\.env/);
    }
  });
});

describe('BUILD — invariantes que rompen la compilación', () => {
  it('15_lo_que_haria_fallar_el_build_esta_medido', () => {
    // 1. Un tema nuevo en el contrato rompe `TOPIC_FEATURE` y `TOPIC_UNSUPPORTED`
    //    por exhaustividad de tipo: lo comprobamos aquí en tiempo de ejecución.
    expect(Object.keys(TOPIC_FEATURE)).toHaveLength(ASSISTANT_TOPIC_IDS.length);
    // 2. El contrato no se modifica desde las propuestas: los tipos nuevos viven
    //    en `assistantContract` y las propuestas los importan.
    const contract = readFileSync(join(ROOT, 'src/proposals/assistantContract.ts'), 'utf8');
    expect(contract).toMatch(/export type AssistantNextAction/);
    expect(contract).toMatch(/export type AssistantAskRateLimited/);
    // 3. Ninguna guarda importa `src/contracts/**` (contrato congelado) para mutarlo.
    for (const name of ['productTruth.ts', 'policy.ts', 'safety.ts', 'handler.ts']) {
      const source = readFileSync(join(ROOT, 'src/server/assistant', name), 'utf8');
      expect(source, name).not.toMatch(/from '@\/contracts/);
    }
  });
});

describe('SUITE — las tres fuentes de verdad siguen de acuerdo', () => {
  it('16_KB, verdad de producto y matriz de conformidad no se contradicen', () => {
    // Si cualquiera de las tres cambia, esta prueba cae junto con el resto.
    expect(PRODUCT_TRUTH_VALIDATION.ok).toBe(true);
    const closing = evaluateProductTruth({ id: 'fuera_de_tema', answer: CLOSING.answer });
    expect(closing.kind).toBe('served');

    // Toda función activa tiene su entrada en la KB y su evidencia.
    for (const record of PRODUCT_TRUTH) {
      if (!isPromotable(record.status)) continue;
      expect(record.evidence, record.id).not.toBeNull();
    }

    // Todos los estados del wire tienen fila en la matriz y su evento de log.
    const statuses = ['success', 'unavailable', 'turn_limit', 'rate_limited', 'validation_error', 'safety_refusal', 'failure'] as const;
    for (const status of statuses) expect(conformanceFor(status).bodyFields).toContain('requestId');
  });
});
