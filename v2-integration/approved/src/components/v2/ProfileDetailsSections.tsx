import { FileTextIcon, SlidersHorizontalIcon } from 'lucide-react';
import type { EntryProfileVM, ProfileVM } from '@/contracts/models';
import { PRACTICE_PREFERENCES } from '@/v2/entry-profile';
import { cn } from '@/lib/utils';

const PRACTICE_LABEL_BY_VALUE: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(PRACTICE_PREFERENCES.map((item) => [item.value, item.label])),
);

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

export function resolveDiscreteTags({
  presence,
  isNew,
  entryProfile,
}: {
  presence?: ProfileVM['presence'];
  isNew?: boolean;
  entryProfile?: EntryProfileVM | null;
}): Array<{ key: string; label: string; tone: 'online' | 'new' | 'neutral' }> {
  const tags: Array<{ key: string; label: string; tone: 'online' | 'new' | 'neutral' }> = [];
  if (presence === 'online') {
    tags.push({ key: 'online', label: 'En línea', tone: 'online' });
  }
  if (isNew === true) {
    tags.push({ key: 'new', label: 'Nuevo', tone: 'new' });
  }
  const orientation = typeof entryProfile?.orientation === 'string' ? entryProfile.orientation.trim() : '';
  if (orientation) {
    tags.push({ key: `orientation:${orientation}`, label: orientation, tone: 'neutral' });
  }
  const genderIdentity = typeof entryProfile?.genderIdentity === 'string' ? entryProfile.genderIdentity.trim() : '';
  if (genderIdentity && genderIdentity !== 'Prefiero no indicar') {
    tags.push({ key: `gender:${genderIdentity}`, label: genderIdentity, tone: 'neutral' });
  }
  return tags;
}

/**
 * Etiquetas visuales discretas del perfil.
 * Renderiza únicamente datos existentes del servidor (presencia, badge Nuevo,
 * orientación e identidad de género propias cuando existan). Nunca inventa datos
 * ni muestra información de contacto o dirección exacta.
 */
export function ProfileDiscreteTags({
  presence,
  isNew,
  entryProfile,
  align = 'left',
}: {
  presence?: ProfileVM['presence'];
  isNew?: boolean;
  entryProfile?: EntryProfileVM | null;
  align?: 'left' | 'responsive-center';
}) {
  const tags = resolveDiscreteTags({ presence, isNew, entryProfile });
  if (tags.length === 0) return null;

  return (
    <ul
      aria-label="Etiquetas del perfil"
      data-profile-discrete-tags
      className={cn(
        'mt-2.5 flex flex-wrap gap-1.5',
        align === 'responsive-center' && 'justify-center sm:justify-start',
      )}
    >
      {tags.map((tag) => (
        <li
          key={tag.key}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium leading-5',
            tag.tone === 'online' && 'border-success/25 bg-success/10 text-success',
            tag.tone === 'new' && 'border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-500/30 dark:bg-pink-500/15 dark:text-pink-300',
            tag.tone === 'neutral' && 'border-line bg-surface-muted/70 text-fg-muted',
          )}
        >
          {tag.tone === 'online' && <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />}
          {tag.label}
        </li>
      ))}
    </ul>
  );
}

/**
 * Secciones visuales estructuradas de perfil ("Sobre mí" y "Preferencias").
 * - Usa únicamente datos existentes del perfil.
 * - En perfil propio muestra estado vacío limpio si falta bio o preferencias.
 * - En "Ver como otros" oculta secciones sin datos para no inventar información.
 * - No incluye acciones de Fase 2 (amistad, me gusta, mensajes ni chat privado).
 */
export function ProfileDetailsSections({
  bio,
  entryProfile,
  isOwnProfile = false,
}: {
  bio: string | null | undefined;
  entryProfile?: EntryProfileVM | null;
  isOwnProfile?: boolean;
}) {
  const cleanBio = typeof bio === 'string' ? bio.trim() : '';
  const preferences = resolvePreferenceLabels(entryProfile?.practices);

  const showAbout = cleanBio.length > 0 || isOwnProfile;
  const showPreferences = preferences.length > 0 || isOwnProfile;

  if (!showAbout && !showPreferences) return null;

  return (
    <div
      data-profile-details-sections
      className={cn(
        'grid gap-4',
        showAbout && showPreferences ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1',
      )}
    >
      {showAbout && (
        <section
          aria-labelledby="profile-about-title"
          data-profile-section="about"
          className="rounded-2xl border border-line bg-surface p-5 shadow-e1"
        >
          <h2 id="profile-about-title" className="flex items-center gap-2 text-[15px] font-bold text-fg">
            <FileTextIcon className="h-4 w-4 text-fg-muted" aria-hidden />
            Sobre mí
          </h2>
          {cleanBio ? (
            <p className="mt-2.5 whitespace-pre-line break-words text-[14.5px] leading-relaxed text-fg">
              {cleanBio}
            </p>
          ) : (
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-fg-muted">
              Aún no has agregado una descripción. Puedes completarla desde Editar perfil.
            </p>
          )}
        </section>
      )}

      {showPreferences && (
        <section
          aria-labelledby="profile-preferences-title"
          data-profile-section="preferences"
          className="rounded-2xl border border-line bg-surface p-5 shadow-e1"
        >
          <h2 id="profile-preferences-title" className="flex items-center gap-2 text-[15px] font-bold text-fg">
            <SlidersHorizontalIcon className="h-4 w-4 text-fg-muted" aria-hidden />
            Preferencias
          </h2>
          {preferences.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Preferencias registradas">
              {preferences.map((label) => (
                <li
                  key={label}
                  className="inline-flex items-center rounded-full border border-line bg-surface-muted/70 px-3 py-1 text-[12.5px] font-medium text-fg"
                >
                  {label}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-fg-muted">
              Aún no has indicado preferencias. Puedes elegirlas desde Editar perfil.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
