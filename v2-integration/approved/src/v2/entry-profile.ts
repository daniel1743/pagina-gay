import { useSyncExternalStore } from 'react';
import { findComunaByCut, parseComunaFromCity, type ComunaChile } from './comunas-chile';

export type SexualRole =
  | 'activo'
  | 'pasivo'
  | 'versatil'
  | 'versatil_activo'
  | 'versatil_pasivo'
  | 'sin_preferencia';

export const SEXUAL_ROLES: readonly Readonly<{ value: SexualRole; label: string; shortLabel: string }>[] = [
  { value: 'activo', label: 'Activo', shortLabel: 'Activo' },
  { value: 'pasivo', label: 'Pasivo', shortLabel: 'Pasivo' },
  { value: 'versatil', label: 'Versátil', shortLabel: 'Versátil' },
  { value: 'versatil_activo', label: 'Versátil activo', shortLabel: 'Vers. activo' },
  { value: 'versatil_pasivo', label: 'Versátil pasivo', shortLabel: 'Vers. pasivo' },
  { value: 'sin_preferencia', label: 'Sin preferencia', shortLabel: 'Sin pref.' },
];

export type PracticePreference =
  | 'solo_sexo_oral'
  | 'solo_penetracion'
  | 'besos_caricias'
  | 'conversacion_previa'
  | 'solo_chat_por_ahora';

export const PRACTICE_PREFERENCES: readonly Readonly<{ value: PracticePreference; label: string }>[] = [
  { value: 'solo_sexo_oral', label: 'Solo sexo oral' },
  { value: 'solo_penetracion', label: 'Solo penetración' },
  { value: 'besos_caricias', label: 'Besos y caricias' },
  { value: 'conversacion_previa', label: 'Conversación previa' },
  { value: 'solo_chat_por_ahora', label: 'Solo chat por ahora' },
];

export const ORIENTATION_EXAMPLES: readonly string[] = [
  'Gay',
  'Bisexual',
  'Pansexual',
  'Queer',
  'Curioso / explorando',
];

export const GENDER_IDENTITY_OPTIONS: readonly string[] = [
  'Hombre cis',
  'Hombre trans',
  'No binario',
  'Género fluido',
  'Prefiero no indicar',
];

export type EntryProfileData = Readonly<{
  comunaCut: string;
  comunaNombre: string;
  role: SexualRole | null;
  practices: readonly PracticePreference[];
  orientation: string | null;
  genderIdentity: string | null;
  shareRoleBadge: boolean;
  updatedAt: string;
}>;

const STORAGE_PREFIX = 'chactivo:v2:entry-profile:';
const CHANGE_EVENT = 'chactivo:entry-profile-changed';

const VALID_ROLES = new Set<string>(SEXUAL_ROLES.map((r) => r.value));
const VALID_PRACTICES = new Set<string>(PRACTICE_PREFERENCES.map((p) => p.value));

const cache = new Map<string, EntryProfileData | null>();

function storageKey(profileId: string): string {
  return `${STORAGE_PREFIX}${profileId}`;
}

function parseStored(raw: string | null): EntryProfileData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    const comunaCut = typeof parsed.comunaCut === 'string' ? parsed.comunaCut : '';
    const comuna = findComunaByCut(comunaCut);
    const role = typeof parsed.role === 'string' && VALID_ROLES.has(parsed.role) ? (parsed.role as SexualRole) : null;
    if (!comuna) return null;
    const practices = Array.isArray(parsed.practices)
      ? parsed.practices.filter((item): item is PracticePreference => typeof item === 'string' && VALID_PRACTICES.has(item))
      : [];
    const orientation = typeof parsed.orientation === 'string' && parsed.orientation.trim() ? parsed.orientation.trim().slice(0, 60) : null;
    const genderIdentity = typeof parsed.genderIdentity === 'string' && parsed.genderIdentity.trim() ? parsed.genderIdentity.trim().slice(0, 60) : null;
    const shareRoleBadge = parsed.shareRoleBadge === true;
    const updatedAt = typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString();
    return {
      comunaCut: comuna.cut,
      comunaNombre: comuna.nombre,
      role,
      practices,
      orientation,
      genderIdentity,
      shareRoleBadge,
      updatedAt,
    };
  } catch {
    return null;
  }
}

export function readEntryProfile(profileId: string | null | undefined): EntryProfileData | null {
  if (!profileId || typeof window === 'undefined') return null;
  if (cache.has(profileId)) return cache.get(profileId) ?? null;
  try {
    const data = parseStored(window.localStorage.getItem(storageKey(profileId)));
    cache.set(profileId, data);
    return data;
  } catch {
    return null;
  }
}

export function writeEntryProfile(profileId: string, data: Omit<EntryProfileData, 'updatedAt'>): EntryProfileData {
  const saved: EntryProfileData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  cache.set(profileId, saved);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey(profileId), JSON.stringify(saved));
      window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { profileId } }));
    } catch {
      /* storage unavailable */
    }
  }
  return saved;
}

export function roleLabelOf(role: SexualRole | null | undefined): string | null {
  if (!role) return null;
  return SEXUAL_ROLES.find((r) => r.value === role)?.label ?? null;
}

export function roleShortLabelOf(role: SexualRole | null | undefined): string | null {
  if (!role) return null;
  return SEXUAL_ROLES.find((r) => r.value === role)?.shortLabel ?? null;
}

/**
 * Devuelve el rol compartido para mostrar junto al nombre en mensajes y lista de
 * personas sólo cuando el usuario dio consentimiento explícito (`shareRoleBadge`).
 * Nota: la persistencia compartida entre usuarios distintos requiere columnas/proyección
 * en `public.profiles` y `person_card()` (pendiente de autorización SQL).
 */
export function sharedRoleBadgeForProfile(profileId: string | null | undefined): string | null {
  const data = readEntryProfile(profileId);
  if (!data || !data.shareRoleBadge) return null;
  return roleShortLabelOf(data.role);
}

export function resolvedComunaForProfile(profileId: string | null | undefined, serverCity: string | null | undefined): ComunaChile | null {
  const local = readEntryProfile(profileId);
  if (local) return findComunaByCut(local.comunaCut);
  return parseComunaFromCity(serverCity);
}

export function hasCompletedEntryProfile(profileId: string | null | undefined, serverCity: string | null | undefined): boolean {
  const local = readEntryProfile(profileId);
  if (!local) return false;
  return Boolean(findComunaByCut(local.comunaCut) || parseComunaFromCity(serverCity));
}

function subscribeEntryProfile(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => {
    cache.clear();
    callback();
  };
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function useEntryProfile(profileId: string | null | undefined): EntryProfileData | null {
  return useSyncExternalStore(
    subscribeEntryProfile,
    () => readEntryProfile(profileId),
    () => null,
  );
}
