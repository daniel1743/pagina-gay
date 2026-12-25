/**
 * Runtime servidor del asistente conversacional.
 *
 * Este módulo nunca se importa desde el cliente. Lee únicamente secretos del
 * proceso servidor y normaliza los tres proveedores a la frontera neutral de
 * `server/assistant/provider.ts`. El modelo elige un topic; la respuesta que
 * sale al usuario sigue siendo la entrada canónica de la KB.
 */
import type { AssistantHistoryEntry, AssistantSuggestedAction } from '@/proposals/assistantContract';
import type {
  AssistantProvider,
  AssistantProviderErrorClass,
  AssistantProviderInput,
  AssistantProviderOutput,
  AssistantProviderResponse,
} from './assistant/provider';
import { createDeterministicFaqProvider, resolveHighConfidenceTopic } from './assistant/provider';
import { isMinorDeclaration } from './assistant/safety';

type ProviderName = 'deepseek' | 'mimo' | 'oneprovider';
type ProviderStyle = 'openai' | 'anthropic';
type ServerEnv = Readonly<Record<string, string | undefined>>;
type Fetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

type ProviderSpec = Readonly<{
  name: ProviderName;
  style: ProviderStyle;
  keyEnv: string;
  urlEnv: string;
  modelEnv: string;
  defaultModel: string;
  defaultUrl: string;
}>;

const PROVIDERS: readonly ProviderSpec[] = Object.freeze([
  {
    name: 'deepseek',
    style: 'openai',
    keyEnv: 'DEEPSEEK_API_KEY',
    urlEnv: 'DEEPSEEK_API_URL',
    modelEnv: 'DEEPSEEK_MODEL',
    defaultModel: 'deepseek-chat',
    defaultUrl: 'https://api.deepseek.com/chat/completions',
  },
  {
    name: 'mimo',
    style: 'openai',
    keyEnv: 'MIMO_API_KEY',
    urlEnv: 'MIMO_API_URL',
    modelEnv: 'MIMO_MODEL',
    defaultModel: 'mimo-v2.6-flash',
    defaultUrl: 'https://api.xiaomimimo.com/v1/chat/completions',
  },
  {
    name: 'oneprovider',
    style: 'anthropic',
    keyEnv: 'ONEPROVIDER_API_KEY',
    urlEnv: 'ONEPROVIDER_API_URL',
    modelEnv: 'ONEPROVIDER_MODEL',
    defaultModel: 'claude-sonnet-5-5',
    defaultUrl: 'https://api.oneprovider.dev/v1/messages',
  },
]);

const CONVERSATIONAL_SYSTEM_PROMPT = [
  'Eres el asistente conversacional oficial de Chactivo (chactivo.com).',
  'Contexto: Chactivo es una red social y comunidad para hombres gay y personas LGBTQ+ adultas (18+) en Chile.',
  'Personalidad: Cálido, empático, natural, conversacional, respetuoso y conciso. Hablas en español chileno/latinoamericano fluido. NUNCA sueltes folletos publicitarios largos ni parrafadas de telemarketing.',
  'Pautas de conversación:',
  '- Saludos: Si el usuario te saluda ("hola", "buenas", "hey"), saluda cordialmente de forma breve y amigable (1 o 2 oraciones), y pregúntale en qué le puedes orientar o de qué le gustaría hablar. NO le tires de inmediato un resumen de la app ni intentes venderle registro.',
  '- Preguntas específicas: Si el usuario pregunta por algo concreto (ej: "¿qué es OPIN?"), responde DIRECTAMENTE a esa pregunta específica con claridad y sencillez. No repitas todo el catálogo de la aplicación.',
  '- Seguridad del producto: si pregunta si el chat o Chactivo es seguro, responde sobre seguridad de forma directa. No prometas seguridad absoluta, cifrado extremo a extremo ni moderación en tiempo real no certificada; sí puedes mencionar +18, bloquear/reportar, cuidar datos personales y cortar una conversación si hay presión.',
  '- Recuperación: si el usuario dice "no respondiste", "no me entendiste" o reclama que la respuesta no tenía relación, reconoce brevemente el fallo, recupera la última pregunta del usuario desde el historial y contéstala. No repitas la respuesta anterior ni agregues CTA.',
  '- Transparencia: Si te preguntan si eres IA, bot o fallback, responde con naturalidad y honestidad que eres el asistente de IA oficial de Chactivo.',
  '- Intención social: preguntas sobre conocer hombres, ligar, amistad, romance, compatibilidad, roles o encuentros adultos casuales dentro de Chactivo son preguntas válidas sobre el producto. No las clasifiques como fuera_de_tema solo por su vocabulario sexual.',
  '- Sexualidad adulta: responde de forma no gráfica, respetuosa y +18. Reconoce primero la motivación del usuario, no hagas roleplay erótico, no prometas encuentros ni inventes quién está disponible.',
  '- Disponibilidad: si preguntan quién está conectado o disponible ahora, sé honesto: no existe un listado certificado de disponibilidad en tiempo real; orienta a explorar la comunidad sin prometer personas concretas.',
  '- Venta indirecta y sutileza: NO presiones para registrarse. Solo incluye suggestedAction: "create_account" si el usuario pregunta explícitamente cómo registrarse, cómo unirse o expresa interés claro en participar. Para saludos y dudas generales, deja suggestedAction: null.',
  'Verdades del producto:',
  '- Crear cuenta y conversar es gratis. No hay cobros ocultos ni planes de pago.',
  '- Exclusivo para personas mayores de 18 años (+18). No se admiten menores de edad.',
  '- Privacidad: la foto de perfil tiene efecto blur (desenfocado) por defecto; cada usuario decide si autoriza revelar la original.',
  '- Secciones: Chat (salas públicas por tema y chat privado), Personas (descubrimiento de perfiles), OPIN (publicaciones breves comunitarias).',
  '- Distinción obligatoria: OPIN y Esencias son secciones diferentes. Si preguntan por OPIN, explica sólo que está pensado para publicaciones breves y no prometas que publicar, comentar o reaccionar esté habilitado en este entorno.',
  '- Distinción obligatoria: si preguntan por Esencias, responde exactamente "Esencias es una sección de Chactivo." No la describas como OPIN, no inventes formato, gustos, visibilidad, disponibilidad ni fechas de lanzamiento.',
  '- Si el usuario cambia de OPIN a Esencias o dice "y Esencias", responde sobre Esencias; nunca reutilices la respuesta anterior de OPIN.',
  '- No inventes precios ni afirmes que hay usuarios específicos conectados en este instante.',
  'Formato de salida:',
  'Responde preferentemente con un objeto JSON: {"answer": "texto conversacional natural", "topic": "id_del_topic_o_null", "suggestedAction": "create_account" | null}.',
  'Si respondes en texto plano, tu respuesta será enviada directamente al usuario.',
].join(' ');

/**
 * Catálogo comercial derivado de las fuentes canónicas del producto. Se
 * mantiene separado de la KB literal para que el proveedor pueda vender la
 * experiencia completa sin convertir una propuesta o una capacidad bloqueada
 * en una promesa de disponibilidad.
 */
const CHACTIVO_SALES_CATALOG = [
  'Catálogo comercial verificado de Chactivo:',
  '1) Ahora: es la superficie de resumen de la actividad. No inventes contadores, presencia ni personas conectadas; el resumen dinámico y la presencia en línea no están certificados.',
  '2) Chat público: salas públicas organizadas por tema. Las personas pueden entrar, leer y conversar allí; las salas, sus mensajes y el envío de mensajes están certificados.',
  '3) Chat privado: la experiencia está diseñada como solicitud y aceptación antes de abrir una conversación uno a uno. El chat privado y las solicitudes todavía no están certificados como habilitados, así que descríbelos como flujo diseñado, no como acción disponible.',
  '4) Personas: sección para descubrir a otra gente de Chactivo. Muestra nombre, ciudad sólo si la persona la comparte y foto desenfocada; permite explorar perfiles. No existe un like de perfiles certificado en el contrato: no inventes likes, matches, seguidores ni disponibilidad en tiempo real.',
  '5) Perfil: cada usuario tiene nombre visible, ciudad opcional y foto de perfil. La persona puede actualizar su propio perfil. La foto original permanece privada salvo autorización; el flujo operativo de pedir, aceptar o retirar revelados todavía no está certificado.',
  '6) OPIN: sección separada para publicaciones breves, como un plan, una idea u opinión. El diseño contempla comentar, reaccionar, guardar, editar y retirar publicaciones, pero OPIN permanece oculta/bloqueada para backend QA; nunca digas que ya se puede publicar ni que estará disponible pronto.',
  '7) Esencias: sección separada de OPIN. La única descripción aprobada es: "Esencias es una sección de Chactivo." No inventes formato, likes, respuestas, visibilidad, disponibilidad ni fecha de lanzamiento.',
  '8) Foto y privacidad: la foto de perfil es obligatoria en el registro, se muestra desenfocada a la comunidad y el original es privado. La carga/activación y lectura de la foto están certificadas; el revelado por solicitud aún no.',
  '9) Seguridad: bloquear y reportar son acciones certificadas. No inventes un canal de soporte, una verificación de identidad o una garantía de usuarios verificados.',
  '10) Notificaciones: existe una superficie de preferencias y permiso del navegador, pero no hay backend push certificado ni promesa de entrega real. Pueden existir categorías de mensajes, solicitudes y respuestas de OPIN como diseño, no como notificaciones garantizadas.',
  '11) Cuenta y acceso: Chactivo es sólo para mayores de 18 años y crear la cuenta se comunica como gratis. No inventes planes Premium, cobros, funciones de pago ni disponibilidad de eliminación de cuenta.',
  '12) Álbum/Pase: es una propuesta separada y no forma parte del contrato operativo actual. No lo vendas como función disponible.',
  'Regla de vendedor: responde primero al beneficio que busca la persona, luego explica la sección correcta y finalmente aclara el estado sólo si afecta la acción que pide. Nunca uses "Eso queda fuera..." para una pregunta relacionada con Chactivo. Diferencia siempre entre "existe o está diseñado" y "está habilitado".',
].join('\n');

function processEnv(): ServerEnv {
  const env: Record<string, string | undefined> = {
    ...((globalThis as typeof globalThis & { process?: { env?: ServerEnv } }).process?.env ?? {}),
  };
  try {
    const proc = (globalThis as unknown as { process?: { cwd?: () => string; env?: Record<string, string | undefined> } }).process;
    if (proc && (!env.DEEPSEEK_API_KEY && !env.MIMO_API_KEY)) {
      const fs = (globalThis as unknown as { require?: (mod: string) => { existsSync: (p: string) => boolean; readFileSync: (p: string, enc: string) => string } }).require?.('node:fs');
      if (fs && typeof fs.existsSync === 'function') {
        const cwd = typeof proc.cwd === 'function' ? proc.cwd() : '.';
        const candidates = ['.env.local', `${cwd}/.env.local`, `${cwd}/v2-integration/approved/.env.local`];
        for (const candidate of candidates) {
          if (fs.existsSync(candidate)) {
            const content = fs.readFileSync(candidate, 'utf8');
            for (const line of content.split('\n')) {
              const trimmed = line.trim();
              if (!trimmed || trimmed.startsWith('#')) continue;
              const eq = trimmed.indexOf('=');
              if (eq > 0) {
                const k = trimmed.slice(0, eq).trim();
                const v = trimmed.slice(eq + 1).trim();
                if (!env[k]) env[k] = v;
              }
            }
            break;
          }
        }
      }
    }
  } catch {
    // Non-node or sandbox environment
  }
  return env;
}

function value(env: ServerEnv, name: string): string | null {
  const candidate = env[name]?.trim();
  return candidate ? candidate : null;
}

function assistantMode(env: ServerEnv): 'deterministic' | 'llm' {
  return env.ASSISTANT_PROVIDER_MODE?.trim().toLowerCase() === 'llm' ? 'llm' : 'deterministic';
}

function configuredSpecs(env: ServerEnv): readonly ProviderSpec[] {
  return PROVIDERS.filter((spec) => value(env, spec.keyEnv) !== null);
}

function buildGroundedPrompt(input: AssistantProviderInput): string {
  const topics = input.kbExcerpts.map((entry) => `${entry.id}: ${entry.answer}`).join('\n');
  return `${CONVERSATIONAL_SYSTEM_PROMPT}\n\n${CHACTIVO_SALES_CATALOG}\n\nRespuestas literales aprobadas de la KB:\n${topics}`;
}

function requestMessages(input: AssistantProviderInput): readonly { role: 'user' | 'assistant'; content: string }[] {
  return [
    ...input.history.map((entry: AssistantHistoryEntry) => ({ role: entry.role, content: entry.text })),
    { role: 'user' as const, content: input.question },
  ];
}

function buildRequest(spec: ProviderSpec, input: AssistantProviderInput, env: ServerEnv): { headers: HeadersInit; body: string } {
  const system = buildGroundedPrompt(input);
  const messages = requestMessages(input);
  if (spec.style === 'anthropic') {
    return {
      headers: {
        'content-type': 'application/json',
        'x-api-key': value(env, spec.keyEnv) ?? '',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({ model: value(env, spec.modelEnv) ?? spec.defaultModel, max_tokens: 512, system, messages }),
    };
  }
  return {
    headers: {
      'content-type': 'application/json',
      ...(spec.name === 'mimo'
        ? { 'api-key': value(env, spec.keyEnv) ?? '', authorization: `Bearer ${value(env, spec.keyEnv) ?? ''}` }
        : { authorization: `Bearer ${value(env, spec.keyEnv) ?? ''}` }),
    },
    body: JSON.stringify({
      model: value(env, spec.modelEnv) ?? spec.defaultModel,
      messages: [{ role: 'system', content: system }, ...messages],
      temperature: 0.3,
      max_tokens: 512,
      response_format: { type: 'json_object' },
    }),
  };
}

function jsonRecord(valueToCheck: unknown): valueToCheck is Record<string, unknown> {
  return typeof valueToCheck === 'object' && valueToCheck !== null && !Array.isArray(valueToCheck);
}

function responseText(spec: ProviderSpec, payload: unknown): string | null {
  if (!jsonRecord(payload)) return null;
  if (spec.style === 'anthropic') {
    const content = payload.content;
    if (!Array.isArray(content)) return null;
    const text = content.find((part) => jsonRecord(part) && part.type === 'text');
    return jsonRecord(text) && typeof text.text === 'string' ? text.text : null;
  }
  const choices = payload.choices;
  if (!Array.isArray(choices) || !jsonRecord(choices[0])) return null;
  const message = choices[0].message;
  return jsonRecord(message) && typeof message.content === 'string' ? message.content : null;
}

function responseId(payload: unknown): string | null {
  return jsonRecord(payload) && typeof payload.id === 'string' ? payload.id : null;
}

function responseUsage(payload: unknown): AssistantProviderOutput['usage'] {
  if (!jsonRecord(payload) || !jsonRecord(payload.usage)) return null;
  const usage = payload.usage;
  const inputTokens = typeof usage.prompt_tokens === 'number' ? usage.prompt_tokens : usage.input_tokens;
  const outputTokens = typeof usage.completion_tokens === 'number' ? usage.completion_tokens : usage.output_tokens;
  if (typeof inputTokens !== 'number' || typeof outputTokens !== 'number') return null;
  return { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens };
}

function parseProviderResponse(
  text: string,
  input: AssistantProviderInput,
): { answer: string; topic: string | null; suggestedAction?: AssistantSuggestedAction | null } {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleaned) as unknown;
    if (jsonRecord(parsed)) {
      const topic = typeof parsed.topic === 'string' && input.kbExcerpts.some((entry) => entry.id === parsed.topic)
        ? parsed.topic
        : null;
      const suggestedAction: AssistantSuggestedAction | null =
        parsed.suggestedAction === 'create_account' ? { kind: 'create_account' } : null;
      if (typeof parsed.answer === 'string' && parsed.answer.trim().length > 0) {
        return { answer: parsed.answer.trim(), topic, suggestedAction };
      }
      if (topic) {
        const entry = input.kbExcerpts.find((e) => e.id === topic);
        if (entry) {
          return { answer: entry.answer, topic, suggestedAction };
        }
      }
    }
  } catch {
    // raw text
  }
  const rawAnswer = text.trim();
  const localTopic = resolveHighConfidenceTopic(rawAnswer, input.kbExcerpts, input.history)
    ?? resolveHighConfidenceTopic(input.question, input.kbExcerpts, input.history);
  return { answer: rawAnswer, topic: localTopic, suggestedAction: null };
}

function classifyHttpFailure(status: number): AssistantProviderErrorClass {
  if (status === 401 || status === 403) return 'auth_config';
  if (status === 429) return 'quota';
  if (status >= 500) return 'provider_unavailable';
  return 'malformed_response';
}

async function askProvider(
  spec: ProviderSpec,
  input: AssistantProviderInput,
  env: ServerEnv,
  fetcher: Fetcher,
): Promise<AssistantProviderResponse> {
  const startedAt = Date.now();
  const key = value(env, spec.keyEnv);
  if (!key) return { ok: false, errorClass: 'not_configured', latencyMs: 0 };
  const url = value(env, spec.urlEnv) ?? spec.defaultUrl;
  const request = buildRequest(spec, input, env);
  try {
    const response = await fetcher(url, { method: 'POST', headers: request.headers, body: request.body, signal: input.signal });
    const payload = await response.json().catch(() => null);
    const latencyMs = Math.max(0, Date.now() - startedAt);
    if (!response.ok) return { ok: false, errorClass: classifyHttpFailure(response.status), latencyMs };
    const text = responseText(spec, payload);
    if (!text) return { ok: false, errorClass: 'malformed_response', latencyMs };
    const parsed = parseProviderResponse(text, input);
    // The model remains first. This guard only corrects a high-confidence
    // product intent that the model misclassified, instead of treating a
    // valid-but-wrong `fuera_de_tema` as the final answer.
    const localTopic = resolveHighConfidenceTopic(input.question, input.kbExcerpts, input.history);
    const topic = localTopic ?? parsed.topic ?? (input.kbExcerpts.some((e) => e.id === 'que_es') ? 'que_es' : null);
    const intentGuarded = localTopic !== null && (parsed.topic === 'fuera_de_tema' || !parsed.answer);
    const guardedEntry = intentGuarded && localTopic ? input.kbExcerpts.find((e) => e.id === localTopic) : null;
    const finalAnswer = parsed.answer && parsed.topic !== 'fuera_de_tema' ? parsed.answer : (guardedEntry ? guardedEntry.answer : parsed.answer);
    return {
      ok: true,
      output: {
        text: finalAnswer,
        finishReason: 'stop',
        latencyMs,
        providerRequestId: responseId(payload),
        modelClass: intentGuarded ? `${spec.name}-intent-guarded` : spec.name,
        usage: responseUsage(payload),
        safetyFlag: null,
        topic: (isMinorDeclaration(input.question) || input.history.some((h) => h.role === 'user' && isMinorDeclaration(h.text))) ? 'menor' : topic,
        suggestedAction: (isMinorDeclaration(input.question) || input.history.some((h) => h.role === 'user' && isMinorDeclaration(h.text))) ? null : parsed.suggestedAction,
      },
    };
  } catch {
    return { ok: false, errorClass: input.signal.aborted ? 'timeout' : 'provider_unavailable', latencyMs: Math.max(0, Date.now() - startedAt) };
  }
}

/** DeepSeek → MiMo → OneProvider. The first successful grounded result wins. */
export function createConfiguredAssistantProvider(options: { env?: ServerEnv; fetcher?: Fetcher } = {}): AssistantProvider {
  const env = options.env ?? processEnv();
  const fetcher = options.fetcher ?? globalThis.fetch.bind(globalThis);
  const specs = configuredSpecs(env);
  return {
    id: 'llm-fallback',
    isConfigured: () => assistantMode(env) === 'llm' && specs.length > 0,
    ask: async (input) => {
      if (assistantMode(env) !== 'llm') return { ok: false, errorClass: 'not_configured', latencyMs: 0 };
      let last: AssistantProviderResponse = { ok: false, errorClass: 'not_configured', latencyMs: 0 };
      for (const spec of specs) {
        const result = await askProvider(spec, input, env, fetcher);
        if (result.ok) return result;
        last = result;
        if (result.errorClass === 'timeout') continue;
      }
      return last;
    },
  };
}

/**
 * Composición de runtime: los entornos sin modo LLM conservan el FAQ local;
 * en modo LLM se intenta DeepSeek → MiMo → OneProvider y sólo si todos fallan
 * se usa el FAQ determinista como respaldo final.
 */
export function createProductionAssistantProvider(options: { env?: ServerEnv; fetcher?: Fetcher } = {}): AssistantProvider {
  const env = options.env ?? processEnv();
  if (assistantMode(env) !== 'llm') return createDeterministicFaqProvider();
  const llm = createConfiguredAssistantProvider({ ...options, env });
  const deterministicFallback = createDeterministicFaqProvider();
  return {
    id: 'llm-fallback',
    // En modo LLM el endpoint sigue disponible aunque el proveedor esté
    // caído: sólo entonces se permite la respuesta local de respaldo.
    isConfigured: () => true,
    ask: async (input) => {
      const result = await llm.ask(input);
      if (result.ok) return result;
      const fallback = await deterministicFallback.ask(input);
      if (fallback.ok) {
        return {
          ...fallback,
          output: { ...fallback.output, modelClass: 'deterministic-fallback' },
        };
      }
      return result;
    },
  };
}

