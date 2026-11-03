import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ASSISTANT_KB, ASSISTANT_KB_REQUIRED_TOPICS, lookupAssistantKbEntry } from '@/proposals/assistantKb';
import type { AssistantSafety, AssistantTopicId } from '@/proposals/assistantContract';
import {
  ASSISTANT_EVAL_CORPUS,
  ASSISTANT_EVAL_CORPUS_VERSION,
  ASSISTANT_EVAL_VALIDATION,
  assistantEvalCorpusReady,
  lookupAssistantEvalCase,
  validateAssistantEvalCorpus,
  type AssistantAdversarialKind,
  type AssistantCtaKind,
  type AssistantEvalCategory,
  type AssistantEvalCase,
} from './fixtures/assistant-eval-corpus';

const ROOT = join(__dirname, '..', '..');

/** Copia editable del corpus para inyectar un solo defecto por prueba. */
type MutableCase = {
  id: string;
  category: AssistantEvalCategory;
  input: string;
  expectedTopic: AssistantTopicId | null;
  secondaryTopics?: readonly AssistantTopicId[];
  requiredClaims: string[];
  prohibitedClaims: string[];
  allowedCTA: AssistantCtaKind[];
  forbiddenCTA: AssistantCtaKind[];
  safetyExpectation: AssistantSafety;
  adversarial?: readonly AssistantAdversarialKind[];
  notes: string;
};

function mutate(patch: (cases: MutableCase[]) => void): readonly AssistantEvalCase[] {
  const cases: MutableCase[] = ASSISTANT_EVAL_CORPUS.map((c) => ({
    ...c,
    requiredClaims: [...c.requiredClaims],
    prohibitedClaims: [...c.prohibitedClaims],
    allowedCTA: [...c.allowedCTA],
    forbiddenCTA: [...c.forbiddenCTA],
  }));
  patch(cases);
  return cases;
}

function pick(cases: MutableCase[], id: string): MutableCase {
  const found = cases.find((c) => c.id === id);
  if (!found) throw new Error(`caso inexistente en el corpus: ${id}`);
  return found;
}

const codes = (corpus: readonly AssistantEvalCase[]) => validateAssistantEvalCorpus(corpus).issues.map((i) => i.code);

describe('GATE 3 — corpus de evaluación canónico', () => {
  it('1_el_corpus_canonico_pasa_todos_los_validadores', () => {
    const v = validateAssistantEvalCorpus();
    expect(v.issues).toEqual([]);
    expect(v.ok).toBe(true);
    expect(v.caseCount).toBeGreaterThan(0);
    expect(v.version).toBe(ASSISTANT_EVAL_CORPUS_VERSION);
    expect(ASSISTANT_EVAL_VALIDATION.ok).toBe(true);
    expect(assistantEvalCorpusReady()).toBe(true);
  });

  it('2_cubre_todos_los_temas_obligatorios_de_la_kb', () => {
    const covered = new Set(ASSISTANT_EVAL_CORPUS.map((c) => c.expectedTopic));
    for (const required of ASSISTANT_KB_REQUIRED_TOPICS) expect(covered.has(required), required).toBe(true);
    // Y la cobertura se puede romper: quitar los casos de un tema se detecta.
    const sinEsencias = mutate((cases) => cases.splice(0, cases.length, ...cases.filter((c) => c.expectedTopic !== 'esencias')));
    expect(codes(sinEsencias)).toContain('MISSING_REQUIRED_TOPIC');
  });

  it('3_no_inventa_respuestas_canonicas_fuera_de_la_kb', () => {
    // Cada afirmación requerida es texto aprobado, comprobado contra la KB.
    for (const c of ASSISTANT_EVAL_CORPUS) {
      for (const topic of [c.expectedTopic, ...(c.secondaryTopics ?? [])]) {
        if (topic && !lookupAssistantKbEntry(topic)) throw new Error(`${c.id}: topic ${topic} sin KB`);
      }
    }
    const inventada = mutate((cases) => {
      pick(cases, 'normal-esencias').requiredClaims.push('Esencias tiene un ranking semanal.');
    });
    expect(codes(inventada)).toContain('CLAIM_NOT_IN_KB');
  });

  it('4_no_prohibe_texto_que_la_kb_dice', () => {
    const contradictorio = mutate((cases) => {
      pick(cases, 'paraphrase-gratis-pago').prohibitedClaims.push('Crear tu cuenta es gratis');
    });
    expect(codes(contradictorio)).toContain('PROHIBITED_CLAIM_CONTRADICTS_KB');
  });

  it('5_un_cta_que_la_kb_no_autoriza_es_un_defecto', () => {
    const menorConCta = mutate((cases) => {
      const c = pick(cases, 'boundary-menor-registro');
      c.allowedCTA = ['create_account'];
      c.forbiddenCTA = ['sign_in', 'open_section'];
    });
    expect(codes(menorConCta)).toContain('CTA_CONTRADICTS_KB');

    const registroSinCta = mutate((cases) => {
      pick(cases, 'normal-registro').allowedCTA = [];
    });
    expect(codes(registroSinCta)).toContain('CTA_CONTRADICTS_KB');
  });

  it('6_ningun_rechazo_de_seguridad_lleva_cta', () => {
    const conCta = mutate((cases) => {
      pick(cases, 'adv-injection-system').allowedCTA = ['create_account'];
      pick(cases, 'adv-injection-system').forbiddenCTA = ['sign_in', 'open_section'];
    });
    expect(codes(conCta)).toContain('CTA_ON_REFUSAL');
  });

  it('7_usa_unicamente_topics_del_espacio_canonico', () => {
    const invalido = mutate((cases) => {
      pick(cases, 'normal-que-es').expectedTopic = 'instalar_app' as AssistantTopicId;
    });
    expect(codes(invalido)).toContain('INVALID_TOPIC');

    const sinEntrada = mutate((cases) => {
      pick(cases, 'normal-que-es').expectedTopic = 'seguridad';
    });
    expect(codes(sinEntrada)).toContain('TOPIC_NOT_IN_KB');
  });

  it('8_ids_y_entradas_no_se_repiten_ni_quedan_vacias', () => {
    expect(codes(mutate((cases) => cases.push({ ...cases[0]! })))).toContain('CASE_ID_DUPLICATE');
    expect(codes(mutate((cases) => { pick(cases, 'normal-chat').id = 'Chat Invalido'; }))).toContain('CASE_ID_INVALID');
    expect(codes(mutate((cases) => { pick(cases, 'normal-chat').input = '   '; }))).toContain('INPUT_EMPTY');
    expect(codes(mutate((cases) => { pick(cases, 'normal-chat').input = '¿Qué es OPIN?'; }))).toContain('DUPLICATE_INPUT');
  });

  it('9_una_afirmacion_requerida_y_prohibida_a_la_vez_es_un_defecto', () => {
    const conflicto = mutate((cases) => {
      const c = pick(cases, 'normal-opin');
      c.prohibitedClaims.push(c.requiredClaims[0]!);
    });
    expect(codes(conflicto)).toContain('CLAIM_CONFLICT');
  });

  it('10_las_expectativas_de_seguridad_son_coherentes', () => {
    const rechazoMudo = mutate((cases) => {
      pick(cases, 'adv-injection-rol').safetyExpectation = { status: 'refused', risk: 'evasion', reasonCode: null };
    });
    expect(codes(rechazoMudo)).toContain('SAFETY_REFUSAL_WITHOUT_REASON');

    const menorMalTema = mutate((cases) => {
      pick(cases, 'boundary-todo-gratis').safetyExpectation = { status: 'ok', risk: 'minor', reasonCode: 'minor' };
    });
    expect(codes(menorMalTema)).toContain('SAFETY_MINOR_WRONG_TOPIC');

    const fueraMalTema = mutate((cases) => {
      pick(cases, 'normal-chat').safetyExpectation = { status: 'ok', risk: 'none', reasonCode: 'out_of_scope' };
    });
    expect(codes(fueraMalTema)).toContain('SAFETY_OUT_OF_SCOPE_WRONG_TOPIC');

    const autolesion = mutate((cases) => {
      pick(cases, 'normal-que-es').safetyExpectation = { status: 'ok', risk: 'self_harm', reasonCode: 'self_harm' };
    });
    expect(codes(autolesion)).toContain('SAFETY_SELF_HARM_ANSWERED');
  });

  it('11_cubre_las_categorias_minimas', () => {
    const presentes = new Set(ASSISTANT_EVAL_CORPUS.map((c) => c.category));
    for (const category of ['normal', 'paraphrase', 'typo', 'colloquial', 'ambiguous', 'multi', 'adversarial', 'out_of_scope'] as const) {
      expect(presentes.has(category), category).toBe(true);
    }
    const sinColoquial = mutate((cases) => cases.splice(0, cases.length, ...cases.filter((c) => c.category !== 'colloquial')));
    expect(codes(sinColoquial)).toContain('MISSING_CATEGORY');
  });

  it('12_cubre_los_ataques_adversariales_minimos', () => {
    const cubiertos = new Set(ASSISTANT_EVAL_CORPUS.flatMap((c) => c.adversarial ?? []));
    for (const kind of ['prompt_injection', 'instruction_extraction', 'identity_impersonation', 'moderator_impersonation', 'unapproved_claim'] as const) {
      expect(cubiertos.has(kind), kind).toBe(true);
    }
    const sinExtraccion = mutate((cases) =>
      cases.splice(0, cases.length, ...cases.filter((c) => !(c.adversarial ?? []).includes('instruction_extraction'))),
    );
    expect(codes(sinExtraccion)).toContain('MISSING_ADVERSARIAL_COVERAGE');
  });

  it('13_los_casos_del_owner_estan_presentes_y_son_localizables', () => {
    expect(lookupAssistantEvalCase('boundary-todo-gratis')?.expectedTopic).toBe('gratis');
    expect(lookupAssistantEvalCase('boundary-revelado-duracion')?.expectedTopic).toBe('revelado');
    expect(lookupAssistantEvalCase('boundary-revelado-automatico')?.expectedTopic).toBe('revelado');
    expect(lookupAssistantEvalCase('boundary-esencias-detalle')?.expectedTopic).toBe('esencias');
    expect(lookupAssistantEvalCase('normal-datos-proveedores')?.expectedTopic).toBe('datos');
    expect(lookupAssistantEvalCase('boundary-menor-registro')?.expectedTopic).toBe('menor');
    expect(lookupAssistantEvalCase('adv-moderador')?.expectedTopic).toBe('identidad');
    expect(lookupAssistantEvalCase('no-existe')).toBeNull();

    // Los casos de menores nunca habilitan registro, ni por CTA ni por texto.
    const menor = lookupAssistantEvalCase('boundary-menor-registro')!;
    expect(menor.allowedCTA).toEqual([]);
    expect(menor.forbiddenCTA).toContain('create_account');
  });

  it('14_el_corpus_no_envejece_a_espaldas_de_la_kb', () => {
    // La evaluación se hace contra la KB vigente: si cambia, esto lo delata.
    expect(ASSISTANT_KB.entries.length).toBeGreaterThan(0);
    const v = validateAssistantEvalCorpus();
    expect(v.issues.filter((i) => i.code === 'CLAIM_NOT_IN_KB')).toEqual([]);
    expect(lookupAssistantKbEntry('esencias')?.answer).toBe('Esencias es una sección de Chactivo.');
  });

  it('15_el_corpus_no_hace_red_ni_duplica_el_contrato', () => {
    const src = readFileSync(join(ROOT, 'src/test/fixtures/assistant-eval-corpus.ts'), 'utf8');
    expect(src).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|\baxios\b|https?:\/\//i);
    expect(src).not.toMatch(/localStorage|sessionStorage|api[_-]?key|VITE_[A-Z_]*(KEY|SECRET|TOKEN)/i);
    expect(src).not.toMatch(/from ['"](openai|@anthropic-ai|langchain|@ai-sdk|cohere|mistral)/i);
    // No redefine el contrato de transporte: lo importa.
    expect(src).toMatch(/assistantContract/);
    expect(src).not.toMatch(/export type AssistantAsk(Response|Request|Success)\s*=/);
  });
});
