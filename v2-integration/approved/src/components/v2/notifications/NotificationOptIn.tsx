import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { BellIcon, BellOffIcon, BellRingIcon } from 'lucide-react';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { FormAlert } from '../layout/FormAlert';
import { useOp } from '@/v2/runtime';
import { useCapability } from '@/v2/capability';
import { NOTIFICATION_CATEGORIES } from './taxonomy';
import { unreadCount } from './NotificationFeed';

/**
 * Educación de permiso de notificaciones. NUNCA solicita el permiso nativo al
 * cargar: sólo tras la acción explícita "Activar notificaciones".
 * No hay backend push, VAPID ni service worker certificado todavía: la entrega
 * real es trabajo post-certificación y la UI lo declara honestamente sin
 * mostrar falsos éxitos ni quedar en carga infinita.
 */
export type NotificationPermissionState = 'unsupported' | 'default' | 'granted' | 'denied';
export type NotificationRequestOutcome =
  | 'granted'
  | 'denied'
  | 'dismissed'
  | 'timeout'
  | 'unsupported'
  | 'unauthenticated'
  | 'error';

export const NOTIFICATION_PERMISSION_TIMEOUT_MS = 10_000;

export function readPermission(): NotificationPermissionState {
  if (typeof window === 'undefined') return 'unsupported';
  if (window.isSecureContext === false) return 'unsupported';
  if (!('Notification' in window) || !window.Notification) return 'unsupported';
  const perm = window.Notification.permission;
  if (perm === 'granted' || perm === 'denied' || perm === 'default') return perm;
  return 'unsupported';
}

function invokeNativePermissionRequest(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !window.Notification || typeof window.Notification.requestPermission !== 'function') {
    return Promise.resolve('unsupported');
  }
  return new Promise<NotificationPermissionState>((resolve, reject) => {
    let settled = false;
    const finish = (value: unknown) => {
      if (settled) return;
      settled = true;
      if (value === 'granted' || value === 'denied' || value === 'default') {
        resolve(value);
      } else {
        resolve(readPermission());
      }
    };
    try {
      const maybePromise = window.Notification.requestPermission((cbResult) => finish(cbResult));
      if (maybePromise && typeof (maybePromise as Promise<unknown>).then === 'function') {
        (maybePromise as Promise<unknown>).then(finish, (err) => {
          if (!settled) {
            settled = true;
            reject(err);
          }
        });
      }
    } catch (err) {
      if (!settled) {
        settled = true;
        reject(err);
      }
    }
  });
}

export function feedbackMessageForOutcome(outcome: NotificationRequestOutcome | null): string | null {
  switch (outcome) {
    case 'dismissed':
      return 'No se concedió el permiso todavía. Puedes volver a intentarlo o elegir «Ahora no».';
    case 'timeout':
      return 'El navegador no respondió a tiempo. Revisa el icono de notificaciones en la barra de direcciones o inténtalo de nuevo.';
    case 'error':
      return 'No pudimos completar la solicitud en este navegador. Inténtalo de nuevo en un momento.';
    case 'unauthenticated':
      return 'Inicia sesión con tu cuenta para gestionar tus notificaciones.';
    default:
      return null;
  }
}

export function useNotificationPermission(options: { timeoutMs?: number; requireSession?: boolean } = {}) {
  const timeoutMs = options.timeoutMs ?? NOTIFICATION_PERMISSION_TIMEOUT_MS;
  const [state, setState] = useState<NotificationPermissionState>(() => readPermission());
  const [requesting, setRequesting] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<NotificationRequestOutcome | null>(null);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    setState(readPermission());
    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const request = useCallback(async (hasActiveSession = true): Promise<NotificationRequestOutcome> => {
    if (inFlightRef.current) return lastOutcome ?? 'dismissed';

    if (options.requireSession && !hasActiveSession) {
      setLastOutcome('unauthenticated');
      return 'unauthenticated';
    }

    const current = readPermission();
    if (current !== 'default') {
      setState(current);
      const mapped: NotificationRequestOutcome = current === 'granted' ? 'granted' : current === 'denied' ? 'denied' : 'unsupported';
      setLastOutcome(mapped);
      return mapped;
    }

    inFlightRef.current = true;
    setRequesting(true);
    setLastOutcome(null);

    try {
      const result = await new Promise<NotificationPermissionState | 'timeout'>((resolve, reject) => {
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          resolve('timeout');
        }, timeoutMs);

        invokeNativePermissionRequest().then(
          (res) => {
            if (timerRef.current !== null) {
              clearTimeout(timerRef.current);
              timerRef.current = null;
            }
            resolve(res);
          },
          (err) => {
            if (timerRef.current !== null) {
              clearTimeout(timerRef.current);
              timerRef.current = null;
            }
            reject(err);
          },
        );
      });

      if (!mountedRef.current) return 'dismissed';

      if (result === 'timeout') {
        const refreshed = readPermission();
        setState(refreshed);
        const outcome: NotificationRequestOutcome = refreshed === 'granted' ? 'granted' : refreshed === 'denied' ? 'denied' : 'timeout';
        setLastOutcome(outcome);
        return outcome;
      }

      setState(result);
      const outcome: NotificationRequestOutcome =
        result === 'granted' ? 'granted' : result === 'denied' ? 'denied' : result === 'unsupported' ? 'unsupported' : 'dismissed';
      setLastOutcome(outcome);
      return outcome;
    } catch {
      if (!mountedRef.current) return 'error';
      const refreshed = readPermission();
      setState(refreshed);
      const outcome: NotificationRequestOutcome = refreshed === 'unsupported' ? 'unsupported' : 'error';
      setLastOutcome(outcome);
      return outcome;
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) setRequesting(false);
    }
  }, [lastOutcome, options.requireSession, timeoutMs]);

  return { state, requesting, lastOutcome, feedback: feedbackMessageForOutcome(lastOutcome), request };
}

export function NotificationOptIn({ timeoutMs }: { timeoutMs?: number } = {}) {
  const { state, requesting, feedback, request } = useNotificationPermission({ timeoutMs });
  const [dismissed, setDismissed] = useState(false);

  if (state === 'granted') {
    return (
      <div className="flex items-start gap-3 px-4 py-4" role="status">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"><BellRingIcon className="h-[18px] w-[18px]" aria-hidden /></span>
        <div>
          <p className="text-sm font-semibold text-fg">Permiso del navegador activo</p>
          <p className="mt-0.5 text-[13px] text-fg-muted">
            El envío de notificaciones push se activará cuando el servicio esté certificado. Mientras tanto, toda tu actividad aparece aquí, en tu centro de notificaciones.
          </p>
        </div>
      </div>
    );
  }
  if (state === 'denied') {
    return (
      <div className="px-4 py-4" role="status">
        <FormAlert tone="info" title="Notificaciones bloqueadas en tu navegador" />
        <p className="mt-2 text-[13px] text-fg-muted">
          Para recibirlas, habilítalas en la configuración de tu navegador para este sitio y vuelve aquí. Mientras tanto, tu centro de notificaciones sigue mostrando tu actividad.
        </p>
      </div>
    );
  }
  if (state === 'unsupported') {
    return (
      <div className="px-4 py-4" role="status">
        <FormAlert tone="info" title="Este navegador no admite notificaciones" />
        <p className="mt-2 text-[13px] text-fg-muted">Tu centro de notificaciones dentro de Chactivo funciona de todas formas.</p>
      </div>
    );
  }
  if (dismissed) return null;
  return (
    <div className="px-4 py-4">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"><BellOffIcon className="h-[18px] w-[18px]" aria-hidden /></span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-fg">No te pierdas nada en Chactivo</p>
          <p className="mt-0.5 text-[13px] text-fg-muted">
            Activa las notificaciones para saber cuando alguien te escribe, responde a tu actividad o quiere ponerse en contacto contigo.
          </p>
          {feedback && (
            <p role="alert" className="mt-2 text-[12.5px] font-medium text-warning-strong">
              {feedback}
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" loading={requesting} onClick={() => { void request(); }}>Activar notificaciones</Button>
        <Button size="sm" variant="ghost" onClick={() => setDismissed(true)}>Ahora no</Button>
      </div>
    </div>
  );
}

const PROMPT_DISMISSED_KEY = 'chactivo.notifPromptDismissed';

/** Estado de sesión NO autoritativo: sólo evita re-mostrar el cuadro en la misma sesión. */
function promptDismissedThisSession(): boolean {
  try { return sessionStorage.getItem(PROMPT_DISMISSED_KEY) === '1'; } catch { return false; }
}

/**
 * Cuadro educativo global (primera entrada de una sesión elegible, tras
 * Auth/onboarding). NUNCA dispara Notification.requestPermission() al montar:
 * sólo tras el click explícito "Activar notificaciones". "Ahora no" lo oculta
 * durante el resto de la sesión sin tocar la autoridad del permiso.
 */
export function GlobalNotificationPrompt({
  timeoutMs,
  hasSession = true,
}: {
  timeoutMs?: number;
  hasSession?: boolean;
} = {}) {
  const { state, requesting, feedback, request } = useNotificationPermission({
    timeoutMs,
    requireSession: true,
  });
  const [dismissed, setDismissed] = useState(() => promptDismissedThisSession());
  const boxRef = useRef<HTMLDivElement>(null);
  const shown = !dismissed && state === 'default';

  // MOB-01: el aviso flota y no reserva espacio, así que el final del hilo
  // quedaba debajo. Mientras está visible se publica su altura MEDIDA (no una
  // constante: el copy puede cambiar de alto) y el hilo la reserva. Al ocultarse
  // se retira, y la geometría del chat vuelve a ser exactamente la de antes.
  useEffect(() => {
    if (!shown) return;
    const el = boxRef.current;
    const root = document.documentElement;
    const publish = () => {
      root.style.setProperty('--notif-prompt-h', `${el ? el.offsetHeight : 0}px`);
      root.setAttribute('data-notif-prompt', '');
    };
    publish();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(publish);
    if (el && observer) observer.observe(el);
    return () => {
      observer?.disconnect();
      root.removeAttribute('data-notif-prompt');
      root.style.removeProperty('--notif-prompt-h');
    };
  }, [shown]);

  if (!shown) return null;

  const dismiss = () => {
    try { sessionStorage.setItem(PROMPT_DISMISSED_KEY, '1'); } catch { /* sesión sin storage: el estado en memoria basta */ }
    setDismissed(true);
  };

  return (
    // A partir de 768 el aviso se apoya en el borde inferior del hilo, encima del
    // compositor: su alto lo publica el compositor (`--chat-composer-h`), así que
    // en el chat queda por encima y en el resto de pantallas sigue a 16 px del
    // borde. El hueco del último mensaje lo reserva la regla de `styles.css`.
    <div ref={boxRef} role="dialog" aria-label="Activar notificaciones" className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom)+12px)] z-toast mx-auto max-w-md rounded-2xl border border-line bg-surface p-4 shadow-lg md:bottom-[calc(1rem+var(--chat-composer-h,0px))] md:left-auto md:right-4 md:mx-0">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"><BellRingIcon className="h-[18px] w-[18px]" aria-hidden /></span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-fg">No te pierdas nada en Chactivo</p>
          <p className="mt-0.5 text-[13px] text-fg-muted">
            Activa las notificaciones para saber cuando alguien te escribe, responde a tu actividad o quiere ponerse en contacto contigo.
          </p>
          {feedback && (
            <p role="alert" className="mt-2 text-[12.5px] font-medium text-warning-strong">
              {feedback}
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" className="min-h-11" loading={requesting} onClick={() => { void request(hasSession); }}>Activar notificaciones</Button>
        <Button size="sm" className="min-h-11" variant="ghost" onClick={dismiss}>Ahora no</Button>
      </div>
    </div>
  );
}

/**
 * Campana del AppShell con indicador de no leídas. El contador sólo existe si
 * el recurso real responde (servicio certificado); si el conteo es desconocido
 * o cero, el badge no se muestra. Nunca inventa un número.
 */
export function NotificationBell() {
  const navigate = useNavigate();
  const certified = useCapability('notifications.list');
  const rules = useOp('app.getRules', undefined as never);
  const limit = rules.status === 'populated' && rules.data ? rules.data.pageLimitMax : null;
  return (
    <span className="relative inline-flex">
      <IconButton label="Notificaciones" variant="chrome" icon={<BellIcon className="h-5 w-5" />} onClick={() => navigate({ to: '/notificaciones' })} />
      {certified.allowed && limit != null && <UnreadCount limit={limit} />}
    </span>
  );
}

/** Sólo se monta cuando el servicio está certificado: lee el recurso real y extrae el contador. */
function UnreadCount({ limit }: { limit: number }) {
  const list = useOp('notifications.list', { cursor: null, limit });
  // Misma regla que el centro: un evento no canónico no se pinta ni cuenta.
  const unread = list.status === 'populated' && list.data ? unreadCount(list.data.items) : null;
  return <UnreadBadge unread={unread} />;
}

/** Badge de não lidas: escondido quando o contador é desconhecido (null) ou zero. */
/** Concordancia singular/plural: la forma no se elige por el número exacto, sino por su clase. */
export function unreadLabel(unread: number): string {
  return `${unread} ${unread === 1 ? 'notificación' : 'notificaciones'} sin leer`;
}

export function UnreadBadge({ unread }: { unread: number | null }) {
  if (unread == null || unread <= 0) return null;
  return (
    <span aria-label={unreadLabel(unread)} className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-strong px-1 text-[10px] font-bold text-white">
      {unread > 99 ? '99+' : unread}
    </span>
  );
}

/** Panel de Ajustes: estado real del permiso + categorías canónicas (sin preferencias falsas). */
export function NotificationSettings() {
  const { state, requesting, feedback, request } = useNotificationPermission();
  /**
   * `notificationPreferences.read` está `NOT_IMPLEMENTED_YET` (`available: false`)
   * en el manifiesto. El panel deriva de ahí la honestidad del texto y **no**
   * monta ningún interruptor: no hay estado que guardar ni backend que confirmar.
   */
  const preferences = useCapability('notificationPreferences.read');
  return (
    <div className="divide-y divide-line">
      {/* Un solo bloque de estado por pantalla: el panel de abajo ya explica el
          permiso actual y trae la única acción "Activar notificaciones". */}
      <div className="px-4 py-4">
        <p className="text-sm font-semibold text-fg">Notificaciones push</p>
        <p className="mt-0.5 text-[13px] text-fg-muted">
          {state === 'granted'
            ? 'Permiso concedido. La entrega push se habilitará cuando ingeniería certifique el servicio.'
            : state === 'denied'
              ? 'Bloqueadas por el navegador. Habilítalas en la configuración del sitio.'
              : state === 'unsupported'
                ? 'No admitidas en este navegador.'
                : 'Pendientes de activación.'}
        </p>
        {feedback && (
          <p role="alert" className="mt-2 text-[12.5px] font-medium text-warning-strong">
            {feedback}
          </p>
        )}
        {state === 'default' && (
          <Button size="sm" variant="secondary" className="mt-3 min-h-11" loading={requesting} onClick={() => { void request(); }}>
            Activar notificaciones
          </Button>
        )}
      </div>
      <div className="px-4 py-4">
        <p className="text-sm font-semibold text-fg">Categorías</p>
        <p className="mt-0.5 text-[13px] text-fg-muted">Las preferencias por categoría se podrán ajustar cuando el servicio de notificaciones esté certificado.</p>
        <p className="mt-1 text-[12px] leading-relaxed text-fg-muted">
          Se ajustan por categoría —ocho— y nunca por aviso: no hay veintiún interruptores.{' '}
          {preferences.allowed
            ? 'La edición todavía no está disponible en esta versión.'
            : 'Hoy no hay ningún interruptor: el servicio de preferencias por categoría todavía no está certificado.'}
        </p>
        <ul className="mt-3 grid gap-1.5 sm:grid-cols-2" aria-label="Categorías de notificación">
          {/* Categorías canónicas, no un control apagado: `aria-disabled` no
              aplica a un `li` sin rol y el párrafo de arriba ya explica que no
              hay interruptores. Nunca una etiqueta por evento. */}
          {NOTIFICATION_CATEGORIES.map((c) => (
            <li
              key={c.id}
              data-category={c.id}
              className="rounded-lg border border-line bg-surface-muted px-3 py-2 text-[13px] text-fg-muted"
            >
              {c.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
