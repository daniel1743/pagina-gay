import type { MessageVM } from '@/contracts/models';

/**
 * Visual-only grouping: derived from fields the contract already carries
 * (`createdAt`, `isOwn`, `author`). It never invents authorship, receipts or
 * presence — it only decides how consecutive bubbles are drawn.
 */
export const GROUP_WINDOW_MS = 5 * 60 * 1000;

export type GroupedMessage = {
  m: MessageVM;
  groupStart: boolean;
  groupEnd: boolean;
  /** Set only when the message opens a new calendar day. */
  dayLabel: string | null;
};

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

const sameAuthor = (a: MessageVM, b: MessageVM) =>
  a.isOwn === b.isOwn &&
  (a.author.authorProfileId ?? a.author.authorDisplayName) === (b.author.authorProfileId ?? b.author.authorDisplayName);

const withinWindow = (from: Date, to: Date) => {
  const gap = to.getTime() - from.getTime();
  return gap >= 0 && gap <= GROUP_WINDOW_MS;
};

/** Pure, deterministic, and independent of the clock passed in (testable). */
export function daySeparator(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const today = startOfDay(now).getTime();
  const day = startOfDay(date).getTime();
  const diffDays = Math.round((today - day) / 86_400_000);
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  return date.toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'long',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

export function groupMessages(messages: MessageVM[], now: Date = new Date()): GroupedMessage[] {
  return messages.map((m, i) => {
    const prev = messages[i - 1];
    const next = messages[i + 1];
    const at = new Date(m.createdAt);
    const newDay = !prev || !sameDay(new Date(prev.createdAt), at);
    const continuesPrev = !!prev && !newDay && sameAuthor(prev, m) && withinWindow(new Date(prev.createdAt), at);
    const continuesNext =
      !!next && sameDay(at, new Date(next.createdAt)) && sameAuthor(m, next) && withinWindow(at, new Date(next.createdAt));
    return {
      m,
      groupStart: !continuesPrev,
      groupEnd: !continuesNext,
      dayLabel: newDay ? daySeparator(m.createdAt, now) : null,
    };
  });
}
