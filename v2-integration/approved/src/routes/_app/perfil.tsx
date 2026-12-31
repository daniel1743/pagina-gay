import { useEffect, useId, useState, type ReactNode } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import {
  BanIcon, BellIcon, ChevronRightIcon, EyeIcon, LockIcon, MapPinIcon, PaletteIcon, ShieldCheckIcon, StarIcon, Trash2Icon, UserCogIcon,
} from 'lucide-react';
import type { OwnProfileVM, PhotoPresentation, TemporaryAvatarVM } from '@/contracts/models';
import { ResourceView } from '@/components/v2/ResourceView';
import { PageContainer, PhotoAvatar } from '@/components/v2/views';
import { Menu } from '@/components/v2/ui/Menu';
import { useOp } from '@/v2/runtime';
import { privateHead } from '@/v2/seo';
import { displayComunaName } from '@/v2/comunas-chile';
import { useEntryProfile } from '@/v2/entry-profile';
import { ProfileEditor } from '@/components/v2/ProfileEditor';
import { ProfileDetailsSections } from '@/components/v2/ProfileDetailsSections';
import { RoleStickerBadge } from '@/components/v2/RoleStickerBadge';
import { TemporaryAvatarVisual } from '@/components/v2/TemporaryAvatar';
import { temporaryAvatarOf } from '@/v2/temporary-avatar';
import { cn } from '@/lib/utils';
import { devReviewActive, ReviewProfile } from 'virtual:chactivo-review';

export const Route = createFileRoute('/_app/perfil')({ head: () => privateHead('Mi perfil'), component: OwnProfile });

const reviewFull = devReviewActive();

type Tab = 'fotos' | 'comentarios' | 'opin' | 'reacciones';
/** Only Fotos has contract data; the other tabs render as pending (no invented lists). */
const TABS: { id: Tab; label: string; ready: boolean }[] = [
  { id: 'fotos', label: 'Fotos', ready: true },
  { id: 'comentarios', label: 'Comentarios', ready: false },
  { id: 'opin', label: 'Mis OPIN', ready: false },
  { id: 'reacciones', label: 'Reacciones', ready: false },
];

function useBlobUrl(blob: Blob | null, identity: string) {
  const [state, setState] = useState<{ identity: string; url: string } | null>(null);
  useEffect(() => {
    if (!blob) { setState(null); return; }
    const url = URL.createObjectURL(blob);
    setState({ identity, url });
    return () => URL.revokeObjectURL(url);
  }, [blob, identity]);
  return state?.identity === identity && blob ? state.url : null;
}

/** Own main photo tile: blurred presentation through the photo port only. */
function MainPhotoTile({ photo, name }: { photo: PhotoPresentation; name: string }) {
  const navigate = useNavigate();
  return (
    <div className="relative aspect-square overflow-hidden rounded-2xl bg-surface-muted">
      {photo.kind === 'blurred' ? <BlurredFill photo={photo} name={name} /> : (
        <div className="absolute inset-0 grid place-items-center text-4xl font-bold text-fg-subtle" aria-hidden>{name.slice(0, 1).toUpperCase()}</div>
      )}
      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-chrome/75 px-1.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
        <StarIcon className="h-3 w-3" aria-hidden />Principal
      </span>
      <div className="absolute right-2 top-2">
        <Menu label="Opciones de la foto" variant="overlay"
          items={[{ label: 'Cambiar foto principal', onSelect: () => void navigate({ to: '/incorporacion/foto' }) }]} />
      </div>
      {photo.kind === 'blurred' && (
        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-chrome/75 px-1.5 py-0.5 text-[11px] font-semibold text-white">
          <LockIcon className="h-3 w-3" aria-hidden />Otros la ven desenfocada
        </span>
      )}
    </div>
  );
}
function BlurredFill({ photo, name }: { photo: Extract<PhotoPresentation, { kind: 'blurred' }>; name: string }) {
  const blob = useOp('photo.readBlurred', { presentationHandle: photo.presentationHandle, photoVersion: photo.photoVersion }, [photo.presentationHandle, photo.photoVersion]);
  const url = useBlobUrl(blob.data, `${blob.scopeRevision}:${photo.photoVersion}:${photo.presentationHandle}`);
  return <div role="img" aria-label={photo.alt || name} className="absolute inset-0">{url && <img src={url} alt="" className="h-full w-full object-cover" />}</div>;
}

function Header({ p, refresh, temporary }: { p: OwnProfileVM; refresh: () => void; temporary: TemporaryAvatarVM | null }) {
  const comuna = displayComunaName(p.city);
  const roleStickerValue = p.roleBadge ?? (p.entryProfile?.shareRoleBadge ? p.entryProfile.role : null);
  const showTemporary = p.photo.kind === 'none' && temporary !== null
    && temporary.photoRequirementState !== 'REAL_PHOTO'
    && temporary.photoRequirementState !== 'LEGACY_UNOWNED';
  return (
    <div className="space-y-5 rounded-2xl border border-line bg-surface p-5 shadow-e1 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="relative shrink-0 self-center sm:self-start" data-profile-avatar-slot>
          {showTemporary
            ? <TemporaryAvatarVisual variant={temporary?.variant} size="xl" />
            : <PhotoAvatar photo={p.photo} name={p.displayName} size="xl" />}
          {showTemporary && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand">
              Temporal
            </span>
          )}
          {p.presence === 'online' && <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-surface bg-success" aria-label="En línea" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2" data-profile-name-row>
            <h1 className="text-[28px] font-extrabold leading-9 tracking-[-0.7px] text-fg sm:text-[30px]">{p.displayName}</h1>
            <RoleStickerBadge role={roleStickerValue} />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-fg-muted">
            {comuna && <span className="inline-flex items-center gap-1"><MapPinIcon className="h-4 w-4" aria-hidden />{comuna}</span>}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <ProfileEditor profile={p} refresh={refresh} variant="primary" />
        {p.canOpenProfile
          ? <Link to="/u/$personId" params={{ personId: p.id }} className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-fg hover:bg-surface-muted"><EyeIcon className="h-4 w-4" aria-hidden />Ver como otros</Link>
          : <button type="button" disabled title="Pendiente de habilitación" className="inline-flex h-11 cursor-not-allowed items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-fg opacity-60"><EyeIcon className="h-4 w-4" aria-hidden />Ver como otros</button>}
      </div>
    </div>
  );
}

/**
 * A segmented FILTER, not a tab set: no section below is a panel owned by these
 * buttons (`aria-controls` has no target, and only Fotos has contract data).
 * It stays a labelled group of toggle buttons instead of faking tab semantics.
 */
export function ProfileTabs({ tab, setTab, includePending = false }: { tab: Tab; setTab: (t: Tab) => void; includePending?: boolean }) {
  const noteId = useId();
  const tabs = includePending ? TABS : TABS.filter((t) => t.ready);
  const pending = tabs.filter((t) => !t.ready);
  return (
    <div>
      <div role="group" aria-label="Contenido del perfil" className="no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-surface-muted p-1">
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} disabled={!t.ready} title={t.ready ? undefined : 'Pendiente de habilitación'}
            aria-describedby={t.ready ? undefined : noteId}
            onClick={() => setTab(t.id)}
            className={cn('whitespace-nowrap rounded-lg px-3 py-1.5 text-[13.5px] font-semibold transition-colors',
              tab === t.id ? 'bg-surface text-fg shadow-e1' : 'text-fg-muted hover:text-fg', !t.ready && 'cursor-not-allowed opacity-50 hover:text-fg-muted')}>
            {t.label}
          </button>
        ))}
      </div>
      {/* Un botón apagado no recibe foco: el `title` no llega a quien navega con
          teclado ni a un lector de pantalla. El motivo se dice, y se enlaza. */}
      {pending.length > 0 && (
        <p id={noteId} className="mt-2 text-[13px] text-fg-muted">
          {`${new Intl.ListFormat('es', { type: 'conjunction' }).format(pending.map((t) => t.label))} se habilitarán cuando el servicio esté disponible.`}
        </p>
      )}
    </div>
  );
}

type SettingRow = { label: string; hint: string; icon: ReactNode; section: 'privacidad' | 'notificaciones' | 'bloqueos' | 'apariencia' | 'seguridad' | 'cuenta'; danger?: boolean };
const SETTINGS: SettingRow[] = [
  { label: 'Privacidad', hint: 'Quién ve tu perfil, fotos y presencia', icon: <LockIcon className="h-5 w-5" />, section: 'privacidad' },
  { label: 'Notificaciones', hint: 'Push, correo y qué te avisamos', icon: <BellIcon className="h-5 w-5" />, section: 'notificaciones' },
  { label: 'Apariencia', hint: 'Tema claro, oscuro o el del sistema', icon: <PaletteIcon className="h-5 w-5" />, section: 'apariencia' },
  { label: 'Personas bloqueadas', hint: 'Revisa o desbloquea', icon: <BanIcon className="h-5 w-5" />, section: 'bloqueos' },
  { label: 'Seguridad y verificación', hint: 'Contraseña, sesiones y verificación', icon: <ShieldCheckIcon className="h-5 w-5" />, section: 'seguridad' },
  // El subtítulo describe de qué trata la fila; no anuncia mecánica. La baja
  // existe como presentación revisable, pero todavía no ejecuta ninguna
  // operación (ver /ajustes/cuenta).
  { label: 'Eliminar cuenta', hint: 'Cerrar la cuenta y qué ocurre con tus datos', icon: <Trash2Icon className="h-5 w-5" />, section: 'cuenta', danger: true },
];

/** Bloque de ajustes del perfil. Exportado para poder probarlo sin montar la página entera. */
export function ProfileSettings() {
  const row = 'flex min-h-[70px] w-full items-center gap-3 px-4 py-3.5 text-left';
  return (
    <section aria-labelledby="ajustes-title">
      <h2 id="ajustes-title" className="mb-3 flex items-center gap-2 text-[17px] font-bold text-fg"><UserCogIcon className="h-5 w-5" aria-hidden />Ajustes</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-e1">
        {SETTINGS.map((s) => {
          const inner = (
            <>
              <span className={cn('shrink-0', s.danger ? 'text-danger' : 'text-fg-muted')} aria-hidden>{s.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-semibold text-fg">{s.label}</span>
                <span className="block text-[12.5px] text-fg-muted">{s.hint}</span>
              </span>
              <ChevronRightIcon className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
            </>
          );
          return (
            <li key={s.label}>
              <Link to="/ajustes/$section" params={{ section: s.section }} className={cn(row, 'transition-colors hover:bg-surface-muted')}>{inner}</Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function OwnProfile() {
  if (reviewFull && ReviewProfile) return <ReviewProfile />;
  return <OwnProfileReal />;
}

function OwnProfileReal() {
  const me = useOp('profile.getOwn', undefined as never);
  const onboarding = useOp('onboarding.getState', undefined as never);
  const temporary = temporaryAvatarOf(onboarding.data);
  const localEntry = useEntryProfile(me.data?.id);
  const [tab, setTab] = useState<Tab>('fotos');
  return (
    <PageContainer className="max-w-6xl">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <ResourceView resource={me} empty={{ title: 'Perfil no disponible' }}>
            {(p) => (
              <div className="space-y-6">
                <Header p={p} refresh={me.retry} temporary={temporary} />
                <ProfileDetailsSections
                  bio={p.bio}
                  city={p.city}
                  presence={p.presence}
                  isNew={p.isNew}
                  entryProfile={p.entryProfile}
                  extraPractices={localEntry?.practices}
                  selectedTags={localEntry?.tags}
                  profileDetails={localEntry}
                  isOwnProfile
                />
                <ProfileTabs tab={tab} setTab={setTab} />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  <div className="max-w-[240px]">
                    <MainPhotoTile photo={p.photo} name={p.displayName} />
                  </div>
                </div>
              </div>
            )}
          </ResourceView>
        </div>
        <aside className="lg:pt-1"><ProfileSettings /></aside>
      </div>
    </PageContainer>
  );
}
