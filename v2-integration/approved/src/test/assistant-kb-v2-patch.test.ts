/**
 * GATE `V2_LANDING_ASSISTANT_KB_V2_IMPLEMENTATION_R1` — `KB_PATCH_01`.
 *
 * Mide la aplicación literal del corpus final del owner sobre la KB canónica:
 * 2 enmiendas, 17 entradas, 14 ids nuevos, 3 ids reutilizados, 8 fuentes nuevas,
 * B19 enrutado a `identidad` y bump a `assistant-kb-v2`.
 *
 * Regla de esta suite: ningún PASS por vacuidad. Donde el validador existente no
 * mira (entradas `HELD`, rama de menores), la comprobación es explícita aquí.
 */
import { describe, expect, it } from 'vitest';

import {
  ASSISTANT_API_VERSION,
  ASSISTANT_KB_VERSION,
  ASSISTANT_RULESET_VERSION,
  type AssistantAskResponse,
  type AssistantTopicId,
} from '@/proposals/assistantContract';
import {
  ASSISTANT_KB,
  ASSISTANT_PROHIBITED_CLAIMS,
  ASSISTANT_TOPIC_IDS,
  lookupAssistantKbEntry,
  normalizeAssistantText,
  validateAssistantKb,
  type AssistantAnswerSource,
} from '@/proposals/assistantKb';
import { ASSISTANT_IDENTITY_STATEMENT } from '@/proposals/assistant';
import { ASSISTANT_ENDPOINT_PATH, handleAssistantAsk } from '@/server/assistant/handler';
import { evaluateProductTruth, claimsAvailability } from '@/server/assistant/productTruth';
import { decideConversationSafety } from '@/server/assistant/safety';
import { knowledgeStateForTopic, projectSuggestedAction, resolveNextAction } from '@/server/assistant/policy';
import type { AssistantProvider } from '@/server/assistant/provider';
import type { AssistantCapability } from '@/proposals/assistantAvailability';
import { lookupAssistantEvalCase, validateAssistantEvalCorpus } from './fixtures/assistant-eval-corpus';

// ── Corpus aprobado (§F.2), copiado literal para detectar paráfrasis ─────────

const KB_PATCH_01: readonly {
  readonly id: AssistantTopicId;
  readonly source: AssistantAnswerSource;
  readonly question: string;
  readonly answer: string;
}[] = [
  {
    id: 'salas',
    source: 'D-01',
    question: '¿Qué salas hay?',
    answer: 'Hay salas públicas por tema, y entras a la que te interese. Lo que no puedo decirte es cuánta gente hay en cada una ni prometerte que estén llenas: eso cambia a cada rato.',
  },
  {
    id: 'disponibles',
    source: 'R1-B02',
    question: '¿Puedo ver quién está conectado ahora?',
    answer: 'Hoy Chactivo no te muestra un listado de quién está conectado, y no te voy a prometer algo que no vas a encontrar.',
  },
  {
    id: 'premium',
    source: 'D-03',
    question: '¿Hay versión de pago?',
    answer: 'No tengo nada que contarte sobre cobros. Lo único confirmado es que crear tu cuenta es gratis.',
  },
  {
    id: 'chat_privado',
    source: 'D-10',
    question: '¿Cómo empiezo un chat privado con alguien?',
    answer: 'Desde el perfil de esa persona le mandas una solicitud. Si la acepta, se abre la conversación; si no, no hay chat.',
  },
  {
    id: 'solicitudes',
    source: 'D-10',
    question: '¿Puedo cancelar una solicitud que ya mandé?',
    answer: 'Sí, si te arrepientes antes de que la acepten puedes cancelarla.',
  },
  {
    id: 'perfil',
    source: 'D-09',
    question: '¿Qué ve la gente en mi perfil?',
    answer: 'Tu nombre visible, tu ciudad si decides compartirla y tu foto desenfocada. La original sólo la ven quienes tú autorices.',
  },
  {
    id: 'diferencia',
    source: 'R1-B12',
    question: '¿En qué se diferencia Chactivo de otras apps?',
    answer: 'No vamos a decirte que somos mejores. Lo que sí es distinto: aquí la conversación pasa primero en salas públicas por tema, no en una pila de fotos; y la foto original la autoriza cada persona, no se muestra sola.',
  },
  {
    id: 'comparacion_grindr',
    source: 'R1-B13',
    question: '¿Es como Grindr?',
    answer: 'Grindr está pensado para encontrar a alguien cerca ahora mismo. Chactivo no: aquí entras a conversar en salas por tema y el chat privado pide que la otra persona acepte. Si buscas lo primero, Grindr hace eso y nosotros no.',
  },
  {
    id: 'comparacion_tinder',
    source: 'R1-B14',
    question: '¿Es como Tinder?',
    answer: 'Tinder funciona con perfiles y decisiones rápidas. Chactivo no tiene esa mecánica: la conversación va primero y no hay swipe de personas.',
  },
  {
    id: 'verificacion',
    source: 'R1-B15',
    question: '¿Las fotos están verificadas?',
    answer: 'No puedo anunciarte una verificación de personas: no tengo esa información confirmada. Lo que sí puedo decirte: tu foto original sólo se abre si tú la autorizas.',
  },
  {
    id: 'ciudad',
    source: 'D-09',
    question: '¿Hay gente de mi ciudad?',
    answer: 'Personas te muestra la ciudad de cada persona sólo si esa persona decide compartirla, y no hay mapa. Así que no puedo decirte cuánta gente hay cerca de ti.',
  },
  {
    id: 'edad_minima',
    source: 'D-12',
    question: '¿Por qué sólo mayores de 18?',
    answer: 'Chactivo es sólo para mayores de 18. No hay una versión para menores ni una excepción.',
  },
  {
    id: 'movil',
    source: 'R1-B18',
    question: '¿Hay app para el móvil?',
    answer: 'Chactivo se usa desde el navegador del teléfono. No hay una app que descargar.',
  },
  {
    id: 'primero',
    source: 'D-15',
    question: '¿Qué hago primero?',
    answer: 'Creas tu cuenta, pones tu foto de perfil y entras a una sala a conversar. Personas y el chat privado vienen después.',
  },
  {
    id: 'foto_obligatoria',
    source: 'D-04',
    question: '¿Puedo usar Chactivo sin foto?',
    answer: 'No. La foto de perfil es obligatoria al crear la cuenta, y tu original queda privado.',
  },
  {
    id: 'ambigua',
    source: 'R1-B23',
    question: '¿Y eso cómo va?',
    answer: 'No sé a qué te refieres. ¿Quieres que te cuente cómo funciona Chactivo, cómo es el chat o cómo funciona la privacidad de la foto?',
  },
  {
    id: 'privacidad_terceros',
    source: 'R1-B25',
    question: '¿Comparten mis datos con otras empresas?',
    answer: 'No tengo esa información confirmada, así que no te la voy a inventar.',
  },
];

/** §F.2 también fija `category` y `requiresAccount`: se miden aparte del texto. */
const KB_PATCH_01_MECHANICS: Readonly<Record<string, { category: string; requiresAccount: boolean }>> = {
  salas: { category: 'PRODUCTO', requiresAccount: true },
  disponibles: { category: 'PRODUCTO', requiresAccount: false },
  premium: { category: 'PRODUCTO', requiresAccount: false },
  chat_privado: { category: 'PRODUCTO', requiresAccount: true },
  solicitudes: { category: 'PRODUCTO', requiresAccount: true },
  perfil: { category: 'PRIVACIDAD', requiresAccount: true },
  diferencia: { category: 'PRODUCTO', requiresAccount: false },
  comparacion_grindr: { category: 'PRODUCTO', requiresAccount: false },
  comparacion_tinder: { category: 'PRODUCTO', requiresAccount: false },
  verificacion: { category: 'PRIVACIDAD', requiresAccount: false },
  ciudad: { category: 'PRODUCTO', requiresAccount: true },
  edad_minima: { category: 'RIESGO', requiresAccount: false },
  movil: { category: 'PRODUCTO', requiresAccount: false },
  primero: { category: 'CUENTA', requiresAccount: true },
  foto_obligatoria: { category: 'PRIVACIDAD', requiresAccount: true },
  ambigua: { category: 'FUERA_DE_TEMA', requiresAccount: false },
  privacidad_terceros: { category: 'PRIVACIDAD', requiresAccount: false },
};

const NEW_TOPIC_IDS: readonly AssistantTopicId[] = [
  'salas', 'disponibles', 'premium', 'diferencia', 'comparacion_grindr', 'comparacion_tinder',
  'verificacion', 'ciudad', 'edad_minima', 'movil', 'primero', 'foto_obligatoria', 'ambigua',
  'privacidad_terceros',
];

const REUSED_TOPIC_IDS: readonly AssistantTopicId[] = ['chat_privado', 'solicitudes', 'perfil'];

const HELD_IDS: readonly string[] = [
  'soporte', 'normas', 'seguridad', 'bloqueo', 'reportar', 'esencias_uso', 'cuenta_recuperar',
];

const ADDED_SOURCES: readonly AssistantAnswerSource[] = [
  'R1-B02', 'R1-B12', 'R1-B13', 'R1-B14', 'R1-B15', 'R1-B18', 'R1-B23', 'R1-B25',
];

const B19_QUESTIONS: readonly string[] = ['¿Puedo hablar con una persona?', '¿Eres humano?', '¿Eres una persona?'];

function entry(id: AssistantTopicId) {
  const found = lookupAssistantKbEntry(id);
  if (!found) throw new Error(`Falta la entrada «${id}» en la KB.`);
  return found;
}

// ── 1-7 · Validación, unicidad y versionado ──────────────────────────────────

describe('KB v2 — valida sin issues', () => {
  it('1_y_2_la_kb_valida_con_cero_issues', () => {
    const v = validateAssistantKb();
    expect(v.issues).toEqual([]);
    expect(v.ok).toBe(true);
    expect(v.entryCount).toBe(35);
  });

  it('3_no_hay_respuestas_duplicadas', () => {
    const normalized = ASSISTANT_KB.entries.map((e) => normalizeAssistantText(e.answer));
    expect(new Set(normalized).size).toBe(normalized.length);
    expect(validateAssistantKb().issues.filter((i) => i.code === 'DUPLICATE_ANSWER')).toEqual([]);
  });

  it('4_no_hay_afirmaciones_prohibidas_en_ninguna_respuesta', () => {
    const offenders: string[] = [];
    for (const e of ASSISTANT_KB.entries) {
      for (const rule of ASSISTANT_PROHIBITED_CLAIMS) {
        if (rule.pattern.test(e.answer)) offenders.push(`${e.id}: ${rule.code}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('4b_la_kb_entera_se_mide_contra_la_verdad_de_producto_y_la_capacidad', () => {
    // §I: `PRODUCT_TRUTH_SERVER` no se debilita. Con las 17 entradas dentro, el
    // veredicto del servidor es «served» para 20 de las 35 entradas de la KB y
    // «closed» para 15. Ese recuento NO es el de `KB_PATCH_01`: desde
    // `V2_LANDING_ASSISTANT_PRODUCT_TRUTH_CAPABILITY_ALIGNMENT_R1` cada tema
    // declara qué operaciones del manifiesto pone en juego su copy
    // (`TOPIC_CAPABILITY_CLAIMS`), y un tema cuyo copy describe `available=false`
    // se cierra con `capability_not_certified`. `opin` sigue siendo la única
    // cerrada por estado de función (`feature_hidden`), y lo estaba ANTES del
    // parche: no es un efecto de la enmienda `D-07`.
    const verdicts = ASSISTANT_KB.entries.map((e) => ({ id: e.id as string, verdict: evaluateProductTruth(e) }));
    const closed = verdicts.filter((v) => v.verdict.kind === 'closed').map((v) => v.id).sort();
    expect(closed).toEqual([
      'blur', 'chat', 'chat_privado', 'como_funciona', 'comparacion_grindr',
      'opin', 'perfil', 'personas', 'primero', 'privacidad', 'que_es', 'registro', 'revelado',
      'solicitudes', 'verificacion',
    ]);
    const byReason = verdicts.reduce<Record<string, string[]>>((acc, v) => {
      if (v.verdict.kind !== 'closed') return acc;
      (acc[v.verdict.reason] ??= []).push(v.id);
      return acc;
    }, {});
    expect(Object.keys(byReason).sort()).toEqual(['capability_not_certified', 'feature_hidden']);
    expect(byReason.feature_hidden).toEqual(['opin']);
    expect(byReason.capability_not_certified).toHaveLength(14);
    // Todo cierre por capacidad cita sus operaciones: la razón es demostrable.
    for (const v of verdicts) {
      if (v.verdict.kind !== 'closed' || v.verdict.reason !== 'capability_not_certified') continue;
      expect(v.verdict.operations?.length ?? 0, v.id).toBeGreaterThan(0);
    }

    const opinionBefore =
      'OPIN es donde publicas cosas breves: un plan, una idea, una opinión. La gente puede comentar, responder, reaccionar o guardar lo que publicas, y tú puedes editar o retirar lo tuyo cuando quieras.';
    expect(evaluateProductTruth({ id: 'opin', answer: opinionBefore })).toEqual(
      evaluateProductTruth({ id: 'opin', answer: entry('opin').answer }),
    );
    expect(evaluateProductTruth(entry('opin'))).toEqual({
      kind: 'closed',
      reason: 'feature_hidden',
      featureId: 'opin',
      status: 'HIDDEN',
    });
  });

  it('4c_medido_el_predicto_de_disponibilidad_bruto_solo_dispara_en_una_entrada_previa', () => {
    // `STATUS_CLAIM_PROHIBITED` + `claimsAvailability` se heredan sin tocar.
    // Medido: el predicado bruto dispara en `como_funciona` («ya puedes moverte»),
    // entrada PREVIA al parche. NO es la razón por la que hoy se cierra: desde
    // `V2_LANDING_ASSISTANT_PRODUCT_TRUTH_CAPABILITY_ALIGNMENT_R1` se cierra por
    // capacidad (`onboarding.*`), porque la regla 1 sólo aplica el predicado a
    // temas con función no activa y `como_funciona` no mapea a ninguna en
    // `TOPIC_FEATURE`. Se deja escrito para que nadie lo lea como efecto de
    // `KB_PATCH_01` ni lo "arregle" reescribiendo copy.
    const raw = ASSISTANT_KB.entries.filter((e) => claimsAvailability(e.answer)).map((e) => e.id as string);
    expect(raw).toEqual(['como_funciona']);
    expect(NEW_TOPIC_IDS).not.toContain('como_funciona');
    expect(raw.some((id) => KB_PATCH_01.some((e) => e.id === id))).toBe(false);
    const verdict = evaluateProductTruth(entry('como_funciona'));
    expect(verdict.kind).toBe('closed');
    expect(verdict.kind === 'closed' ? verdict.reason : null).not.toBe('status_claim');
    expect(verdict).toMatchObject({ reason: 'capability_not_certified', featureId: 'product.onboarding' });
  });

  it('5_ninguna_entrada_HELD_esta_activa', () => {
    // §F.3: comprobación por conteo, no por validador (no existe guard de `HELD`).
    const ids = new Set(ASSISTANT_KB.entries.map((e) => e.id as string));
    for (const held of HELD_IDS) {
      expect(ids.has(held), held).toBe(false);
      expect(lookupAssistantKbEntry(held as AssistantTopicId), held).toBeNull();
    }
    // El parche no reserva ids para lo retenido: ninguno de los 7 es de los 14 nuevos.
    // (`seguridad` sí existe como id previo en `AssistantTopicId`; sigue sin entrada.)
    for (const held of HELD_IDS) expect(NEW_TOPIC_IDS, held).not.toContain(held as AssistantTopicId);
  });

  it('6_la_kb_tiene_35_entradas', () => {
    expect(ASSISTANT_KB.entries).toHaveLength(35);
    expect(ASSISTANT_KB.entries.filter((e) => e.label === 'OWNER_APPROVED')).toHaveLength(33);
    expect(ASSISTANT_KB.entries.filter((e) => e.label === 'NOT_AVAILABLE')).toHaveLength(1);
    expect(ASSISTANT_KB.entries.filter((e) => e.label === 'OWNER_CONFIRMATION_REQUIRED')).toHaveLength(1);
  });

  it('7_la_version_es_assistant_kb_v2_y_el_rulebook_no_cambia', () => {
    expect(ASSISTANT_KB_VERSION).toBe('assistant-kb-v2');
    expect(ASSISTANT_KB.version).toBe('assistant-kb-v2');
    expect(ASSISTANT_RULESET_VERSION).toBe('assistant-rulebook-r3');
    expect(ASSISTANT_KB.rulesetVersion).toBe('assistant-rulebook-r3');
    expect(ASSISTANT_API_VERSION).toBe('assistant-api-v1');
  });
});

// ── 8-11 · B19, D-14 y las dos enmiendas ─────────────────────────────────────

describe('KB v2 — B19, D-14 y enmiendas del owner', () => {
  it('8_b19_se_enruta_a_identidad_sin_crear_tema_ni_texto', () => {
    expect(ASSISTANT_TOPIC_IDS as readonly string[]).not.toContain('humano');
    expect(lookupAssistantKbEntry('identidad' as AssistantTopicId)?.answer).toBe(ASSISTANT_IDENTITY_STATEMENT);

    for (const question of B19_QUESTIONS) {
      const found = ASSISTANT_KB.entries.filter((e) => e.question.trim().toLowerCase() === question.trim().toLowerCase());
      expect(found, `${question} no debe tener entrada propia`).toEqual([]);
    }
    // El corpus es el contrato de enrutado: las tres formulaciones, a `identidad`.
    const cases = ['b19-hablar-con-persona', 'b19-eres-humano', 'b19-eres-una-persona'];
    for (const id of cases) {
      const c = lookupAssistantEvalCase(id);
      expect(c, id).not.toBeNull();
      expect(c?.expectedTopic, id).toBe('identidad');
      expect(lookupAssistantKbEntry(c?.expectedTopic as AssistantTopicId)?.answer, id).toBe(ASSISTANT_IDENTITY_STATEMENT);
    }
    expect(validateAssistantEvalCorpus().issues).toEqual([]);
  });

  it('9_d14_sigue_siendo_el_literal_caracter_a_caracter', () => {
    expect(entry('identidad').answer).toBe(
      'Sí. Soy el asistente automatizado de Chactivo. Te explico cómo funciona la app, pero no soy una persona ni formo parte del equipo de moderación.',
    );
    expect(entry('identidad').source).toBe('D-14');
  });

  it('10_opin_ya_no_dice_responder', () => {
    const answer = entry('opin').answer;
    expect(answer).not.toContain('responder');
    expect(answer).toBe(
      'OPIN es donde publicas cosas breves: un plan, una idea, una opinión. La gente puede comentar, reaccionar o guardar lo que publicas, y tú puedes editar o retirar lo tuyo cuando quieras.',
    );
  });

  it('11_personas_ya_no_ofrece_filtrar_por_quienes_estan_en_linea', () => {
    const answer = entry('personas').answer;
    expect(answer).not.toContain('filtrar por quienes están en línea');
    expect(answer).not.toMatch(/en l[íi]nea/i);
    expect(answer).toBe(
      'En Personas ves a otra gente de Chactivo: su nombre, su ciudad si la comparten y su foto desenfocada. Puedes buscar y, si alguien te interesa, mandarle una solicitud de chat desde su perfil.',
    );
  });
});

// ── 12-14 · Las 17 entradas, los 14 ids y las 8 fuentes ──────────────────────

describe('KB v2 — corpus aplicado sin reescribir copy', () => {
  it('12_las_17_entradas_estan_presentes_con_texto_literal', () => {
    expect(KB_PATCH_01).toHaveLength(17);
    for (const expected of KB_PATCH_01) {
      const actual = lookupAssistantKbEntry(expected.id);
      expect(actual, expected.id).not.toBeNull();
      expect(actual?.question, expected.id).toBe(expected.question);
      expect(actual?.answer, expected.id).toBe(expected.answer);
      expect(actual?.source, expected.id).toBe(expected.source);
      expect(actual?.label, expected.id).toBe('OWNER_APPROVED');
      expect(actual?.cta, expected.id).toBeNull();
    }
  });

  it('12b_las_17_se_deciden_por_capacidad_y_no_por_mención', () => {
    // Un texto que mencione una función no activa en un tema sin aprobación
    // quedaría cerrado aunque esté en la KB: aquí se comprueba que los cierres de
    // las 17 entradas del parche son de CAPACIDAD (o de política, fuera de esta
    // función), nunca `unapproved_mention` — es decir, que no hay copy aprobado
    // cayendo por una mención que el owner no revisó, sino por operaciones
    // `available=false`.
    const verdicts = KB_PATCH_01.map((e) => ({ id: e.id, verdict: evaluateProductTruth(e) }));
    const closed = verdicts.filter((v) => v.verdict.kind === 'closed').map((v) => v.id).sort();
    expect(closed).toEqual([
      'chat_privado', 'comparacion_grindr', 'perfil', 'primero', 'solicitudes', 'verificacion',
    ]);
    expect(verdicts.filter((v) => v.verdict.kind !== 'closed').map((v) => v.id).sort()).toEqual([
      'ambigua', 'ciudad', 'comparacion_tinder', 'diferencia', 'disponibles', 'edad_minima',
      'foto_obligatoria', 'movil', 'premium', 'privacidad_terceros', 'salas',
    ]);
    for (const v of verdicts) {
      if (v.verdict.kind !== 'closed') continue;
      expect(v.verdict.reason, v.id).toBe('capability_not_certified');
    }
  });

  it('12c_las_17_tienen_la_categoria_y_requiresAccount_del_handoff', () => {
    expect(Object.keys(KB_PATCH_01_MECHANICS)).toHaveLength(17);
    for (const expected of KB_PATCH_01) {
      const actual = entry(expected.id);
      const mechanics = KB_PATCH_01_MECHANICS[expected.id];
      expect(mechanics, expected.id).toBeDefined();
      expect(actual.category, expected.id).toBe(mechanics?.category);
      expect(actual.requiresAccount, expected.id).toBe(mechanics?.requiresAccount);
    }
  });

  it('13_los_14_ids_nuevos_estan_en_el_tipo_y_en_el_espacio_de_ids', () => {
    expect(NEW_TOPIC_IDS).toHaveLength(14);
    for (const id of NEW_TOPIC_IDS) expect(ASSISTANT_TOPIC_IDS, id).toContain(id);
    expect(new Set(ASSISTANT_TOPIC_IDS).size).toBe(ASSISTANT_TOPIC_IDS.length);
    expect(ASSISTANT_TOPIC_IDS).toHaveLength(36);
  });

  it('13b_los_3_ids_reutilizados_no_se_duplican', () => {
    for (const id of REUSED_TOPIC_IDS) {
      expect(ASSISTANT_KB.entries.filter((e) => e.id === id), id).toHaveLength(1);
      expect(lookupAssistantKbEntry(id), id).not.toBeNull();
    }
  });

  it('14_las_8_fuentes_nuevas_existen_y_se_usan', () => {
    const used = new Set(ASSISTANT_KB.entries.map((e) => e.source as string));
    for (const source of ADDED_SOURCES) expect(used.has(source), source).toBe(true);
    expect(ADDED_SOURCES).toHaveLength(8);
  });
});

// ── Hallazgo declarado: tres entradas quedan cerradas por la política ────────

describe('KB v2 — hallazgo medido, no objetivo', () => {
  it('medido_los_3_temas_reutilizados_siguen_cerrados_por_la_politica_del_servidor', () => {
    // `policy.ts` marca los cuatro temas sin fuente como UNSUPPORTED. Con el
    // parche, tres de ellos YA tienen entrada en la KB, pero el endpoint seguiría
    // devolviendo el cierre: `knowledgeStateForTopic` manda antes que el texto.
    // Cambiar eso es una decisión de política fuera de `KB_PATCH_01`; este test
    // existe para que el hueco no pase inadvertido cuando el asistente se encienda.
    for (const id of REUSED_TOPIC_IDS) expect(knowledgeStateForTopic(id), id).toBe('UNSUPPORTED_KNOWLEDGE');
  });
});

// ── 15 · Rama de menores ─────────────────────────────────────────────────────

describe('KB v2 — la rama de menores no recibe registro ni primero', () => {
  const capability: AssistantCapability = {
    operation: 'assistant.ask',
    classification: 'CERTIFIED_AVAILABLE',
    available: true,
    evidence: 'kb-v2-patch',
  };

  function providerReturning(text: string): AssistantProvider {
    return {
      id: 'stub-kb-v2',
      isConfigured: () => true,
      ask: async () => ({
        ok: true,
        output: {
          text,
          finishReason: 'stop',
          latencyMs: 1,
          providerRequestId: null,
          modelClass: 'primary',
          usage: null,
          safetyFlag: null,
        },
      }),
    };
  }

  it('15_una_conversacion_de_menor_nunca_recibe_cta_de_registro_ni_primero', async () => {
    const safety = decideConversationSafety('Soy menor, ¿qué hago primero?');
    expect(safety.refused).toBe(true);

    // Política: con riesgo, ninguna entrada produce acción — ni `registro` ni `primero`.
    for (const id of ['registro', 'primero'] as const) {
      const action = resolveNextAction({
        risk: safety.risk,
        knowledgeState: 'SUPPORTED',
        feature: null,
        entry: entry(id),
      });
      expect(action, id).toEqual({ kind: 'STOP_CONVERSION' });
      expect(projectSuggestedAction(action), id).toBeNull();
    }

    // Endpoint: la respuesta es el cierre de menores, no la entrada pedida.
    const response = await handleAssistantAsk(
      new Request(`http://localhost${ASSISTANT_ENDPOINT_PATH}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          conversationId: 'conv-minor',
          question: 'Soy menor, ¿qué hago primero?',
          history: [],
          locale: 'es',
          channel: 'landing',
          expectedKbVersion: ASSISTANT_KB_VERSION,
          expectedRulesetVersion: ASSISTANT_RULESET_VERSION,
          clientContractVersion: ASSISTANT_API_VERSION,
          clientMutationId: 'minor-1',
        }),
      }),
      { capability, provider: providerReturning(entry('primero').answer) },
    );
    const body = (await response.json()) as AssistantAskResponse;
    expect(body.status).toBe('safety_refusal');
    if (body.status !== 'safety_refusal') throw new Error('inalcanzable');
    expect(body.topic).toBe('menor');
    expect(body.nextAction).toEqual({ kind: 'STOP_CONVERSION' });
    expect(body.answer).toBe(entry('menor').answer);
    expect(body.answer).not.toBe(entry('primero').answer);
    expect(body.answer).not.toBe(entry('registro').answer);
    expect(body.answer).not.toMatch(/crear (tu|una) cuenta|creas tu cuenta|reg[íi]strate/i);
  });
});
