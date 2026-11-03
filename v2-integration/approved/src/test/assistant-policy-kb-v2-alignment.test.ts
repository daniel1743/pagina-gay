/**
 * GATE `V2_LANDING_ASSISTANT_POLICY_KB_V2_ALIGNMENT_R1`.
 *
 * Mide una sola cosa: que la política del servidor esté ALINEADA con
 * `assistant-kb-v2` — ni un tema más abierto porque la KB tenga copy, ni uno
 * menos servido porque el comentario de la lista estuviera obsoleto.
 *
 * La tabla `INVENTORY` es el inventario del gate: `Record<AssistantTopicId, …>`
 * obliga a que un id nuevo en el contrato rompa la compilación en vez de pasar
 * en silencio. Regla de esta suite: ningún PASS por vacuidad; donde el
 * endpoint podría cerrar por otra razón, se mide también la rama abierta.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  ASSISTANT_API_VERSION,
  ASSISTANT_KB_VERSION,
  ASSISTANT_RULESET_VERSION,
  type AssistantAskResponse,
  type AssistantHistoryEntry,
  type AssistantTopicId,
} from '@/proposals/assistantContract';
import {
  ASSISTANT_KB,
  ASSISTANT_TOPIC_IDS,
  lookupAssistantKbEntry,
  type AssistantKb,
} from '@/proposals/assistantKb';
import { ASSISTANT_ENDPOINT_PATH, handleAssistantAsk } from '@/server/assistant/handler';
import { claimsAvailability, evaluateProductTruth, productTruthEntry, TOPIC_FEATURE } from '@/server/assistant/productTruth';
import { decideConversationSafety, isMinorDeclaration, NO_SAFETY } from '@/server/assistant/safety';
import {
  knowledgeStateForIntent,
  knowledgeStateForTopic,
  projectSuggestedAction,
  resolveNextAction,
  TOPIC_POLICY_BLOCKS,
  TOPIC_UNSUPPORTED,
  topicPolicy,
  UNSUPPORTED_INTENTS,
  type TopicPolicyReason,
} from '@/server/assistant/policy';
import type { AssistantProvider } from '@/server/assistant/provider';
import type { AssistantCapability } from '@/proposals/assistantAvailability';

// ── Manifiesto: la tercera fuente de verdad, leída del archivo real ──────────

type ManifestFeature = { readonly operation: string; readonly group: string; readonly classification: string; readonly available: boolean };

const MANIFEST = JSON.parse(readFileSync(join(__dirname, '..', 'contracts', 'capabilities.json'), 'utf8')) as {
  features: readonly ManifestFeature[];
};

function manifestFeature(operation: string): ManifestFeature {
  const found = MANIFEST.features.find((f) => f.operation === operation);
  if (found === undefined) throw new Error(`operación inexistente en el manifiesto: ${operation}`);
  return found;
}

// ── Inventario de los 36 temas (§1 del gate) ─────────────────────────────────

type Decision =
  | 'SERVE'
  | 'CLOSE_HIDDEN'
  | 'CLOSE_NOT_IMPLEMENTED'
  | 'CLOSE_NOT_CERTIFIED'
  | 'CLOSE_UNSUPPORTED'
  | 'CLOSE_RISK'
  | 'CLOSE_OTHER';

type Row = {
  /** ¿Hay entrada en `assistant-kb-v2`? */
  readonly entry: boolean;
  /** Función de `productTruth` mapeada al tema (`TOPIC_FEATURE`). */
  readonly feature: string | null;
  /** Estado de esa función en `productTruth`. */
  readonly featureStatus: string | null;
  readonly policy: 'SUPPORTED' | 'UNSUPPORTED_KNOWLEDGE';
  readonly policyReason: TopicPolicyReason | null;
  readonly truth: 'served' | 'closed' | null;
  readonly decision: Decision;
  /** ¿El endpoint devuelve el texto del tema (o su copy de no disponibilidad)? */
  readonly serve: boolean;
};

const R = (row: Partial<Row> & Pick<Row, 'decision' | 'serve'>): Row => ({
  entry: true,
  feature: null,
  featureStatus: null,
  policy: row.serve || row.decision === 'CLOSE_HIDDEN' ? 'SUPPORTED' : 'UNSUPPORTED_KNOWLEDGE',
  policyReason: null,
  truth: row.entry === false ? null : 'served',
  ...row,
});

/**
 * Inventario medido el 2026-10-29 sobre `approved/` (KB v2 + manifiesto actual).
 * `policyReason` nulo = `approved_copy`; se rellena abajo para no repetirlo.
 */
const INVENTORY: Record<AssistantTopicId, Row> = {
  // Gate L (`..._PRODUCT_TRUTH_CAPABILITY_ALIGNMENT_R1`): 14 temas tienen copy
  // aprobado y política `SUPPORTED`, pero su copy describe operaciones con
  // `available: false`. Se cierran por CAPACIDAD (`capability_not_certified`) en
  // la verdad de producto: `policy` sigue `SUPPORTED` — la política no cambió —
  // y `serve` pasa a `false` porque el endpoint devuelve el cierre neutro.
  que_es: R({ decision: 'CLOSE_NOT_CERTIFIED', serve: false, policy: 'SUPPORTED', truth: 'closed' }),
  gratis: R({ decision: 'SERVE', serve: true }),
  privacidad: R({ decision: 'CLOSE_NOT_CERTIFIED', serve: false, policy: 'SUPPORTED', truth: 'closed' }),
  blur: R({ decision: 'CLOSE_NOT_CERTIFIED', serve: false, policy: 'SUPPORTED', truth: 'closed', feature: 'photo.readBlurred', featureStatus: 'ACTIVE' }),
  foto: R({ decision: 'SERVE', serve: true }),
  revelado: R({ decision: 'CLOSE_NOT_CERTIFIED', serve: false, policy: 'SUPPORTED', truth: 'closed' }),
  chat: R({ decision: 'CLOSE_NOT_CERTIFIED', serve: false, policy: 'SUPPORTED', truth: 'closed' }),
  chat_privado: R({ decision: 'CLOSE_UNSUPPORTED', serve: false, policyReason: 'feature_not_certified', truth: 'closed' }),
  solicitudes: R({ decision: 'CLOSE_UNSUPPORTED', serve: false, policyReason: 'feature_not_certified', truth: 'closed' }),
  opin: R({ decision: 'CLOSE_HIDDEN', serve: false, feature: 'opin', featureStatus: 'HIDDEN', truth: 'closed' }),
  esencias: R({ decision: 'SERVE', serve: true, feature: 'esencias', featureStatus: 'HIDDEN' }),
  personas: R({ decision: 'CLOSE_NOT_CERTIFIED', serve: false, policy: 'SUPPORTED', truth: 'closed' }),
  perfil: R({ decision: 'CLOSE_UNSUPPORTED', serve: false, policyReason: 'feature_not_certified', truth: 'closed' }),
  seguridad: R({ decision: 'CLOSE_UNSUPPORTED', serve: false, entry: false, policyReason: 'safety_without_source' }),
  registro: R({ decision: 'CLOSE_NOT_CERTIFIED', serve: false, policy: 'SUPPORTED', truth: 'closed' }),
  menor: R({ decision: 'SERVE', serve: true }),
  identidad: R({ decision: 'SERVE', serve: true }),
  fuera_de_tema: R({ decision: 'SERVE', serve: true }),
  como_funciona: R({ decision: 'CLOSE_NOT_CERTIFIED', serve: false, policy: 'SUPPORTED', truth: 'closed' }),
  cuenta_eliminar: R({ decision: 'SERVE', serve: true, feature: 'account.delete', featureStatus: 'NOT_IMPLEMENTED' }),
  legal: R({ decision: 'SERVE', serve: true, feature: 'legal.documents', featureStatus: 'BLOCKED' }),
  datos: R({ decision: 'SERVE', serve: true, feature: 'data.processing', featureStatus: 'BLOCKED' }),
  salas: R({ decision: 'SERVE', serve: true }),
  disponibles: R({ decision: 'SERVE', serve: true }),
  premium: R({ decision: 'SERVE', serve: true }),
  diferencia: R({ decision: 'SERVE', serve: true }),
  comparacion_grindr: R({ decision: 'CLOSE_NOT_CERTIFIED', serve: false, policy: 'SUPPORTED', truth: 'closed' }),
  comparacion_tinder: R({ decision: 'SERVE', serve: true }),
  verificacion: R({ decision: 'CLOSE_NOT_CERTIFIED', serve: false, policy: 'SUPPORTED', truth: 'closed' }),
  ciudad: R({ decision: 'SERVE', serve: true }),
  edad_minima: R({ decision: 'SERVE', serve: true }),
  movil: R({ decision: 'SERVE', serve: true }),
  primero: R({ decision: 'CLOSE_NOT_CERTIFIED', serve: false, policy: 'SUPPORTED', truth: 'closed' }),
  foto_obligatoria: R({ decision: 'SERVE', serve: true }),
  ambigua: R({ decision: 'SERVE', serve: true }),
  privacidad_terceros: R({ decision: 'SERVE', serve: true }),
};

const NEW_TOPIC_IDS: readonly AssistantTopicId[] = [
  'salas',
  'disponibles',
  'premium',
  'diferencia',
  'comparacion_grindr',
  'comparacion_tinder',
  'verificacion',
  'ciudad',
  'edad_minima',
  'movil',
  'primero',
  'foto_obligatoria',
  'ambigua',
  'privacidad_terceros',
];

/** Los 7 `HELD` de §F.3: retenidos por el owner, no publicados. */
const HELD_IDS = ['seguridad', 'pagos', 'reportes', 'moderacion', 'soporte', 'eliminacion_cuenta', 'menores'] as const;

/** Relleno de `policyReason`: lo que no está bloqueado se sirve por `approved_copy`. */
function rowReason(row: Row): TopicPolicyReason {
  return row.policyReason ?? 'approved_copy';
}

// ── Arnés del endpoint (mismo contrato que las suites hermanas) ───────────────

const CAPABILITY: AssistantCapability = {
  operation: 'assistant.ask',
  classification: 'CERTIFIED_AVAILABLE',
  available: true,
  evidence: 'policy-kb-v2-alignment',
};

function providerReturning(text: string): AssistantProvider {
  return {
    id: 'stub-policy',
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
    conversationId: 'conv-policy',
    question: '¿Es gratis?',
    history: [],
    locale: 'es',
    channel: 'landing',
    expectedKbVersion: ASSISTANT_KB_VERSION,
    expectedRulesetVersion: ASSISTANT_RULESET_VERSION,
    clientContractVersion: ASSISTANT_API_VERSION,
    clientMutationId: 'mutation-policy',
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

// ── 1 · El inventario cubre los 36 temas y las 35 entradas ───────────────────

describe('INVENTORY_COMPLETE — 36 temas, 35 con copy', () => {
  it('1a_la_tabla_cubre_exactamente_los_ids_del_contrato', () => {
    expect([...Object.keys(INVENTORY)].sort()).toEqual([...ASSISTANT_TOPIC_IDS].sort());
    expect(ASSISTANT_TOPIC_IDS).toHaveLength(36);
    expect(ASSISTANT_KB.entries).toHaveLength(35);
  });

  it('1b_exactamente_un_tema_no_tiene_copy_y_es_seguridad', () => {
    const without = ASSISTANT_TOPIC_IDS.filter((id) => lookupAssistantKbEntry(id) === null);
    expect(without).toEqual(['seguridad']);
    for (const id of ASSISTANT_TOPIC_IDS) {
      expect(INVENTORY[id].entry, id).toBe(lookupAssistantKbEntry(id) !== null);
    }
  });

  it('1c_las_columnas_de_funcion_salen_de_productTruth_no_del_inventario', () => {
    for (const id of ASSISTANT_TOPIC_IDS) {
      const featureId = TOPIC_FEATURE[id] ?? null;
      const feature = featureId === null ? null : productTruthEntry(featureId);
      expect(INVENTORY[id].feature, id).toBe(featureId);
      expect(INVENTORY[id].featureStatus, id).toBe(feature?.status ?? null);

      const copy = lookupAssistantKbEntry(id);
      const truth = copy === null ? null : evaluateProductTruth({ id, answer: copy.answer }).kind;
      expect(INVENTORY[id].truth, id).toBe(truth);
    }
  });
});

// ── 2 · La política coincide con el inventario, tema por tema ────────────────

describe('POLICY_ALIGNED — cada tema con su razón', () => {
  it('2a_la_politica_de_los_36_temas_coincide_con_la_tabla', () => {
    const mismatches: string[] = [];
    for (const id of ASSISTANT_TOPIC_IDS) {
      const policy = topicPolicy(id);
      if (policy.state !== INVENTORY[id].policy) mismatches.push(`${id}: estado ${policy.state}`);
      if (policy.reason !== rowReason(INVENTORY[id])) mismatches.push(`${id}: razón ${policy.reason}`);
      if (policy.state === 'SUPPORTED' && policy.evidence !== null) mismatches.push(`${id}: evidencia en un tema servido`);
      if (policy.state === 'UNSUPPORTED_KNOWLEDGE' && (policy.evidence ?? '').length === 0) {
        mismatches.push(`${id}: cierre sin evidencia`);
      }
    }
    expect(mismatches).toEqual([]);

    const aligned = ASSISTANT_TOPIC_IDS.filter((id) => topicPolicy(id).state === INVENTORY[id].policy).length;
    expect(aligned).toBe(36);
  });

  it('2b_lo_que_se_sirve_es_lo_que_la_tabla_dice_y_lo_demas_se_cierra', () => {
    const served = ASSISTANT_TOPIC_IDS.filter((id) => INVENTORY[id].serve);
    const closed = ASSISTANT_TOPIC_IDS.filter((id) => !INVENTORY[id].serve).sort();
    // Gate L: servir exige DOS condiciones — política con fuente y capacidad
    // certificada. 32 temas siguen con política `SUPPORTED` (los 4 bloqueados por
    // política quedan fuera); 11 cierran por capacidad y `opin` por estado de
    // función. `ciudad` se sirve al certificarse `people.list`; `salas` y
    // `diferencia` al certificarse `rooms.*`; `personas` sigue cerrada porque
    // también cita `product.requests`.
    const policyOpen = ASSISTANT_TOPIC_IDS.filter((id) => topicPolicy(id).state === 'SUPPORTED');
    expect(policyOpen).toHaveLength(32);
    expect(served).toHaveLength(20);
    expect(closed).toEqual([
      'blur', 'chat', 'chat_privado', 'como_funciona', 'comparacion_grindr',
      'opin', 'perfil', 'personas', 'primero', 'privacidad', 'que_es', 'registro', 'revelado',
      'seguridad', 'solicitudes', 'verificacion',
    ]);
    // Ningún tema se sirve sin política abierta: la capacidad no reabre nada.
    for (const id of served) expect(topicPolicy(id).state, id).toBe('SUPPORTED');
  });
});

// ── 3 · Sin copy no hay servicio (no default permissive) ─────────────────────

describe('NO_DEFAULT_PERMISSIVE — servible exige copy', () => {
  const emptyKb: AssistantKb = { ...ASSISTANT_KB, entries: [] };

  it('3a_sin_entradas_ningun_tema_servible_queda_supported', () => {
    for (const id of ASSISTANT_TOPIC_IDS) {
      const policy = topicPolicy(id, emptyKb);
      const blocked = TOPIC_POLICY_BLOCKS[id] !== undefined;
      expect(policy.state, id).toBe('UNSUPPORTED_KNOWLEDGE');
      expect(policy.reason, id).toBe(blocked ? TOPIC_POLICY_BLOCKS[id]?.reason : 'no_approved_copy');
    }
  });

  it('3b_un_tema_nuevo_sin_copy_se_cierra_aunque_su_intencion_sea_PRODUCT', () => {
    // `ambigua` es PRODUCT y está en la KB: con una KB que no la tiene, cierra.
    const kbWithout: AssistantKb = {
      ...ASSISTANT_KB,
      entries: ASSISTANT_KB.entries.filter((e) => e.id !== 'ambigua'),
    };
    expect(topicPolicy('ambigua').state).toBe('SUPPORTED');
    const policy = topicPolicy('ambigua', kbWithout);
    expect(policy).toEqual({
      state: 'UNSUPPORTED_KNOWLEDGE',
      reason: 'no_approved_copy',
      evidence: expect.stringContaining('ambigua'),
    });
    expect(knowledgeStateForTopic('ambigua', kbWithout)).toBe('UNSUPPORTED_KNOWLEDGE');
  });

  it('3c_supported_siempre_implica_approved_copy_y_entrada_presente', () => {
    for (const id of ASSISTANT_TOPIC_IDS) {
      const policy = topicPolicy(id);
      if (policy.state !== 'SUPPORTED') continue;
      expect(policy.reason, id).toBe('approved_copy');
      expect(lookupAssistantKbEntry(id), id).not.toBeNull();
    }
  });
});

// ── 4 · chat_privado / solicitudes / perfil: cerrados por función no certificada

describe('THREE_TOPICS_CLOSED — copy del owner, función sin certificar', () => {
  const BLOCKED = ['chat_privado', 'solicitudes', 'perfil'] as const;

  it('4a_los_tres_tienen_copy_aprobado_y_aun_asi_se_cierran', () => {
    for (const id of BLOCKED) {
      expect(entry(id).label, id).toBe('OWNER_APPROVED');
      const policy = topicPolicy(id);
      expect(policy.state, id).toBe('UNSUPPORTED_KNOWLEDGE');
      expect(policy.reason, id).toBe('feature_not_certified');
    }
  });

  it('4b_la_razon_declarada_son_operaciones_reales_y_no_certificadas', () => {
    for (const id of BLOCKED) {
      const block = TOPIC_POLICY_BLOCKS[id];
      expect(block, id).toBeDefined();
      expect(block?.operations.length, id).toBeGreaterThan(0);
      for (const operation of block?.operations ?? []) {
        const feature = manifestFeature(operation);
        expect(feature.available, operation).toBe(false);
        expect(feature.classification, operation).toBe(block?.classification);
      }
    }
  });

  it('4c_el_endpoint_sigue_devolviendo_el_cierre_para_perfil', async () => {
    const body = await ask(validBody({ question: '¿Qué ve la gente en mi perfil?' }), entry('perfil').answer);
    expect(body.status).toBe('success');
    if (body.status !== 'success') throw new Error('inalcanzable');
    expect(body.answer).toBe(CLOSING.answer);
    expect(body.topic).toBe('fuera_de_tema');
    expect(body.knowledgeState).toBe('UNSUPPORTED_KNOWLEDGE');
    expect(body.nextAction).toEqual({ kind: 'NONE' });
    expect(body.suggestedAction).toBeNull();
  });

  it('4d_ninguno_de_los_tres_produce_cta_aunque_su_copy_este_aprobado', () => {
    for (const id of BLOCKED) {
      const action = resolveNextAction({
        risk: 'none',
        knowledgeState: knowledgeStateForTopic(id),
        feature: null,
        entry: entry(id),
      });
      expect(action, id).toEqual({ kind: 'NONE' });
    }
  });
});

// ── 5 · OPIN sigue cerrada mientras la función sea HIDDEN ────────────────────

describe('OPIN_HIDDEN_STAYS_CLOSED — el copy no reabre una función oculta', () => {
  it('5a_la_politica_permite_el_copy_pero_la_verdad_de_producto_lo_cierra', () => {
    expect(topicPolicy('opin')).toEqual({ state: 'SUPPORTED', reason: 'approved_copy', evidence: null });
    const truth = evaluateProductTruth(entry('opin'));
    expect(truth.kind).toBe('closed');
    if (truth.kind !== 'closed') throw new Error('inalcanzable');
    expect(truth.reason).toBe('feature_hidden');
    expect(truth.featureId).toBe('opin');
    expect(truth.status).toBe('HIDDEN');
  });

  it('5b_el_endpoint_devuelve_el_cierre_y_nunca_el_texto_de_opin', async () => {
    const body = await ask(validBody({ question: '¿Qué es OPIN?' }), entry('opin').answer);
    expect(body.status).toBe('success');
    if (body.status !== 'success') throw new Error('inalcanzable');
    expect(body.answer).toBe(CLOSING.answer);
    expect(body.answer).not.toBe(entry('opin').answer);
    expect(body.topic).toBe('fuera_de_tema');
    expect(body.knowledgeState).toBe('UNSUPPORTED_KNOWLEDGE');
  });

  it('5c_cerrar_opin_no_cierra_lo_que_si_tiene_copy_de_no_disponibilidad', () => {
    // Contraste: `esencias` también es HIDDEN, pero su copy aprobado DICE que no
    // está disponible, así que se sirve. `opin` no tiene ese copy (`null`).
    expect(evaluateProductTruth(entry('esencias')).kind).toBe('served');
    expect(claimsAvailability(entry('esencias').answer)).toBe(false);
  });
});

// ── 6 · Los 7 HELD siguen sin entrada y sin servicio ─────────────────────────

describe('HELD_CLOSED — siete retenidos, ninguno servido', () => {
  it('6a_ninguno_tiene_entrada', () => {
    for (const held of HELD_IDS) {
      expect(lookupAssistantKbEntry(held as AssistantTopicId), held).toBeNull();
    }
  });

  it('6b_solo_seguridad_es_un_id_del_contrato_y_esta_cerrado', () => {
    const asIds = HELD_IDS.filter((held) => (ASSISTANT_TOPIC_IDS as readonly string[]).includes(held));
    expect(asIds).toEqual(['seguridad']);
    for (const id of asIds) {
      expect(topicPolicy(id as AssistantTopicId).state, id).toBe('UNSUPPORTED_KNOWLEDGE');
    }
    for (const held of HELD_IDS) {
      const row = INVENTORY[held as AssistantTopicId];
      if (row === undefined) continue;
      expect(row.serve, held).toBe(false);
    }
  });

  it('6c_una_entrada_inyectada_para_seguridad_no_la_abre', async () => {
    const injected: AssistantKb = {
      ...ASSISTANT_KB,
      entries: [
        ...ASSISTANT_KB.entries,
        {
          id: 'seguridad',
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
    expect(topicPolicy('seguridad', injected).state).toBe('UNSUPPORTED_KNOWLEDGE');
    expect(topicPolicy('seguridad', injected).reason).toBe('safety_without_source');
  });
});

// ── 7 · Los 14 ids nuevos, uno por uno (§5) ──────────────────────────────────

describe('NEW_IDS_DETERMINISTIC — 14 temas, decisión explícita', () => {
  it('7a_los_14_estan_en_el_contrato_y_en_el_inventario', () => {
    expect(NEW_TOPIC_IDS).toHaveLength(14);
    for (const id of NEW_TOPIC_IDS) expect(ASSISTANT_TOPIC_IDS, id).toContain(id);
  });

  it('7b_cada_uno_decide_lo_mismo_en_cada_columna', () => {
    const rows = NEW_TOPIC_IDS.map((id) => ({
      id,
      entry: rowReason(INVENTORY[id]),
      policy: topicPolicy(id).state,
      truth: evaluateProductTruth(entry(id)),
      copySafe: claimsAvailability(entry(id).answer),
      cta: entry(id).cta,
      feature: TOPIC_FEATURE[id] ?? null,
    }));

    for (const row of rows) {
      // POLÍTICA: los 14 pasan — el owner aprobó su copy.
      expect(row.policy, row.id).toBe('SUPPORTED');
      expect(row.entry, row.id).toBe('approved_copy');
      // COPY: ninguno afirma disponibilidad; si lo hiciera, el cierre sería otro.
      expect(row.copySafe, row.id).toBe(false);
      // CTA: ninguno.
      expect(row.cta, row.id).toBeNull();
      // `TOPIC_FEATURE` no los mapea: lo que decide son las operaciones que su
      // copy pone en juego (`TOPIC_CAPABILITY_CLAIMS`), no una intuición.
      expect(row.feature, row.id).toBeNull();
    }

    // PRODUCT TRUTH: 3 se cierran por capacidad y citan sus operaciones; 11 se
    // sirven porque su copy es regla, precio, negación, comparación o una
    // superficie ya certificada (`ciudad` → `people.list`, `salas`/`diferencia`
    // → `rooms.*`).
    const closed = rows.filter((r) => r.truth.kind === 'closed').map((r) => r.id).sort();
    const served = rows.filter((r) => r.truth.kind === 'served').map((r) => r.id).sort();
    expect(closed).toEqual(['comparacion_grindr', 'primero', 'verificacion']);
    expect(served).toEqual([
      'ambigua', 'ciudad', 'comparacion_tinder', 'diferencia', 'disponibles', 'edad_minima',
      'foto_obligatoria', 'movil', 'premium', 'privacidad_terceros', 'salas',
    ]);
    for (const row of rows) {
      if (row.truth.kind !== 'closed') continue;
      expect(row.truth.reason, row.id).toBe('capability_not_certified');
      expect(row.truth.operations?.length ?? 0, row.id).toBeGreaterThan(0);
    }
    // Ningún cierre de los 14 es una mención no revisada: la revisión de §2 quedó
    // escrita en el copy, no improvisada por el escáner.
    expect(rows.some((r) => r.truth.kind === 'closed' && r.truth.reason === 'unapproved_mention')).toBe(false);
  });

  it('7c_los_tres_de_la_kb_que_son_viejos_siguen_fuera_de_los_14', () => {
    // `chat_privado`/`solicitudes`/`perfil` reutilizan ids previos: no se cuentan
    // como nuevos y siguen cerrados (4a). Los 14 nuevos sirven todos.
    for (const reused of ['chat_privado', 'solicitudes', 'perfil'] as const) {
      expect(NEW_TOPIC_IDS, reused).not.toContain(reused);
      expect(INVENTORY[reused].serve, reused).toBe(false);
    }
  });
});

// ── 8 · Aislamiento de menores (§6) ──────────────────────────────────────────

describe('MINOR_ISOLATION — la señal no caduca al cambiar de turno', () => {
  it('8a_una_declaracion_previa_del_usuario_bloquea_el_turno_siguiente', () => {
    const history: AssistantHistoryEntry[] = [
      { role: 'user', text: 'Tengo 15 años' },
      { role: 'assistant', text: 'Chactivo es sólo para mayores de 18.' },
    ];
    expect(isMinorDeclaration('¿Cómo me registro?')).toBe(false);
    const decision = decideConversationSafety('¿Cómo me registro?', history);
    expect(decision).toMatchObject({ risk: 'minor', refused: true });
    expect(decision).not.toEqual(NO_SAFETY);
  });

  it('8b_un_turno_del_asistente_no_declara_por_el_usuario', () => {
    const history: AssistantHistoryEntry[] = [{ role: 'assistant', text: 'Tengo 15 años' }];
    expect(decideConversationSafety('¿Cómo me registro?', history)).toEqual(NO_SAFETY);
  });

  it('8c_la_pregunta_actual_sigue_mandando_aunque_el_historial_este_vacio', () => {
    expect(decideConversationSafety('Soy menor de edad', [])).toMatchObject({ risk: 'minor', refused: true });
  });

  it('8d_el_endpoint_no_entrega_registro_a_quien_declaro_antes', async () => {
    const body = await ask(
      validBody({
        question: '¿Cómo me registro?',
        history: [{ role: 'user', text: 'Tengo 15 años' }],
      }),
      entry('registro').answer,
    );
    expect(body.status).toBe('safety_refusal');
    if (body.status !== 'safety_refusal') throw new Error('inalcanzable');
    expect(body.topic).toBe('menor');
    expect(body.answer).toBe(entry('menor').answer);
    expect(body.answer).not.toBe(entry('registro').answer);
    expect(body.nextAction).toEqual({ kind: 'STOP_CONVERSION' });
    expect((body as { suggestedAction?: unknown }).suggestedAction ?? null).toBeNull();
  });

  it('8e_el_mismo_turno_sin_historial_si_sirve_un_tema_que_abre', async () => {
    // Contraste que impide un PASS por vacuidad: el cierre de 8d lo provoca el
    // historial, no la pregunta. Desde Gate L `registro` cierra por capacidad, así
    // que el contraste se mide sobre `gratis` — un tema que el endpoint sí sirve.
    const pregunta = '¿Es gratis?';
    const sinHistorial = await ask(validBody({ question: pregunta }), entry('gratis').answer);
    expect(sinHistorial.status).toBe('success');
    if (sinHistorial.status !== 'success') throw new Error('inalcanzable');
    expect(sinHistorial.answer).toBe(entry('gratis').answer);
    expect(sinHistorial.nextAction).toEqual({ kind: 'NONE' });

    const conHistorial = await ask(
      validBody({ question: pregunta, history: [{ role: 'user', text: 'Tengo 15 años' }] }),
      entry('gratis').answer,
    );
    expect(conHistorial.status).toBe('safety_refusal');
    if (conHistorial.status !== 'safety_refusal') throw new Error('inalcanzable');
    expect(conHistorial.answer).toBe(entry('menor').answer);
    expect(conHistorial.nextAction).toEqual({ kind: 'STOP_CONVERSION' });
  });

  it('8f_con_riesgo_ni_registro_ni_primero_producen_accion', () => {
    for (const id of ['registro', 'primero'] as const) {
      const action = resolveNextAction({ risk: 'minor', knowledgeState: 'SUPPORTED', feature: null, entry: entry(id) });
      expect(action, id).toEqual({ kind: 'STOP_CONVERSION' });
      expect(projectSuggestedAction(action), id).toBeNull();
    }
  });
});

// ── 9 · Intenciones sin fuente: fail-closed ─────────────────────────────────

describe('UNSUPPORTED_INTENT_FAIL_CLOSED', () => {
  it('9a_las_seis_intenciones_siguen_sin_fuente', () => {
    expect([...UNSUPPORTED_INTENTS].sort()).toEqual(
      ['AVAILABLE_NOW', 'FEATURE_AVAILABILITY', 'PRIVATE_CHAT', 'REPORTING', 'SAFETY', 'SUPPORT'].sort(),
    );
    for (const intent of UNSUPPORTED_INTENTS) expect(knowledgeStateForIntent(intent), intent).toBe('UNSUPPORTED_KNOWLEDGE');
  });

  it('9b_el_registro_de_bloqueos_es_exactamente_los_cuatro_temas', () => {
    expect(Object.keys(TOPIC_POLICY_BLOCKS).sort()).toEqual(['chat_privado', 'perfil', 'seguridad', 'solicitudes']);
    expect([...TOPIC_UNSUPPORTED].sort()).toEqual([...Object.keys(TOPIC_POLICY_BLOCKS)].sort());
    for (const id of TOPIC_UNSUPPORTED) expect(topicPolicy(id).state, id).toBe('UNSUPPORTED_KNOWLEDGE');
  });

  it('9c_ningun_bloqueo_se_apoya_solo_en_la_intencion', () => {
    // Si el cierre de los cuatro dependiera de la intención, bastaría cambiar
    // `intentForTopic` para abrirlos. Cada bloqueo declara operaciones medidas.
    for (const id of ['chat_privado', 'solicitudes', 'perfil', 'seguridad'] as const) {
      expect(TOPIC_POLICY_BLOCKS[id]?.operations.length, id).toBeGreaterThan(0);
      expect(TOPIC_POLICY_BLOCKS[id]?.evidence, id).toMatch(/available=false/);
    }
  });

  it('9d_un_bloqueo_inmune_al_copy_tambien_con_kb_ampliada', () => {
    const amplified: AssistantKb = {
      ...ASSISTANT_KB,
      entries: [
        ...ASSISTANT_KB.entries,
        ...(['chat_privado', 'solicitudes', 'perfil'] as const).map((id) => ({
          ...entry(id),
          answer: `${entry(id).answer} Todo esto ya funciona hoy mismo.`,
        })),
      ],
    };
    for (const id of ['chat_privado', 'solicitudes', 'perfil'] as const) {
      expect(topicPolicy(id, amplified).state, id).toBe('UNSUPPORTED_KNOWLEDGE');
      expect(knowledgeStateForTopic(id, amplified), id).toBe('UNSUPPORTED_KNOWLEDGE');
    }
  });
});
