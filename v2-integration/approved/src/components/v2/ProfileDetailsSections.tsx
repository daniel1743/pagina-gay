import { useEffect, useRef, useState } from 'react';
import {
  BanIcon,
  FlagIcon,
  HeartIcon,
  InfoIcon,
  MessageCircleIcon,
  MoreHorizontalIcon,
  StarIcon,
  TagIcon,
  UserPlusIcon,
  UserRoundIcon,
  XIcon,
} from 'lucide-react';
import type { EntryProfileVM, ProfileVM } from '@/contracts/models';
import { PRACTICE_PREFERENCES, PROFILE_TAGS, type EntryProfileData } from '@/v2/entry-profile';
import { displayComunaName } from '@/v2/comunas-chile';
import { cn } from '@/lib/utils';

const PRACTICE_LABEL_BY_VALUE: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(PRACTICE_PREFERENCES.map((item) => [item.value, item.label])),
);

const TAG_LABEL_BY_VALUE: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(PROFILE_TAGS.map((item) => [item.value, item.label])),
);

export const COMING_SOON_TITLE = 'Disponible próximamente';
export const COMING_SOON_MESSAGE = 'Estamos preparando esta función para activarla muy pronto.';

export function resolvePreferenceLabels(practices: readonly string[] | null | undefined): string[] {
  if (!Array.isArray(practices) || practices.length === 0) return [];
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const raw of practices) {
    if (typeof raw !== 'string') continue;
    const key = raw.trim();
    const label = PRACTICE_LABEL_BY_VALUE[key];
    if (label && !seen.has(label)) {
      seen.add(label);
      labels.push(label);
    }
  }
  return labels;
}

export function resolveProfileTags({
  presence,
  isNew,
  city,
  entryProfile,
  selectedTags,
}: {
  presence?: ProfileVM['presence'];
  isNew?: boolean;
  city?: string | null;
  entryProfile?: EntryProfileVM | null;
  selectedTags?: readonly string[] | null;
}): Array<{ key: string; label: string; tone: 'online' | 'new' | 'neutral' }> {
  const tags: Array<{ key: string; label: string; tone: 'online' | 'new' | 'neutral' }> = [];
  const seenLabels = new Set<string>();

  const pushTag = (key: string, label: string, tone: 'online' | 'new' | 'neutral') => {
    const clean = label.trim();
    if (!clean) return;
    const norm = clean.toLowerCase();
    if (seenLabels.has(norm)) return;
    seenLabels.add(norm);
    tags.push({ key, label: clean, tone });
  };

  if (presence === 'online') {
    pushTag('online', 'En línea', 'online');
  }
  if (isNew === true) {
    pushTag('new', 'Nuevo', 'new');
  }
  if (Array.isArray(selectedTags)) {
    for (const raw of selectedTags) {
      if (typeof raw !== 'string') continue;
      const label = TAG_LABEL_BY_VALUE[raw.trim()];
      if (label) pushTag(`tag:${raw.trim()}`, label, 'neutral');
    }
  }
  if (typeof entryProfile?.orientation === 'string' && entryProfile.orientation.trim()) {
    pushTag(`orientation:${entryProfile.orientation.trim()}`, entryProfile.orientation.trim(), 'neutral');
  }
  if (
    typeof entryProfile?.genderIdentity === 'string'
    && entryProfile.genderIdentity.trim()
    && entryProfile.genderIdentity.trim() !== 'Prefiero no indicar'
  ) {
    pushTag(`gender:${entryProfile.genderIdentity.trim()}`, entryProfile.genderIdentity.trim(), 'neutral');
  }
  const comuna = displayComunaName(city);
  if (comuna) {
    pushTag(`comuna:${comuna}`, comuna, 'neutral');
  }

  return tags;
}

/**
 * Compatibilidad para tests/imports previos de etiquetas discretas.
 */
export const resolveDiscreteTags = resolveProfileTags;

/**
 * Acciones visuales del perfil público / ajeno (CHACTIVO_PROFILE_PUBLIC_PRESENTATION_R2).
 * - Acciones principales: Enviar al Inbox (primaria), Agregar a favoritos, Solicitar amistad.
 * - Acciones de seguridad dentro de menú secundario de opciones: Reportar y Bloquear.
 * - No ejecuta acciones, no guarda datos, no usa localStorage ni abre modales funcionales falsos.
 * - Al pulsar cualquiera de los 5 botones muestra un aviso elegante "Disponible próximamente".
 */
export function ProfilePublicActions() {
  const [noticeFor, setNoticeFor] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const triggerComingSoon = (actionLabel: string) => {
    setMenuOpen(false);
    setNoticeFor(actionLabel);
  };

  return (
    <div className="space-y-3" data-profile-public-actions>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="button"
          aria-disabled="true"
          onClick={() => triggerComingSoon('Enviar al Inbox')}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:w-auto"
        >
          <MessageCircleIcon className="h-4 w-4 shrink-0" aria-hidden />
          Enviar al Inbox
        </button>

        <button
          type="button"
          aria-disabled="true"
          onClick={() => triggerComingSoon('Agregar a favoritos')}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-fg transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:w-auto"
        >
          <HeartIcon className="h-4 w-4 shrink-0 text-brand" aria-hidden />
          Agregar a favoritos
        </button>

        <button
          type="button"
          aria-disabled="true"
          onClick={() => triggerComingSoon('Solicitar amistad')}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-fg transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:w-auto"
        >
          <UserPlusIcon className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
          Solicitar amistad
        </button>

        <div ref={menuRef} className="relative sm:ml-auto">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Más opciones de seguridad"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:w-auto"
          >
            <MoreHorizontalIcon className="h-4 w-4 shrink-0" aria-hidden />
            <span className="sm:sr-only">Más opciones</span>
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Opciones de seguridad"
              data-profile-safety-menu
              className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-e2"
            >
              <button
                type="button"
                role="menuitem"
                aria-disabled="true"
                onClick={() => triggerComingSoon('Reportar')}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-fg transition-colors hover:bg-surface-muted"
              >
                <FlagIcon className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
                Reportar
              </button>
              <button
                type="button"
                role="menuitem"
                aria-disabled="true"
                onClick={() => triggerComingSoon('Bloquear')}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-danger transition-colors hover:bg-danger/10"
              >
                <BanIcon className="h-4 w-4 shrink-0" aria-hidden />
                Bloquear
              </button>
            </div>
          )}
        </div>
      </div>

      {noticeFor && (
        <div
          role="status"
          aria-live="polite"
          data-coming-soon-notice
          className="flex items-start gap-2.5 rounded-xl border border-brand/20 bg-brand-soft/60 px-3.5 py-2.5 text-left"
        >
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-fg">
              {COMING_SOON_TITLE}
              <span className="font-normal text-fg-muted"> · {noticeFor}</span>
            </p>
            <p className="mt-0.5 text-[12.5px] leading-snug text-fg-muted">{COMING_SOON_MESSAGE}</p>
          </div>
          <button
            type="button"
            aria-label="Cerrar aviso"
            onClick={() => setNoticeFor(null)}
            className="rounded-lg p-1 text-fg-muted transition-colors hover:bg-surface/80 hover:text-fg"
          >
            <XIcon className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Tarjeta unificada de presentación del perfil:
 * 1. Sobre mí (bloque principal con descripción existente)
 * 2. Preferencias (pills discretos con preferencias reales existentes)
 * 3. Etiquetas (pills discretos con atributos reales existentes)
 *
 * Nunca inventa datos. Si falta un dato en perfil propio muestra estado vacío elegante;
 * en perfil ajeno oculta la sección para evitar grandes espacios vacíos.
 */
export function ProfileDetailsSections({
  bio,
  city,
  presence,
  isNew,
  entryProfile,
  extraPractices,
  selectedTags,
  profileDetails,
  isOwnProfile = false,
}: {
  bio: string | null | undefined;
  city?: string | null;
  presence?: ProfileVM['presence'];
  isNew?: boolean;
  entryProfile?: EntryProfileVM | null;
  extraPractices?: readonly string[] | null;
  selectedTags?: readonly string[] | null;
  profileDetails?: Partial<Pick<EntryProfileData, 'age' | 'heightCm' | 'weightKg' | 'ethnicity' | 'bodyType' | 'relationshipStatus' | 'meetingPlace' | 'hivStatus' | 'lastHivTestDate'>> | null;
  isOwnProfile?: boolean;
}) {
  const cleanBio = typeof bio === 'string' ? bio.trim() : '';
  const mergedPractices = [
    ...(entryProfile?.practices ?? []),
    ...(extraPractices ?? []),
  ];
  const preferences = resolvePreferenceLabels(mergedPractices);
  const tags = resolveProfileTags({ presence, isNew, city, entryProfile, selectedTags });

  const cleanText = (v: string | null | undefined) =>
    typeof v === 'string' && v.trim() && v.trim() !== 'Prefiero no indicar' ? v.trim() : null;

  const attributeChips: Array<{ label: string; value: string }> = [];
  if (typeof profileDetails?.age === 'number') attributeChips.push({ label: 'Edad', value: `${profileDetails.age} años` });
  if (typeof profileDetails?.heightCm === 'number') attributeChips.push({ label: 'Altura', value: `${profileDetails.heightCm} cm` });
  if (typeof profileDetails?.weightKg === 'number') attributeChips.push({ label: 'Peso', value: `${profileDetails.weightKg} kg` });
  const eth = cleanText(profileDetails?.ethnicity);
  if (eth) attributeChips.push({ label: 'Etnia', value: eth });
  const body = cleanText(profileDetails?.bodyType);
  if (body) attributeChips.push({ label: 'Cuerpo', value: body });
  const rel = cleanText(profileDetails?.relationshipStatus);
  if (rel) attributeChips.push({ label: 'Relación', value: rel });
  const place = cleanText(profileDetails?.meetingPlace);
  if (place) attributeChips.push({ label: 'Encuentro', value: place });
  const hiv = cleanText(profileDetails?.hivStatus);
  if (hiv) attributeChips.push({ label: 'VIH', value: hiv });
  if (profileDetails?.lastHivTestDate) attributeChips.push({ label: 'Última prueba', value: profileDetails.lastHivTestDate });

  const showAbout = cleanBio.length > 0 || attributeChips.length > 0 || isOwnProfile;
  const showPreferences = preferences.length > 0 || isOwnProfile;
  const showTags = tags.length > 0 || isOwnProfile;

  if (!showAbout && !showPreferences && !showTags) return null;

  return (
    <div
      data-profile-details-sections
      className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-e1"
    >
      {showAbout && (
        <section
          aria-labelledby="profile-about-title"
          data-profile-section="about"
          className="p-5 sm:p-6"
        >
          <h2 id="profile-about-title" className="flex items-center gap-2 text-[15.5px] font-bold text-fg">
            <UserRoundIcon className="h-4 w-4 text-fg-muted" aria-hidden />
            Sobre mí
          </h2>
          {cleanBio ? (
            <blockquote
              data-profile-bio
              className="mt-3 rounded-r-xl border-l-[3px] border-brand/55 bg-brand-soft/25 px-4 py-3 font-serif text-[16.5px] italic leading-[1.65] tracking-[0.01em] text-fg whitespace-pre-line break-words sm:text-[17.5px]"
            >
              {cleanBio}
            </blockquote>
          ) : attributeChips.length === 0 ? (
            <p className="mt-2 text-[13.5px] leading-relaxed text-fg-muted">
              Aún no has agregado una descripción. Puedes completarla desde Editar perfil.
            </p>
          ) : null}
          {attributeChips.length > 0 && (
            <dl className="mt-4 flex flex-wrap gap-2" aria-label="Detalles del perfil">
              {attributeChips.map((item) => (
                <div
                  key={item.label}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-muted/70 px-3 py-1 text-[12.5px]"
                >
                  <dt className="font-medium text-fg-muted">{item.label}:</dt>
                  <dd className="font-semibold text-fg">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}

      {showPreferences && (
        <section
          aria-labelledby="profile-preferences-title"
          data-profile-section="preferences"
          className="p-5 sm:p-6"
        >
          <h2 id="profile-preferences-title" className="flex items-center gap-2 text-[15.5px] font-bold text-fg">
            <StarIcon className="h-4 w-4 text-fg-muted" aria-hidden />
            Preferencias
          </h2>
          {preferences.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Preferencias registradas">
              {preferences.map((label) => (
                <li
                  key={label}
                  className="inline-flex items-center rounded-full border border-brand/15 bg-brand-soft/75 px-3 py-1 text-[13px] font-medium text-fg"
                >
                  {label}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[13.5px] leading-relaxed text-fg-muted">
              Aún no has indicado preferencias. Puedes elegirlas desde Editar perfil.
            </p>
          )}
        </section>
      )}

      {showTags && (
        <section
          aria-labelledby="profile-tags-title"
          data-profile-section="tags"
          className="p-5 sm:p-6"
        >
          <h2 id="profile-tags-title" className="flex items-center gap-2 text-[15.5px] font-bold text-fg">
            <TagIcon className="h-4 w-4 text-fg-muted" aria-hidden />
            Etiquetas
          </h2>
          {tags.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Etiquetas del perfil" data-profile-discrete-tags>
              {tags.map((tag) => (
                <li
                  key={tag.key}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-medium',
                    tag.tone === 'online' && 'border-success/25 bg-success/10 text-success',
                    tag.tone === 'new' && 'border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-500/30 dark:bg-pink-500/15 dark:text-pink-300',
                    tag.tone === 'neutral' && 'border-brand/15 bg-brand-soft/65 text-fg',
                  )}
                >
                  {tag.tone === 'online' && <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />}
                  {tag.label}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[13.5px] leading-relaxed text-fg-muted">
              Tus etiquetas aparecerán aquí cuando completes tu comuna, orientación o identidad en Editar perfil.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
