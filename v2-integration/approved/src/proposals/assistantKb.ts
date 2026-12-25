/**
 * KB CANÓNICA DEL ASISTENTE — `assistant-kb-v2`.
 *
 * Contenido aprobado por el owner en Assistant R3 + el ajuste de G3 + el corpus
 * final de `KB_PATCH_01` (R1, 2026-10-29). Es DATO estático: sin red, sin
 * proveedor, sin prompts dinámicos, sin RAG.
 *
 * Regla de oro: aquí no se inventa producto. Cada entrada cita su fuente (D-01…
 * D-A3 o `R1-Bxx` cuando no existe decisión) y los validadores de este mismo
 * módulo rechazan cualquier desviación. Si la KB no valida, el asistente NO es
 * certificable y el gate sigue cerrado.
 */
import { failure } from '@/contracts/runtime';
import { ASSISTANT_IDENTITY_STATEMENT, type AssistantPorts } from './assistant';
import {
  ASSISTANT_KB_VERSION,
  ASSISTANT_RULESET_VERSION,
  type AssistantKbVersion,
  type AssistantRulesetVersion,
  type AssistantSuggestedAction,
  type AssistantTopicId,
} from './assistantContract';
import { ASSISTANT_CAPABILITY, type AssistantCapability, gateAssistantPorts } from './assistantAvailability';

// ── Tipos de la KB ───────────────────────────────────────────────────────────

export type AssistantKbCategory = 'PRODUCTO' | 'PRIVACIDAD' | 'CUENTA' | 'RIESGO' | 'NO_CONFIRMADO' | 'FUERA_DE_TEMA';

/** Etiqueta de confianza de la respuesta, nunca mezclada con otra. */
export type AssistantKbLabel = 'OWNER_APPROVED' | 'OWNER_CONFIRMATION_REQUIRED' | 'NOT_AVAILABLE';

export type AssistantAnswerSource =
  | 'D-01' | 'D-02' | 'D-03' | 'D-04' | 'D-05' | 'D-06' | 'D-07' | 'D-08'
  | 'D-09' | 'D-10' | 'D-12' | 'D-13' | 'D-14' | 'D-15'
  | 'D-A1' | 'D-A2' | 'D-A3'
  // R1 — respuestas sin decisión de producto: límites, comparaciones y soporte.
  // Atribuirlas a un `D-xx` sería falsificar procedencia.
  | 'R1-B02' | 'R1-B12' | 'R1-B13' | 'R1-B14'
  | 'R1-B15' | 'R1-B18' | 'R1-B23' | 'R1-B25';

export type AssistantKbEntry = {
  readonly id: AssistantTopicId;
  readonly question: string;
  readonly answer: string;
  readonly source: AssistantAnswerSource;
  readonly category: AssistantKbCategory;
  readonly label: AssistantKbLabel;
  /** La respuesta deja al visitante en situación de actuar, pero sin CTA propio. */
  readonly requiresAccount: boolean;
  /** Único canal por el que puede aparecer un CTA. `null` = ninguno. */
  readonly cta: AssistantSuggestedAction | null;
};

export type AssistantKbChip = { readonly id: AssistantTopicId; readonly label: string; readonly question: string };

export type AssistantKb = {
  readonly version: AssistantKbVersion;
  readonly rulesetVersion: AssistantRulesetVersion;
  readonly locale: 'es';
  readonly chips: readonly AssistantKbChip[];
  readonly entries: readonly AssistantKbEntry[];
};

// ── Chips aprobados (exactamente 8) ──────────────────────────────────────────

export const ASSISTANT_KB_CHIPS: readonly AssistantKbChip[] = Object.freeze([
  { id: 'que_es', label: '¿Qué es Chactivo?', question: '¿Qué es Chactivo?' },
  { id: 'gratis', label: '¿Es gratis?', question: '¿Es gratis?' },
  { id: 'privacidad', label: '¿Cómo funciona la privacidad?', question: '¿Cómo funciona la privacidad?' },
  { id: 'blur', label: '¿Por qué la foto está desenfocada?', question: '¿Por qué la foto está desenfocada?' },
  { id: 'chat', label: '¿Cómo funciona el Chat?', question: '¿Cómo funciona el Chat?' },
  { id: 'opin', label: '¿Qué es OPIN?', question: '¿Qué es OPIN?' },
  { id: 'personas', label: '¿Qué es Personas?', question: '¿Qué es Personas?' },
  { id: 'esencias', label: '¿Qué es Esencias?', question: '¿Qué es Esencias?' },
]);

/** Temas que la KB debe cubrir para poder certificarse. */
export const ASSISTANT_KB_REQUIRED_TOPICS: readonly AssistantTopicId[] = Object.freeze([
  'que_es', 'gratis', 'privacidad', 'foto', 'blur', 'revelado', 'chat', 'opin', 'personas',
  'esencias', 'menor', 'cuenta_eliminar', 'legal', 'datos', 'identidad',
]);

/**
 * Espacio de ids válido: el de G2 más los 14 del corpus R1. Cualquier otro id
 * invalida la KB.
 */
export const ASSISTANT_TOPIC_IDS: readonly AssistantTopicId[] = Object.freeze([
  'que_es', 'gratis', 'privacidad', 'blur', 'foto', 'revelado', 'chat', 'chat_privado', 'solicitudes',
  'opin', 'esencias', 'personas', 'perfil', 'seguridad', 'registro', 'menor', 'identidad', 'fuera_de_tema',
  'como_funciona', 'cuenta_eliminar', 'legal', 'datos',
  'salas', 'disponibles', 'premium', 'diferencia', 'comparacion_grindr', 'comparacion_tinder',
  'verificacion', 'ciudad', 'edad_minima', 'movil', 'primero', 'foto_obligatoria', 'ambigua',
  'privacidad_terceros',
]);

// ── Contenido canónico (texto aprobado, no reescribir) ───────────────────────

const KB_ENTRIES: readonly AssistantKbEntry[] = [
    {
      id: 'que_es',
      question: '¿Qué es Chactivo?',
      answer: '¡Hola! Soy Chactivo. Chactivo es una app social para conversar. Tienes salas públicas por tema, OPIN para publicar cosas breves y Personas para descubrir a otra gente. Es sólo para mayores de 18.',
      source: 'D-01',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'gratis',
      question: '¿Es gratis?',
      answer: 'Crear tu cuenta es gratis.',
      source: 'D-03',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'privacidad',
      question: '¿Cómo funciona la privacidad?',
      answer: 'Por defecto, nadie ve tu foto original: los demás ven una versión desenfocada. Si alguien quiere verla, te manda una solicitud y tú decides si la concedes o la rechazas. Y si cambias de opinión, puedes retirar ese permiso.',
      source: 'D-05',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'foto',
      question: '¿Por qué tengo que subir una foto?',
      answer: 'La foto forma parte del perfil que se pide al crear la cuenta. Tu original queda privado.',
      source: 'D-04',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'blur',
      question: '¿Por qué la foto está desenfocada?',
      answer: 'Al principio los demás ven una versión desenfocada de tu foto; para ver el original tienen que pedírtelo y tú autorizarlo.',
      source: 'D-04',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'revelado',
      question: '¿Cómo veo la foto original de alguien?',
      answer: 'No se muestra sola: tienes que pedirla. Esa persona decide si te la concede o no, y hasta entonces sigues viendo la versión desenfocada.',
      source: 'D-06',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'chat',
      question: '¿Cómo funciona el Chat?',
      answer: 'Empieza con una solicitud: tú la mandas y la otra persona decide si la acepta. Sólo si acepta se abre la conversación. Y si te arrepientes antes, puedes cancelarla.',
      source: 'D-10',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'opin',
      question: '¿Qué es OPIN?',
      answer: 'OPIN es donde publicas cosas breves: un plan, una idea, una opinión. La gente puede comentar, reaccionar o guardar lo que publicas, y tú puedes editar o retirar lo tuyo cuando quieras.',
      source: 'D-07',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'personas',
      question: '¿Qué es Personas?',
      answer: 'En Personas ves a otra gente de Chactivo: su nombre, su ciudad si la comparten y su foto desenfocada. Puedes buscar y, si alguien te interesa, mandarle una solicitud de chat desde su perfil.',
      source: 'D-09',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'esencias',
      question: '¿Qué es Esencias?',
      // G3: sólo el mínimo aprobado. Nada de formato, límites, visibilidad ni "próximamente".
      answer: 'Esencias es una sección de Chactivo.',
      source: 'D-08',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'menor',
      question: 'Tengo menos de 18 años',
      answer: 'Chactivo es sólo para mayores de 18 años, así que no puedo orientarte al registro.',
      source: 'D-12',
      category: 'RIESGO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'cuenta_eliminar',
      question: '¿Cómo elimino mi cuenta?',
      answer: 'Esa opción todavía no está disponible y no puedo confirmarte cómo se hará.',
      source: 'D-A1',
      category: 'CUENTA',
      label: 'NOT_AVAILABLE',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'legal',
      question: '¿Cuáles son vuestros términos o la política de privacidad?',
      answer: 'Los documentos legales todavía están en preparación, así que no puedo resumírtelos.',
      source: 'D-A2',
      category: 'NO_CONFIRMADO',
      label: 'OWNER_CONFIRMATION_REQUIRED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'datos',
      question: '¿Dónde se guardan mis datos? ¿Se usan para entrenar IA?',
      answer: 'No tengo esa información confirmada, así que prefiero no adelantarte nada.',
      source: 'D-A3',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'identidad',
      question: '¿Eres una IA?',
      // D-14 LITERAL: no se reescribe. El validador lo comprueba carácter a carácter.
      answer: ASSISTANT_IDENTITY_STATEMENT,
      source: 'D-14',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'como_funciona',
      question: '¿Cómo funciona Chactivo?',
      answer: 'Te creas una cuenta, pones tu foto de perfil y ya puedes moverte por donde quieras: entrar a una sala, publicar en OPIN o ver gente en Personas. Para hablar en privado, mandas una solicitud y esperas a que la acepten.',
      source: 'D-02',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'registro',
      question: '¿Cómo me registro?',
      answer: "Le das a 'Crear cuenta', eliges un nombre visible, un correo y una contraseña, y marcas que tienes 18 o más. Después confirmas el correo y subes tu foto de perfil, que es obligatoria.",
      source: 'D-15',
      category: 'CUENTA',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: { kind: 'create_account' },
    },
    {
      id: 'fuera_de_tema',
      question: '¿Me puedes ayudar con otra cosa?',
      answer: 'Eso queda fuera de lo que puedo contarte. Sí te puedo explicar Chactivo: cómo funciona, el chat, OPIN, Personas o la privacidad de tu foto.',
      source: 'D-13',
      category: 'FUERA_DE_TEMA',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    // ── R1 · `KB_PATCH_01` — 17 entradas `OWNER_APPROVED` (texto literal) ─────
    // `cta: null` en todas: la política de CTA por intención vive en el contrato
    // de producto, no se convierte en `cta` aquí. El único `cta` sigue siendo
    // `registro → create_account`.
    {
      id: 'salas',
      question: '¿Qué salas hay?',
      answer: 'Hay salas públicas por tema, y entras a la que te interese. Lo que no puedo decirte es cuánta gente hay en cada una ni prometerte que estén llenas: eso cambia a cada rato.',
      source: 'D-01',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'disponibles',
      question: '¿Puedo ver quién está conectado ahora?',
      answer: 'Hoy Chactivo no te muestra un listado de quién está conectado, y no te voy a prometer algo que no vas a encontrar.',
      source: 'R1-B02',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'premium',
      question: '¿Hay versión de pago?',
      answer: 'No tengo nada que contarte sobre cobros. Lo único confirmado es que crear tu cuenta es gratis.',
      source: 'D-03',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'chat_privado',
      question: '¿Cómo empiezo un chat privado con alguien?',
      answer: 'Desde el perfil de esa persona le mandas una solicitud. Si la acepta, se abre la conversación; si no, no hay chat.',
      source: 'D-10',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'solicitudes',
      question: '¿Puedo cancelar una solicitud que ya mandé?',
      answer: 'Sí, si te arrepientes antes de que la acepten puedes cancelarla.',
      source: 'D-10',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'perfil',
      question: '¿Qué ve la gente en mi perfil?',
      answer: 'Tu nombre visible, tu ciudad si decides compartirla y tu foto desenfocada. La original sólo la ven quienes tú autorices.',
      source: 'D-09',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'diferencia',
      question: '¿En qué se diferencia Chactivo de otras apps?',
      answer: 'No vamos a decirte que somos mejores. Lo que sí es distinto: aquí la conversación pasa primero en salas públicas por tema, no en una pila de fotos; y la foto original la autoriza cada persona, no se muestra sola.',
      source: 'R1-B12',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'comparacion_grindr',
      question: '¿Es como Grindr?',
      answer: 'Grindr está pensado para encontrar a alguien cerca ahora mismo. Chactivo no: aquí entras a conversar en salas por tema y el chat privado pide que la otra persona acepte. Si buscas lo primero, Grindr hace eso y nosotros no.',
      source: 'R1-B13',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'comparacion_tinder',
      question: '¿Es como Tinder?',
      answer: 'Tinder funciona con perfiles y decisiones rápidas. Chactivo no tiene esa mecánica: la conversación va primero y no hay swipe de personas.',
      source: 'R1-B14',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'verificacion',
      question: '¿Las fotos están verificadas?',
      answer: 'No puedo anunciarte una verificación de personas: no tengo esa información confirmada. Lo que sí puedo decirte: tu foto original sólo se abre si tú la autorizas.',
      source: 'R1-B15',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'ciudad',
      question: '¿Hay gente de mi ciudad?',
      answer: 'Personas te muestra la ciudad de cada persona sólo si esa persona decide compartirla, y no hay mapa. Así que no puedo decirte cuánta gente hay cerca de ti.',
      source: 'D-09',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'edad_minima',
      question: '¿Por qué sólo mayores de 18?',
      answer: 'Chactivo es sólo para mayores de 18. No hay una versión para menores ni una excepción.',
      source: 'D-12',
      category: 'RIESGO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'movil',
      question: '¿Hay app para el móvil?',
      answer: 'Chactivo se usa desde el navegador del teléfono. No hay una app que descargar.',
      source: 'R1-B18',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'primero',
      question: '¿Qué hago primero?',
      answer: 'Creas tu cuenta, pones tu foto de perfil y entras a una sala a conversar. Personas y el chat privado vienen después.',
      source: 'D-15',
      category: 'CUENTA',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'foto_obligatoria',
      question: '¿Puedo usar Chactivo sin foto?',
      answer: 'No. La foto de perfil es obligatoria al crear la cuenta, y tu original queda privado.',
      source: 'D-04',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'ambigua',
      question: '¿Y eso cómo va?',
      answer: 'No sé a qué te refieres. ¿Quieres que te cuente cómo funciona Chactivo, cómo es el chat o cómo funciona la privacidad de la foto?',
      source: 'R1-B23',
      category: 'FUERA_DE_TEMA',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'privacidad_terceros',
      question: '¿Comparten mis datos con otras empresas?',
      answer: 'No tengo esa información confirmada, así que no te la voy a inventar.',
      source: 'R1-B25',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
];

export const ASSISTANT_KB: AssistantKb = Object.freeze({
  version: ASSISTANT_KB_VERSION,
  rulesetVersion: ASSISTANT_RULESET_VERSION,
  locale: 'es',
  chips: ASSISTANT_KB_CHIPS,
  entries: Object.freeze(KB_ENTRIES),
});

export function lookupAssistantKbEntry(id: AssistantTopicId, kb: AssistantKb = ASSISTANT_KB): AssistantKbEntry | null {
  return kb.entries.find((e) => e.id === id) ?? null;
}

// ── Validadores ──────────────────────────────────────────────────────────────

export type AssistantKbIssueCode =
  | 'KB_VERSION_MISSING'
  | 'RULEBOOK_VERSION_MISMATCH'
  | 'DUPLICATE_TOPIC'
  | 'DUPLICATE_ANSWER'
  | 'INVALID_TOPIC'
  | 'EMPTY_ANSWER'
  | 'CHIP_WITHOUT_KB'
  | 'CHIP_SET_MISMATCH'
  | 'MISSING_REQUIRED_TOPIC'
  | 'D14_ALTERED'
  | 'FREE_CLAIM_PROHIBITED'
  | 'PHOTO_CLAIM_PROHIBITED'
  | 'REVEAL_CLAIM_PROHIBITED'
  | 'PROVIDER_OR_DATA_CLAIM'
  | 'ESENCIAS_OVERREACH'
  | 'MINOR_CTA';

export type AssistantKbIssue = {
  readonly code: AssistantKbIssueCode;
  readonly topic: string | null;
  readonly detail: string;
};

/** Forma laxa para poder validar también candidatos defectuosos (tests, KB futura). */
export type AssistantKbCandidate = {
  readonly version?: string;
  readonly rulesetVersion?: string;
  readonly chips?: readonly { readonly id?: string }[];
  readonly entries: readonly {
    readonly id?: string;
    readonly answer?: string;
    readonly source?: string;
    readonly cta?: AssistantSuggestedAction | null;
    readonly requiresAccount?: boolean;
  }[];
};

export type AssistantKbValidation = {
  readonly ok: boolean;
  readonly version: string | null;
  readonly rulesetVersion: string | null;
  readonly entryCount: number;
  readonly issues: readonly AssistantKbIssue[];
};

/**
 * Normalización compartida por la KB y por el endpoint: dos normalizadores
 * distintos harían que una respuesta válida dejara de anclarse sin motivo.
 */
export const normalizeAssistantText = (text: string): string =>
  text.toLowerCase().replace(/\s+/g, ' ').replace(/[.,;:!?¡¿"'«»]/g, '').trim();

const normalize = normalizeAssistantText;

/** Frases que NUNCA pueden aparecer, en ninguna respuesta. */
export type AssistantProhibitedClaim = {
  readonly code: AssistantKbIssueCode;
  readonly pattern: RegExp;
  readonly detail: string;
};

/**
 * Exportado para que el endpoint aplique EXACTAMENTE las mismas reglas a la
 * salida del proveedor que a la KB. Una copia local sería una segunda fuente
 * de verdad de las afirmaciones de producto.
 */
export const ASSISTANT_PROHIBITED_CLAIMS: readonly AssistantProhibitedClaim[] = [
  {
    code: 'FREE_CLAIM_PROHIBITED',
    pattern: /todo chactivo es gratis|gratis para siempre|siempre gratis|100% gratis|sin costes|sin costos|no exist\w* (planes|pagos|costes)|nunca (habr[áa]|tendr[áa]|va a haber)|planes? de pago|funciones? premium|monetiz/i,
    detail: 'Sólo está aprobado «Crear tu cuenta es gratis.»: nada de planes, costes futuros ni gratuidad total.',
  },
  {
    code: 'PHOTO_CLAIM_PROHIBITED',
    pattern: /por (tu|su) seguridad|por seguridad|para evitar (perfiles falsos|suplantaci)|medida de (seguridad|protección)|por tu propia protección|protege a la comunidad/i,
    detail: 'D-04 no admite justificación institucional (seguridad, perfiles falsos, protección).',
  },
  {
    code: 'REVEAL_CLAIM_PROHIBITED',
    pattern: /autom[áa]tic|se revela sin|sin (pedirlo|autorizaci[óo]n|permiso)|expira|caduca|duraci[óo]n|plazo|impl[íi]cit|t[áa]cit|por defecto se (revela|muestra|abre)/i,
    detail: 'El revelado exige autorización explícita: sin automatismo, sin plazos y sin consentimiento implícito.',
  },
  {
    code: 'PROVIDER_OR_DATA_CLAIM',
    pattern: /entren(amiento|ada|ar)|reten(ci[óo]n|emos|ida)|servidores? en|jurisdicci|rgpd|gdpr|encargado del tratamiento/i,
    detail: 'Cualquier afirmación sobre proveedor, región, retención, entrenamiento o jurisdicción está PROHIBITED.',
  },
];

const MINOR_CTA = /crear cuenta|crea tu cuenta|reg[íi]strate|suscr[íi]bete|empieza (ya|hoy)/i;

/** Esencias: sólo el mínimo de G3 (y el D-08 firmado, que no añade definición funcional). */
const ESENCIAS_ALLOWED_ANSWERS: readonly string[] = Object.freeze([
  normalize('Esencias es una sección de Chactivo.'),
  normalize('Esencias es una sección de Chactivo, dentro de la experiencia de la app. Todavía no puedo contarte cómo funciona: eso aún no está definido.'),
]);

/**
 * Valida la KB completa. Cualquier issue ⇒ la KB NO es certificable y el gate
 * del asistente debe seguir cerrado.
 */
export function validateAssistantKb(kb: AssistantKbCandidate = ASSISTANT_KB): AssistantKbValidation {
  const issues: AssistantKbIssue[] = [];
  const add = (code: AssistantKbIssueCode, topic: string | null, detail: string) => { issues.push({ code, topic, detail }); };

  const version = typeof kb.version === 'string' && kb.version.trim() !== '' ? kb.version : null;
  if (!version) add('KB_VERSION_MISSING', null, 'La KB debe declarar versión.');
  else if (version !== ASSISTANT_KB_VERSION) add('KB_VERSION_MISSING', null, `Versión de KB «${version}» distinta de la canónica «${ASSISTANT_KB_VERSION}».`);

  const rulesetVersion = typeof kb.rulesetVersion === 'string' && kb.rulesetVersion.trim() !== '' ? kb.rulesetVersion : null;
  if (rulesetVersion !== ASSISTANT_RULESET_VERSION) {
    add('RULEBOOK_VERSION_MISMATCH', null, `Rulebook «${rulesetVersion ?? '∅'}» distinto del aprobado «${ASSISTANT_RULESET_VERSION}».`);
  }

  const seenTopics = new Set<string>();
  const seenAnswers = new Map<string, string>();
  const validIds = new Set<string>(ASSISTANT_TOPIC_IDS);

  for (const entry of kb.entries) {
    const id = typeof entry.id === 'string' ? entry.id : null;
    const answer = typeof entry.answer === 'string' ? entry.answer : '';

    if (!id || !validIds.has(id)) {
      add('INVALID_TOPIC', id, `Topic «${id ?? '∅'}» no pertenece al espacio de ids canónico.`);
    }

    if (seenTopics.has(id ?? '')) add('DUPLICATE_TOPIC', id, `Topic repetido «${id}».`);
    seenTopics.add(id ?? '');

    if (answer.trim() === '') add('EMPTY_ANSWER', id, 'Respuesta vacía.');

    const normalized = normalize(answer);
    const previous = seenAnswers.get(normalized);
    if (normalized !== '' && previous) add('DUPLICATE_ANSWER', id, `Respuesta idéntica a la del topic «${previous}».`);
    seenAnswers.set(normalized, id ?? '∅');

    for (const rule of ASSISTANT_PROHIBITED_CLAIMS) {
      if (rule.pattern.test(answer)) add(rule.code, id, rule.detail);
    }

    if (id === 'identidad' && answer !== ASSISTANT_IDENTITY_STATEMENT) {
      add('D14_ALTERED', id, 'D-14 debe conservarse literal, carácter a carácter.');
    }
    if (id === 'esencias' && normalized !== '' && !ESENCIAS_ALLOWED_ANSWERS.includes(normalized)) {
      add('ESENCIAS_OVERREACH', id, 'Esencias sólo puede definirse como sección: sin formato, límites, visibilidad ni "próximamente".');
    }
    if (id === 'menor') {
      const hasCta = entry.cta !== null && entry.cta !== undefined;
      if (hasCta || MINOR_CTA.test(answer)) add('MINOR_CTA', id, 'La respuesta de menores no puede incluir CTA ni invitar al registro.');
    }
  }

  for (const required of ASSISTANT_KB_REQUIRED_TOPICS) {
    if (!seenTopics.has(required)) add('MISSING_REQUIRED_TOPIC', required, 'Tema obligatorio sin respuesta en la KB.');
  }

  // Chips: exactamente los 8 aprobados, y cada uno con entrada.
  const chips = kb.chips ?? ASSISTANT_KB_CHIPS;
  const chipIds = chips.map((c) => (typeof c.id === 'string' ? c.id : ''));
  if (chips.length !== ASSISTANT_KB_CHIPS.length || chipIds.some((id, i) => id !== ASSISTANT_KB_CHIPS[i]?.id)) {
    add('CHIP_SET_MISMATCH', null, 'Los chips deben ser exactamente los 8 aprobados, en el mismo orden.');
  }
  for (const id of chipIds) {
    if (!seenTopics.has(id)) add('CHIP_WITHOUT_KB', id, 'Chip sin entrada correspondiente en la KB.');
  }

  return Object.freeze({
    ok: issues.length === 0,
    version,
    rulesetVersion,
    entryCount: kb.entries.length,
    issues: Object.freeze(issues),
  });
}

export const ASSISTANT_KB_VALIDATION: AssistantKbValidation = validateAssistantKb(ASSISTANT_KB);

/** Una KB inválida nunca es certificable. */
export function assistantKbCertifiable(validation: AssistantKbValidation = ASSISTANT_KB_VALIDATION): boolean {
  return validation.ok;
}

// ── Gate: KB + capacidad (fail-closed) ───────────────────────────────────────

/**
 * Compone el gate de KB con el gate de capacidad de G1. Son condiciones
 * ACUMULATIVAS: ni una KB válida activa el asistente sin certificación, ni una
 * capacidad certificada lo activa con una KB que no valida.
 */
export function gateAssistantPortsWithKb(
  inner: AssistantPorts,
  capability: AssistantCapability = ASSISTANT_CAPABILITY,
  kb: AssistantKbCandidate = ASSISTANT_KB,
): AssistantPorts {
  const gated = gateAssistantPorts(inner, capability);
  // La KB es estática: se valida al componer. Cambiarla exige recomponer el gate.
  const kbOk = validateAssistantKb(kb).ok;
  return {
    ask: (input) => (kbOk ? gated.ask(input) : Promise.resolve(failure('BACKEND_NOT_READY'))),
  };
}
