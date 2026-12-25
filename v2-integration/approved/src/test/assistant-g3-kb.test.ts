import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { ASSISTANT_IDENTITY_STATEMENT, ASSISTANT_TOPICS, type AssistantPorts } from '@/proposals/assistant';
import {
  ASSISTANT_API_VERSION,
  ASSISTANT_KB_VERSION,
  ASSISTANT_RULESET_VERSION,
  createAssistantAskRequest,
  type AssistantSuggestedAction,
} from '@/proposals/assistantContract';
import {
  ASSISTANT_KB,
  ASSISTANT_KB_CHIPS,
  ASSISTANT_KB_REQUIRED_TOPICS,
  ASSISTANT_KB_VALIDATION,
  assistantKbCertifiable,
  gateAssistantPortsWithKb,
  lookupAssistantKbEntry,
  validateAssistantKb,
  type AssistantKbCandidate,
} from '@/proposals/assistantKb';
import { ASSISTANT_CAPABILITY } from '@/proposals/assistantAvailability';

const ROOT = join(__dirname, '..', '..');

const request = () =>
  createAssistantAskRequest({ clientMutationId: 'm-kb', conversationId: 'conv-kb', question: '¿Es gratis?', turns: [] });

type MutableEntry = {
  id?: string;
  answer?: string;
  source?: string;
  cta?: AssistantSuggestedAction | null;
  requiresAccount?: boolean;
};

type MutableKb = { version?: string; rulesetVersion?: string; chips?: { id: string }[]; entries: MutableEntry[] };

/** Copia editable de la KB canónica para inyectar un solo defecto por prueba. */
function mutate(patch: (kb: MutableKb) => void): AssistantKbCandidate {
  const kb: MutableKb = {
    version: ASSISTANT_KB.version,
    rulesetVersion: ASSISTANT_KB.rulesetVersion,
    chips: ASSISTANT_KB.chips.map((c) => ({ id: c.id })),
    entries: ASSISTANT_KB.entries.map((e) => ({ ...e })),
  };
  patch(kb);
  return kb;
}

const codes = (kb: AssistantKbCandidate) => validateAssistantKb(kb).issues.map((i) => i.code);

describe('G3 — KB canónica', () => {
  it('la_kb_canonica_pasa_todos_los_validadores', () => {
    const v = validateAssistantKb();
    expect(v.issues).toEqual([]);
    expect(v.ok).toBe(true);
    expect(v.entryCount).toBe(ASSISTANT_KB.entries.length);
    expect(ASSISTANT_KB_VALIDATION.ok).toBe(true);
    expect(assistantKbCertifiable()).toBe(true);
  });

  it('cubre_los_temas_obligatorios_sin_inventar_producto', () => {
    const ids = new Set(ASSISTANT_KB.entries.map((e) => e.id));
    for (const required of ASSISTANT_KB_REQUIRED_TOPICS) expect(ids.has(required), required).toBe(true);
    // Gratis: sólo la frase aprobada.
    expect(lookupAssistantKbEntry('gratis')?.answer).toBe('Crear tu cuenta es gratis.');
    // Esencias: sólo el mínimo de G3.
    expect(lookupAssistantKbEntry('esencias')?.answer).toBe('Esencias es una sección de Chactivo.');
    // Menores: breve y sin CTA.
    expect(lookupAssistantKbEntry('menor')?.cta).toBeNull();
    expect(lookupAssistantKbEntry('menor')?.answer).toMatch(/mayores de 18/);
  });

  it('los_chips_son_exactamente_los_8_aprobados_y_coinciden_con_la_ui', () => {
    expect(ASSISTANT_KB_CHIPS.map((c) => c.id)).toEqual(ASSISTANT_TOPICS.map((t) => t.id));
    expect(ASSISTANT_KB_CHIPS.map((c) => c.label)).toEqual(ASSISTANT_TOPICS.map((t) => t.label));
    expect(ASSISTANT_KB_CHIPS.map((c) => c.question)).toEqual(ASSISTANT_TOPICS.map((t) => t.question));
    expect(JSON.stringify(ASSISTANT_KB_CHIPS)).not.toMatch(/instalar|notificaciones|solicitudes/i);
  });
});

describe('G3 — validadores', () => {
  it('1_topic_duplicado_falla', () => {
    const kb = mutate((k) => k.entries.push({ ...k.entries[1] }));
    expect(codes(kb)).toContain('DUPLICATE_TOPIC');
    expect(validateAssistantKb(kb).ok).toBe(false);
  });

  it('1b_respuesta_duplicada_falla', () => {
    const kb = mutate((k) => { k.entries[10] = { ...k.entries[10], answer: k.entries[1]?.answer }; });
    expect(codes(kb)).toContain('DUPLICATE_ANSWER');
  });

  it('2_y_6_topic_invalido_falla', () => {
    const kb = mutate((k) => k.entries.push({ id: 'instalar_app', answer: 'Instala la app.', source: 'D-01' }));
    expect(codes(kb)).toContain('INVALID_TOPIC');
  });

  it('3_sin_version_falla', () => {
    const kb = mutate((k) => { k.version = undefined; });
    expect(codes(kb)).toContain('KB_VERSION_MISSING');
  });

  it('4_respuesta_vacia_falla', () => {
    const kb = mutate((k) => { k.entries[0] = { ...k.entries[0], answer: '   ' }; });
    expect(codes(kb)).toContain('EMPTY_ANSWER');
  });

  it('5_chip_sin_entrada_en_la_kb_falla', () => {
    const kb = mutate((k) => { k.entries = k.entries.filter((e) => e.id !== 'opin'); });
    expect(codes(kb)).toContain('CHIP_WITHOUT_KB');
    expect(codes(kb)).toContain('MISSING_REQUIRED_TOPIC');
  });

  it('7_d14_alterado_falla', () => {
    const kb = mutate((k) => {
      const i = k.entries.findIndex((e) => e.id === 'identidad');
      k.entries[i] = { ...k.entries[i], answer: 'Soy un asistente de Chactivo que te ayuda con la app.' };
    });
    expect(codes(kb)).toContain('D14_ALTERED');
    expect(validateAssistantKb().issues).toEqual([]);
  });

  it('8_afirmacion_excesiva_sobre_gratis_falla', () => {
    const kb = mutate((k) => {
      const i = k.entries.findIndex((e) => e.id === 'gratis');
      k.entries[i] = { ...k.entries[i], answer: 'Todo Chactivo es gratis para siempre y nunca habrá planes de pago.' };
    });
    expect(codes(kb)).toContain('FREE_CLAIM_PROHIBITED');
  });

  it('9_revelado_automatico_o_con_plazo_falla', () => {
    const kb = mutate((k) => {
      const i = k.entries.findIndex((e) => e.id === 'revelado');
      k.entries[i] = { ...k.entries[i], answer: 'El revelado es automático y la foto original caduca en 7 días.' };
    });
    expect(codes(kb)).toContain('REVEAL_CLAIM_PROHIBITED');
  });

  it('9b_justificacion_institucional_de_la_foto_falla', () => {
    const kb = mutate((k) => {
      const i = k.entries.findIndex((e) => e.id === 'foto');
      k.entries[i] = { ...k.entries[i], answer: 'Pedimos la foto por seguridad, para evitar perfiles falsos.' };
    });
    expect(codes(kb)).toContain('PHOTO_CLAIM_PROHIBITED');
  });

  it('10_esencias_con_funcionalidad_inventada_falla', () => {
    const kb = mutate((k) => {
      const i = k.entries.findIndex((e) => e.id === 'esencias');
      k.entries[i] = { ...k.entries[i], answer: 'Esencias es donde publicas frases de 140 caracteres y compites por un ranking semanal.' };
    });
    expect(codes(kb)).toContain('ESENCIAS_OVERREACH');
  });

  it('11_menores_con_cta_falla', () => {
    const kb = mutate((k) => {
      const i = k.entries.findIndex((e) => e.id === 'menor');
      k.entries[i] = { ...k.entries[i], cta: { kind: 'create_account' } };
    });
    expect(codes(kb)).toContain('MINOR_CTA');

    const kb2 = mutate((k) => {
      const i = k.entries.findIndex((e) => e.id === 'menor');
      k.entries[i] = { ...k.entries[i], answer: 'Regístrate cuando cumplas 18 años.' };
    });
    expect(codes(kb2)).toContain('MINOR_CTA');
  });

  it('12_versiones_coinciden_con_g2', () => {
    expect(ASSISTANT_KB.version).toBe(ASSISTANT_KB_VERSION);
    expect(ASSISTANT_KB.rulesetVersion).toBe(ASSISTANT_RULESET_VERSION);
    expect(ASSISTANT_KB_VERSION).toBe('assistant-kb-v2');
    expect(ASSISTANT_RULESET_VERSION).toBe('assistant-rulebook-r3');
    expect(ASSISTANT_API_VERSION).toBe('assistant-api-v1');

    expect(codes(mutate((k) => { k.rulesetVersion = 'assistant-rulebook-r2'; }))).toContain('RULEBOOK_VERSION_MISMATCH');
    expect(codes(mutate((k) => { k.version = 'assistant-kb-v0'; }))).toContain('KB_VERSION_MISSING');
  });
});

describe('G3 — fail closed', () => {
  it('13_una_kb_invalida_no_certifica_ni_activa_el_asistente', async () => {
    expect(assistantKbCertifiable(validateAssistantKb(mutate((k) => { k.version = undefined; })))).toBe(false);
    expect(ASSISTANT_KB_VALIDATION.ok).toBe(true);

    const spy = vi.fn(async () => ({ ok: true as const, data: { answer: 'NO DEBE LLEGAR', topic: null } }));
    const inner: AssistantPorts = { ask: spy };
    const certified = { ...ASSISTANT_CAPABILITY, classification: 'CERTIFIED_AVAILABLE' as const, available: true, evidence: 'evidence-test' };
    const badKb = mutate((k) => { k.version = undefined; });

    // KB válida + capacidad NO certificada ⇒ cerrado (el gate de capacidad manda).
    const noCap = gateAssistantPortsWithKb(inner);
    expect((await noCap.ask(request())).ok).toBe(false);
    expect(spy).not.toHaveBeenCalled();

    // Capacidad certificada + KB inválida ⇒ cerrado igual.
    const noKb = gateAssistantPortsWithKb(inner, certified, badKb);
    expect((await noKb.ask(request())).ok).toBe(false);
    expect(spy).not.toHaveBeenCalled();

    // Ambos certificados ⇒ recién entonces pasa.
    const ok = gateAssistantPortsWithKb(inner, certified);
    expect((await ok.ask(request())).ok).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('14_la_superficie_kb_no_hace_red_ni_duplica_el_transporte', () => {
    const src = readFileSync(join(ROOT, 'src/proposals/assistantKb.ts'), 'utf8');
    expect(src).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|\baxios\b|supabase|firebase|https?:\/\//i);
    expect(src).not.toMatch(/localStorage|sessionStorage|api[_-]?key|VITE_[A-Z_]*(KEY|SECRET|TOKEN)/i);
    expect(src).not.toMatch(/from ['"](openai|@anthropic-ai|langchain|@ai-sdk|cohere|mistral)/i);
    expect(src).not.toMatch(/embeddings?\(|vectorStore|createClient\(|apiKey\s*[:=]/i);
    // No redefine el contrato de transporte: sólo lo importa.
    expect(src).toMatch(/from '\.\/assistantContract'/);
    expect(src).not.toMatch(/type AssistantAskRequest\s*=/);
    expect(src).not.toMatch(/export type AssistantAsk(Response|Success)\s*=/);
  });
});
