import type {
  AuthSession,
  OnboardingState,
  PhotoRequirementState,
  SessionState,
  TemporaryAvatarVM,
} from '@/contracts/models';

/**
 * Presentation rules for the 24h temporary avatar.
 *
 * The server owns every decision this file reads: variant, start, expiry and
 * the participation flags. Nothing here starts a clock, stores a timer, or
 * upgrades a permission. When the additive server state is absent we keep the
 * previous presentation behaviour and let the adapter/server authorize.
 */

export const TEMPORARY_AVATAR_VARIANTS = 50;
export const TEMPORARY_AVATAR_LABEL = 'TEMPORARY_AVATAR';

const PHOTO_STATES: readonly PhotoRequirementState[] = [
  'REAL_PHOTO',
  'TEMPORARY_AVATAR_AVAILABLE',
  'TEMPORARY_AVATAR_ACTIVE',
  'TEMPORARY_AVATAR_EXPIRED',
  'LEGACY_UNOWNED',
];

const SESSION_STATES: readonly SessionState[] = [
  'SIGNED_OUT',
  'BLOCKED',
  'BOOTSTRAP',
  'ELIGIBLE',
  'READ_ONLY',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Validates the additive server object; a malformed payload is treated as absent. */
export function asTemporaryAvatar(value: unknown): TemporaryAvatarVM | null {
  if (!isRecord(value)) return null;
  const state = value.photoRequirementState;
  if (typeof state !== 'string' || !PHOTO_STATES.includes(state as PhotoRequirementState)) return null;
  const photoRequirementState = state as PhotoRequirementState;
  const variant = numberOrNull(value.variant);
  const label =
    value.label === 'TEMPORARY_AVATAR' || value.label === 'LEGACY_UNOWNED' || value.label === 'REAL_PHOTO'
      ? value.label
      : photoRequirementState === 'LEGACY_UNOWNED'
        ? 'LEGACY_UNOWNED'
        : photoRequirementState === 'REAL_PHOTO'
          ? 'REAL_PHOTO'
          : TEMPORARY_AVATAR_LABEL;
  return {
    photoRequirementState,
    label,
    variant: variant !== null && variant >= 1 && variant <= TEMPORARY_AVATAR_VARIANTS ? Math.trunc(variant) : null,
    startedAt: stringOrNull(value.startedAt),
    expiresAt: stringOrNull(value.expiresAt),
    remainingSeconds: numberOrNull(value.remainingSeconds),
    canParticipatePublic: value.canParticipatePublic === true,
    canInitiatePrivate: value.canInitiatePrivate === true,
  };
}

export function temporaryAvatarOf(state: OnboardingState | null | undefined): TemporaryAvatarVM | null {
  if (!state) return null;
  return asTemporaryAvatar(state.temporaryAvatar ?? null);
}

export function sessionStateOf(state: OnboardingState | null | undefined): SessionState | null {
  const value = state?.sessionState;
  return typeof value === 'string' && SESSION_STATES.includes(value as SessionState) ? (value as SessionState) : null;
}

/**
 * The effective presentation status. The auth adapter may still report
 * `bootstrap` while `onboarding.getState` already carries the server's
 * sessionState; when it does, the server's value wins for presentation.
 */
export function effectiveSessionStatus(
  status: AuthSession['status'],
  onboarding: OnboardingState | null | undefined,
): AuthSession['status'] {
  switch (sessionStateOf(onboarding)) {
    case 'READ_ONLY':
      return 'read_only';
    case 'ELIGIBLE':
      return 'eligible';
    case 'BLOCKED':
      return 'blocked';
    case 'BOOTSTRAP':
      return 'bootstrap';
    case 'SIGNED_OUT':
      return 'signed_out';
    default:
      return status;
  }
}

export type ParticipationPresentation = {
  temporary: TemporaryAvatarVM | null;
  /** True only when the server explicitly says the account cannot participate. */
  participationBlocked: boolean;
  /** True when the server explicitly says this account cannot start private contact. */
  privateBlocked: boolean;
  canParticipate: boolean;
  canInitiatePrivate: boolean;
};

/**
 * Absent additive state is not evidence of anything: it never grants a
 * permission and it never invents a block. Explicit `false` wins.
 */
export function participationOf(state: OnboardingState | null | undefined): ParticipationPresentation {
  const temporary = temporaryAvatarOf(state);
  const session = sessionStateOf(state);
  // AVAILABLE has not started the clock; EXPIRED has finished it; LEGACY is not
  // an account at all. Only ACTIVE (and REAL_PHOTO) may participate.
  const temporaryBlocksParticipation =
    temporary !== null &&
    (temporary.photoRequirementState === 'TEMPORARY_AVATAR_AVAILABLE' ||
      temporary.photoRequirementState === 'TEMPORARY_AVATAR_EXPIRED' ||
      temporary.photoRequirementState === 'LEGACY_UNOWNED');
  const explicitBlock =
    state?.canParticipate === false ||
    session === 'READ_ONLY' ||
    session === 'BLOCKED' ||
    temporaryBlocksParticipation;
  const explicitPrivateBlock =
    state?.canInitiatePrivate === false ||
    (temporary !== null && temporary.photoRequirementState !== 'REAL_PHOTO');
  return {
    temporary,
    participationBlocked: explicitBlock,
    privateBlocked: explicitPrivateBlock,
    canParticipate: !explicitBlock,
    canInitiatePrivate: !explicitPrivateBlock,
  };
}

export type ChatPhotoEligibilityState = 'REAL_PHOTO' | 'TEMPORARY_AVATAR_ACTIVE' | 'NO_PHOTO';

export type PhotoRequiredNoticeContent = Readonly<{
  code: 'PHOTO_REQUIRED';
  title: string;
  description: string;
  ctaLabel: string;
  ctaTo: '/incorporacion/foto';
}>;

export const PHOTO_REQUIRED_NOTICE: PhotoRequiredNoticeContent = Object.freeze({
  code: 'PHOTO_REQUIRED',
  title: 'Necesitas una fotografía para participar',
  description: 'Sube una fotografía de perfil para poder escribir y enviar mensajes en el chat.',
  ctaLabel: 'Subir mi fotografía',
  ctaTo: '/incorporacion/foto',
});

export type ChatPhotoGate = Readonly<{
  state: ChatPhotoEligibilityState;
  blocked: boolean;
  notice: PhotoRequiredNoticeContent | null;
}>;

/**
 * Deriva el estado de elegibilidad fotográfica para el compositor del chat
 * estrictamente a partir del estado server-side (`onboarding`) y la validación
 * de visita (`visitAllowed`). Nunca habilita envío por cuenta propia.
 */
export function chatPhotoGateOf(
  state: OnboardingState | null | undefined,
  visitAllowed = true,
): ChatPhotoGate {
  if (!state) return { state: 'REAL_PHOTO', blocked: false, notice: null };
  const participation = participationOf(state);
  const temporary = participation.temporary;

  if (temporary?.photoRequirementState === 'REAL_PHOTO') {
    return { state: 'REAL_PHOTO', blocked: false, notice: null };
  }

  if (
    temporary?.photoRequirementState === 'TEMPORARY_AVATAR_ACTIVE' &&
    visitAllowed &&
    !participation.participationBlocked
  ) {
    return { state: 'TEMPORARY_AVATAR_ACTIVE', blocked: false, notice: null };
  }

  const missingRealPhoto =
    !visitAllowed ||
    state.stage === 'photo' ||
    temporary?.photoRequirementState === 'TEMPORARY_AVATAR_EXPIRED' ||
    temporary?.photoRequirementState === 'TEMPORARY_AVATAR_AVAILABLE' ||
    temporary?.photoRequirementState === 'LEGACY_UNOWNED' ||
    (participation.participationBlocked && !state.photoVersion);

  if (missingRealPhoto) {
    return {
      state: 'NO_PHOTO',
      blocked: true,
      notice: PHOTO_REQUIRED_NOTICE,
    };
  }

  return { state: 'REAL_PHOTO', blocked: false, notice: null };
}

/** Normaliza errores de elegibilidad fotográfica del servidor a `PHOTO_REQUIRED`. */
export function isPhotoRequiredFailure(error: { code: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === 'ONBOARDING_REQUIRED' || error.code === 'PHOTO_PROCESSING' || error.code === 'PHOTO_FAILED') {
    return true;
  }
  return typeof error.message === 'string' && /foto|fotograf|avatar temporal/i.test(error.message);
}

/** A temporary avatar is a placeholder, never a real photograph. */
export function isTemporaryAvatar(state: OnboardingState | null | undefined): boolean {
  const temporary = temporaryAvatarOf(state);
  return temporary !== null && temporary.photoRequirementState !== 'REAL_PHOTO' && temporary.photoRequirementState !== 'LEGACY_UNOWNED';
}

export function variantId(variant: number | null | undefined): string | null {
  if (variant === null || variant === undefined || !Number.isInteger(variant)) return null;
  if (variant < 1 || variant > TEMPORARY_AVATAR_VARIANTS) return null;
  return `temp-${String(variant).padStart(2, '0')}`;
}

/**
 * Ruta pública al retrato humano difuminado aprobado por Daniel para el avatar
 * temporal (assets en `public/temporary-avatars/avatar-temporal-001.webp`..`050.webp`).
 * Nunca sustituye a la foto personal ni representa un perfil real.
 */
export function temporaryAvatarImageSrc(variant: number | null | undefined): string {
  const safe =
    variant !== null && variant !== undefined && Number.isInteger(variant) && variant >= 1 && variant <= TEMPORARY_AVATAR_VARIANTS
      ? variant
      : 1;
  return `/temporary-avatars/avatar-temporal-${String(safe).padStart(3, '0')}.webp`;
}

/** 10 silhouette families × 5 approved blue tints = 50 renderable variants (legacy metadata). */
export const TEMPORARY_AVATAR_FAMILIES = [
  'circle', 'squircle', 'diamond', 'shield', 'drop',
  'hex', 'star', 'wave', 'arch', 'petal',
] as const;
export type TemporaryAvatarFamily = (typeof TEMPORARY_AVATAR_FAMILIES)[number];

export const TEMPORARY_AVATAR_TINTS = ['#E8F1FF', '#D6E6FF', '#BED6FF', '#9CC1FF', '#7AAEFF'] as const;

export function temporaryAvatarArt(variant: number | null | undefined): {
  family: TemporaryAvatarFamily;
  tint: string;
  id: string | null;
} | null {
  if (variant === null || variant === undefined || !Number.isInteger(variant)) return null;
  if (variant < 1 || variant > TEMPORARY_AVATAR_VARIANTS) return null;
  const index = variant - 1;
  return {
    family: TEMPORARY_AVATAR_FAMILIES[Math.floor(index / TEMPORARY_AVATAR_TINTS.length)] ?? 'circle',
    tint: TEMPORARY_AVATAR_TINTS[index % TEMPORARY_AVATAR_TINTS.length] ?? TEMPORARY_AVATAR_TINTS[0],
    id: variantId(variant),
  };
}

/**
 * Renders the server-provided remaining time. It never computes a start time
 * and never writes the result back to storage.
 */
export function remainingTimeLabel(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return null;
  if (seconds <= 0) return 'El periodo temporal ha terminado.';
  const totalMinutes = Math.floor(seconds / 60);
  if (totalMinutes < 1) return 'Queda menos de 1 min de avatar temporal.';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `Queda ${minutes} min de avatar temporal.`;
  return `Quedan ${hours} h ${minutes} min de avatar temporal.`;
}

/** Etiqueta compacta para pills/contadores en pantallas de 320–430 px sin desbordamiento. */
export function compactRemainingTimeLabel(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return null;
  if (seconds <= 0) return 'Vencido';
  const totalMinutes = Math.floor(seconds / 60);
  if (totalMinutes < 1) return '< 1 min';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}
