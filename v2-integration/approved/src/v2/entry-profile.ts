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
  | 'solo_chat_por_ahora'
  | 'amigos_con_derecho'
  | 'solo_sexo'
  | 'sexo_mas_seguro'
  | 'condones'
  | 'a_pelo'
  | 'oral'
  | 'besos'
  | 'juego_previo'
  | 'beso_negro'
  | 'dedos'
  | 'garganta_profunda'
  | 'fisting'
  | 'aspero'
  | 'bondage'
  | 'fetiche'
  | 'juego_de_roles'
  | 'juguetes'
  | 'lucha'
  | 'nalgadas'
  | 'escupitajo'
  | 'lluvia_dorada'
  | 'grabando'
  | 'trio'
  | 'orgias'
  | 'cuckold'
  | 'masturbador';

/** Prácticas actualmente aceptadas por el allowlist de /api/profile/update en servidor. */
export const SERVER_PRACTICE_VALUES: ReadonlySet<string> = new Set([
  'solo_sexo_oral',
  'solo_penetracion',
  'besos_caricias',
  'conversacion_previa',
  'solo_chat_por_ahora',
]);

export const PRACTICE_PREFERENCES: readonly Readonly<{ value: PracticePreference; label: string }>[] = [
  { value: 'solo_sexo_oral', label: 'Solo sexo oral' },
  { value: 'solo_penetracion', label: 'Solo penetración' },
  { value: 'besos_caricias', label: 'Besos y caricias' },
  { value: 'conversacion_previa', label: 'Conversación previa' },
  { value: 'solo_chat_por_ahora', label: 'Solo chat por ahora' },
  { value: 'amigos_con_derecho', label: 'Amigos con derecho' },
  { value: 'solo_sexo', label: 'Solo sexo' },
  { value: 'sexo_mas_seguro', label: 'Sexo más seguro' },
  { value: 'condones', label: 'Condones' },
  { value: 'a_pelo', label: 'A pelo' },
  { value: 'oral', label: 'Oral' },
  { value: 'besos', label: 'Besos' },
  { value: 'juego_previo', label: 'Juego previo' },
  { value: 'beso_negro', label: 'Beso negro' },
  { value: 'dedos', label: 'Dedos' },
  { value: 'garganta_profunda', label: 'Garganta profunda' },
  { value: 'fisting', label: 'Fisting' },
  { value: 'aspero', label: 'Áspero' },
  { value: 'bondage', label: 'Bondage' },
  { value: 'fetiche', label: 'Fetiche' },
  { value: 'juego_de_roles', label: 'Juego de roles' },
  { value: 'juguetes', label: 'Juguetes' },
  { value: 'lucha', label: 'Lucha' },
  { value: 'nalgadas', label: 'Nalgadas' },
  { value: 'escupitajo', label: 'Escupitajo' },
  { value: 'lluvia_dorada', label: 'Lluvia dorada' },
  { value: 'grabando', label: 'Grabando' },
  { value: 'trio', label: 'Trío' },
  { value: 'orgias', label: 'Orgías' },
  { value: 'cuckold', label: 'Cuckold' },
  { value: 'masturbador', label: 'Masturbador' },
];

export type ProfileTag =
  | 'anfitrion'
  | 'visitante'
  | 'buscando'
  | 'discreto'
  | 'anonimo'
  | 'casado'
  | 'poliamoroso'
  | 'dominante'
  | 'sumiso'
  | 'flexible'
  | 'macho'
  | 'femboy'
  | 'bato'
  | 'dotado'
  | 'circuncision'
  | 'gamer'
  | 'exhibicionista'
  | 'voyerista'
  | 'cerdo'
  | 'puerco'
  | 'cuero'
  | 'latex'
  | 'lenceria'
  | 'calcetines';

export const PROFILE_TAGS: readonly Readonly<{ value: ProfileTag; label: string }>[] = [
  { value: 'anfitrion', label: 'Anfitrión' },
  { value: 'visitante', label: 'Visitante' },
  { value: 'buscando', label: 'Buscando' },
  { value: 'discreto', label: 'Discreto' },
  { value: 'anonimo', label: 'Anónimo' },
  { value: 'casado', label: 'Casado' },
  { value: 'poliamoroso', label: 'Poliamoroso' },
  { value: 'dominante', label: 'Dominante' },
  { value: 'sumiso', label: 'Sumiso' },
  { value: 'flexible', label: 'Flexible' },
  { value: 'macho', label: 'Macho' },
  { value: 'femboy', label: 'Femboy' },
  { value: 'bato', label: 'Bato' },
  { value: 'dotado', label: 'Dotado' },
  { value: 'circuncision', label: 'Circuncisión' },
  { value: 'gamer', label: 'Gamer' },
  { value: 'exhibicionista', label: 'Exhibicionista' },
  { value: 'voyerista', label: 'Voyerista' },
  { value: 'cerdo', label: 'Cerdo' },
  { value: 'puerco', label: 'Puerco' },
  { value: 'cuero', label: 'Cuero' },
  { value: 'latex', label: 'Látex' },
  { value: 'lenceria', label: 'Lencería' },
  { value: 'calcetines', label: 'Calcetines' },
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

export const ETHNICITY_OPTIONS: readonly string[] = [
  'Latino',
  'Blanco / Caucásico',
  'Negro / Afrodescendiente',
  'Mestizo / Mixto',
  'Asiático',
  'Asiático del Sur / Indio',
  'Árabe / Medio Oriente',
  'Indígena / Pueblos originarios',
  'Isleño del Pacífico',
  'Otro',
  'Prefiero no indicar',
];

export const BODY_TYPE_OPTIONS: readonly string[] = [
  'Delgado',
  'Atlético / En forma',
  'Promedio',
  'Musculoso',
  'Corpulento / Grande',
  'Rellenito / Con curvas',
  'Oso / Peludo',
  'Prefiero no indicar',
];

export const RELATIONSHIP_STATUS_OPTIONS: readonly string[] = [
  'Soltero',
  'En pareja',
  'Relación abierta',
  'Casado',
  'Comprometido',
  'Poliamoroso',
  'Saliendo con alguien',
  'Prefiero no indicar',
];

export const MEETING_PLACE_OPTIONS: readonly string[] = [
  'Mi lugar',
  'Tu lugar',
  'Mi lugar o tu lugar',
  'Hotel / Motel',
  'Prefiero no indicar',
];

export const HIV_STATUS_OPTIONS: readonly string[] = [
  'Negativo',
  'Negativo, en PrEP',
  'Positivo',
  'Positivo, indetectable',
  'Prefiero no indicar',
];

export type EntryProfileData = Readonly<{
  comunaCut: string;
  comunaNombre: string;
  role: SexualRole | null;
  practices: readonly PracticePreference[];
  tags: readonly ProfileTag[];
  orientation: string | null;
  genderIdentity: string | null;
  age?: number | null;
  heightCm?: number | null;
  weightKg?: number | null;
  ethnicity?: string | null;
  bodyType?: string | null;
  relationshipStatus?: string | null;
  meetingPlace?: string | null;
  hivStatus?: string | null;
  lastHivTestDate?: string | null;
  shareRoleBadge: boolean;
  updatedAt: string;
}>;

const STORAGE_PREFIX = 'chactivo:v2:entry-profile:';
const CHANGE_EVENT = 'chactivo:entry-profile-changed';

const VALID_ROLES = new Set<string>(SEXUAL_ROLES.map((r) => r.value));
const VALID_PRACTICES = new Set<string>(PRACTICE_PREFERENCES.map((p) => p.value));
const VALID_TAGS = new Set<string>(PROFILE_TAGS.map((t) => t.value));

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
    const tags = Array.isArray(parsed.tags)
      ? parsed.tags.filter((item): item is ProfileTag => typeof item === 'string' && VALID_TAGS.has(item))
      : [];
    const orientation = typeof parsed.orientation === 'string' && parsed.orientation.trim() ? parsed.orientation.trim().slice(0, 60) : null;
    const genderIdentity = typeof parsed.genderIdentity === 'string' && parsed.genderIdentity.trim() ? parsed.genderIdentity.trim().slice(0, 60) : null;
    const cleanOpt = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 60) : null);
    const cleanNum = (v: unknown, min: number, max: number) =>
      typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? Math.round(v) : null;
    const age = cleanNum(parsed.age, 18, 99);
    const heightCm = cleanNum(parsed.heightCm, 120, 230);
    const weightKg = cleanNum(parsed.weightKg, 35, 250);
    const ethnicity = cleanOpt(parsed.ethnicity);
    const bodyType = cleanOpt(parsed.bodyType);
    const relationshipStatus = cleanOpt(parsed.relationshipStatus);
    const meetingPlace = cleanOpt(parsed.meetingPlace);
    const hivStatus = cleanOpt(parsed.hivStatus);
    const lastHivTestDate = typeof parsed.lastHivTestDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastHivTestDate)
      ? parsed.lastHivTestDate
      : null;
    const shareRoleBadge = parsed.shareRoleBadge === true;
    const updatedAt = typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString();
    return {
      comunaCut: comuna.cut,
      comunaNombre: comuna.nombre,
      role,
      practices,
      tags,
      orientation,
      genderIdentity,
      age,
      heightCm,
      weightKg,
      ethnicity,
      bodyType,
      relationshipStatus,
      meetingPlace,
      hivStatus,
      lastHivTestDate,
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
