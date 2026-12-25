import { Link } from '@tanstack/react-router';
import { CameraIcon, CheckIcon, Clock3Icon, ImageOffIcon, ShieldAlertIcon } from 'lucide-react';
import type { OnboardingState } from '@/contracts/models';
import { cn } from '@/lib/utils';
import {
  TEMPORARY_AVATAR_VARIANTS,
  compactRemainingTimeLabel,
  participationOf,
  remainingTimeLabel,
  temporaryAvatarImageSrc,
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

/**
 * Retrato humano difuminado aprobado como avatar temporal (assets locales en
 * `public/temporary-avatars/avatar-temporal-001.webp`..`050.webp`).
 * Nunca sustituye a una fotografía personal ni representa un perfil ficticio.
 */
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
  const id = variantId(variant);
  const src = temporaryAvatarImageSrc(variant);
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-brand-soft',
        sizeClass[size],
        className,
      )}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : `Avatar temporal ${id ?? 'elegido'}`}
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
    </span>
  );
}

/**
 * Selector mobile-first de retratos humanos difuminados aprobados como avatares
 * temporales. La persistencia pertenece a la operación de backend y nunca se
 * simula aquí.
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
    <fieldset className="space-y-2.5" disabled={disabled}>
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <legend className="text-sm font-semibold text-fg">{legend}</legend>
        <span className="text-[11.5px] font-medium text-fg-muted">Retratos temporales difuminados</span>
      </div>
      <div
        className="grid max-h-56 grid-cols-4 gap-2 overflow-y-auto rounded-xl border border-line bg-surface p-2 sm:grid-cols-6"
        role="group"
        aria-label="50 avatares temporales"
      >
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
                'relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-full p-0.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                selected ? 'ring-2 ring-brand ring-offset-2 ring-offset-surface' : 'hover:opacity-90',
                disabled && 'cursor-not-allowed opacity-50',
              )}
            >
              <TemporaryAvatarVisual variant={variant} size="md" className="h-full w-full" decorative />
              {selected && (
                <span className="absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-white shadow-e1" aria-hidden>
                  <CheckIcon className="h-2.5 w-2.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-[11.5px] leading-snug text-fg-muted">
        Estos retratos son avatares temporales para tu primera visita; no corresponden a perfiles reales ni sustituyen tu fotografía personal.
      </p>
    </fieldset>
  );
}

const MEANING = [
  'El avatar temporal está disponible durante tu primera visita (máximo 24 horas).',
  'Recargar la página no cuenta como visita nueva.',
  'Al regresar en una nueva sesión o vencer el plazo, necesitarás una foto personal para seguir participando.',
  'Tu foto personal original queda protegida y los demás la ven difuminada.',
];

/**
 * Elección de foto / avatar temporal: coloca «Subir mi fotografía» en primer
 * lugar y deja el avatar temporal como segunda opción clara y sin botones
 * redundantes.
 */
export function TemporaryAvatarChoicePanel({
  state,
  value,
  onSelect,
  disabled = false,
  showUploadOption = true,
}: {
  state: OnboardingState;
  value: number | null;
  onSelect: (variant: number) => void;
  disabled?: boolean;
  /** En `/incorporacion/foto` la subida ya es la tarjeta principal: ocultar para no duplicar CTA. */
  showUploadOption?: boolean;
}) {
  const temporary = temporaryAvatarOf(state);
  const current = value ?? temporary?.variant ?? null;
  return (
    <div className="space-y-3">
      {showUploadOption && (
        <section aria-labelledby="upload-photo-primary-title" className="space-y-3 rounded-2xl border border-brand/30 bg-surface p-4 shadow-e1">
          <div className="space-y-1">
            <span className="inline-flex rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-strong">
              Opción recomendada
            </span>
            <h2 id="upload-photo-primary-title" className="text-[16px] font-extrabold text-fg">
              Subir mi fotografía
            </h2>
            <p className="text-[13px] leading-relaxed text-fg-muted">
              Tu fotografía original es privada y los demás ven una versión difuminada. Te permite participar sin límite de tiempo.
            </p>
          </div>
          <Link
            to="/incorporacion/foto"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-strong"
          >
            <CameraIcon className="h-4 w-4" aria-hidden />
            Subir mi fotografía
          </Link>
        </section>
      )}

      <section aria-labelledby="temporary-avatar-title" className="space-y-3 rounded-2xl border border-line bg-surface-muted/40 p-4">
        <div className="flex items-start gap-3">
          <TemporaryAvatarVisual variant={current} size="lg" />
          <div className="min-w-0 flex-1">
            <span className="inline-flex rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-fg-muted">
              Segunda opción · Máx. 24 h
            </span>
            <h2 id="temporary-avatar-title" className="mt-1 text-[15px] font-bold text-fg">
              Usar un avatar temporal
            </h2>
            <ul className="mt-1.5 space-y-1 text-[12.5px] leading-relaxed text-fg-muted">
              {MEANING.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </div>
        </div>
        <TemporaryAvatarSelector value={current} onSelect={onSelect} disabled={disabled} />
      </section>
    </div>
  );
}

/**
 * Estado compacto de avatar temporal para el AppShell y el flujo de foto.
 * Diseñado mobile-first para 320–430 px sin desbordamiento del contador ni
 * coexistencia de estado activo y vencido.
 */
export function TemporaryAvatarStatus({
  state,
  hideUploadLink = false,
}: {
  state: OnboardingState | null | undefined;
  hideUploadLink?: boolean;
}) {
  const temporary = temporaryAvatarOf(state);
  if (!temporary) return null;
  const photoState = temporary.photoRequirementState;
  if (photoState === 'REAL_PHOTO' || photoState === 'LEGACY_UNOWNED') return null;

  if (photoState === 'TEMPORARY_AVATAR_EXPIRED') {
    return (
      <section
        role="status"
        className="flex flex-col gap-2.5 border-b border-warning/30 bg-warning-soft px-3.5 py-2.5 text-fg sm:flex-row sm:items-center sm:gap-3 sm:px-4"
      >
        <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
          <ShieldAlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-warning-strong sm:mt-0" aria-hidden />
          <p className="min-w-0 flex-1 break-words text-[13px] font-semibold leading-snug">
            Tu avatar temporal ha terminado. Puedes seguir leyendo, pero para participar necesitas subir una foto.
          </p>
        </div>
        {!hideUploadLink && (
          <Link
            to="/incorporacion/foto"
            className="inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand px-3 text-[13px] font-semibold text-white hover:bg-brand-strong sm:w-auto"
          >
            <CameraIcon className="h-4 w-4" aria-hidden />
            Subir mi fotografía
          </Link>
        )}
      </section>
    );
  }

  const remaining = remainingTimeLabel(temporary.remainingSeconds);
  const compactRemaining = compactRemainingTimeLabel(temporary.remainingSeconds);
  const isAvailable = photoState === 'TEMPORARY_AVATAR_AVAILABLE';

  return (
    <section
      role="status"
      className="flex flex-col gap-2 border-b border-brand/20 bg-brand-soft px-3.5 py-2.5 text-fg sm:flex-row sm:items-center sm:gap-3 sm:px-4"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <TemporaryAvatarVisual variant={temporary.variant} size="sm" />
        <p className="min-w-0 flex-1 break-words text-[12.5px] font-semibold leading-snug sm:text-[13px]">
          {isAvailable
            ? 'Puedes subir tu fotografía o elegir un avatar temporal para tu primera visita.'
            : remaining ?? 'Avatar temporal activo.'}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 sm:shrink-0 sm:justify-end">
        <span
          className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-surface/85 px-2 py-1 text-[11px] font-bold tabular-nums tracking-wide text-brand-strong"
          title={remaining ?? 'Avatar temporal'}
        >
          <Clock3Icon className="h-3 w-3 shrink-0" aria-hidden />
          <span className="truncate">{isAvailable ? 'Temporal' : compactRemaining ?? 'Temporal'}</span>
        </span>
        {!hideUploadLink && (
          <Link
            to="/incorporacion/foto"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-brand/30 bg-surface px-3 text-[12.5px] font-semibold text-fg hover:bg-surface-muted"
          >
            <CameraIcon className="h-3.5 w-3.5" aria-hidden />
            Subir mi fotografía
          </Link>
        )}
      </div>
    </section>
  );
}

/** Read-only accounts keep reading; only participation is closed. */
export function ReadOnlyNotice({
  state,
  hideUploadLink = false,
}: {
  state: OnboardingState | null | undefined;
  hideUploadLink?: boolean;
}) {
  const { participationBlocked, temporary } = participationOf(state);
  if (!participationBlocked) return null;
  if (
    temporary?.photoRequirementState === 'REAL_PHOTO' ||
    temporary?.photoRequirementState === 'TEMPORARY_AVATAR_AVAILABLE' ||
    temporary?.photoRequirementState === 'TEMPORARY_AVATAR_ACTIVE' ||
    temporary?.photoRequirementState === 'LEGACY_UNOWNED'
  ) return null;
  return (
    <section className="rounded-2xl border border-brand/30 bg-brand-soft p-4 text-fg" role="status">
      <div className="flex items-start gap-3">
        <ImageOffIcon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">Sube tu fotografía para seguir participando</p>
          <p className="mt-1 text-[13px] leading-relaxed">
            Tu avatar temporal ha terminado. Puedes seguir entrando y leyendo, pero no puedes enviar mensajes,
            publicar, comentar ni iniciar conversaciones privadas hasta que subas una fotografía personal.
          </p>
          {!hideUploadLink && (
            <Link
              to="/incorporacion/foto"
              className="mt-2.5 inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong"
            >
              <CameraIcon className="h-4 w-4" aria-hidden />
              Subir mi fotografía
            </Link>
          )}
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
