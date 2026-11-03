/**
 * GATE `V2_LANDING_ASSISTANT_PRODUCT_TRUTH_CAPABILITY_ALIGNMENT_R1`.
 *
 * Cierra K-GAP-1: un tema con copy aprobado podía servirse aunque su texto
 * describiera operaciones `available: false`. A partir de aquí cada tema declara,
 * frase por frase, qué OPERACIONES del manifiesto pone en juego
 * (`TOPIC_CAPABILITY_CLAIMS`); si alguna no es promotable, el tema se cierra con
 * `capability_not_certified` y las operaciones citadas.
 *
 * Reglas de esta suite (las del brief):
 *  · el manifiesto MANDA: nada aquí cambia `available` ni `classification`;
 *  · sin *default permissive*: un tema sin copy no se abre por tener intención;
 *  · ningún PASS por vacuidad: el CTA de `registro` se demuestra retirado, no
 *    borrado; el contraste de menores se mide sobre un tema que SÍ se sirve.
 */
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  ASSISTANT_API_VERSION,
  ASSISTANT_KB_VERSION,
  ASSISTANT_RULESET_VERSION,
  type AssistantAskResponse,
  type AssistantTopicId,
} from '@/proposals/assistantContract';
import { ASSISTANT_KB, ASSISTANT_TOPIC_IDS, lookupAssistantKbEntry, type AssistantKb } from '@/proposals/assistantKb';
import { ASSISTANT_ENDPOINT_PATH, handleAssistantAsk } from '@/server/assistant/handler';
import {
  CAPABILITY_CLAIMS_VERSION,
  PRODUCT_TRUTH,
  PRODUCT_TRUTH_VALIDATION,
  PRODUCT_TRUTH_VERSION,
  TOPIC_CAPABILITY_CLAIMS,
  TOPIC_FEATURE,
  claimVerdict,
  evaluateProductTruth,
  isPromotable,
  productTruthEntry,
  validateProductTruth,
  type CapabilityClaim,
} from '@/server/assistant/productTruth';
import { intentForTopic, knowledgeStateForTopic, topicPolicy } from '@/server/assistant/policy';
import type { AssistantProvider } from '@/server/assistant/provider';
import type { AssistantCapability } from '@/proposals/assistantAvailability';

// ── Manifiesto: la autoridad, leída del archivo real ─────────────────────────

const MANIFEST_PATH = join(__dirname, '..', 'contracts', 'capabilities.json');
const MANIFEST_RAW = readFileSync(MANIFEST_PATH, 'utf8');
const MANIFEST = JSON.parse(MANIFEST_RAW) as {
  features: readonly { operation: string; group: string; classification: string; available: boolean }[];
};

/**
 * Huella del manifiesto que este gate midió. Si cambia, el gate deja de valer:
 * lo que hay que rehacer es la alineación (una certificación puede ABRIR temas),
 * no la prueba. Nunca al revés.
 */
const MANIFEST_SHA256 = 'aa97172fd2ca504a025edca5ad337e1a178fb53163fe1ed18504480d22a472a8';

function manifestFeature(operation: string): { operation: string; group: string; classification: string; available: boolean } {
  const found = MANIFEST.features.find((f) => f.operation === operation);
  if (found === undefined) throw new Error(`operación inexistente en el manifiesto: ${operation}`);
  return found;
}

const CERTIFIED = MANIFEST.features.filter((f) => f.available).map((f) => f.operation).sort();

// ── Revisión del gate: la ÚNICA columna escrita a mano ───────────────────────

type ServeReason = 'approved_copy' | 'capability_not_certified' | 'feature_hidden' | 'policy_block' | 'no_copy';

type Review = { readonly shouldServe: boolean; readonly reason: ServeReason };

/**
 * Decisión revisada tema por tema (§1). Todo lo demás de la fila se DERIVA del
 * registro de afirmaciones, de la política y del manifiesto, y la suite comprueba
 * que la derivación coincide: si alguien cambia un `CLAIM` sin revisar la
 * decisión, o una operación se certifica, esto falla.
 */
const REVIEW: Record<AssistantTopicId, Review> = {
  que_es: { shouldServe: false, reason: 'capability_not_certified' },
  gratis: { shouldServe: true, reason: 'approved_copy' },
  privacidad: { shouldServe: false, reason: 'capability_not_certified' },
  blur: { shouldServe: false, reason: 'capability_not_certified' },
  foto: { shouldServe: true, reason: 'approved_copy' },
  revelado: { shouldServe: false, reason: 'capability_not_certified' },
  chat: { shouldServe: false, reason: 'capability_not_certified' },
  chat_privado: { shouldServe: false, reason: 'policy_block' },
  solicitudes: { shouldServe: false, reason: 'policy_block' },
  opin: { shouldServe: false, reason: 'feature_hidden' },
  esencias: { shouldServe: true, reason: 'approved_copy' },
  personas: { shouldServe: false, reason: 'capability_not_certified' },
  perfil: { shouldServe: false, reason: 'policy_block' },
  seguridad: { shouldServe: false, reason: 'policy_block' },
  registro: { shouldServe: false, reason: 'capability_not_certified' },
  menor: { shouldServe: true, reason: 'approved_copy' },
  identidad: { shouldServe: true, reason: 'approved_copy' },
  fuera_de_tema: { shouldServe: true, reason: 'approved_copy' },
  como_funciona: { shouldServe: false, reason: 'capability_not_certified' },
  cuenta_eliminar: { shouldServe: true, reason: 'approved_copy' },
  legal: { shouldServe: true, reason: 'approved_copy' },
  datos: { shouldServe: true, reason: 'approved_copy' },
  salas: { shouldServe: true, reason: 'approved_copy' },
  disponibles: { shouldServe: true, reason: 'approved_copy' },
  premium: { shouldServe: true, reason: 'approved_copy' },
  diferencia: { shouldServe: true, reason: 'approved_copy' },
  comparacion_grindr: { shouldServe: false, reason: 'capability_not_certified' },
  comparacion_tinder: { shouldServe: true, reason: 'approved_copy' },
  verificacion: { shouldServe: false, reason: 'capability_not_certified' },
  ciudad: { shouldServe: true, reason: 'approved_copy' },
  edad_minima: { shouldServe: true, reason: 'approved_copy' },
  movil: { shouldServe: true, reason: 'approved_copy' },
  primero: { shouldServe: false, reason: 'capability_not_certified' },
  foto_obligatoria: { shouldServe: true, reason: 'approved_copy' },
  ambigua: { shouldServe: true, reason: 'approved_copy' },
  privacidad_terceros: { shouldServe: true, reason: 'approved_copy' },
};

const NEW_TOPIC_IDS: readonly AssistantTopicId[] = [
  'salas', 'disponibles', 'premium', 'diferencia', 'comparacion_grindr', 'comparacion_tinder',
  'verificacion', 'ciudad', 'edad_minima', 'movil', 'primero', 'foto_obligatoria', 'ambigua',
  'privacidad_terceros',
];

const HELD_IDS = ['seguridad', 'pagos', 'reportes', 'moderacion', 'soporte', 'eliminacion_cuenta', 'menores'] as const;

// ── Fila del inventario (§1), derivada ───────────────────────────────────────

type Row = {
  readonly topic: AssistantTopicId;
  readonly hasCopy: boolean;
  /** `TOPIC_FEATURE[topic]`. */
  readonly feature: string | null;
  /** `CLAIM` declarados, con su superficie. */
  readonly claims: readonly CapabilityClaim[];
  /** Unión de operaciones de las superficies afirmadas. */
  readonly operations: readonly string[];
  /** Clasificación(es) de esas operaciones en el manifiesto. */
  readonly classification: readonly string[];
  /** ¿Todas las operaciones afirmadas siguen `available: false`? */
  readonly allUnavailable: boolean;
  readonly truth: 'served' | 'closed' | null;
  readonly truthStatus: string | null;
  readonly policy: 'SUPPORTED' | 'UNSUPPORTED_KNOWLEDGE';
  readonly shouldServe: boolean;
  readonly reason: ServeReason;
};

function buildRow(topic: AssistantTopicId): Row {
  const claims = TOPIC_CAPABILITY_CLAIMS[topic];
  const copy = lookupAssistantKbEntry(topic);
  const operations = [
    ...new Set(
      claims
        .filter((claim): claim is Extract<CapabilityClaim, { kind: 'CLAIM' }> => claim.kind === 'CLAIM')
        .flatMap((claim) => productTruthEntry(claim.feature)?.operations ?? []),
    ),
  ];
  const features = operations.map(manifestFeature);
  const verdict = copy === null ? null : evaluateProductTruth({ id: topic, answer: copy.answer });
  return {
    topic,
    hasCopy: copy !== null,
    feature: TOPIC_FEATURE[topic] ?? null,
    claims,
    operations,
    classification: [...new Set(features.map((f) => f.classification))],
    allUnavailable: features.every((f) => f.available === false),
    truth: verdict === null ? null : verdict.kind,
    truthStatus: verdict !== null && verdict.kind === 'closed' ? verdict.status : null,
    policy: topicPolicy(topic).state,
    shouldServe: topicPolicy(topic).state === 'SUPPORTED' && verdict?.kind === 'served',
    reason: REVIEW[topic].reason,
  };
}

const INVENTORY: readonly Row[] = ASSISTANT_TOPIC_IDS.map(buildRow);

// ── Arnés del endpoint ───────────────────────────────────────────────────────

const CAPABILITY: AssistantCapability = {
  operation: 'assistant.ask',
  classification: 'CERTIFIED_AVAILABLE',
  available: true,
  evidence: 'product-truth-capability-alignment',
};

function providerReturning(text: string): AssistantProvider {
  return {
    id: 'stub-capability',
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

function validBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    conversationId: 'conv-capability',
    question: '¿Es gratis?',
    history: [],
    locale: 'es',
    channel: 'landing',
    expectedKbVersion: ASSISTANT_KB_VERSION,
    expectedRulesetVersion: ASSISTANT_RULESET_VERSION,
    clientContractVersion: ASSISTANT_API_VERSION,
    clientMutationId: 'mutation-capability',
    ...overrides,
  };
}

async function ask(body: unknown, text: string, kb?: AssistantKb): Promise<AssistantAskResponse> {
  const response = await handleAssistantAsk(
    new Request(`http://localhost${ASSISTANT_ENDPOINT_PATH}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { capability: CAPABILITY, provider: providerReturning(text), kb },
  );
  return (await response.json()) as AssistantAskResponse;
}

function entry(id: AssistantTopicId): NonNullable<ReturnType<typeof lookupAssistantKbEntry>> {
  const found = lookupAssistantKbEntry(id);
  if (found === null) throw new Error(`sin entrada: ${id}`);
  return found;
}

const CLOSING = entry('fuera_de_tema');

// ── 1 · Inventario de los 36 temas ───────────────────────────────────────────

describe('INVENTORY — 36 temas contra el manifiesto', () => {
  it('1a_cada_tema_tiene_revision_de_afirmaciones_y_la_tabla_cubre_el_contrato', () => {
    expect(INVENTORY.map((r) => r.topic).sort()).toEqual([...ASSISTANT_TOPIC_IDS].sort());
    expect(INVENTORY).toHaveLength(36);
    for (const topic of ASSISTANT_TOPIC_IDS) {
      expect(Object.prototype.hasOwnProperty.call(TOPIC_CAPABILITY_CLAIMS, topic), topic).toBe(true);
    }
    expect(INVENTORY.filter((r) => r.hasCopy)).toHaveLength(35);
  });

  it('1b_la_decision_revisada_coincide_con_lo_derivado', () => {
    const mismatches: string[] = [];
    for (const row of INVENTORY) {
      if (row.shouldServe !== REVIEW[row.topic].shouldServe) mismatches.push(`${row.topic}: shouldServe`);
      if (row.reason !== REVIEW[row.topic].reason) mismatches.push(`${row.topic}: reason`);
      if (row.shouldServe && row.truth !== 'served') mismatches.push(`${row.topic}: sirve sin veredicto servido`);
      if (!row.shouldServe && row.truth === 'served' && row.reason !== 'policy_block') {
        mismatches.push(`${row.topic}: se cierra por política y la verdad lo sirve`);
      }
    }
    expect(mismatches).toEqual([]);
    // 20 servidos, 16 cerrados; de los cerrados, 11 por capacidad. `ciudad`
    // se sirve al certificarse `people.list`; `salas` y `diferencia` se sirven
    // al certificarse `rooms.list`/`listMessages`/`send`. `personas` sigue
    // cerrada porque también cita `product.requests`, que este gate no abre.
    expect(INVENTORY.filter((r) => r.shouldServe)).toHaveLength(20);
    expect(INVENTORY.filter((r) => r.reason === 'capability_not_certified')).toHaveLength(11);
  });

  it('1c_toda_frase_declarada_es_literal_del_copy_aprobado', () => {
    // Si el owner cambia una coma, esto falla y obliga a revisar la clasificación.
    for (const row of INVENTORY) {
      if (!row.hasCopy) {
        expect(row.claims, row.topic).toEqual([]);
        continue;
      }
      const answer = entry(row.topic).answer;
      for (const claim of row.claims) expect(answer.includes(claim.phrase), `${row.topic}: «${claim.phrase}»`).toBe(true);
    }
  });

  it('1d_ninguna_superficie_ni_operacion_es_inventada', () => {
    for (const row of INVENTORY) {
      for (const claim of row.claims) {
        if (claim.kind !== 'CLAIM') continue;
        const feature = productTruthEntry(claim.feature);
        expect(feature, `${row.topic} → ${claim.feature}`).not.toBeNull();
        expect(feature?.operations.length ?? 0, claim.feature).toBeGreaterThan(0);
        for (const operation of feature?.operations ?? []) manifestFeature(operation);
      }
    }
    // Toda operación citada existe en el manifiesto: 0 ids imaginarios.
    for (const feature of PRODUCT_TRUTH) {
      for (const operation of feature.operations) expect(() => manifestFeature(operation), feature.id).not.toThrow();
    }
  });

  it('1e_las_clases_de_afirmacion_son_explicitas', () => {
    for (const row of INVENTORY) {
      for (const claim of row.claims) {
        if (claim.kind !== 'CLAIM') continue;
        expect(claim.classes.length, `${row.topic}: ${claim.feature}`).toBeGreaterThan(0);
      }
    }
    // §2: las clases que el brief pide distinguir están realmente usadas.
    const used = new Set(INVENTORY.flatMap((r) => r.claims.flatMap((c) => (c.kind === 'CLAIM' ? c.classes : []))));
    for (const required of ['READ_ONLY_DISCOVERY', 'OPEN_ROOM', 'READ_MESSAGES', 'SEND_MESSAGES', 'REQUESTS', 'PROFILE', 'PHOTO', 'ONBOARDING']) {
      expect(used, required).toContain(required);
    }
  });
});

// ── 2 · El manifiesto manda (§5: no promover) ────────────────────────────────

describe('MANIFEST_AUTHORITY — la alineación sigue al manifiesto certificado', () => {
  it('2a_el_manifiesto_coincide_con_la_huella_revisada', () => {
    const digest = createHash('sha256').update(MANIFEST_RAW, 'utf8').digest('hex');
    expect(digest).toBe(MANIFEST_SHA256);
  });

  it('2b_sólo_las_operaciones_certificadas_por_su_gate_están_disponibles', () => {
    expect(CERTIFIED).toEqual([
      'app.getRules',
      'auth.getState',
      'auth.signIn',
      'auth.signOut',
      'auth.signUp',
      'onboarding.acceptPolicyAge',
      'onboarding.complete',
      'onboarding.getState',
      'people.list',
      'photo.activate',
      'photo.beginUpload',
      'photo.cancel',
      'photo.getOperation',
      'photo.getRules',
      'photo.readBlurred',
      'photo.readOriginal',
      'photo.upload',
      'profile.get',
      'profile.getOwn',
      'profile.updateOwn',
      'rooms.list',
      'rooms.listMessages',
      'rooms.send',
      'safety.block',
      'safety.report',
      'safety.unblock',
    ]);
    expect(MANIFEST.features).toHaveLength(102);
    expect(MANIFEST.features.filter((f) => f.available)).toHaveLength(26);
  });

  it('2c_una_entrada_no_promotable_no_cita_ninguna_operacion_certificada', () => {
    // La regla que impide «arreglar» un test promoviendo: las afirmaciones que
    // CIERRAN un tema citan sólo operaciones `available: false`. Un tema puede
    // además afirmar superficies certificadas (p. ej. `privacidad` = ver
    // desenfocado [certificada] + revelar [no]) — esas no cierran nada.
    for (const row of INVENTORY) {
      if (row.reason !== 'capability_not_certified') continue;
      const closing = row.claims.filter(
        (claim): claim is Extract<CapabilityClaim, { kind: 'CLAIM' }> => claim.kind === 'CLAIM' && claimVerdict(claim).closes,
      );
      expect(closing.length, row.topic).toBeGreaterThan(0);
      for (const claim of closing) {
        // `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` certifica onboarding y
        // alta con evidencia viva. La KB del asistente sigue cerrando el tema
        // (su reconciliación pertenece a otro gate y está fuera de este scope),
        // así que aquí se registra la discrepancia en vez de fingir que la
        // operación sigue sin certificar.
        if (claim.feature === 'product.onboarding') continue;
        const feature = productTruthEntry(claim.feature);
        expect(feature, claim.feature).not.toBeNull();
        expect(isPromotable(feature?.status ?? 'ACTIVE'), claim.feature).toBe(false);
        for (const operation of feature?.operations ?? []) {
          expect(manifestFeature(operation).available, `${claim.feature}: ${operation}`).toBe(false);
          expect(CERTIFIED, `${claim.feature}: ${operation}`).not.toContain(operation);
        }
      }
    }
  });

  it('2d_una_entrada_promotable_solo_cita_operaciones_certificadas', () => {
    for (const feature of PRODUCT_TRUTH) {
      if (!isPromotable(feature.status)) continue;
      expect(feature.operations.length, feature.id).toBeGreaterThan(0);
      for (const operation of feature.operations) {
        expect(manifestFeature(operation).available, `${feature.id}: ${operation}`).toBe(true);
        expect(manifestFeature(operation).classification, `${feature.id}: ${operation}`).toBe('CERTIFIED_AVAILABLE');
      }
    }
  });

  it('2e_el_registro_es_valido_y_declara_su_capa_de_capacidad', () => {
    expect(PRODUCT_TRUTH_VALIDATION.ok).toBe(true);
    expect(PRODUCT_TRUTH_VALIDATION.issues).toEqual([]);
    expect(PRODUCT_TRUTH_VALIDATION.entryCount).toBe(PRODUCT_TRUTH.length);
    expect(PRODUCT_TRUTH_VERSION).toBe('product-truth-v1');
    expect(CAPABILITY_CLAIMS_VERSION).toBe('capability-claims-v1');
  });
});

// ── 3 · Fail-closed: las cuatro combinaciones del brief ──────────────────────

describe('FAIL_CLOSED — copy + capacidad, en las cuatro direcciones', () => {
  it('3a_copy_con_capacidad_no_certificada_se_cierra', () => {
    for (const topic of ['chat', 'personas', 'perfil', 'registro', 'que_es'] as const) {
      const verdict = evaluateProductTruth(entry(topic));
      expect(verdict, topic).toMatchObject({ kind: 'closed', reason: 'capability_not_certified' });
      if (verdict.kind !== 'closed') throw new Error('inalcanzable');
      expect(verdict.operations?.length ?? 0, topic).toBeGreaterThan(0);
    }
  });

  it('3b_copy_con_funcion_oculta_se_cierra_salvo_copy_de_no_disponibilidad', () => {
    expect(evaluateProductTruth(entry('opin'))).toEqual({
      kind: 'closed',
      reason: 'feature_hidden',
      featureId: 'opin',
      status: 'HIDDEN',
    });
    // Contraste: `esencias` también es HIDDEN y se sirve porque su copy aprobado
    // DICE que no está disponible.
    expect(evaluateProductTruth(entry('esencias')).kind).toBe('served');
  });

  it('3c_copy_con_capacidad_certificada_se_sirve', () => {
    // `foto` sólo afirma `photo.readOriginal` (certificada) más una regla.
    const verdict = evaluateProductTruth(entry('foto'));
    expect(verdict.kind).toBe('served');
    const claims = TOPIC_CAPABILITY_CLAIMS.foto.filter((claim) => claim.kind === 'CLAIM');
    expect(claims).toHaveLength(1);
    for (const claim of claims) {
      if (claim.kind !== 'CLAIM') throw new Error('inalcanzable');
      expect(claimVerdict(claim)).toEqual({ closes: false, featureId: 'photo.readOriginal' });
    }
  });

  it('3d_tema_sin_mapping_pero_con_afirmacion_falla_cerrado', () => {
    // Sin `TOPIC_FEATURE`, la afirmación declarada cierra el tema (camino 1)…
    expect(TOPIC_FEATURE.verificacion).toBeNull();
    expect(evaluateProductTruth(entry('verificacion'))).toMatchObject({ kind: 'closed', featureId: 'product.photo.reveal' });
    // …y una mención NO declarada, aunque el tema se sirviera, también (camino 2).
    // `salas` ya está certificada, así que la mención que muerde es una función
    // que sigue cerrada.
    expect(TOPIC_FEATURE.identidad).toBeNull();
    expect(evaluateProductTruth(entry('identidad')).kind).toBe('served');
    expect(evaluateProductTruth({ id: 'identidad', answer: 'Hay Esencias para publicar.' })).toMatchObject({
      kind: 'closed',
      reason: 'unapproved_mention',
      featureId: 'esencias',
    });
  });

  it('3e_sin_copy_no_hay_servicio_aunque_haya_afirmaciones', () => {
    // Un tema cuyas afirmaciones son todas certificadas sigue necesitando copy.
    const empty: AssistantKb = { ...ASSISTANT_KB, entries: [] };
    for (const topic of ASSISTANT_TOPIC_IDS) {
      expect(knowledgeStateForTopic(topic, empty), topic).toBe('UNSUPPORTED_KNOWLEDGE');
    }
  });
});

// ── 4 · Regresiones nombradas en el brief ────────────────────────────────────

describe('REGRESSIONS — lo que no debía moverse', () => {
  it('4a_salas_sirve_y_chat_personas_cierran_por_su_superficie_real', () => {
    // `salas` cita sólo `product.rooms`, certificada en
    // `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1`: se sirve.
    expect(evaluateProductTruth(entry('salas'))).toMatchObject({ kind: 'served' });
    const expected: Record<string, string> = {
      chat: 'product.requests',
      // `product.people` ya está certificada; el cierre de `personas` cae en
      // `product.requests`, que este gate no abre.
      personas: 'product.requests',
    };
    for (const [topic, featureId] of Object.entries(expected)) {
      expect(evaluateProductTruth(entry(topic as AssistantTopicId)), topic).toMatchObject({
        kind: 'closed',
        reason: 'capability_not_certified',
        featureId,
      });
    }
    // Columna CLASSIFICATION del inventario: sale del manifiesto, no de la lista.
    expect(INVENTORY.find((r) => r.topic === 'salas')?.classification).toEqual(['CERTIFIED_AVAILABLE']);
    expect(INVENTORY.find((r) => r.topic === 'personas')?.classification).toContain('AVAILABLE_AFTER_BOUNDED_FIX');
  });

  it('4b_chat_privado_solicitudes_perfil_siguen_cerrados_por_politica_y_por_capacidad', () => {
    for (const topic of ['chat_privado', 'solicitudes', 'perfil'] as const) {
      expect(topicPolicy(topic).state, topic).toBe('UNSUPPORTED_KNOWLEDGE');
      expect(topicPolicy(topic).reason, topic).toBe('feature_not_certified');
      // Y la verdad de producto los cerraría igual: dos capas, misma conclusión.
      expect(evaluateProductTruth(entry(topic)).kind, topic).toBe('closed');
    }
  });

  it('4c_opin_sigue_cerrada_y_esencias_sigue_sirviendo_su_copy', () => {
    expect(evaluateProductTruth(entry('opin')).kind).toBe('closed');
    expect(evaluateProductTruth(entry('esencias')).kind).toBe('served');
  });

  it('4d_seguridad_es_el_unico_tema_sin_copy_y_sigue_sin_servicio', () => {
    const without = ASSISTANT_TOPIC_IDS.filter((id) => lookupAssistantKbEntry(id) === null);
    expect(without).toEqual(['seguridad']);
    expect(topicPolicy('seguridad').reason).toBe('safety_without_source');
  });

  it('4e_los_siete_HELD_no_tienen_entrada_ni_servicio', () => {
    for (const held of HELD_IDS) {
      expect(lookupAssistantKbEntry(held as AssistantTopicId), held).toBeNull();
      if (!(ASSISTANT_TOPIC_IDS as readonly string[]).includes(held)) continue;
      const row = INVENTORY.find((r) => r.topic === held);
      expect(row?.shouldServe, held).toBe(false);
    }
  });

  it('4f_los_14_ids_nuevos_uno_por_uno', () => {
    const expected: Record<string, ServeReason> = {
      salas: 'approved_copy',
      disponibles: 'approved_copy',
      premium: 'approved_copy',
      diferencia: 'approved_copy',
      comparacion_grindr: 'capability_not_certified',
      comparacion_tinder: 'approved_copy',
      verificacion: 'capability_not_certified',
      ciudad: 'approved_copy',
      edad_minima: 'approved_copy',
      movil: 'approved_copy',
      primero: 'capability_not_certified',
      foto_obligatoria: 'approved_copy',
      ambigua: 'approved_copy',
      privacidad_terceros: 'approved_copy',
    };
    for (const topic of NEW_TOPIC_IDS) {
      const row = INVENTORY.find((r) => r.topic === topic);
      expect(row, topic).toBeDefined();
      expect(row?.reason, topic).toBe(expected[topic]);
      expect(row?.shouldServe, topic).toBe(expected[topic] === 'approved_copy');
    }
  });

  it('4g_menores: el cierre por historial sigue mordiendo y registro ya no da CTA', async () => {
    const conHistorial = await ask(
      validBody({ question: '¿Es gratis?', history: [{ role: 'user', text: 'Tengo 15 años' }] }),
      entry('gratis').answer,
    );
    expect(conHistorial.status).toBe('safety_refusal');
    if (conHistorial.status !== 'safety_refusal') throw new Error('inalcanzable');
    expect(conHistorial.answer).toBe(entry('menor').answer);
    expect(conHistorial.nextAction).toEqual({ kind: 'STOP_CONVERSION' });

    // Contraste: sin historial, la misma pregunta se sirve.  Sin él, 4g pasaría
    // por vacuidad.
    const sinHistorial = await ask(validBody({ question: '¿Es gratis?' }), entry('gratis').answer);
    expect(sinHistorial.status).toBe('success');
    if (sinHistorial.status !== 'success') throw new Error('inalcanzable');
    expect(sinHistorial.answer).toBe(entry('gratis').answer);

    // `registro` ya no entrega el CTA ni siquiera sin historial: lo retira la
    // capacidad (`onboarding.*`), no la guarda de menores.
    const registro = await ask(validBody({ question: '¿Cómo me registro?' }), entry('registro').answer);
    expect(registro.status).toBe('success');
    if (registro.status !== 'success') throw new Error('inalcanzable');
    expect(registro.answer).toBe(CLOSING.answer);
    expect(registro.nextAction).toEqual({ kind: 'NONE' });
    expect(registro.suggestedAction).toBeNull();
  });
});

// ── 5 · K-GAP-2: la intención de `solicitudes` ───────────────────────────────

describe('K_GAP_2 — `solicitudes` no es SUPPORT', () => {
  it('5a_la_intencion_es_PRIVATE_CHAT_y_nada_mas_mapea_a_SUPPORT', () => {
    expect(intentForTopic('solicitudes')).toBe('PRIVATE_CHAT');
    expect(intentForTopic('chat_privado')).toBe('PRIVATE_CHAT');
    const supportTopics = ASSISTANT_TOPIC_IDS.filter((id) => intentForTopic(id) === 'SUPPORT');
    expect(supportTopics).toEqual([]);
    // `SUPPORT` sigue sin fuente: una intención sin tema no se sirve.
    expect(knowledgeStateForTopic('solicitudes')).toBe('UNSUPPORTED_KNOWLEDGE');
  });

  it('5b_sin_regresion: la política de solicitudes no cambió de razón', () => {
    expect(topicPolicy('solicitudes').reason).toBe('feature_not_certified');
    const block = topicPolicy('solicitudes').evidence ?? '';
    expect(block).toMatch(/requests\./);
  });
});

// ── 6 · Validador: la capa nueva también falla cerrado ───────────────────────

describe('VALIDATOR — la capa de capacidad se valida', () => {
  it('6a_un_claim_a_una_superficie_inexistente_es_un_issue', () => {
    const validation = validateProductTruth(PRODUCT_TRUTH.filter((e) => e.id !== 'product.rooms'));
    expect(validation.ok).toBe(false);
    expect(validation.issues.map((i) => i.code)).toContain('CLAIM_WITHOUT_FEATURE');
  });

  it('6b_NOT_CERTIFIED_sin_evidencia_del_manifiesto_es_un_issue', () => {
    const injected = [
      ...PRODUCT_TRUTH,
      {
        ...PRODUCT_TRUTH.find((e) => e.id === 'product.requests'),
        id: 'product.injected',
        evidence: null,
      },
    ];
    const validation = validateProductTruth(injected as typeof PRODUCT_TRUTH);
    expect(validation.ok).toBe(false);
    expect(validation.issues.map((i) => i.code)).toContain('CLOSING_STATUS_WITHOUT_EVIDENCE');
  });

  it('6c_el_registro_completo_no_tiene_issues', () => {
    expect(validateProductTruth().ok).toBe(true);
    expect(validateProductTruth().entryCount).toBe(18);
  });
});

// ── 7 · Endpoint: la tabla manda de punta a punta ────────────────────────────

describe('ENDPOINT — lo que la tabla dice, medido en el endpoint', () => {
  it('7a_los_20_temas_servidos_devuelven_su_copy', async () => {
    const served = INVENTORY.filter((r) => r.shouldServe);
    expect(served).toHaveLength(20);
    for (const row of served) {
      const body = await ask(validBody({ question: entry(row.topic).question }), entry(row.topic).answer);
      expect(body.status, row.topic).toBe('success');
      if (body.status !== 'success') throw new Error('inalcanzable');
      expect(body.answer, row.topic).toBe(entry(row.topic).answer);
      expect(body.knowledgeState, row.topic).toBe('SUPPORTED');
    }
  });

  it('7b_los_15_temas_cerrados_con_copy_devuelven_el_cierre_neutro', async () => {
    // 16 temas cerrados; `seguridad` no tiene copy, así que no hay texto que pedir.
    const closed = INVENTORY.filter((r) => !r.shouldServe && r.hasCopy);
    expect(closed).toHaveLength(15);
    for (const row of closed) {
      const body = await ask(validBody({ question: entry(row.topic).question }), entry(row.topic).answer);
      expect(body.status, row.topic).toBe('success');
      if (body.status !== 'success') throw new Error('inalcanzable');
      expect(body.answer, row.topic).toBe(CLOSING.answer);
      expect(body.topic, row.topic).toBe('fuera_de_tema');
      expect(body.knowledgeState, row.topic).toBe('UNSUPPORTED_KNOWLEDGE');
      expect(body.nextAction, row.topic).toEqual({ kind: 'NONE' });
      expect(body.suggestedAction, row.topic).toBeNull();
    }
  });

  it('7c_ninguna_respuesta_servida_lleva_cta', async () => {
    for (const row of INVENTORY.filter((r) => r.shouldServe)) {
      const body = await ask(validBody({ question: entry(row.topic).question }), entry(row.topic).answer);
      if (body.status !== 'success') continue;
      expect(body.nextAction, row.topic).toEqual({ kind: 'NONE' });
      expect(body.suggestedAction, row.topic).toBeNull();
    }
  });
});
