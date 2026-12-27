import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeftIcon, ArrowUpIcon, RotateCwIcon, SquareIcon } from 'lucide-react';
import { assistantPorts, type AssistantAnswer, type AssistantPorts } from '@/proposals/assistant';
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

type LivingBorderState =
  | 'idle'
  | 'focus'
  | 'typing'
  | 'sending'
  | 'thinking'
  | 'responding'
  | 'complete'
  | 'error';

type Turn = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  suggestedAction?: AssistantSuggestedAction | null;
};

/**
 * Asistente público — PRESENTACIÓN.
 * - En el landing: barra flotante inferior únicamente con el campo redondeado
 *   de pregunta (sin saludo, sin botón grande separado y sin chips).
 * - Al enviar una pregunta: abre una vista blanca de conversación con el campo
 *   flotante abajo y únicamente 3 opciones de navegación: Volver al landing,
 *   Crear cuenta y Entrar.
 * - Un error nunca fabrica un turno ni desmonta el landing.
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
  // Límite que decide el SERVIDOR (si lo envía). Sobrevive al cierre visual.
  const [serverLimit, setServerLimit] = useState<AssistantTurnLimit | null>(null);
  const [conversionStopped, setConversionStopped] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [sendingFlash, setSendingFlash] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [abortedPending, setAbortedPending] = useState(false);
  const ask = useProposalMutation<AssistantAskRequest, AssistantAnswer>(adapter.ask);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const conversationIdRef = useRef<string | null>(null);
  const pushedHistoryRef = useRef(false);
  const requestSeqRef = useRef(0);
  const wasWorkingRef = useRef(false);
  const ASSISTANT_HASH = '#asistente';

  const isWorking = ask.pending && !abortedPending;
  // `ask.error` NO forma parte de la conversación: un fallo no fabrica un turno.
  const conversation = turns.length > 0 || (pendingQuestion !== null && !abortedPending);
  const userTurns = turns.filter((t) => t.role === 'user').length;
  const limitReached = userTurns >= softTurnLimit || (serverLimit?.remaining ?? Number.POSITIVE_INFINITY) <= 0;

  // Fase `complete` de asentamiento (2.7s) al terminar una respuesta, igual que Cripqer.
  useEffect(() => {
    if (wasWorkingRef.current && !isWorking) {
      wasWorkingRef.current = false;
      setSendingFlash(false);
      if (!ask.error) {
        setFinishing(true);
        const timer = window.setTimeout(() => setFinishing(false), 2700);
        return () => window.clearTimeout(timer);
      }
    }
    wasWorkingRef.current = isWorking;
    return undefined;
  }, [isWorking, ask.error]);

  const isTyping = focus && question.trim().length > 0;
  const livingBorderState: LivingBorderState =
    ask.error && !isWorking
      ? 'error'
      : isWorking
        ? sendingFlash
          ? 'sending'
          : 'thinking'
        : isTyping
          ? 'typing'
          : finishing
            ? 'complete'
            : focus || hover
              ? 'focus'
              : 'idle';

  /** Cierre visual local de la conversación. No toca `serverLimit` ni llama al servidor. */
  const closeConversationLocal = useCallback(() => {
    setTurns([]);
    setPendingQuestion(null);
    setQuestion('');
    conversationIdRef.current = null;
    ask.reset();
  }, [ask]);

  useEffect(() => {
    onConversationChange?.(conversation);
  }, [conversation, onConversationChange]);

  // Sincroniza la vista de conversación con el historial del navegador usando
  // hash `#asistente` para que "Atrás" del navegador y "Volver al landing"
  // regresen siempre al landing sin interferir con el router.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onNavigateBack = () => {
      if (!conversation && !pushedHistoryRef.current) return;
      if (window.location.hash === ASSISTANT_HASH) return;
      pushedHistoryRef.current = false;
      closeConversationLocal();
    };
    window.addEventListener('popstate', onNavigateBack);
    window.addEventListener('hashchange', onNavigateBack);
    return () => {
      window.removeEventListener('popstate', onNavigateBack);
      window.removeEventListener('hashchange', onNavigateBack);
    };
  }, [conversation, closeConversationLocal]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ block: 'end' });
  }, [turns.length, pendingQuestion, ask.error]);

  const handleBackToLanding = () => {
    const hadHistoryEntry =
      pushedHistoryRef.current ||
      (typeof window !== 'undefined' && window.location.hash === ASSISTANT_HASH);
    pushedHistoryRef.current = false;
    closeConversationLocal();
    if (hadHistoryEntry && typeof window !== 'undefined') {
      try {
        window.history.back();
      } catch {
        // Ya quedó cerrado localmente.
      }
    }
    inputRef.current?.focus();
  };

  const stopWorking = () => {
    requestSeqRef.current += 1;
    setAbortedPending(true);
    setPendingQuestion(null);
    setSendingFlash(false);
    inputRef.current?.focus();
  };

  const submit = async (e?: FormEvent, override?: string) => {
    e?.preventDefault();
    const q = (override ?? question).trim();
    if (!q || isWorking || limitReached) return;
    const reqId = ++requestSeqRef.current;
    setAbortedPending(false);
    setFinishing(false);
    setSendingFlash(true);
    window.setTimeout(() => {
      if (requestSeqRef.current === reqId) setSendingFlash(false);
    }, 450);

    if (!conversation && typeof window !== 'undefined' && window.location.hash !== ASSISTANT_HASH) {
      try {
        window.history.pushState(
          { chactivoAssistantConversation: true },
          '',
          `${window.location.pathname}${window.location.search}${ASSISTANT_HASH}`,
        );
        pushedHistoryRef.current = true;
      } catch {
        // Entornos restringidos: el cierre local sigue funcionando.
      }
    }
    const conversationId = (conversationIdRef.current ??= createConversationId());
    setPendingQuestion(q);
    const r = await ask.run(createAssistantAskInput({ conversationId, question: q, turns }));
    if (requestSeqRef.current !== reqId) return;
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

  const canSend = question.trim().length > 0 && !isWorking && !limitReached;

  const composer = (
    <form onSubmit={submit} className="w-full">
      <label htmlFor="assistant-question" className="sr-only">Pregúntale a Chactivo</label>
      <div
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        className="relative isolate w-full rounded-[28px] shadow-[0_0_0_1px_rgba(15,26,46,0.08),0_1px_2px_rgba(15,26,46,0.04),0_24px_50px_-28px_rgba(15,26,46,0.28)]"
      >
        <div
          data-sig={livingBorderState}
          data-state={livingBorderState}
          className="living-border pointer-events-none absolute inset-0"
          style={{ borderRadius: 28, ['--lb-radius' as string]: '28px' }}
          aria-hidden
        />
        <div className="relative z-10 flex w-full items-center rounded-[28px] bg-white p-1.5 dark:bg-surface">
          <input
            ref={inputRef}
            id="assistant-question"
            type="text"
            value={question}
            disabled={limitReached}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={limitReached ? 'Continúa dentro de Chactivo' : 'Pregunta sobre Chactivo…'}
            className="h-12 w-full min-w-0 rounded-full bg-transparent pl-4 pr-14 text-[15px] text-slate-900 placeholder:text-slate-600 focus:outline-none disabled:opacity-60 dark:text-fg dark:placeholder:text-fg-muted sm:h-13 sm:pl-5 sm:pr-16 sm:text-base"
          />
          {isWorking ? (
            <button
              type="button"
              onClick={stopWorking}
              aria-label="Detener respuesta"
              aria-busy="true"
              data-send-state="stop"
              className="absolute right-2.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-chrome text-white transition-[background-color,transform] duration-150 ease-out hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:right-3 sm:h-11 sm:w-11"
            >
              <SquareIcon className="h-4 w-4 fill-current" aria-hidden />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Preguntar"
              disabled={!canSend}
              data-send-state={canSend ? 'enabled' : 'disabled'}
              className={cn(
                'absolute right-2.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-[background-color,transform,color,border-color] duration-150 ease-out active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:right-3 sm:h-11 sm:w-11',
                canSend
                  ? 'border border-transparent bg-[#0D4AA1] text-white hover:bg-[#0A3A80]'
                  : 'cursor-not-allowed border border-[#0D4AA1]/20 bg-[#EAF0F9] text-[#0D4AA1]/70 shadow-[0_1px_3px_rgba(15,26,46,0.08)]',
              )}
            >
              <ArrowUpIcon className="h-[18px] w-[18px]" strokeWidth={2.25} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </form>
  );

  const errorBlock = ask.error && !ask.pending && (
    <div className="space-y-2 rounded-2xl border border-line bg-surface p-3 shadow-e2" data-assistant-error>
      <FormAlert tone="info" title={ask.error.code === 'BACKEND_NOT_READY' ? 'Esto todavía no está listo.' : 'No he podido responder'} />
      <p className="text-[13px] text-fg-muted">
        {ask.error.code === 'BACKEND_NOT_READY'
          ? 'Estamos terminando de habilitarlo. Preferimos no mostrarte algo a medias. Tu pregunta se conservó.'
          : 'Tu pregunta se conservó para que puedas reintentar o seguir explorando.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void submit()} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg hover:bg-surface-muted">
          <RotateCwIcon className="h-4 w-4" aria-hidden /> Reintentar
        </button>
      </div>
    </div>
  );

  const limitNotice = limitReached && (
    <AssistantBubble>
      <p>
        {conversionStopped
          ? 'Chactivo es sólo para personas mayores de 18 años.'
          : 'Por aquí ya te conté lo esencial. Si quieres ver la Sala Principal y las personas en vivo, entra con tu cuenta.'}
      </p>
      {!conversionStopped && <ConversionActions />}
    </AssistantBubble>
  );

  if (!conversation) {
    return (
      <div
        className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 px-3 sm:bottom-5 sm:px-6"
        data-assistant-mode="landing"
        data-assistant-floating-bar
      >
        <div className="pointer-events-auto mx-auto w-full max-w-[740px] space-y-2.5 text-left">
          {errorBlock}
          {limitNotice}
          {composer}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex flex-col bg-white text-slate-900 dark:bg-canvas dark:text-fg"
      data-assistant-mode="conversation"
      role="region"
      aria-label="Conversación con el asistente de Chactivo"
    >
      <header className="pt-safe shrink-0 border-b border-line bg-white/95 backdrop-blur dark:bg-canvas/95">
        <nav
          aria-label="Navegación de conversación"
          className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-2 px-3 sm:px-6"
        >
          <button
            type="button"
            onClick={handleBackToLanding}
            data-assistant-back
            className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-fg hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-3"
          >
            <ArrowLeftIcon className="h-4 w-4 shrink-0" aria-hidden />
            <span>Volver al landing</span>
          </button>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <Link
              to="/entrar"
              className="inline-flex h-11 items-center whitespace-nowrap rounded-xl px-3 text-sm font-semibold text-fg hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-4"
            >
              Entrar
            </Link>
            <Link
              to="/crear-cuenta"
              className="inline-flex h-11 items-center whitespace-nowrap rounded-xl bg-accent-strong px-3.5 text-sm font-semibold text-white hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-4"
            >
              Crear cuenta
            </Link>
          </div>
        </nav>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pb-32 pt-6 sm:px-6">
        <div className="mx-auto w-full max-w-3xl space-y-4 text-left" aria-live="polite">
          {turns.map((t) => (t.role === 'user'
            ? <p key={t.id} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-[15px] text-white">{t.text}</p>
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
          {pendingQuestion && (
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-[15px] text-white">
              {pendingQuestion}
            </p>
          )}
          {isWorking && <TypingIndicator />}
          {errorBlock}
          {limitNotice}
          <div ref={bottomRef} aria-hidden />
        </div>
      </div>

      <div
        className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 px-3 sm:bottom-5 sm:px-6"
        data-assistant-floating-bar
      >
        <div className="pointer-events-auto mx-auto w-full max-w-[740px]">
          {composer}
        </div>
      </div>
    </motion.div>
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
      <Link to="/entrar" className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-fg hover:bg-surface-muted">Entrar</Link>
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
