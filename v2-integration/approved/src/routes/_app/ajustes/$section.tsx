import { useEffect, useId, useRef } from 'react';
import { useCapability } from '@/v2/capability';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { BanIcon, BellIcon, ChevronRightIcon, LockIcon, MoonIcon } from 'lucide-react';
import { ResourceView } from '@/components/v2/ResourceView';
import { Switch } from '@/components/v2/ui/FormControls';
import { PageContainer, PersonRow, WithRules } from '@/components/v2/views';
import { useApp, useMutation, useOp } from '@/v2/runtime';
import { privateHead } from '@/v2/seo';
import { cn } from '@/lib/utils';
import { BlockAction } from '@/components/v2/SafetyActions';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { NotificationSettings } from '@/components/v2/notifications/NotificationOptIn';

const SECTIONS = { privacidad: 'Privacidad', notificaciones: 'Notificaciones', bloqueos: 'Bloqueos', apariencia: 'Apariencia' } as const;
type Section = keyof typeof SECTIONS;

const SECTION_DETAILS: Record<Section, { title: string; description: string }> = {
  privacidad: { title: 'Privacidad', description: 'Tú decides qué compartes, quién lo ve y quién puede ponerse en contacto contigo.' },
  notificaciones: { title: 'Notificaciones', description: 'Gestiona el permiso del navegador y revisa cómo se organiza tu actividad.' },
  bloqueos: { title: 'Personas bloqueadas', description: 'Las personas bloqueadas no pueden escribirte ni interactuar contigo.' },
  apariencia: { title: 'Apariencia', description: 'Personaliza la apariencia de Chactivo en este dispositivo.' },
};

const SECTION_ICONS = { privacidad: LockIcon, notificaciones: BellIcon, bloqueos: BanIcon, apariencia: MoonIcon } as const;

export const Route = createFileRoute('/_app/ajustes/$section')({
  beforeLoad: ({ params }) => { if (!(params.section in SECTIONS)) throw notFound(); },
  head: () => privateHead('Ajustes'),
  component: Settings,
});

function Privacy() {
  const prefs = useOp('preferences.get', undefined as never);
  const update = useMutation('preferences.updatePrivacy');
  const canUpdate = useCapability('preferences.updatePrivacy').allowed;
  const noteId = useId();
  // Leer las preferencias sin poder cambiarlas es un estado real (y el único que
  // verá nadie mientras `preferences.updatePrivacy` siga sin certificar): tres
  // interruptores apagados sin motivo se leen como una pantalla rota.
  const readOnly = !canUpdate;
  return (
    <ResourceView resource={prefs} empty={{ title: 'Sin preferencias' }}>
      {(p) => (
        <div className="divide-y divide-line rounded-2xl border border-line bg-surface px-4">
          {update.error && <FormAlert tone="error" title={update.error.message} />}
          {readOnly && (
            <div id={noteId} className="py-3.5">
              <FormAlert tone="info" title="Todavía no puedes cambiar estas preferencias" />
              <p className="mt-2 text-[13px] leading-relaxed text-fg-muted">El servicio de privacidad aún no está certificado. Los interruptores muestran tu estado actual y se podrán cambiar cuando lo esté.</p>
            </div>
          )}
          <Switch label="Ocultarme en Personas" checked={p.hiddenFromDiscovery} disabled={!canUpdate || update.pending} describedBy={readOnly ? noteId : undefined} onChange={(v) => { void update.run({ patch: { hiddenFromDiscovery: v, showOnlineStatus: p.showOnlineStatus, allowPrivateRequests: p.allowPrivateRequests } }).then(() => prefs.retry()); }} />
          <Switch label="Mostrar cuando estoy en línea" checked={p.showOnlineStatus} disabled={!canUpdate || update.pending} describedBy={readOnly ? noteId : undefined} onChange={(v) => { void update.run({ patch: { hiddenFromDiscovery: p.hiddenFromDiscovery, showOnlineStatus: v, allowPrivateRequests: p.allowPrivateRequests } }).then(() => prefs.retry()); }} />
          <Switch label="Recibir solicitudes de chat" checked={p.allowPrivateRequests} disabled={!canUpdate || update.pending} describedBy={readOnly ? noteId : undefined} onChange={(v) => { void update.run({ patch: { hiddenFromDiscovery: p.hiddenFromDiscovery, showOnlineStatus: p.showOnlineStatus, allowPrivateRequests: v } }).then(() => prefs.retry()); }} />
        </div>
      )}
    </ResourceView>
  );
}

function Blocked() {
  return (
    <WithRules>{(rules) => <BlockedList limit={rules.pageLimitMax} />}</WithRules>
  );
}
function BlockedList({ limit }: { limit: number }) {
  const list = useOp('safety.listBlocked', { cursor: null, limit });
  return (
    <ResourceView resource={list} empty={{ title: 'No has bloqueado a nadie' }}>
      {(p) => <div className="divide-y divide-line rounded-2xl border border-line bg-surface px-4">{p.items.map((x) => <div key={x.id}><PersonRow p={x} /><div className="px-4 pb-3"><BlockAction profileId={x.id} unblock refresh={list.retry} /></div></div>)}</div>}
    </ResourceView>
  );
}

function Appearance() {
  const { theme, toggleTheme } = useApp();
  return <div className="divide-y divide-line rounded-2xl border border-line bg-surface px-4"><Switch label="Tema oscuro" description="Sólo en este dispositivo y sesión." checked={theme === 'dark'} onChange={toggleTheme} /></div>;
}

function Settings() {
  const { section } = Route.useParams() as { section: Section };
  const details = SECTION_DETAILS[section];
  return (
    <PageContainer className="max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="grid gap-8 md:grid-cols-[220px_minmax(0,1fr)]">
        <SettingsNav section={section} />
        <main className="min-w-0" aria-labelledby="settings-section-title">
          <section className="space-y-8">
            <div>
              <h2 id="settings-section-title" className="text-2xl font-extrabold tracking-tight text-fg">{details.title}</h2>
              <p className="mt-1 text-[15px] text-fg-muted">{details.description}</p>
            </div>
            <div className="min-w-0">
              {section === 'privacidad' ? <Privacy /> : section === 'notificaciones' ? <div className="rounded-2xl border border-line bg-surface"><NotificationSettings /></div> : section === 'bloqueos' ? <Blocked /> : <Appearance />}
            </div>
          </section>
        </main>
      </div>
    </PageContainer>
  );
}

/**
 * Navegación local de ajustes. En móvil se mantiene vertical para evitar
 * scroll horizontal; el foco activo se revela para enlaces profundos.
 */
export function SettingsNav({ section }: { section: Section }) {
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    let cancelled = false;
    const reveal = () => {
      if (cancelled) return;
      nav.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    reveal();
    // La tipografía Web puede cambiar el ancho de los tabs después del montaje.
    void document.fonts?.ready.then(reveal);
    return () => { cancelled = true; };
  }, [section]);
  return (
    <nav ref={navRef} aria-label="Secciones de ajustes">
      <h1 className="mb-4 text-[28px] font-extrabold tracking-tight text-fg">Ajustes</h1>
      <ul className="overflow-hidden rounded-2xl border border-line bg-surface md:border-0 md:bg-transparent">
        {(Object.keys(SECTIONS) as Section[]).map((k) => {
          const Icon = SECTION_ICONS[k];
          const active = k === section;
          return (
            <li key={k} className="border-b border-line last:border-0 md:border-0">
              <Link
                to="/ajustes/$section"
                params={{ section: k }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-w-0 items-center gap-3 px-4 py-3.5 text-[15px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset md:rounded-xl md:py-2.5',
                  active ? 'bg-surface text-fg md:shadow-e1' : 'text-fg-muted hover:text-fg'
                )}>
                <Icon className={cn('h-5 w-5 shrink-0', active ? 'text-brand' : 'text-fg-muted')} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{SECTIONS[k]}</span>
                <ChevronRightIcon className="h-4 w-4 shrink-0 md:hidden" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
