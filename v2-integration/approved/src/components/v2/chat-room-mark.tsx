import {
  ClapperboardIcon,
  CoffeeIcon,
  DumbbellIcon,
  HashIcon,
  MapPinIcon,
  MessagesSquareIcon,
  MusicIcon,
  PlaneIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Marca de una sala: tesela de color + icono, como el prototipo.
 *
 * El contrato (`RoomVM`) sólo trae `id`, `title` y `description`: **no hay
 * icono de sala**. Esta marca es por tanto decoración estable, no un dato:
 * el tema se deduce del título/identificador y sólo sirve para que dos salas
 * no se vean idénticas en la lista. Nunca se anuncia a lectores de pantalla
 * (`aria-hidden`) ni se usa para clasificar o filtrar nada.
 */

type Tone = 'brand' | 'main' | 'info' | 'accent' | 'warning' | 'success';

const TILE: Record<Tone, string> = {
  main: 'bg-brand text-white',
  brand: 'bg-brand-soft text-brand',
  info: 'bg-info-soft text-info',
  accent: 'bg-accent-soft text-accent',
  warning: 'bg-warning-soft text-warning',
  success: 'bg-success-soft text-success',
};

const SIZE = {
  sm: 'h-9 w-9 rounded-xl [&>svg]:h-5 [&>svg]:w-5',
  md: 'h-11 w-11 rounded-xl [&>svg]:h-5 [&>svg]:w-5',
  lg: 'h-12 w-12 rounded-xl [&>svg]:h-6 [&>svg]:w-6',
} as const;

const THEMED: Array<{ match: RegExp; icon: LucideIcon; tone: Tone }> = [
  { match: /santiago|mapa|ciudad|barrio/, icon: MapPinIcon, tone: 'info' },
  { match: /amistad|conocer|social|gente/, icon: UsersIcon, tone: 'accent' },
  { match: /treinta|30|adult|mayores/, icon: CoffeeIcon, tone: 'warning' },
  { match: /m[uú]sica|music/, icon: MusicIcon, tone: 'brand' },
  { match: /deporte|gimnasio|f[uú]tbol|ejercicio/, icon: DumbbellIcon, tone: 'success' },
  { match: /cine|pel[ií]cula|series/, icon: ClapperboardIcon, tone: 'accent' },
  { match: /viaje|viajar|mundo|rutas/, icon: PlaneIcon, tone: 'info' },
  { match: /general|principal|bienvenida|comunidad/, icon: MessagesSquareIcon, tone: 'main' },
];

/** Reparto estable para títulos sin tema reconocible: mismo id → misma tesela, siempre. */
const FALLBACK: Array<{ icon: LucideIcon; tone: Tone }> = [
  { icon: HashIcon, tone: 'accent' },
  { icon: MessagesSquareIcon, tone: 'brand' },
  { icon: UsersIcon, tone: 'info' },
  { icon: HashIcon, tone: 'success' },
];

function roomMark(title: string, id: string): { icon: LucideIcon; tone: Tone } {
  const haystack = `${title} ${id}`.toLowerCase();
  const themed = THEMED.find((t) => t.match.test(haystack));
  if (themed) return { icon: themed.icon, tone: themed.tone };
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 9973;
  return FALLBACK[hash % FALLBACK.length]!;
}

export function RoomMark({ title, id, size = 'md' }: { title: string; id: string; size?: keyof typeof SIZE }) {
  const { icon: Icon, tone } = roomMark(title, id);
  return (
    <span aria-hidden className={cn('flex shrink-0 items-center justify-center', SIZE[size], TILE[tone])}>
      <Icon />
    </span>
  );
}
