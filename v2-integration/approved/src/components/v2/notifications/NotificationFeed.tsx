import type { NotificationVM } from '@/contracts/models';
import { cn } from '@/lib/utils';
import { formatListTimestamp } from '../chat-format';
import { OperationalButton } from '../ui/OperationalButton';
import {
  OTHER_CATEGORY_ID,
  OTHER_CATEGORY_LABEL,
  NOTIFICATION_CATEGORIES,
  type NotificationCategoryId,
  destinationFor,
  isKnownEvent,
  isNotificationCategory,
} from './taxonomy';

/**
 * Centro de notificaciones: agrupación por categoría, tolerancia a eventos
 * desconocidos y filas que **no** inventan destino.
 *
 * Reglas que este archivo implementa y que no deben revertirse:
 * - Un `event` no canónico se descarta antes de pintar y antes de contar
 *   (`AC-N-11` / `N-FE-03`). Descartar no es ocultar: no suma al contador.
 * - `category: null` va al grupo neutro «Otros», nunca a una categoría adivinada
 *   (`N-FE-05b`).
 * - Una fila sin `intent` canónico con superficie abierta es **texto**: ni
 *   `<a>`, ni botón, ni destino por defecto (`N-FE-04`, `N-FE-05`).
 * - `body: ""` no reserva línea (`N-FE-08`), y no se rellena nunca un cuerpo
 *   vacío por diseño (`N-FE-07`).
 * - El eje primario es temporal (`Hoy` / `Antes`), derivado de `createdAt`; la
 *   categoría se mantiene como subgrupo para que `N-FE-05b` siga siendo visible.
 *   El timestamp de fila usa `formatListTimestamp`: hora si es de hoy, día si no.
 */

export type NotificationGroupId = NotificationCategoryId | typeof OTHER_CATEGORY_ID;

export type NotificationGroup = { id: NotificationGroupId; label: string; items: NotificationVM[] };

export function groupNotifications(items: readonly NotificationVM[]): NotificationGroup[] {
  const buckets = new Map<string, NotificationVM[]>();
  for (const item of items) {
    if (!isKnownEvent(item.event)) continue;
    const key = isNotificationCategory(item.category) ? item.category : OTHER_CATEGORY_ID;
    const bucket = buckets.get(key);
    if (bucket) bucket.push(item);
    else buckets.set(key, [item]);
  }
  const groups: NotificationGroup[] = [];
  for (const category of NOTIFICATION_CATEGORIES) {
    const bucket = buckets.get(category.id);
    if (bucket) groups.push({ id: category.id, label: category.label, items: bucket });
  }
  // «Otros» siempre al final y sólo si existe: no es una novena categoría.
  const others = buckets.get(OTHER_CATEGORY_ID);
  if (others) groups.push({ id: OTHER_CATEGORY_ID, label: OTHER_CATEGORY_LABEL, items: others });
  return groups;
}

/** Contador de no leídas: misma regla de descarte que el render. */
export function unreadCount(items: readonly NotificationVM[]): number {
  return items.filter((item) => isKnownEvent(item.event) && !item.isRead).length;
}

// ---------------------------------------------------------------------------
// Eje temporal — Hoy / Antes (paridad con el prototipo aprobado)
// ---------------------------------------------------------------------------

export type NotificationDayId = 'today' | 'earlier';

export type NotificationDayGroup = { id: NotificationDayId; label: string; groups: NotificationGroup[] };

const DAY_LABEL: Record<NotificationDayId, string> = { today: 'Hoy', earlier: 'Antes' };

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/**
 * Agrupa por día **derivándolo de `createdAt`**, el único dato de fecha del
 * contrato: nada se estima ni se inventa. Una fecha inválida no se adivina —
 * cae en «Antes», que es la lectura conservadora. Dentro de cada día se
 * conserva la agrupación por categoría para no perder `N-FE-05b`.
 */
export function groupByDay(items: readonly NotificationVM[], now: Date = new Date()): NotificationDayGroup[] {
  const todayStart = startOfDay(now);
  const tomorrowStart = todayStart + 86_400_000;
  const today: NotificationVM[] = [];
  const earlier: NotificationVM[] = [];
  for (const item of items) {
    if (!isKnownEvent(item.event)) continue;
    const time = new Date(item.createdAt).getTime();
    if (!Number.isNaN(time) && time >= todayStart && time < tomorrowStart) today.push(item);
    else earlier.push(item);
  }
  const days: NotificationDayGroup[] = [];
  if (today.length) days.push({ id: 'today', label: DAY_LABEL.today, groups: groupNotifications(today) });
  if (earlier.length) days.push({ id: 'earlier', label: DAY_LABEL.earlier, groups: groupNotifications(earlier) });
  return days;
}

export function NotificationRow({
  notification,
  onMarkRead,
  pending,
  onOpenDetail,
}: {
  notification: NotificationVM;
  onMarkRead?: (id: string) => void | Promise<void>;
  pending?: boolean;
  onOpenDetail?: (notification: NotificationVM) => void;
}) {
  const href = destinationFor(notification.intent as { kind?: unknown } | null);
  // La marca de tiempo sale del `createdAt` del contrato; si la fecha no es
  // válida el helper devuelve cadena vacía y la fila no pinta nada.
  const stamp = formatListTimestamp(notification.createdAt);
  return (
    <li className={cn('px-4 py-3', !notification.isRead && 'bg-brand-soft/50')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {/* La no lectura nunca es sólo color. */}
          {!notification.isRead && <span className="sr-only">Sin leer. </span>}
          {href ? (
            <a href={href} className="font-semibold text-fg underline decoration-line underline-offset-4 hover:text-brand">
              {notification.title}
            </a>
          ) : (
            <p className="font-semibold text-fg">{notification.title}</p>
          )}
          {/* Cuerpo vacío por diseño: no se pinta línea ni se rellena con nada. */}
          {notification.body.trim() !== '' && <p className="text-sm text-fg-muted">{notification.body}</p>}
        </div>
        {stamp !== '' && (
          <time dateTime={notification.createdAt} className="shrink-0 text-[12px] font-medium tabular-nums text-fg-muted">{stamp}</time>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {onOpenDetail && (
          <button type="button" className="text-xs font-semibold text-brand underline decoration-line underline-offset-4 hover:text-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onClick={() => onOpenDetail(notification)}>
            Ver detalle
          </button>
        )}
        {notification.canMarkRead && !notification.isRead && onMarkRead && (
          <OperationalButton
            operation="notifications.markRead"
            size="sm"
            variant="ghost"
            loading={pending}
            onClick={() => void onMarkRead(notification.id)}
          >
            Marcar leída
          </OperationalButton>
        )}
      </div>
    </li>
  );
}

export function NotificationFeed({
  items,
  onMarkRead,
  pending,
  onOpenDetail,
}: {
  items: readonly NotificationVM[];
  onMarkRead?: (id: string) => void | Promise<void>;
  pending?: boolean;
  onOpenDetail?: (notification: NotificationVM) => void;
}) {
  const days = groupByDay(items);
  return (
    <div className="space-y-2">
      {days.map((day) => (
        <section key={day.id} aria-labelledby={`notificaciones-dia-${day.id}`}>
          <h2
            id={`notificaciones-dia-${day.id}`}
            className="px-4 pb-1 pt-3 text-[12px] font-bold uppercase tracking-wide text-fg-muted"
          >
            {day.label}
          </h2>
          {day.groups.map((group) => (
            <div key={group.id}>
              <h3 className="px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-fg-muted">{group.label}</h3>
              <ul className="divide-y divide-line">
                {group.items.map((item) => (
                  <NotificationRow key={item.id} notification={item} onMarkRead={onMarkRead} pending={pending} onOpenDetail={onOpenDetail} />
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
