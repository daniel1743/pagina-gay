/**
 * Presentación de tiempo del chat. Sólo formatea `createdAt` que ya viene en el
 * contrato: no hay zona horaria inventada, ni "hace un momento", ni contadores.
 */

const clock = new Intl.DateTimeFormat('es-CL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dayMonth = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short' });

/**
 * Decorative identity colour; conveys no role or presence. Uses the text-safe
 * (`-strong`) variants so every author name reaches 4,5:1 at 13,5 px.
 */
export function authorNameTone(identity: string): string {
  let hash = 0;
  for (const character of identity) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return ['text-success-strong', 'text-warning-strong', 'text-accent-strong', 'text-brand'][hash % 4]!;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Hora del mensaje; cadena vacía si la fecha no es válida (nunca "Invalid Date"). */
export function formatClock(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : clock.format(d);
}

/**
 * Marca de tiempo de una fila de lista: la hora si es de hoy, el día si es de
 * otro día. Se deriva de la fecha real del último mensaje entregado.
 */
export function formatListTimestamp(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return startOfDay(d) === startOfDay(now) ? clock.format(d) : dayMonth.format(d);
}

/** Vista previa de una fila de lista: el texto real o la etiqueta de lo que existe. */
export function previewOf(last: { content: string | null; media: unknown } | null | undefined): string {
  if (!last) return '';
  if (last.content) return last.content;
  return last.media ? 'Imagen' : '';
}
