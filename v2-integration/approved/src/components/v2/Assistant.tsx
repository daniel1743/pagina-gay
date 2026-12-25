import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpIcon, RotateCwIcon } from 'lucide-react';
import { assistantPorts, ASSISTANT_TOPICS, type AssistantAnswer, type AssistantPorts } from '@/proposals/assistant';
import {
  createAssistantAskInput,
  createConversationId,
  type AssistantAskRequest,
  type AssistantSuggestedAction,
  type AssistantTurnLimit,
} from '@/proposals/assistantContract';
import { useProposalMutation } from '@/v2/proposal';
import { BrandFire } from './brand/BrandFire';
import { FormAlert } from './layout/FormAlert';
import { cn } from '@/lib/utils';

/** Configurable soft limit for the public assistant (Magic reference: 4). */
export const ASSISTANT_SOFT_TURN_LIMIT = 4;

/**
 * `HIDE_UNTIL_READY`: la superficie pública no ofrece sugerencias de funciones
 * que todavía no están habilitadas. La lista completa del rulebook no cambia;
 * el filtro vive en la presentación (OPIN y Esencias quedan fuera).
 */
const VISIBLE_TOPICS = ASSISTANT_TOPICS.filter((t) => t.id !== 'opin' && t.id !== 'esencias');

type Turn = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  suggestedAction?: AssistantSuggestedAction | null;
};

/**
 * Asistente público — PRESENTACIÓN. Una sola máquina de estado: borrador,
 * envío (Enter, botón o chip), carga, respuesta, error/no disponible, reintento,
 * reset visual y borrador preservado ante fallo. El adapter de producción usa
 * el endpoint servidor y mantiene el anclaje a la verdad de producto.
 *
 * Un ERROR nunca es un estado de conversación: no oculta ni desmonta el landing.
 */
export function Assistant({
  adapter = assistantPorts,
  softTurnLimit = ASSISTANT_SOFT_TURN_LIMIT,
  onConversationChange,
}: {
  adapter?: AssistantPorts;
  softTurnLimit?: number;
  onConversationChange?: (active: boolean) => void;
}) {
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  // Límite que decide el SERVIDOR (si lo envía). Sobrevive al reset visual.
  const [serverLimit, setServerLimit] = useState<AssistantTurnLimit | null>(null);
  const [conversionStopped, setConversionStopped] = useState(false);
  const ask = useProposalMutation<AssistantAskRequest, AssistantAnswer>(adapter.ask);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const conversationIdRef = useRef<string | null>(null);
  // `ask.error` NO forma parte de la conversación: un fallo no fabrica un turno.
  const conversation = turns.length > 0 || pendingQuestion !== null;
  const userTurns = turns.filter((t) => t.role === 'user').length;
  const limitReached = userTurns >= softTurnLimit || (serverLimit?.remaining ?? Number.POSITIVE_INFINITY) <= 0;

  useEffect(() => { onConversationChange?.(conversation); }, [conversation, onConversationChange]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ block: 'end' });
  }, [turns.length, pendingQuestion, ask.error]);

  const submit = async (e?: FormEvent, override?: string) => {
    e?.preventDefault();
    const q = (override ?? question).trim();
    if (!q || ask.pending || limitReached) return;
    const conversationId = (conversationIdRef.current ??= createConversationId());
    setPendingQuestion(q);
    const r = await ask.run(createAssistantAskInput({ conversationId, question: q, turns }));
    setPendingQuestion(null);
    if (r.ok) {
      const isStopped =
        conversionStopped ||
        r.data.nextAction?.kind === 'STOP_CONVERSION' ||
        r.data.topic === 'menor';
      if (isStopped && !conversionStopped) {
        setConversionStopped(true);
      }
      setTurns((t) => [
        ...t,
        { id: t.length, role: 'user', text: q },
        {
          id: t.length + 1,
          role: 'assistant',
          text: r.data.answer,
          suggestedAction: isStopped ? null : r.data.suggestedAction,
        },
      ]);
      if (r.data.limit) setServerLimit(r.data.limit);
      setQuestion('');
    }
    inputRef.current?.focus();
  };

  /**
   * Reset VISUAL/LOCAL. Limpia la conversación de esta pestaña y nada más: no
   * llama al servidor ni reinicia ningún contador server-side. Por eso NO toca
   * `serverLimit`: si el servidor dijo `remaining = 0`, sigue diciéndolo después
   * del reset (`client reset != server reset`).
   */
  const reset = () => {
    setTurns([]);
    setPendingQuestion(null);
    setQuestion('');
    conversationIdRef.current = null;
    ask.reset();
    inputRef.current?.focus();
  };

  const composer = (
    <form onSubmit={submit}>
      <label htmlFor="assistant-question" className="sr-only">Pregúntale a Chactivo</label>
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          id="assistant-question"
          type="text"
          value={question}
          disabled={limitReached}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={limitReached ? 'Continúa dentro de Chactivo' : 'Pregunta lo que quieras sobre Chactivo…'}
          className="h-14 min-w-0 flex-1 rounded-xl bg-surface-muted px-3.5 text-[15px] text-fg placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-60 sm:h-[60px] sm:px-4 sm:text-lg"
        />
        <button
          type="submit"
          aria-label="Preguntar"
          aria-busy={ask.pending || undefined}
          disabled={question.trim().length === 0 || ask.pending || limitReached}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-accent-strong text-white transition-[background-color,opacity,transform] hover:brightness-95 active:scale-95 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:h-[60px] sm:w-[60px]"
        >
          <ArrowUpIcon className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </form>
  );

  const chips = (
    <div className="relative">
      <ul className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pr-8 sm:flex-wrap sm:overflow-visible sm:pr-0" aria-label="Temas frecuentes">
        {VISIBLE_TOPICS.map((t) => (
          <li key={t.id} className="shrink-0">
            <button
              type="button"
              disabled={ask.pending || limitReached || conversionStopped}
              onClick={() => void submit(undefined, t.question)}
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full border border-line bg-surface px-3.5 text-[13px] text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40 sm:min-h-10 sm:text-sm"
            >
              {t.label}
            </button>
          </li>
        ))}
      </ul>
      <div
        aria-hidden
        data-scroll-hint="assistant-topics"
        className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-surface via-surface/85 to-transparent sm:hidden"
      />
    </div>
  );

  const errorBlock = ask.error && !ask.pending && (
    <div className="space-y-2" data-assistant-error>
      <FormAlert tone="info" title={ask.error.code === 'BACKEND_NOT_READY' ? 'Esto todavía no está listo.' : 'No he podido responder'} />
      <p className="text-[13px] text-fg-muted">
        {ask.error.code === 'BACKEND_NOT_READY'
          ? 'Estamos terminando de habilitarlo. Preferimos no mostrarte algo a medias. Tu pregunta se conservó.'
          : 'Tu pregunta se conservó para que puedas reintentar o seguir explorando.'}
      </p>
      <div className="flex flex-wrap gap-2">
        {ask.error.code === 'BACKEND_NOT_READY' && (
          <Link to="/" className="inline-flex h-9 items-center rounded-xl bg-brand px-3.5 text-sm font-semibold text-white hover:bg-brand-strong">Volver al inicio</Link>
        )}
        <button type="button" onClick={() => void submit()} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg hover:bg-surface-muted">
          <RotateCwIcon className="h-4 w-4" aria-hidden /> Reintentar
        </button>
        {turns.length > 0 && <ResetButton onClick={reset} />}
      </div>
    </div>
  );

  // El límite se anuncia igual en modo landing: tras un reset el servidor puede
  // seguir devolviendo `remaining = 0` y la tarjeta no debe quedarse muda.
  const limitNotice = limitReached && (
    <AssistantBubble>
      <p>
        {conversionStopped
          ? 'Has llegado al final de esta conversación. Chactivo es un espacio exclusivo para mayores de 18 años.'
          : 'Para seguir conversando y ver salas y personas, continúa dentro de Chactivo.'}
      </p>
      {!conversionStopped && <ConversionActions />}
    </AssistantBubble>
  );

  if (!conversation) {
    return (
      <div className="w-full rounded-2xl bg-surface p-3 text-left shadow-e3 sm:p-4" data-assistant-mode="landing">
        <div className="mb-2.5 flex min-w-0 items-start gap-2 px-1 sm:items-center">
          <span className="mt-0.5 shrink-0 sm:mt-0"><BrandFire size={16} label="Chactivo" /></span>
          <p className="text-[13px] leading-snug text-fg-muted sm:text-sm"><span className="font-bold text-fg">Asistente</span> · Hola. Soy el asistente de Chactivo. Cuéntame qué buscas y te digo por dónde empezar.</p>
        </div>
        {composer}
        {errorBlock}
        {limitNotice && <div className="mt-2.5">{limitNotice}</div>}
        <div className="mt-2.5">{chips}</div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="flex w-full flex-col text-left" data-assistant-mode="conversation">
      <div className="mb-2 flex min-w-0 items-center justify-between gap-2 px-1">
        <p className="truncate text-sm text-fg-muted"><span className="font-bold text-fg">Asistente</span> · Chactivo</p>
        <ResetButton onClick={reset} />
      </div>
      <div className="space-y-4 px-1 py-2" aria-live="polite">
        {turns.map((t) => (t.role === 'user'
          ? <p key={t.id} className="ml-auto max-w-[85%] w-fit rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-[15px] text-white">{t.text}</p>
          : (
            <AssistantBubble key={t.id}>
              <p className="whitespace-pre-line">{t.text}</p>
              {!conversionStopped && t.suggestedAction?.kind === 'create_account' && (
                <div className="mt-2.5">
                  <Link
                    to="/crear-cuenta"
                    className="inline-flex h-9 items-center rounded-xl bg-accent-strong px-3.5 text-xs font-semibold text-white hover:brightness-95"
                  >
                    Crear cuenta gratis
                  </Link>
                </div>
              )}
            </AssistantBubble>
          )))}
        {pendingQuestion && <p className="ml-auto max-w-[85%] w-fit rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-[15px] text-white">{pendingQuestion}</p>}
        {ask.pending && <TypingIndicator />}
        {errorBlock}
        {limitNotice}
        <div ref={bottomRef} aria-hidden />
      </div>
      <div className="mb-2">{chips}</div>
      <div className="shrink-0 rounded-2xl border border-line bg-surface p-2 shadow-e2">{composer}</div>
    </motion.div>
  );
}

/** Reset visual de la conversación. No representa ni promete estado del servidor. */
function ResetButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-assistant-reset
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      Nueva conversación
    </button>
  );
}

function AssistantBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex max-w-[90%] items-start gap-2.5">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft"><BrandFire size={14} label="Chactivo" /></span>
      <div className="rounded-2xl rounded-tl-md bg-surface-muted px-4 py-2.5 text-[15px] leading-relaxed text-fg">{children}</div>
    </div>
  );
}

export function ConversionActions() {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Link to="/crear-cuenta" className="inline-flex h-10 items-center rounded-xl bg-accent-strong px-4 text-sm font-semibold text-white hover:brightness-95">Crear cuenta</Link>
      <Link to="/entrar" className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-fg hover:bg-surface-muted">Iniciar sesión</Link>
    </div>
  );
}

export function TypingIndicator() {
  const reduce = useReducedMotion();
  return (
    <div role="status" aria-label="Chactivo está escribiendo" className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft"><BrandFire size={14} /></span>
      <span className="flex items-center gap-1 rounded-2xl rounded-tl-md bg-surface-muted px-4 py-3.5" data-typing-dots>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            data-dot
            className={cn('h-2 w-2 rounded-full bg-fg-subtle')}
            animate={reduce ? undefined : { opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
            transition={reduce ? undefined : { duration: 1, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </span>
    </div>
  );
}
