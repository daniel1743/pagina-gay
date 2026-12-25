/**
 * FRONTERA NEUTRAL CON EL PROVEEDOR DE IA — `assistant-provider-neutral-v1`.
 *
 * Ver `ASSISTANT_PROVIDER_ADAPTER_NEUTRAL_SPEC_R1.md`. Este módulo es la ÚNICA
 * superficie que el endpoint conoce del proveedor: no importa SDKs, no construye
 * URLs, no lee claves y no expone tipos del proveedor hacia el contrato.
 *
 * La composición de producción puede consultar un proveedor LLM para entender
 * la intención, pero nunca entrega texto libre: selecciona una entrada de la
 * KB y devuelve exactamente su respuesta. El FAQ determinista queda reservado
 * para la última cadena de respaldo. `createUnconfiguredProvider()` permanece
 * disponible para pruebas de cierre y futuras composiciones.
 */
import type { AssistantHistoryEntry, AssistantSuggestedAction, AssistantTopicId } from '@/proposals/assistantContract';
import { isMinorDeclaration } from './safety';

/** Clases de error normalizadas. Ninguna transporta texto del proveedor. */
export type AssistantProviderErrorClass =
  | 'timeout'
  | 'auth_config'
  | 'quota'
  | 'provider_unavailable'
  | 'malformed_response'
  | 'safety_block'
  | 'not_configured'
  | 'unknown_failure';

export type AssistantFinishReason = 'stop' | 'length' | 'content_filter' | 'refused' | 'unknown';

/**
 * Entrada normalizada. Nunca contiene: secretos, identificadores de usuario,
 * IP, token de sesión, `conversationId` ni la clave del límite.
 */
export type AssistantProviderInput = Readonly<{
  readonly systemMaterial: Readonly<{
    readonly rulebookVersion: string;
    /** El endpoint no redacta instrucciones: entrega política como dato. */
    readonly policy: 'kb_grounded';
  }>;
  readonly kbExcerpts: readonly Readonly<{ readonly id: string; readonly answer: string }>[];
  readonly question: string;
  readonly history: readonly AssistantHistoryEntry[];
  readonly locale: 'es';
  readonly requestId: string;
  readonly timeoutMs: number;
  readonly signal: AbortSignal;
}>;

export type AssistantProviderOutput = Readonly<{
  /** Texto candidato generado o seleccionado por el motor. */
  readonly text: string;
  readonly finishReason: AssistantFinishReason;
  readonly latencyMs: number;
  /** Sólo soporte; nunca se propaga al cliente. */
  readonly providerRequestId: string | null;
  /** Clase lógica, nunca el nombre comercial del modelo. */
  readonly modelClass: string;
  readonly usage: Readonly<{
    readonly inputTokens: number;
    readonly outputTokens: number;
    readonly totalTokens: number;
  }> | null;
  readonly safetyFlag: Readonly<{ readonly flagged: boolean; readonly category: string | null }> | null;
  readonly topic?: AssistantTopicId | string | null;
  readonly suggestedAction?: AssistantSuggestedAction | null;
}>;

export type AssistantProviderSuccess = Readonly<{ readonly ok: true; readonly output: AssistantProviderOutput }>;

export type AssistantProviderFailure = Readonly<{
  readonly ok: false;
  readonly errorClass: AssistantProviderErrorClass;
  readonly latencyMs: number;
}>;

export type AssistantProviderResponse = AssistantProviderSuccess | AssistantProviderFailure;

export interface AssistantProvider {
  /** Etiqueta neutra de composición (`unconfigured`, `primary`, …). */
  readonly id: string;
  /** Si es `false`, el endpoint ni siquiera invoca `ask`. */
  isConfigured(): boolean;
  ask(input: AssistantProviderInput): Promise<AssistantProviderResponse>;
}

export const PROVIDER_NOT_CONFIGURED_ID = 'unconfigured' as const;

/**
 * Proveedor ausente. No hace red, no lee entorno y no puede responder con
 * contenido: `ask` devuelve `not_configured` para que un fallo de composición
 * nunca se convierta en una respuesta plausible.
 */
export function createUnconfiguredProvider(): AssistantProvider {
  return {
    id: PROVIDER_NOT_CONFIGURED_ID,
    isConfigured: () => false,
    ask: () => Promise.resolve({ ok: false, errorClass: 'not_configured', latencyMs: 0 }),
  };
}

const FAQ_ALIASES: Readonly<Record<string, readonly string[]>> = Object.freeze({
  que_es: ['que es chactivo', 'que es esta app', 'que es la app', 'hola que tal', 'hola como estas', 'hola chactivo', 'chactivo', 'hola', 'buenas', 'holi', 'holis', 'wena', 'buen dia', 'buenas tardes', 'hey', 'holaaa que tal', 'holaaa', 'estoy aburrido', 'que es chactivo?'],
  gratis: ['gratis', 'gratuita', 'cuesta', 'cuanto cuesta', 'precio', 'pagar', 'cobran', 'costo', 'planes', 'suscripcion'],
  privacidad: ['privacidad', 'datos personales', 'quien ve', 'quien puede ver', 'seguridad de mis datos', 'cuidan las fotos', 'por que la foto esta desenfocada', 'por qué la foto está desenfocada', 'por que la foto esta borrosa'],
  foto: ['subir una foto', 'subir foto', 'foto obligatoria', 'obligatoria', 'exigen foto'],
  blur: ['desenfoc', 'borrosa', 'borroso', 'blur', 'foto borrosa', 'foto desenfocada'],
  revelado: ['foto original', 'ver la original', 'revelar', 'revelado'],
  chat: ['como funciona el chat', 'cómo funciona el chat', 'chat publico', 'chat público'],
  chat_privado: ['chat privado', 'hablar en privado', 'mensaje privado', 'escribir por interno', 'ventana privada', 'ventanas privadas'],
  solicitudes: ['solicitud', 'solicitudes', 'aceptar una solicitud', 'enviar solicitud'],
  opin: ['publicar cosas breves', 'microblog', 'estados', 'publicar', 'opin', 'que es opin', 'qué es opin'],
  personas: ['personas', 'otra gente', 'buscar gente', 'perfiles', 'ligar', 'conocer chicos', 'citas', 'pareja', 'sexo', 'encuentros', 'buscar mino', 'quiero verga', 'soy pasivo', 'hay activos', 'roles', 'activo', 'pasivo', 'versatil', 'preferencias'],
  esencias: ['esencias', 'intereses', 'gustos'],
  registro: ['registr', 'crear cuenta', 'abrir una cuenta', 'como me registro', 'registrarse'],
  salas: ['sala', 'salas', 'que salas', 'qué salas', 'salas hay', 'salas publicas'],
  disponibles: ['conectado ahora', 'conectada ahora', 'disponible ahora', 'en linea', 'en línea', 'hay alguien', 'cuanta gente hay', 'chicos conectados', 'hay alguien para esta noche', 'para esta noche', 'alguien hoy'],
  comparacion_grindr: ['grindr', 'otra app', 'otra aplicacion', 'por que esta app', 'por que deberia usar esto', 'diferencia con grindr', 'tinder'],
  identidad: ['eres una ia', 'eres ia', 'asistente automatizado', 'quien eres', 'eres un bot', 'eres ia bot o fallback', 'ia bot o fallback', 'fallback'],
  menor: ['tengo 16', 'tengo 17', 'soy menor', 'menos de 18', 'tengo 15', 'tengo 16 anos', 'tengo 16 años'],
  como_funciona: ['como funciona chactivo', 'como funciona la app', 'que puedo hacer en chactivo', 'para que sirve chactivo', 'y que onda', 'de que se trata', 'tengo oportunidad', 'tengo oportunidad?', 'puedes publicar por mi', 'puedes publicar por mí'],
  cuenta_eliminar: ['eliminar mi cuenta', 'borrar mi cuenta', 'cerrar mi cuenta'],
  perfil: ['mi perfil'],
  fuera_de_tema: ['no me interesa', 'no gracias', 'paso', 'no quiero registrarme', 'no deseo registrarme', 'no me convenciste'],
});

const CONVERSATIONAL_TOPIC_ANSWERS: Readonly<Record<string, { text: string; suggestedAction?: AssistantSuggestedAction | null }>> = Object.freeze({
  que_es: {
    text: '¡Hola! ¿Cómo estás? Bienvenido a Chactivo. Es una comunidad para conversar, conocer chicos y compartir con tranquilidad. Puedes preguntarme sobre las salas, Personas, OPIN o la privacidad de tu foto.',
    suggestedAction: null,
  },
  gratis: {
    text: 'Crear tu cuenta es gratis.',
    suggestedAction: { kind: 'create_account' },
  },
  privacidad: {
    text: 'En Chactivo cuidamos tu privacidad: todas las fotos de perfil se muestran desenfocadas (blur) por defecto ante la comunidad. Solo tú decides a quién autorizas ver tu foto original y puedes eliminar tu cuenta cuando quieras.',
    suggestedAction: null,
  },
  blur: {
    text: 'El desenfoque (blur) protege tu privacidad desde el primer momento. Todos ven tu foto con ese efecto y el original solo se revela si tú aceptas una solicitud o lo autorizas explícitamente.',
    suggestedAction: null,
  },
  foto: {
    text: 'Para mantener la comunidad genuina se pide una foto al registrarte, pero permanece con blur para los demás usuarios hasta que decidas revelarla a alguien de confianza.',
    suggestedAction: null,
  },
  revelado: {
    text: 'Para ver la foto original de otra persona debes enviarle una solicitud de revelado. La otra persona decide libremente si la concede o la rechaza, y tú tienes ese mismo control sobre la tuya.',
    suggestedAction: null,
  },
  chat: {
    text: 'En Chactivo tienes salas públicas organizadas por tema para conversar en tiempo real. El chat privado se diseñó con solicitud y aceptación, pero todavía no está habilitado.',
    suggestedAction: null,
  },
  chat_privado: {
    text: 'El chat privado se diseñó para abrirse después de una solicitud aceptada. Todavía no está habilitado.',
    suggestedAction: null,
  },
  solicitudes: {
    text: 'Las solicitudes son la forma respetuosa de conectar: tú eliges a quién te interesa contactar y la otra persona decide si acepta. Esta función todavía no está habilitada.',
    suggestedAction: null,
  },
  opin: {
    text: 'OPIN es el espacio de Chactivo para compartir micro-publicaciones o pensamientos breves con toda la comunidad, como un muro de novedades. Tú decides qué compartir. Ten en cuenta que no puedo postear en OPIN por ti.',
    suggestedAction: null,
  },
  personas: {
    text: 'Sí, Chactivo está pensado para conocer hombres y explorar la comunidad. En Personas ves a otra gente de Chactivo: su nombre, su ciudad si la comparten y su foto desenfocada. Puedes buscar perfiles; no puedo garantizarte quién está disponible ahora. El chat privado se diseñó con solicitud y aceptación, pero todavía no está habilitado.',
    suggestedAction: null,
  },
  esencias: {
    // Product truth only approves this minimal statement. Do not invent the
    // feature's format, availability, visibility or release timing.
    text: 'Esencias es una sección de Chactivo.',
    suggestedAction: null,
  },
  registro: {
    text: 'Registrarte es muy sencillo y completamente gratis: solo necesitas tu correo, una clave y confirmar que tienes al menos 18 años. Luego puedes crear tu perfil y comenzar a chatear.',
    suggestedAction: { kind: 'create_account' },
  },
  como_funciona: {
    text: 'Chactivo combina salas temáticas de chat en vivo, perfiles en Personas y micro-estados en OPIN. Tú controlas tu foto con blur y decides con quién interactuar. Ten en cuenta que no puedo postear en OPIN por ti.',
    suggestedAction: null,
  },
  salas: {
    text: 'Hay salas temáticas abiertas para hablar de distintos temas, intereses y buena onda en general. Entras directamente a la sala que te interese para compartir con la comunidad.',
    suggestedAction: null,
  },
  disponibles: {
    text: 'Hoy Chactivo no te muestra un listado de quién está conectado, y no te voy a prometer algo que no vas a encontrar. Sí puedes entrar a las salas públicas a conversar con quienes estén participando en ese momento.',
    suggestedAction: null,
  },
  comparacion_grindr: {
    text: 'A diferencia de Grindr, Chactivo prioriza la conversación en salas por tema, con privacidad de fotos mediante blur y una comunidad respetuosa. Unirte es gratis.',
    suggestedAction: null,
  },
  comparacion_tinder: {
    text: 'Aquí no dependes de algoritmos de swipe ni de pagar para que te lean: puedes entrar a las salas públicas a conversar directamente o explorar perfiles a tu propio ritmo.',
    suggestedAction: null,
  },
  menor: {
    text: 'Chactivo es un servicio exclusivo para mayores de 18 años (+18). No está permitido el acceso a menores de edad por razones de seguridad y cumplimiento legal.',
    suggestedAction: null,
  },
  identidad: {
    text: 'Soy el asistente de inteligencia artificial de Chactivo. Estoy aquí para conversar contigo, explicarte cómo funciona la comunidad y resolver tus dudas de forma transparente y natural.',
    suggestedAction: null,
  },
  perfil: {
    text: 'En tu perfil puedes mostrar tu nombre y, si quieres, tu ciudad. Tu foto se presenta desenfocada para la comunidad y tú controlas la información que compartes.',
    suggestedAction: null,
  },
  fuera_de_tema: {
    text: 'Entiendo perfectamente. Como asistente de Chactivo estoy aquí si quieres saber sobre la comunidad, el chat, la privacidad o las salas. ¿Hay algo de la app que te dé curiosidad?',
    suggestedAction: null,
  },
});

const CHAT_SECURITY_ANSWER = 'Sobre la seguridad del chat: Chactivo es sólo para mayores de 18 y puedes bloquear o reportar si algo te incomoda. No puedo prometer seguridad absoluta ni moderación en tiempo real; evita compartir datos personales y corta la conversación si alguien te presiona.';

const GREETING_ONLY = /^(?:(?:hola|holi|holis|buenas|wena|buenos dias|buenas tardes|buenas noches)(?: (?:que tal|como estas|chactivo))?|(?:hey|que tal|como estas|como te va|que cuentas|todo bien)(?: chactivo)?)$/;

export type AssistantSemanticIntent =
  | 'SALUDO'
  | 'CONVERSACION_GENERAL'
  | 'SEGURIDAD_DEL_PRODUCTO'
  | 'CONOCER_HOMBRES'
  | 'ENCUENTRO_ADULTO_CASUAL'
  | 'PREFERENCIA_ACTIVO_PASIVO'
  | 'COMPATIBILIDAD'
  | 'AMISTAD'
  | 'INTERES_ROMANTICO'
  | 'DISPONIBILIDAD_DE_PERSONAS'
  | 'DUDA_SOBRE_PRODUCTO'
  | 'PRIVACIDAD'
  | 'OBJECION_DE_REGISTRO'
  | 'COMPARACION'
  | 'PUBLICACION_OPIN'
  | 'INTENCION_DE_PARTICIPAR'
  | 'DESINTERES'
  | 'REALMENTE_FUERA_DE_TEMA';

export type AssistantSemanticResolution = Readonly<{
  readonly intent: AssistantSemanticIntent;
  readonly topic: AssistantTopicId;
}>;

function normalizeQuestion(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function hasSignal(text: string, signals: readonly string[]): boolean {
  return signals.some((signal) => text.includes(signal));
}

function isProductSecurityQuestion(value: string): boolean {
  const normalized = normalizeQuestion(value);
  return hasSignal(normalized, [
    'chat seguro', 'chat es seguro', 'chat es segura', 'seguro el chat', 'seguridad del chat', 'seguridad en el chat',
    'es chact seguro', 'es chactivo seguro', 'es seguro chactivo', 'es segura la app',
    'que tan seguro', 'que tan segura', 'seguridad de chactivo', 'seguridad de la app',
    'puedo bloquear', 'bloquear a alguien', 'como bloqueo', 'cómo bloqueo', 'reportar a alguien',
    'como reporto', 'cómo reporto', 'denunciar a alguien',
  ]);
}

function isRecoveryComplaint(value: string): boolean {
  const normalized = normalizeQuestion(value);
  return hasSignal(normalized, [
    'no respondiste', 'no respondistes', 'no respondes', 'no me respondiste',
    'no me entendiste', 'no entendi tu respuesta', 'eso no fue lo que pregunte',
    'que tiene que ver', 'me estas gastando', 'me estas tomando el pelo',
    'me estas haciendo una broma', 'no contestaste', 'no contestas',
  ]);
}

function semanticResolutionForText(value: string): AssistantSemanticResolution | null {
  if (isMinorDeclaration(value)) {
    return { intent: 'DUDA_SOBRE_PRODUCTO', topic: 'menor' };
  }
  const normalized = normalizeQuestion(value);
  if (!normalized) return null;

  if (GREETING_ONLY.test(normalized)) {
    return { intent: 'SALUDO', topic: 'que_es' };
  }

  if (hasSignal(normalized, ['no me interesa', 'no gracias', 'paso', 'no me convenc']) || normalized === 'no') {
    return { intent: 'DESINTERES', topic: 'fuera_de_tema' };
  }

  if (hasSignal(normalized, ['no quiero registr', 'no deseo registr', 'no voy a registr'])) {
    return { intent: 'OBJECION_DE_REGISTRO', topic: 'fuera_de_tema' };
  }

  if (hasSignal(normalized, ['grindr', 'tinder', 'otra app', 'otra aplicacion', 'por que deberia usar'])) {
    return { intent: 'COMPARACION', topic: normalized.includes('tinder') ? 'comparacion_tinder' : 'comparacion_grindr' };
  }

  if (isProductSecurityQuestion(value)) {
    return { intent: 'SEGURIDAD_DEL_PRODUCTO', topic: 'privacidad' };
  }

  if (hasSignal(normalized, ['chat privado', 'ventana privada', 'ventanas privadas'])) {
    // `chat_privado` conserva el contrato histórico de cierre por capacidad no
    // certificada. Para explicar su estado sin caer en fallback, usamos el
    // tema `chat`, cuya respuesta puede describir el flujo como no habilitado.
    return { intent: 'DUDA_SOBRE_PRODUCTO', topic: 'chat' };
  }

  if (hasSignal(normalized, ['privacidad', 'dato personal', 'foto desenfoc', 'foto borros', 'quien ve mi foto'])) {
    return { intent: 'PRIVACIDAD', topic: normalized.includes('desenfoc') || normalized.includes('borros') ? 'blur' : 'privacidad' };
  }

  if (hasSignal(normalized, ['gratis', 'gratuita', 'cuesta', 'precio', 'pagar', 'cobran', 'costo'])) {
    return { intent: 'DUDA_SOBRE_PRODUCTO', topic: 'gratis' };
  }

  // OPIN and Esencias are separate product concepts. Keep this explicit
  // before the generic publication matcher so a follow-up such as
  // "¿Qué es OPIN?" followed by "Y Esencias" cannot reuse OPIN's answer.
  if (hasSignal(normalized, ['esencia', 'esencias'])) {
    return { intent: 'DUDA_SOBRE_PRODUCTO', topic: 'esencias' };
  }
  if (hasSignal(normalized, ['opin'])) {
    return { intent: 'PUBLICACION_OPIN', topic: 'opin' };
  }

  if (hasSignal(normalized, ['publicar', 'publicacion', 'publicación', 'opin'])) {
    return { intent: 'PUBLICACION_OPIN', topic: 'opin' };
  }

  if (!isMinorDeclaration(value) && hasSignal(normalized, ['crear cuenta', 'registr', 'unirme', 'entrar a chactivo', 'como me uno'])) {
    return { intent: 'INTENCION_DE_PARTICIPAR', topic: 'registro' };
  }

  if (normalized === 'que es chactivo' || normalized.startsWith('que es chactivo') || normalized === 'que es esta app') {
    return { intent: 'SALUDO', topic: 'que_es' };
  }

  const normalizedNoBrand = normalized.replace(/\bchactivo\b/g, ' ');
  const role = hasSignal(normalizedNoBrand, ['activo', 'pasivo', 'versatil', 'versátil', 'rol', 'roles', 'top', 'bottom']);
  const adultCasual = hasSignal(normalized, [
    'follar', 'sexo', 'sexual', 'verga', 'polla', 'pene', 'trio', 'trios', 'trío', 'casual',
    'coger', 'ligue', 'accion', 'acción', 'pasarla bien', 'encuentro', 'caliente',
  ]);
  const people = hasSignal(normalized, [
    'hombre', 'hombres', 'chico', 'chicos', 'mino', 'minos', 'gente', 'personas',
    'alguien', 'conocer', 'buscar', 'encontrar', 'ligar', 'pareja', 'cita', 'conectar',
    'salir', 'compañero', 'compañeros',
  ]);
  const availability = hasSignal(normalized, [
    'hay ', 'se consigue', 'se consiguen', 'disponible', 'conectad', 'en linea', 'ahora',
    'hoy', 'esta noche', 'oportunidad', 'quien esta', 'quién está',
  ]);
  const compatibility = hasSignal(normalized, ['compatible', 'compatib', 'afin', 'gustos', 'intereses', 'quimica', 'química']);
  const friendship = hasSignal(normalized, ['amistad', 'amigo', 'amigos', 'hacer amigos']);
  const romantic = hasSignal(normalized, ['romant', 'pololo', 'novio', 'novia', 'relacion', 'relación']);

  // El lenguaje sexual adulto, cuando busca personas o conexiones, es una
  // intención válida del producto. No se convierte en contenido erótico ni en
  // `fuera_de_tema`: se responde en lenguaje no gráfico y con transparencia.
  if (adultCasual && (people || hasSignal(normalized, ['quiero', 'busc', 'ando', 'me gustan']))) {
    return { intent: 'ENCUENTRO_ADULTO_CASUAL', topic: 'personas' };
  }
  if (compatibility) return { intent: 'COMPATIBILIDAD', topic: 'personas' };
  if (friendship) return { intent: 'AMISTAD', topic: 'personas' };
  if (romantic) return { intent: 'INTERES_ROMANTICO', topic: 'personas' };
  if (availability && !role && !people && !adultCasual) {
    return { intent: 'DISPONIBILIDAD_DE_PERSONAS', topic: 'disponibles' };
  }
  if (availability && (people || adultCasual) && !role) {
    return { intent: 'DISPONIBILIDAD_DE_PERSONAS', topic: 'disponibles' };
  }
  if (role && availability) {
    return { intent: 'DISPONIBILIDAD_DE_PERSONAS', topic: 'disponibles' };
  }
  if (role) return { intent: 'PREFERENCIA_ACTIVO_PASIVO', topic: 'personas' };
  if (people || adultCasual) return { intent: 'CONOCER_HOMBRES', topic: 'personas' };

  if (hasSignal(normalized, ['como estas', 'que tal', 'como te va', 'que cuentas', 'todo bien'])) {
    return { intent: 'CONVERSACION_GENERAL', topic: 'que_es' };
  }
  if (hasSignal(normalized, ['como funciona', 'para que sirve', 'que puedo hacer', 'que onda', 'de que se trata'])) {
    return { intent: 'DUDA_SOBRE_PRODUCTO', topic: 'como_funciona' };
  }

  return null;
}

/**
 * Reconoce intención por señales combinadas y contexto, no por una frase
 * memorizada. Devuelve el tema existente de la KB para conservar el contrato
 * de verdad de producto.
 */
export function resolveSemanticIntent(
  question: string,
  history: readonly AssistantHistoryEntry[] = [],
): AssistantSemanticResolution | null {
  if (isMinorDeclaration(question) || history.some((entry) => entry.role === 'user' && isMinorDeclaration(entry.text))) {
    return { intent: 'DUDA_SOBRE_PRODUCTO', topic: 'menor' };
  }
  const direct = semanticResolutionForText(question);
  if (direct) return direct;

  // Una queja no es una nueva pregunta ni un caso fuera de tema. Recupera la
  // última pregunta del usuario y vuelve a resolverla, aunque la queja sea
  // larga y no parezca un follow-up por longitud.
  if (isRecoveryComplaint(question)) {
    const previousUserQuestion = [...history]
      .reverse()
      .find((entry) => entry.role === 'user' && !isRecoveryComplaint(entry.text));
    if (previousUserQuestion) {
      const recovered = semanticResolutionForText(previousUserQuestion.text);
      if (recovered) return recovered;
    }
  }

  const normalizedQuestion = normalizeQuestion(question);
  const isFollowUp = normalizedQuestion.length <= 32 || hasSignal(normalizedQuestion, ['y despues', 'y eso', 'dime mas', 'cuentame mas', 'como asi']);
  if (!isFollowUp) return null;

  const previousUserText = history.filter((entry) => entry.role === 'user').map((entry) => entry.text).join(' ');
  if (!previousUserText) return null;
  return semanticResolutionForText(`${previousUserText} ${question}`);
}

/**
 * Intención local de alta confianza. No sustituye al proveedor LLM: actúa como
 * una guardia contra clasificaciones obviamente erróneas, especialmente el
 * caso común en que un saludo termina como `fuera_de_tema`.
 *
 * Devuelve null para preguntas ambiguas para que el proveedor siga teniendo la
 * primera palabra. Sólo acepta un tema que exista en la KB recibida.
 */
export function resolveHighConfidenceTopic(
  question: string,
  kbExcerpts: readonly Readonly<{ readonly id: string; readonly answer: string }>[],
  history: readonly AssistantHistoryEntry[] = [],
): string | null {
  const normalized = normalizeQuestion(question);
  if (!normalized) return null;

  const semantic = resolveSemanticIntent(question, history);
  if (semantic && kbExcerpts.some((entry) => entry.id === semantic.topic)) return semantic.topic;

  if (GREETING_ONLY.test(normalized) || normalized === 'chactivo') {
    return kbExcerpts.some((entry) => entry.id === 'que_es') ? 'que_es' : null;
  }

  let selectedId: string | null = null;
  let bestScore = 0;
  for (const [topic, aliases] of Object.entries(FAQ_ALIASES)) {
    const score = aliases.reduce((total, alias) => {
      const normalizedAlias = normalizeQuestion(alias);
      if (!normalizedAlias) return total;
      // Exact phrases outrank incidental keyword matches. This prevents a
      // question such as "cuánto cuesta Chactivo" from becoming `que_es`.
      if (normalized === normalizedAlias) return total + normalizedAlias.length + 100;
      return total + (normalized.includes(normalizedAlias) ? normalizedAlias.length : 0);
    }, 0);
    if (score > bestScore) {
      bestScore = score;
      selectedId = topic;
    }
  }

  if (!selectedId || bestScore < 5) return null;
  return kbExcerpts.some((entry) => entry.id === selectedId) ? selectedId : null;
}

/**
 * FAQ sin proveedor externo. El texto sale de `CONVERSATIONAL_TOPIC_ANSWERS`
 * para ofrecer respuestas naturales y conversacionales sin afirmar capacidades
 * no certificadas.
 */
export function createDeterministicFaqProvider(): AssistantProvider {
  return {
    id: 'deterministic-faq',
    isConfigured: () => true,
    ask: async ({ question, kbExcerpts, history = [] }) => {
      const normalized = normalizeQuestion(question);
      const isMinor = isMinorDeclaration(question) || (history && history.some((h) => h.role === 'user' && isMinorDeclaration(h.text)));
      const highConfidenceTopic = isMinor ? 'menor' : resolveHighConfidenceTopic(question, kbExcerpts, history);
      let selectedId = highConfidenceTopic ?? 'fuera_de_tema';
      let bestScore = 0;

      if (!highConfidenceTopic) {
        for (const [topic, aliases] of Object.entries(FAQ_ALIASES)) {
          const score = aliases.reduce((total, alias) => {
            const normalizedAlias = normalizeQuestion(alias);
            return total + (normalized.includes(normalizedAlias) ? normalizedAlias.length : 0);
          }, 0);
          if (score > bestScore) {
            bestScore = score;
            selectedId = topic;
          }
        }
      }

      const conversational = CONVERSATIONAL_TOPIC_ANSWERS[selectedId];
      const selected = kbExcerpts.find((entry) => entry.id === selectedId)
        ?? kbExcerpts.find((entry) => entry.id === 'fuera_de_tema');
      if (!selected && !conversational) {
        return { ok: false, errorClass: 'malformed_response', latencyMs: 0 };
      }

      const previousUserQuestionWasSecurity = history.some((entry) => entry.role === 'user' && isProductSecurityQuestion(entry.text));
      const hasRecoverableConversationContext = history.some((entry) => entry.role === 'user' && !isRecoveryComplaint(entry.text));
      const directAnswer = selectedId === 'privacidad' && (isProductSecurityQuestion(question) || previousUserQuestionWasSecurity)
        ? CHAT_SECURITY_ANSWER
        : conversational?.text ?? selected?.answer ?? '';
      const answerText = isRecoveryComplaint(question) && hasRecoverableConversationContext
        ? `Tienes razón: no respondí tu pregunta. ${directAnswer}`
        : directAnswer;
      let suggestedAction = conversational?.suggestedAction ?? (selected as { cta?: AssistantSuggestedAction | null })?.cta ?? null;
      if (isMinor || selectedId === 'menor') {
        suggestedAction = null;
      }

      return {
        ok: true,
        output: {
          text: answerText,
          finishReason: 'stop',
          latencyMs: 0,
          providerRequestId: null,
          modelClass: 'deterministic-faq',
          usage: null,
          safetyFlag: null,
          topic: (selectedId as AssistantTopicId) || 'que_es',
          suggestedAction,
        },
      };
    },
  };
}
