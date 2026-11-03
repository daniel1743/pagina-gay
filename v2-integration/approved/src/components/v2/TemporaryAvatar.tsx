import { Link } from '@tanstack/react-router';
import { CameraIcon, Clock3Icon, ImageOffIcon, ShieldAlertIcon } from 'lucide-react';
import type { OnboardingState, TemporaryAvatarVM } from '@/contracts/models';
import { cn } from '@/lib/utils';
import {
  TEMPORARY_AVATAR_VARIANTS,
  participationOf,
  remainingTimeLabel,
  temporaryAvatarArt,
  temporaryAvatarOf,
  variantId,
} from '@/v2/temporary-avatar';

type Size = 'sm' | 'md' | 'lg' | 'xl';

const sizeClass: Record<Size, string> = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
  xl: 'h-24 w-24',
};

function Shape({ family, tint }: { family: string; tint: string }) {
  const common = { fill: tint, stroke: '#2F6FED', strokeWidth: 2, strokeLinejoin: 'round' as const };
  switch (family) {
    case 'squircle':
      return <rect x="11" y="11" width="42" height="42" rx="15" {...common} />;
    case 'diamond':
      return <path d="M32 7 57 32 32 57 7 32Z" {...common} />;
    case 'shield':
      return <path d="M32 7 53 15v17c0 12-9 21-21 25-12-4-21-13-21-25V15Z" {...common} />;
    case 'drop':
      return <path d="M32 7c9 12 17 21 17 31a17 17 0 0 1-34 0C15 28 23 19 32 7Z" {...common} />;
    case 'hex':
      return <path d="M32 7 53 19v26L32 57 11 45V19Z" {...common} />;
    case 'star':
      return <path d="m32 7 7 17 18 2-14 12 4 18-15-10-15 10 4-18L7 26l18-2Z" {...common} />;
    case 'wave':
      return <path d="M8 40c8-14 16-14 24 0s16 14 24 0v13a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6Z" {...common} />;
    case 'arch':
      return <path d="M13 56V31a19 19 0 0 1 38 0v25Z" {...common} />;
    case 'petal':
      return <path d="M32 6c8 9 8 17 0 26-8-9-8-17 0-26Zm0 52c-8-9-8-17 0-26 8 9 8 17 0 26ZM6 32c9-8 17-8 26 0-9 8-17 8-26 0Zm52 0c-9 8-17 8-26 0 9-8 17-8 26 0Z" {...common} />;
    default:
      return <circle cx="32" cy="32" r="21" {...common} />;
  }
}

/** Server variant → deterministic placeholder. Never a photograph, never a remote asset. */
export function TemporaryAvatarVisual({
  variant,
  size = 'md',
  className,
  decorative = false,
}: {
  variant: number | null | undefined;
  size?: Size;
  className?: string;
  decorative?: boolean;
}) {
  const art = temporaryAvatarArt(variant);
  const id = variantId(variant);
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft', sizeClass[size], className)}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : `Avatar temporal ${id ?? 'elegido'}`}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden focusable="false">
        <rect width="64" height="64" rx="32" fill="#F5F8FF" />
        {art && <Shape family={art.family} tint={art.tint} />}
      </svg>
    </span>
  );
}

/**
 * 50 renderable choices. Selection is presentation state; persistence belongs
 * to the backend operation and is not simulated here.
 */
export function TemporaryAvatarSelector({
  value,
  onSelect,
  disabled = false,
  legend = 'Elige un avatar temporal',
}: {
  value: number | null;
  onSelect: (variant: number) => void;
  disabled?: boolean;
  legend?: string;
}) {
  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="text-sm font-semibold text-fg">{legend}</legend>
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10" role="group" aria-label="50 avatares temporales">
        {Array.from({ length: TEMPORARY_AVATAR_VARIANTS }, (_, index) => {
          const variant = index + 1;
          const id = variantId(variant);
          const selected = value === variant;
          return (
            <button
              key={variant}
              type="button"
              aria-label={`Avatar temporal ${id}`}
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => onSelect(variant)}
              className={cn(
                'rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                selected ? 'ring-2 ring-brand' : 'hover:bg-surface-muted',
                disabled && 'cursor-not-allowed opacity-50',
              )}
            >
              <TemporaryAvatarVisual variant={variant} size="sm" decorative />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

const MEANING = [
  'El avatar dura hasta 24 horas desde tu primer acceso.',
  'Después necesitarás una foto real para seguir participando.',
  'Podrás seguir entrando y leyendo aunque expire.',
  'El avatar no es una fotografía real.',
];

/** BOOTSTRAP without a photo: the owner choice between a temporary avatar and a real photo. */
export function TemporaryAvatarChoicePanel({
  state,
  value,
  onSelect,
  disabled = false,
}: {
  state: OnboardingState;
  value: number | null;
  onSelect: (variant: number) => void;
  disabled?: boolean;
}) {
  const temporary = temporaryAvatarOf(state);
  const current = value ?? temporary?.variant ?? null;
  return (
    <section aria-labelledby="temporary-avatar-title" className="space-y-3 rounded-2xl border border-brand/30 bg-brand-soft/40 p-4">
      <div className="flex items-start gap-3">
        <TemporaryAvatarVisual variant={current} size="lg" />
        <div className="min-w-0">
          <h2 id="temporary-avatar-title" className="text-[15px] font-bold text-fg">Puedes conocer Chactivo con un avatar temporal</h2>
          <ul className="mt-1 space-y-1 text-[13px] leading-relaxed text-fg-muted">
            {MEANING.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </div>
      </div>
      <TemporaryAvatarSelector value={current} onSelect={onSelect} disabled={disabled} />
      <div className="flex flex-wrap gap-2">
        <Link
          to="/incorporacion/foto"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong"
        >
          <CameraIcon className="h-4 w-4" aria-hidden />Subir mi foto
        </Link>
      </div>
      <p className="text-[12px] leading-snug text-fg-muted">
        El avatar temporal no sustituye a la foto real: sólo te permite participar mientras decides.
      </p>
    </section>
  );
}

/** Compact status used inside the app shell and the photo flow. */
export function TemporaryAvatarStatus({ state }: { state: OnboardingState | null | undefined }) {
  const temporary = temporaryAvatarOf(state);
  if (!temporary) return null;
  const photoState = temporary.photoRequirementState;
  if (photoState === 'REAL_PHOTO' || photoState === 'LEGACY_UNOWNED') return null;

  if (photoState === 'TEMPORARY_AVATAR_EXPIRED') {
    return (
      <section role="status" className="flex flex-wrap items-center gap-3 border-b border-brand/20 bg-surface-muted px-4 py-2.5 text-fg">
        <ShieldAlertIcon className="h-5 w-5 shrink-0" aria-hidden />
        <p className="min-w-0 flex-1 text-[13px] font-semibold leading-snug">
          Tu avatar temporal ha terminado. Puedes seguir leyendo, pero para participar necesitas subir una foto.
        </p>
        <Link to="/incorporacion/foto" className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3 text-[13px] font-semibold text-white hover:bg-brand-strong">
          <CameraIcon className="h-4 w-4" aria-hidden />Sube tu foto
        </Link>
      </section>
    );
  }

  const remaining = remainingTimeLabel(temporary.remainingSeconds);
  const isAvailable = photoState === 'TEMPORARY_AVATAR_AVAILABLE';
  return (
    <section role="status" className="flex flex-wrap items-center gap-3 border-b border-brand/20 bg-brand-soft px-4 py-2.5 text-fg">
      <TemporaryAvatarVisual variant={temporary.variant} size="sm" />
      <p className="min-w-0 flex-1 text-[13px] font-semibold leading-snug">
        {isAvailable
          ? 'Elige un avatar temporal para empezar. Después necesitarás una foto real para seguir participando.'
          : remaining ?? 'Avatar temporal activo.'}
      </p>
      <span className="inline-flex items-center gap-1 rounded-md bg-surface/70 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-brand">
        <Clock3Icon className="h-3 w-3" aria-hidden />Temporal
      </span>
      <Link to="/incorporacion/foto" className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-brand/30 bg-surface px-3 text-[13px] font-semibold text-fg hover:bg-surface-muted">
        <CameraIcon className="h-4 w-4" aria-hidden />Subir mi foto
      </Link>
    </section>
  );
}

/** Read-only accounts keep reading; only participation is closed. */
export function ReadOnlyNotice({ state }: { state: OnboardingState | null | undefined }) {
  const { participationBlocked, temporary } = participationOf(state);
  if (!participationBlocked) return null;
  if (
    temporary?.photoRequirementState === 'REAL_PHOTO' ||
    temporary?.photoRequirementState === 'TEMPORARY_AVATAR_AVAILABLE' ||
    temporary?.photoRequirementState === 'LEGACY_UNOWNED'
  ) return null;
  return (
    <section className="rounded-2xl border border-brand/30 bg-brand-soft p-4 text-fg" role="status">
      <div className="flex items-start gap-3">
        <ImageOffIcon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <div className="min-w-0">
          <p className="text-sm font-bold">Sube tu foto para seguir participando</p>
          <p className="mt-1 text-[13px] leading-relaxed">
            Tu avatar temporal ha terminado. Puedes seguir entrando y leyendo, pero no puedes enviar mensajes,
            publicar, comentar ni iniciar conversaciones privadas hasta que subas una foto real.
          </p>
          <Link to="/incorporacion/foto" className="mt-2 inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong">
            <CameraIcon className="h-4 w-4" aria-hidden />Subir mi foto
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Explains the private-contact rule without pretending the frontend decides it. */
export function PrivateContactPhotoNotice({ state }: { state: OnboardingState | null | undefined }) {
  const { privateBlocked, temporary } = participationOf(state);
  if (!privateBlocked || temporary?.photoRequirementState === 'REAL_PHOTO') return null;
  return (
    <p className="rounded-xl border border-line bg-surface-muted/60 px-3 py-2 text-[13px] leading-relaxed text-fg-muted" role="note">
      Para iniciar conversaciones privadas, completa tu perfil con una foto real.
    </p>
  );
}

export function temporaryAvatarVariantLabel(variant: number | null | undefined): string {
  return variantId(variant) ?? 'sin avatar';
}

export function temporaryAvatarStateLabel(temporary: TemporaryAvatarVM | null): string {
  return temporary?.photoRequirementState === 'TEMPORARY_AVATAR_ACTIVE'
    ? 'Avatar temporal activo'
    : temporary?.photoRequirementState === 'TEMPORARY_AVATAR_EXPIRED'
      ? 'Avatar temporal expirado'
      : 'Sin avatar temporal';
}
