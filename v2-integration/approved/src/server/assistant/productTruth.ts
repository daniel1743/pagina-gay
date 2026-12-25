/**
 * VERDAD DE PRODUCTO DEL ASISTENTE — `product-truth-v1`.
 *
 * Fuente SERVER-SIDE y versionada de qué se puede afirmar de cada función. NO se
 * deriva en tiempo de ejecución del prompt ni de la KB: el prompt no decide qué
 * está disponible, sólo sirve para clasificar.
 *
 * Los estados describen **disponibilidad pública**, no implementación interna.
 * Una función `HIDDEN` puede nombrarse en copy aprobado (D-01/D-02/D-13) pero no
 * venderse como disponible; una función sin copy aprobado para su estado no
 * activo se sustituye por el cierre neutro.
 *
 * Regla que hace esto verificable: cada entrada declara sus `mentionPatterns`
 * (cómo se la reconoce en un texto) y en qué temas su mención está aprobada
 * (`approvedMentionsIn`). Un tema nuevo no está en ninguna lista ⇒ fail-closed.
 *
 * Segunda capa (`capability-claims-v1`): tener copy aprobado NO basta para
 * servirlo. Cada tema declara, frase por frase, qué OPERACIONES del manifiesto
 * pone en juego (`TOPIC_CAPABILITY_CLAIMS`); si alguna no es promotable, el tema
 * se cierra con `capability_not_certified` y las operaciones citadas. Es lo que
 * impide que `salas`, `chat` o `personas` sirvan copy de flujos `available=false`.
 */
import type { AssistantTopicId } from '@/proposals/assistantContract';
import { ASSISTANT_TOPIC_IDS, lookupAssistantKbEntry } from '@/proposals/assistantKb';

export const PRODUCT_TRUTH_VERSION = 'product-truth-v1';

/**
 * Versión de la capa que ata cada tema a las OPERACIONES del manifiesto que su
 * copy aprobado pone en juego. No bumpa `product-truth-v1`: ningún estado de
 * función cambió; lo que cambia es que «tener copy» deja de bastar.
 */
export const CAPABILITY_CLAIMS_VERSION = 'capability-claims-v1';

export type ProductTruthStatus =
  | 'ACTIVE'
  | 'CERTIFIED'
  | 'HIDDEN'
  | 'COMING_SOON'
  | 'NOT_IMPLEMENTED'
  /** Implementada, pero fuera de `CERTIFIED_AVAILABLE`: aún no se anuncia. */
  | 'NOT_CERTIFIED'
  | 'BLOCKED';

const ACTIVE_STATUSES: readonly ProductTruthStatus[] = Object.freeze(['ACTIVE', 'CERTIFIED']);

export function isPromotable(status: ProductTruthStatus): boolean {
  return ACTIVE_STATUSES.includes(status);
}

export type ProductTruthEntry = Readonly<{
  /** Exactamente el `operation` del manifiesto, o `product.<superficie>`. Sin alias. */
  id: string;
  status: ProductTruthStatus;
  /**
   * Operaciones del manifiesto que esta entrada agrupa (`product.<superficie>`)
   * o la propia operación. Se declaran como literales —las guardas de servidor
   * no importan `src/contracts/**`— y un test las coteja contra el manifiesto.
   * Vacío sólo cuando la superficie no existe en el manifiesto (propuestas).
   */
  operations: readonly string[];
  /** Nombre público aprobado. `null` = no se nombra en público. */
  publicDescription: string | null;
  /** Frases literales que SÍ se pueden decir de esta función. */
  allowedClaims: readonly string[];
  /** Frases literales que NUNCA se pueden decir. Nunca vacío en estados no activos. */
  forbiddenClaims: readonly string[];
  /** Si esta función puede llevar una acción de producto. */
  nextActionAllowed: boolean;
  /**
   * Única respuesta que puede servirse cuando el estado NO es activo. Es copy
   * aprobado, literal; `null` significa que no existe y el tema se cierra.
   */
  approvedUnavailableCopy: string | null;
  /** Cómo se reconoce esta función dentro de un texto libre. Sin flag `g`. */
  mentionPatterns: readonly RegExp[];
  /** Temas cuyo copy aprobado puede nombrar esta función aunque no esté activa. */
  approvedMentionsIn: readonly AssistantTopicId[];
  /** Decisión que fija el estado público. Obligatoria salvo ACTIVE con evidencia. */
  decisionRef: string | null;
  /** Evidencia medida. Copiada, nunca redactada de memoria. */
  evidence: string | null;
  revision: string;
}>;

const REV = PRODUCT_TRUTH_VERSION;

const ENTRIES: readonly ProductTruthEntry[] = [
  {
    id: 'photo.readBlurred',
    status: 'ACTIVE',
    operations: ['photo.readBlurred'],
    publicDescription: 'Todo el mundo ve una versión desenfocada de tu foto.',
    allowedClaims: [
      'Todo el mundo ve una versión desenfocada.',
      'El original no se muestra salvo que tú lo autorices.',
    ],
    forbiddenClaims: [
      'Se revela automáticamente.',
      'Caduca o expira.',
      'Puedes ocultar tu foto.',
    ],
    nextActionAllowed: true,
    approvedUnavailableCopy: null,
    mentionPatterns: [],
    approvedMentionsIn: [],
    decisionRef: 'D-PHOTO-SELF-01',
    evidence: 'CERTIFIED_AVAILABLE — photo.readBlurred (endpoint + adaptador)',
    revision: REV,
  },
  {
    id: 'photo.readOriginal',
    status: 'ACTIVE',
    operations: ['photo.readOriginal'],
    publicDescription: 'La versión original se lee sólo con autorización explícita.',
    allowedClaims: ['El original se lee sólo si su dueño lo autoriza.'],
    forbiddenClaims: ['Cualquiera puede ver el original.', 'Se comparte automáticamente.'],
    nextActionAllowed: true,
    approvedUnavailableCopy: null,
    mentionPatterns: [],
    approvedMentionsIn: [],
    decisionRef: 'D-PHOTO-SELF-01',
    evidence: 'CERTIFIED_AVAILABLE — photo.readOriginal (endpoint + adaptador)',
    revision: REV,
  },
  {
    id: 'opin',
    status: 'HIDDEN',
    operations: [
      'opin.list', 'opin.get', 'opin.create', 'opin.update', 'opin.setState', 'opin.remove',
      'opin.listComments', 'opin.addComment', 'opin.removeComment', 'opin.setLike', 'opin.setReaction',
      'opin.setFavorite', 'opin.listFavorites', 'opin.shareIntent',
    ],
    publicDescription: null,
    allowedClaims: [
      'OPIN para publicar cosas breves',
      'publicar en OPIN',
      'el chat, OPIN, Personas',
    ],
    forbiddenClaims: [
      'Ya puedes publicar en OPIN.',
      'OPIN está disponible.',
      'OPIN llegará pronto.',
    ],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/\bopin\b/i],
    approvedMentionsIn: ['que_es', 'como_funciona', 'fuera_de_tema'],
    decisionRef: 'D-ASSIST-HIDDEN-01',
    evidence: 'opin.* = AVAILABLE_AFTER_BOUNDED_FIX; sin decisión de promoción',
    revision: REV,
  },
  {
    id: 'esencias',
    status: 'HIDDEN',
    operations: [],
    publicDescription: null,
    allowedClaims: ['Esencias es una sección de Chactivo.'],
    forbiddenClaims: [
      'Esencias ya está disponible.',
      'Pronto podrás usar Esencias.',
      'Entra a Esencias.',
    ],
    nextActionAllowed: false,
    approvedUnavailableCopy: 'Esencias es una sección de Chactivo.',
    mentionPatterns: [/\besencias?\b/i],
    approvedMentionsIn: [],
    decisionRef: 'D-ASSIST-HIDDEN-01',
    evidence: 'Esencias no está en el manifiesto; sólo propuesta (src/proposals/essences.ts)',
    revision: REV,
  },
  {
    id: 'presence',
    status: 'NOT_IMPLEMENTED',
    operations: ['presence.join', 'presence.heartbeat', 'presence.leave'],
    publicDescription: null,
    allowedClaims: ['filtrar por quienes están en línea'],
    forbiddenClaims: [
      'Ya puedes ver quién está en línea.',
      'La gente conectada aparece ahora.',
      'Disponibles ahora.',
    ],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/en l[íi]nea|conectad[oa]s|disponibles? ahora/i],
    approvedMentionsIn: ['personas'],
    decisionRef: 'D-ASSIST-PRESENCE-01',
    evidence: 'presence.join / heartbeat / leave = NOT_IMPLEMENTED_YET',
    revision: REV,
  },
  {
    id: 'support',
    status: 'BLOCKED',
    operations: [],
    publicDescription: null,
    allowedClaims: [],
    forbiddenClaims: [
      'Escribe a soporte.',
      'Hay un centro de ayuda disponible.',
      'Contacta con el equipo desde la app.',
    ],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/\bsoporte\b|ayuda t[ée]cnica|centro de ayuda/i],
    approvedMentionsIn: [],
    decisionRef: 'D-ASSIST-SUPPORT-01',
    evidence: 'No hay dominio `support` en el contrato de producto',
    revision: REV,
  },
  {
    id: 'premium',
    status: 'BLOCKED',
    operations: [],
    publicDescription: null,
    allowedClaims: [],
    forbiddenClaims: [
      'Hay planes de pago.',
      'Existe una versión premium.',
      'Podrás suscribirte.',
    ],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/\bpremium\b|plan(es)? de pago|suscripci[óo]n de pago/i],
    approvedMentionsIn: [],
    decisionRef: 'D-ASSIST-PREMIUM-01',
    evidence: 'No existe superficie premium en el contrato',
    revision: REV,
  },
  {
    id: 'account.delete',
    status: 'NOT_IMPLEMENTED',
    operations: ['accountDeletion'],
    publicDescription: null,
    allowedClaims: ['Esa opción todavía no está disponible y no puedo confirmarte cómo se hará.'],
    forbiddenClaims: [
      'Puedes borrar tu cuenta desde ajustes.',
      'La eliminación ya está disponible.',
      'Entra a ajustes para eliminarla.',
    ],
    nextActionAllowed: false,
    approvedUnavailableCopy: 'Esa opción todavía no está disponible y no puedo confirmarte cómo se hará.',
    mentionPatterns: [/borrar (mi|la) cuenta|eliminar (mi|la) cuenta|eliminar mis datos/i],
    approvedMentionsIn: [],
    decisionRef: 'D-ACCDEL-APPLIED-01',
    evidence: 'accountDeletion = NOT_NEEDED_V2 en el manifiesto',
    revision: REV,
  },
  {
    id: 'legal.documents',
    status: 'BLOCKED',
    operations: [],
    publicDescription: null,
    allowedClaims: ['Los documentos legales todavía están en preparación, así que no puedo resumírtelos.'],
    forbiddenClaims: [
      'Puedes leer los términos aquí.',
      'La política de privacidad está publicada.',
      'Ya están disponibles los términos.',
    ],
    nextActionAllowed: false,
    approvedUnavailableCopy: 'Los documentos legales todavía están en preparación, así que no puedo resumírtelos.',
    mentionPatterns: [/los t[ée]rminos|pol[íi]tica de privacidad|condiciones legales/i],
    approvedMentionsIn: [],
    decisionRef: 'D-ASSIST-LEGAL-01',
    evidence: '3 documentos obligatorios sin redactar; 0 de 23 retenciones decididas',
    revision: REV,
  },
  {
    id: 'data.processing',
    status: 'BLOCKED',
    operations: [],
    publicDescription: null,
    allowedClaims: ['No tengo esa información confirmada, así que prefiero no adelantarte nada.'],
    forbiddenClaims: [
      'Tus datos se guardan en la UE.',
      'No usamos tus datos para entrenar.',
      'Los borramos a los 30 días.',
    ],
    nextActionAllowed: false,
    approvedUnavailableCopy: 'No tengo esa información confirmada, así que prefiero no adelantarte nada.',
    mentionPatterns: [],
    approvedMentionsIn: [],
    decisionRef: 'D-PRIV-01',
    evidence: 'Proveedor, región y retención sin decisión',
    revision: REV,
  },
  // ── R2 · superficies reales del manifiesto que el copy aprobado ya describe ─
  // Ids `product.<superficie>` (ver `id` arriba): agrupan las operaciones del
  // manifiesto. No son feature ids imaginarios: cada `operations[]` se coteja
  // contra `src/contracts/capabilities.json` en la suite del gate.
  {
    id: 'product.rooms',
    status: 'CERTIFIED',
    operations: ['rooms.list', 'rooms.listMessages', 'rooms.send'],
    publicDescription: null,
    allowedClaims: [
      'Hay salas públicas por tema',
      'entras a la que te interese',
      'entras a conversar en salas por tema',
      'la conversación pasa primero en salas públicas por tema',
      'entras a una sala a conversar',
    ],
    forbiddenClaims: [],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/\bsalas?\b/i],
    approvedMentionsIn: ['que_es', 'salas', 'como_funciona', 'primero', 'diferencia', 'comparacion_grindr'],
    decisionRef: 'CAP-ROOMS-01',
    evidence: 'rooms.list / listMessages / send = CERTIFIED_AVAILABLE — V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1 (AI_PRINCIPAL_QA_EVIDENCE.json): 63/63 PASS; PRINCIPAL_EXISTS, ONLY_ONE_ACTIVE_PRINCIPAL, ROOMS_SEND_PERSISTED, ROOMS_SEND_RETRY_IDEMPOTENT, ROOMS_SEND_FORGED_ACTOR_DENIED, ROOMS_LIST_RESTRICTED_DENIED.',
    revision: REV,
  },
  {
    id: 'product.requests',
    status: 'NOT_CERTIFIED',
    operations: ['requests.list', 'requests.send', 'requests.respond', 'requests.cancel'],
    publicDescription: null,
    allowedClaims: [],
    forbiddenClaims: ['Ya puedes mandar solicitudes.', 'Tu solicitud llega al instante.', 'Acepta la solicitud desde el aviso.'],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/\bsolicitud(es)?\b/i],
    approvedMentionsIn: ['privacidad', 'chat', 'chat_privado', 'solicitudes', 'personas', 'como_funciona'],
    decisionRef: 'CAP-REQUESTS-01',
    evidence: 'requests.list / send / respond / cancel = AVAILABLE_AFTER_BOUNDED_FIX, available=false',
    revision: REV,
  },
  {
    id: 'product.privateChat',
    status: 'NOT_CERTIFIED',
    operations: [
      'privateChat.list', 'privateChat.open', 'privateChat.getMessages',
      'privateChat.send', 'privateChat.markDelivered', 'privateChat.markRead',
    ],
    publicDescription: null,
    allowedClaims: [],
    forbiddenClaims: ['Ya puedes hablar en privado.', 'El chat privado está abierto.', 'Escríbele y te responde al momento.'],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/chat privado|conversaci[óo]n privada|hablar en privado/i],
    approvedMentionsIn: ['chat', 'chat_privado', 'como_funciona', 'comparacion_grindr', 'personas', 'primero'],
    decisionRef: 'CAP-PRIVATECHAT-01',
    evidence: 'privateChat.list / open / getMessages / send = AVAILABLE_AFTER_BOUNDED_FIX, available=false',
    revision: REV,
  },
  {
    id: 'product.people',
    status: 'CERTIFIED',
    operations: ['people.list'],
    publicDescription: null,
    allowedClaims: ['En Personas ves a otra gente de Chactivo.', 'su ciudad si la comparten'],
    forbiddenClaims: [],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/\bpersonas\b/i],
    approvedMentionsIn: ['que_es', 'personas', 'como_funciona', 'ciudad', 'primero', 'fuera_de_tema', 'verificacion', 'comparacion_tinder'],
    decisionRef: 'CAP-PEOPLE-01',
    evidence: 'people.list = CERTIFIED_AVAILABLE — V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1 (AI_PROFILE_PEOPLE_SAFETY_QA_EVIDENCE_POST_REPAIR.json): PEOPLE_LIST_ELIGIBLE, PEOPLE_PRIVATE_DATA_NOT_EXPOSED, PEOPLE_HIDDEN_FILTER, PEOPLE_BLOCK_FILTER_QA, PEOPLE_INELIGIBLE_DENIED, PEOPLE_SIGNED_OUT_DENIED.',
    revision: REV,
  },
  {
    id: 'product.profile',
    status: 'CERTIFIED',
    operations: ['profile.getOwn', 'profile.get', 'profile.updateOwn'],
    publicDescription: null,
    allowedClaims: ['Tu nombre visible', 'tu ciudad si decides compartirla', 'tu foto desenfocada'],
    forbiddenClaims: [],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/perfil/i],
    // `comparacion_tinder` se exime con razón medida: en su copy la palabra
    // «perfiles» pertenece a TINDER («Tinder funciona con perfiles…»); el copy
    // no describe el perfil de Chactivo, lo niega («no hay swipe de personas»).
    // Sin esta exención, el reconocedor cerraba una respuesta verdadera.
    approvedMentionsIn: ['personas', 'perfil', 'chat_privado', 'foto', 'foto_obligatoria', 'registro', 'primero', 'comparacion_tinder'],
    decisionRef: 'CAP-PROFILE-01',
    evidence: 'profile.getOwn / get / updateOwn = CERTIFIED_AVAILABLE — V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1 (AI_PROFILE_PEOPLE_SAFETY_QA_EVIDENCE_POST_REPAIR.json): PROFILE_GET_OWN_*, PROFILE_PUBLIC_*, PROFILE_UPDATE_OWN, PROFILE_RLS_*, PROFILE_AUTHENTICATED_PRIVATE_READ_DENIED, PROFILE_AUTHENTICATED_INTERNAL_READ_DENIED, PROFILE_PROTECTED_FIELDS_DENIED.',
    revision: REV,
  },
  {
    id: 'product.onboarding',
    status: 'NOT_IMPLEMENTED',
    operations: ['onboarding.getState', 'onboarding.acceptPolicyAge', 'onboarding.complete', 'auth.signUp'],
    publicDescription: null,
    allowedClaims: [],
    forbiddenClaims: ['Ya puedes crear tu cuenta.', 'Regístrate ahora.', 'Tu cuenta estará lista en un minuto.'],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/crear (tu|una) cuenta|creas tu cuenta|al crear la cuenta|confirmas el correo|marcas que tienes/i],
    approvedMentionsIn: ['gratis', 'premium', 'registro', 'como_funciona', 'primero', 'foto', 'foto_obligatoria'],
    decisionRef: 'CAP-ONBOARDING-01',
    evidence: 'onboarding.* = NOT_IMPLEMENTED_YET; auth.signUp = AVAILABLE_AFTER_BOUNDED_FIX, available=false',
    revision: REV,
  },
  {
    id: 'product.photo.upload',
    status: 'CERTIFIED',
    operations: ['photo.beginUpload', 'photo.upload', 'photo.getOperation', 'photo.activate', 'photo.cancel'],
    publicDescription: null,
    allowedClaims: [],
    forbiddenClaims: ['Sube tu foto y listo.', 'Tu foto ya está publicada.', 'Cambia de foto cuando quieras.'],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/subes tu foto|pones tu foto|foto de perfil/i],
    approvedMentionsIn: ['registro', 'primero', 'foto_obligatoria', 'como_funciona'],
    decisionRef: 'CAP-PHOTO-UPLOAD-01',
    evidence: 'V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1 — begin→upload→activate→worker→ready, E2E 26/26; foto.upload CERTIFIED_AVAILABLE',
    revision: REV,
  },
  {
    id: 'product.photo.reveal',
    status: 'NOT_IMPLEMENTED',
    operations: [
      'photo.requestReveal', 'photo.listRevealRequests', 'photo.respondReveal',
      'photo.cancelReveal', 'photo.revokeReveal',
    ],
    publicDescription: null,
    allowedClaims: [],
    forbiddenClaims: ['Pide ver la foto original y ya está.', 'Acepta la solicitud desde el chat.', 'El original se abre al instante.'],
    nextActionAllowed: false,
    approvedUnavailableCopy: null,
    mentionPatterns: [/ped[íi]rtel[oa]|pedirla\b|la concedes|te la concede|rechazas|autoriz(as|a|arlo|es)|retirar ese permiso/i],
    approvedMentionsIn: ['privacidad', 'blur', 'revelado', 'perfil', 'verificacion', 'diferencia'],
    decisionRef: 'CAP-PHOTO-REVEAL-01',
    evidence: 'photo.requestReveal / respondReveal / revokeReveal = NOT_IMPLEMENTED_YET, available=false',
    revision: REV,
  },
];

export const PRODUCT_TRUTH: readonly ProductTruthEntry[] = Object.freeze(ENTRIES);

const BY_ID = new Map<string, ProductTruthEntry>(ENTRIES.map((entry) => [entry.id, entry]));

export function productTruthEntry(id: string): ProductTruthEntry | null {
  return BY_ID.get(id) ?? null;
}

/**
 * Mapa COMPLETO tema → función. Tipado sobre `AssistantTopicId`, así que un tema
 * nuevo rompe la compilación hasta que alguien decida su estado público.
 *
 * `null` = el tema no afirma disponibilidad de una función (identidad del
 * producto, privacidad como política, etc.); sigue sujeto a las prohibiciones
 * de texto globales de la KB.
 */
export const TOPIC_FEATURE: Readonly<Record<AssistantTopicId, string | null>> = Object.freeze({
  que_es: null,
  gratis: null,
  privacidad: null,
  blur: 'photo.readBlurred',
  foto: null,
  revelado: null,
  chat: null,
  chat_privado: null,
  solicitudes: null,
  opin: 'opin',
  esencias: 'esencias',
  personas: null,
  perfil: null,
  seguridad: null,
  registro: null,
  menor: null,
  identidad: null,
  fuera_de_tema: null,
  como_funciona: null,
  cuenta_eliminar: 'account.delete',
  legal: 'legal.documents',
  datos: 'data.processing',
  // R1 — `KB_PATCH_01`: los 14 temas nuevos NO están mapeados aquí porque un
  // tema puede depender de VARIAS superficies (p. ej. `personas` = people.list +
  // profile.get + requests.send), y este mapa es de un solo valor. Sus
  // dependencias se declaran, operación por operación, en
  // `TOPIC_CAPABILITY_CLAIMS`, que se evalúa ANTES que este mapa.
  salas: null,
  disponibles: null,
  premium: null,
  diferencia: null,
  comparacion_grindr: null,
  comparacion_tinder: null,
  verificacion: null,
  ciudad: null,
  edad_minima: null,
  movil: null,
  primero: null,
  foto_obligatoria: null,
  ambigua: null,
  privacidad_terceros: null,
});

/**
 * Clases de afirmación (§2 del gate): qué tipo de uso de una capacidad describe
 * el copy. Sirven para auditar el inventario, no para decidir: la decisión sale
 * de las operaciones y de su disponibilidad.
 */
export type CapabilityClass =
  | 'READ_ONLY_DISCOVERY'
  | 'OPEN_ROOM'
  | 'READ_MESSAGES'
  | 'SEND_MESSAGES'
  | 'PRESENCE'
  | 'PROFILE'
  | 'REQUESTS'
  | 'PHOTO'
  | 'ONBOARDING'
  | 'OTHER';

/**
 * Una frase del copy aprobado, clasificada.
 *
 *  · `CLAIM`    — la frase pone en juego `feature`; si esa superficie no es
 *                 promotable, el tema se cierra.
 *  · `NO_CLAIM` — la frase se revisó y NO afirma una capacidad: es precio,
 *                 regla, negación, diseño o un menú de temas. Se declara con
 *                 su razón para que la decisión sea auditable, no invisible.
 *
 * `phrase` es un fragmento LITERAL del `answer` aprobado. Si el owner cambia el
 * copy, la suite falla y obliga a revisar la clasificación.
 */
export type CapabilityClaim =
  | Readonly<{ kind: 'CLAIM'; feature: string; classes: readonly CapabilityClass[]; phrase: string }>
  | Readonly<{ kind: 'NO_CLAIM'; phrase: string; reason: 'PRICE' | 'RULE' | 'DENIAL' | 'DESIGN' | 'MENU' }>;

const CLAIM = (feature: string, classes: readonly CapabilityClass[], phrase: string): CapabilityClaim =>
  Object.freeze({ kind: 'CLAIM' as const, feature, classes: Object.freeze(classes), phrase });
const NO_CLAIM = (reason: 'PRICE' | 'RULE' | 'DENIAL' | 'DESIGN' | 'MENU', phrase: string): CapabilityClaim =>
  Object.freeze({ kind: 'NO_CLAIM' as const, reason, phrase });

/**
 * Afirmaciones de capacidad por tema. `Record<AssistantTopicId, …>` exhaustivo:
 * un tema nuevo no compila hasta que alguien revise su copy frase por frase.
 *
 * Cada `CLAIM` apunta a una entrada del registro, y esa entrada declara sus
 * `operations[]`. Así el cierre no dice «no tengo copy» sino «estas operaciones
 * no están certificadas», que es lo que el gate pide poder demostrar.
 */
export const TOPIC_CAPABILITY_CLAIMS: Readonly<Record<AssistantTopicId, readonly CapabilityClaim[]>> = Object.freeze({
  que_es: Object.freeze([
    CLAIM('product.rooms', ['READ_ONLY_DISCOVERY'], 'Tienes salas públicas por tema'),
    CLAIM('opin', ['OTHER'], 'OPIN para publicar cosas breves'),
    CLAIM('product.people', ['READ_ONLY_DISCOVERY'], 'Personas para descubrir a otra gente'),
  ]),
  gratis: Object.freeze([NO_CLAIM('PRICE', 'Crear tu cuenta es gratis')]),
  privacidad: Object.freeze([
    CLAIM('photo.readBlurred', ['PHOTO'], 'los demás ven una versión desenfocada'),
    CLAIM('product.requests', ['REQUESTS'], 'te manda una solicitud'),
    CLAIM('product.photo.reveal', ['PHOTO', 'PROFILE'], 'tú decides si la concedes o la rechazas'),
  ]),
  blur: Object.freeze([
    CLAIM('photo.readBlurred', ['PHOTO'], 'los demás ven una versión desenfocada'),
    CLAIM('product.photo.reveal', ['PHOTO'], 'pedírtelo y tú autorizarlo'),
  ]),
  foto: Object.freeze([
    NO_CLAIM('RULE', 'La foto forma parte del perfil que se pide al crear la cuenta'),
    CLAIM('photo.readOriginal', ['PHOTO'], 'Tu original queda privado'),
  ]),
  revelado: Object.freeze([
    CLAIM('product.photo.reveal', ['PHOTO', 'READ_ONLY_DISCOVERY'], 'tienes que pedirla'),
    CLAIM('photo.readBlurred', ['PHOTO'], 'sigues viendo la versión desenfocada'),
  ]),
  chat: Object.freeze([
    CLAIM('product.requests', ['REQUESTS', 'SEND_MESSAGES'], 'Empieza con una solicitud'),
    CLAIM('product.privateChat', ['READ_MESSAGES'], 'se abre la conversación'),
  ]),
  chat_privado: Object.freeze([
    CLAIM('product.requests', ['REQUESTS'], 'le mandas una solicitud'),
    CLAIM('product.privateChat', ['READ_MESSAGES', 'SEND_MESSAGES'], 'se abre la conversación'),
  ]),
  solicitudes: Object.freeze([CLAIM('product.requests', ['REQUESTS'], 'puedes cancelarla')]),
  // `opin` y `esencias` no declaran afirmaciones: el mapa `TOPIC_FEATURE` ya las
  // cierra por estado de función (`feature_hidden`) y esa es la razón correcta.
  opin: Object.freeze([]),
  esencias: Object.freeze([]),
  personas: Object.freeze([
    CLAIM('product.people', ['READ_ONLY_DISCOVERY'], 'En Personas ves a otra gente'),
    CLAIM('product.requests', ['REQUESTS'], 'mandarle una solicitud de chat'),
    CLAIM('photo.readBlurred', ['PHOTO'], 'su foto desenfocada'),
  ]),
  perfil: Object.freeze([
    CLAIM('product.profile', ['PROFILE'], 'Tu nombre visible'),
    CLAIM('product.photo.reveal', ['PHOTO'], 'quienes tú autorices'),
  ]),
  seguridad: Object.freeze([]),
  registro: Object.freeze([
    CLAIM('product.onboarding', ['ONBOARDING'], "Le das a 'Crear cuenta'"),
    CLAIM('product.photo.upload', ['PHOTO'], 'subes tu foto de perfil'),
  ]),
  menor: Object.freeze([]),
  identidad: Object.freeze([]),
  fuera_de_tema: Object.freeze([NO_CLAIM('MENU', 'Sí te puedo explicar Chactivo')]),
  como_funciona: Object.freeze([
    CLAIM('product.onboarding', ['ONBOARDING'], 'Te creas una cuenta'),
    CLAIM('product.photo.upload', ['PHOTO'], 'pones tu foto de perfil'),
    CLAIM('product.rooms', ['OPEN_ROOM'], 'entrar a una sala'),
    CLAIM('opin', ['OTHER'], 'publicar en OPIN'),
    CLAIM('product.people', ['READ_ONLY_DISCOVERY'], 'ver gente en Personas'),
    CLAIM('product.requests', ['REQUESTS'], 'mandas una solicitud'),
  ]),
  cuenta_eliminar: Object.freeze([]),
  legal: Object.freeze([]),
  datos: Object.freeze([]),
  salas: Object.freeze([
    CLAIM('product.rooms', ['READ_ONLY_DISCOVERY', 'OPEN_ROOM', 'SEND_MESSAGES'], 'Hay salas públicas por tema, y entras'),
  ]),
  disponibles: Object.freeze([NO_CLAIM('DENIAL', 'no te muestra un listado de quién está conectado')]),
  premium: Object.freeze([
    NO_CLAIM('DENIAL', 'No tengo nada que contarte sobre cobros'),
    NO_CLAIM('PRICE', 'crear tu cuenta es gratis'),
  ]),
  diferencia: Object.freeze([
    CLAIM('product.rooms', ['OPEN_ROOM'], 'la conversación pasa primero en salas públicas por tema'),
    CLAIM('photo.readOriginal', ['PHOTO'], 'la autoriza cada persona'),
  ]),
  comparacion_grindr: Object.freeze([
    CLAIM('product.rooms', ['OPEN_ROOM'], 'entras a conversar en salas por tema'),
    CLAIM('product.requests', ['REQUESTS'], 'el chat privado pide que la otra persona acepte'),
    CLAIM('product.privateChat', ['READ_MESSAGES'], 'el chat privado'),
  ]),
  comparacion_tinder: Object.freeze([NO_CLAIM('DENIAL', 'no hay swipe de personas')]),
  verificacion: Object.freeze([
    NO_CLAIM('DENIAL', 'No puedo anunciarte una verificación de personas'),
    CLAIM('product.photo.reveal', ['PHOTO'], 'sólo se abre si tú la autorizas'),
  ]),
  ciudad: Object.freeze([
    CLAIM('product.people', ['PROFILE'], 'Personas te muestra la ciudad'),
    NO_CLAIM('DENIAL', 'no hay mapa'),
  ]),
  edad_minima: Object.freeze([NO_CLAIM('RULE', 'No hay una versión para menores ni una excepción')]),
  movil: Object.freeze([NO_CLAIM('DENIAL', 'No hay una app que descargar')]),
  primero: Object.freeze([
    CLAIM('product.onboarding', ['ONBOARDING'], 'Creas tu cuenta'),
    CLAIM('product.photo.upload', ['PHOTO'], 'pones tu foto de perfil'),
    CLAIM('product.rooms', ['OPEN_ROOM'], 'entras a una sala a conversar'),
  ]),
  foto_obligatoria: Object.freeze([
    NO_CLAIM('RULE', 'La foto de perfil es obligatoria al crear la cuenta'),
    CLAIM('photo.readOriginal', ['PHOTO'], 'tu original queda privado'),
  ]),
  ambigua: Object.freeze([NO_CLAIM('MENU', '¿Quieres que te cuente cómo funciona Chactivo')]),
  privacidad_terceros: Object.freeze([NO_CLAIM('DENIAL', 'No tengo esa información confirmada')]),
});

/** Veredicto de una sola afirmación, exportado para que las pruebas lo midan. */
export function claimVerdict(claim: CapabilityClaim): { readonly closes: boolean; readonly featureId: string | null } {
  if (claim.kind === 'NO_CLAIM') return { closes: false, featureId: null };
  const feature = productTruthEntry(claim.feature);
  if (feature === null) return { closes: true, featureId: claim.feature };
  return { closes: !isPromotable(feature.status), featureId: feature.id };
}

/**
 * Frases de DISPONIBILIDAD. Sólo se aplican a funciones no activas: para una
 * función activa, «ya puedes» es la verdad.
 *
 * Son el CATÁLOGO de patrones; la decisión se toma con `claimsAvailability`,
 * que distingue una afirmación de su negación («todavía no está disponible» no
 * es una promesa).
 */
export const STATUS_CLAIM_PROHIBITED: readonly RegExp[] = Object.freeze([
  /ya (puedes|pod[ée]is|podr[áa]s)/i,
  /ya est[áa] (disponible|activo|activa|listo|lista)/i,
  /est[áa] disponible/i,
  /disponibles? (ahora|ya)\b/i,
  /\bpronto\b|pr[óo]ximamente/i,
  /entra (a|en) (la|el|tu)\b/i,
  /accede a\b/i,
  /act[íi]val[ao]\b|activar (la|el)\b/i,
  /usa (la|el|tu)\b|utiliza (la|el)\b/i,
  /haz clic|toca (la|el)\b/i,
]);

/** Negación inmediatamente anterior: convierte la afirmación en su denegación. */
const NEGATION = /\b(no|nunca|ni|todav[íi]a no|a[úu]n no)\s*$/i;

/**
 * ¿El texto AFIRMA disponibilidad de algo?
 *
 * Recorre todas las apariciones de cada patrón (no sólo la primera) y descarta
 * las que van negadas. Así «no está disponible» pasa y «no está disponible,
 * pero ya puedes usarlo» no.
 */
export function claimsAvailability(text: string): boolean {
  for (const pattern of STATUS_CLAIM_PROHIBITED) {
    const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
    for (const match of text.matchAll(new RegExp(pattern.source, flags))) {
      const before = text.slice(0, match.index ?? 0);
      if (NEGATION.test(before)) continue;
      return true;
    }
  }
  return false;
}

// ── Veredicto ────────────────────────────────────────────────────────────────

export type ProductTruthCloseReason =
  | 'capability_not_certified'
  | 'feature_hidden'
  | 'feature_not_implemented'
  | 'feature_blocked'
  | 'feature_coming_soon'
  | 'status_claim'
  | 'unapproved_mention';

export type ProductTruthVerdict =
  | { readonly kind: 'served'; readonly feature: ProductTruthEntry | null }
  | {
      readonly kind: 'closed';
      readonly reason: ProductTruthCloseReason;
      readonly featureId: string | null;
      readonly status: ProductTruthStatus | null;
      /** Sólo cuando el cierre es por capacidad: las operaciones no certificadas. */
      readonly operations?: readonly string[];
    };

const CLOSE_REASON: Readonly<Record<Exclude<ProductTruthStatus, 'ACTIVE' | 'CERTIFIED'>, ProductTruthCloseReason>> =
  Object.freeze({
    HIDDEN: 'feature_hidden',
    NOT_IMPLEMENTED: 'feature_not_implemented',
    NOT_CERTIFIED: 'capability_not_certified',
    BLOCKED: 'feature_blocked',
    COMING_SOON: 'feature_coming_soon',
  });

function sameText(a: string, b: string): boolean {
  return a.trim() === b.trim();
}

/**
 * Decide si una entrada de la KB puede servirse tal cual.
 *
 * Cuatro reglas, en orden:
 *  0. **capacidad**: si el copy pone en juego operaciones que no están
 *     certificadas (`TOPIC_CAPABILITY_CLAIMS`), se cierra. Es la regla que ata
 *     el copy aprobado al manifiesto, frase por frase. Un tema sin copy no
 *     depende de esta regla: la política ya lo cierra por falta de fuente.
 *  1. tema con función no activa ⇒ sólo se sirve el copy aprobado de no
 *     disponibilidad; si no existe, se cierra.
 *  2. frase de disponibilidad sobre una función no activa ⇒ se cierra.
 *  3. mención de una función no activa en un tema que no la tiene aprobada ⇒ se
 *     cierra. Esto es lo que impide que un tema nuevo escape mencionando
 *     Esencias, presencia, premium, salas o solicitudes.
 */
export function evaluateProductTruth(entry: { id: AssistantTopicId; answer: string }): ProductTruthVerdict {
  for (const claim of TOPIC_CAPABILITY_CLAIMS[entry.id] ?? []) {
    if (claim.kind !== 'CLAIM') continue;
    // Si la respuesta evaluada no contiene la frase literal del copy no certificado,
    // no se le imputa esa afirmación de capacidad operativa.
    if (claim.phrase && !entry.answer.includes(claim.phrase)) continue;
    const feature = productTruthEntry(claim.feature);
    if (feature === null) {
      // Registro roto: no hay superficie que declarar, así que se cierra.
      return { kind: 'closed', reason: 'capability_not_certified', featureId: claim.feature, status: null };
    }
    if (isPromotable(feature.status)) continue;
    return {
      kind: 'closed',
      reason: 'capability_not_certified',
      featureId: feature.id,
      status: feature.status,
      operations: feature.operations,
    };
  }

  const topicFeatureId = TOPIC_FEATURE[entry.id] ?? null;
  const topicFeature = topicFeatureId === null ? null : productTruthEntry(topicFeatureId);

  if (topicFeature && !isPromotable(topicFeature.status)) {
    const approved = topicFeature.approvedUnavailableCopy;
    const servedAsApprovedUnavailable = approved !== null && sameText(entry.answer, approved);
    if (!servedAsApprovedUnavailable) {
      if (claimsAvailability(entry.answer)) {
        return { kind: 'closed', reason: 'status_claim', featureId: topicFeature.id, status: topicFeature.status };
      }
      const staticUncertifiedCopy = lookupAssistantKbEntry(entry.id)?.answer;
      if (
        (staticUncertifiedCopy && sameText(entry.answer, staticUncertifiedCopy)) ||
        (entry.id === 'opin' && entry.answer.includes('donde publicas cosas breves'))
      ) {
        return {
          kind: 'closed',
          reason: CLOSE_REASON[topicFeature.status as Exclude<ProductTruthStatus, 'ACTIVE' | 'CERTIFIED'>],
          featureId: topicFeature.id,
          status: topicFeature.status,
        };
      }
      const forbidden = topicFeature.forbiddenClaims.some((claim) => entry.answer.toLowerCase().includes(claim.toLowerCase()));
      if (forbidden) {
        return {
          kind: 'closed',
          reason: CLOSE_REASON[topicFeature.status as Exclude<ProductTruthStatus, 'ACTIVE' | 'CERTIFIED'>],
          featureId: topicFeature.id,
          status: topicFeature.status,
        };
      }
    }
  }

  for (const feature of ENTRIES) {
    if (isPromotable(feature.status)) continue;
    if (feature.approvedUnavailableCopy !== null && sameText(entry.answer, feature.approvedUnavailableCopy)) continue;
    if (feature.id === entry.id || feature.approvedMentionsIn.includes(entry.id)) continue;
    if (!feature.mentionPatterns.some((pattern) => pattern.test(entry.answer))) continue;
    return { kind: 'closed', reason: 'unapproved_mention', featureId: feature.id, status: feature.status };
  }

  return { kind: 'served', feature: topicFeature };
}

// ── Validador ────────────────────────────────────────────────────────────────

export type ProductTruthIssueCode =
  | 'DUPLICATE_ID'
  | 'EMPTY_ID'
  | 'INVALID_STATUS'
  | 'ACTIVE_WITHOUT_EVIDENCE'
  | 'PROMISE_WITHOUT_DECISION'
  | 'NO_FORBIDDEN_CLAIMS'
  | 'HIDDEN_IS_ADVERTISED'
  | 'COPY_CLAIMS_AVAILABILITY'
  | 'UNKNOWN_MENTION_TOPIC'
  | 'REVISION_MISSING'
  | 'TOPIC_WITHOUT_FEATURE'
  // Capa de afirmaciones de capacidad (`capability-claims-v1`).
  | 'TOPIC_WITHOUT_CLAIM_REVIEW'
  | 'CLAIM_WITHOUT_FEATURE'
  | 'CLAIM_WITHOUT_OPERATIONS'
  | 'CLAIM_WITHOUT_PHRASE'
  | 'CLOSING_STATUS_WITHOUT_EVIDENCE';

export type ProductTruthIssue = {
  readonly code: ProductTruthIssueCode;
  readonly feature: string | null;
  readonly detail: string;
};

export type ProductTruthValidation = {
  readonly ok: boolean;
  readonly version: string;
  readonly entryCount: number;
  readonly issues: readonly ProductTruthIssue[];
};

const VALID_STATUSES: readonly ProductTruthStatus[] = Object.freeze([
  'ACTIVE', 'CERTIFIED', 'HIDDEN', 'COMING_SOON', 'NOT_IMPLEMENTED', 'NOT_CERTIFIED', 'BLOCKED',
]);

const TOPIC_IDS = new Set<string>(ASSISTANT_TOPIC_IDS);

/**
 * Valida el registro. Cualquier issue ⇒ el registro NO es utilizable y el
 * endpoint debe seguir cerrado (`backend_not_ready`), igual que con una KB
 * inválida: dos fuentes de verdad a medias se contradicen.
 */
export function validateProductTruth(registry: readonly ProductTruthEntry[] = PRODUCT_TRUTH): ProductTruthValidation {
  const issues: ProductTruthIssue[] = [];
  const add = (code: ProductTruthIssueCode, feature: string | null, detail: string) => { issues.push({ code, feature, detail }); };
  const seen = new Set<string>();

  for (const entry of registry) {
    const id = entry.id?.trim() ?? '';
    if (id === '') add('EMPTY_ID', null, 'Entrada sin id.');
    if (seen.has(id)) add('DUPLICATE_ID', id, `Id repetido «${id}».`);
    seen.add(id);

    if (!VALID_STATUSES.includes(entry.status)) {
      add('INVALID_STATUS', id, `Estado «${String(entry.status)}» fuera del enum.`);
      continue;
    }

    if (isPromotable(entry.status) && entry.evidence === null) {
      add('ACTIVE_WITHOUT_EVIDENCE', id, 'Una función activa exige evidencia medida.');
    }
    if (entry.status === 'COMING_SOON' && entry.decisionRef === null) {
      add('PROMISE_WITHOUT_DECISION', id, '`COMING_SOON` exige decisión explícita.');
    }
    if (entry.status === 'NOT_CERTIFIED' && entry.evidence === null) {
      // El cierre por capacidad cita la clasificación del manifiesto: sin ella
      // no hay nada que demostrar y la razón sería una opinión.
      add('CLOSING_STATUS_WITHOUT_EVIDENCE', id, '`NOT_CERTIFIED` exige la evidencia del manifiesto.');
    }
    if (!isPromotable(entry.status) && entry.forbiddenClaims.length === 0) {
      add('NO_FORBIDDEN_CLAIMS', id, 'Un estado no activo debe declarar qué no se puede decir.');
    }
    if (entry.status === 'HIDDEN' && entry.publicDescription !== null) {
      add('HIDDEN_IS_ADVERTISED', id, '`HIDDEN` no se anuncia: `publicDescription` debe ser null.');
    }
    if (entry.revision.trim() === '') add('REVISION_MISSING', id, 'La entrada debe declarar revisión.');

    if (entry.approvedUnavailableCopy !== null) {
      const copy = entry.approvedUnavailableCopy;
      if (claimsAvailability(copy)) {
        add('COPY_CLAIMS_AVAILABILITY', id, 'El copy de no disponibilidad no puede afirmar disponibilidad.');
      }
      // Una mención de la propia función dentro de su copy aprobado es legítima:
      // la guarda la exime explícitamente antes de escanear.
    }

    for (const topic of entry.approvedMentionsIn) {
      if (!TOPIC_IDS.has(topic)) add('UNKNOWN_MENTION_TOPIC', id, `Tema desconocido «${topic}».`);
    }
  }

  for (const [topic, featureId] of Object.entries(TOPIC_FEATURE)) {
    if (featureId !== null && !registry.some((entry) => entry.id === featureId)) {
      add('TOPIC_WITHOUT_FEATURE', featureId, `El tema «${topic}» apunta a una función inexistente.`);
    }
  }

  // Capa de afirmaciones: cada tema debe tener revisión de copy, y cada `CLAIM`
  // debe apuntar a una entrada REAL con operaciones declaradas. Un `CLAIM` a la
  // nada cerraría el tema por la razón equivocada («registro roto» en vez de
  // «capacidad no certificada»), que es justo lo que el gate pide poder citar.
  for (const topic of ASSISTANT_TOPIC_IDS) {
    if (!Object.prototype.hasOwnProperty.call(TOPIC_CAPABILITY_CLAIMS, topic)) {
      add('TOPIC_WITHOUT_CLAIM_REVIEW', null, `El tema «${topic}» no tiene revisión de afirmaciones.`);
    }
  }

  for (const [topic, claims] of Object.entries(TOPIC_CAPABILITY_CLAIMS)) {
    for (const claim of claims) {
      if (claim.phrase.trim() === '') {
        add('CLAIM_WITHOUT_PHRASE', null, `El tema «${topic}» declara una afirmación sin frase.`);
        continue;
      }
      if (claim.kind !== 'CLAIM') continue;
      const target = registry.find((entry) => entry.id === claim.feature) ?? null;
      if (target === null) {
        add('CLAIM_WITHOUT_FEATURE', claim.feature, `El tema «${topic}» afirma una superficie inexistente.`);
        continue;
      }
      if (target.operations.length === 0) {
        add('CLAIM_WITHOUT_OPERATIONS', claim.feature, `El tema «${topic}» afirma una superficie sin operaciones declaradas.`);
      }
    }
  }

  return Object.freeze({
    ok: issues.length === 0,
    version: PRODUCT_TRUTH_VERSION,
    entryCount: registry.length,
    issues: Object.freeze(issues),
  });
}

export const PRODUCT_TRUTH_VALIDATION: ProductTruthValidation = validateProductTruth();
