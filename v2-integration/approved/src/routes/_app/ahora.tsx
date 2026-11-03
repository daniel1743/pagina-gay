import { createFileRoute, Link } from '@tanstack/react-router';
import { MessagesSquareIcon, RotateCwIcon } from 'lucide-react';
import type { PersonVM, PhotoPresentation, ProductRules, Resource, RoomVM } from '@/contracts/models';
import { ResourceView } from '@/components/v2/ResourceView';
import { BlurredAvatar } from '@/components/v2/PhotoPresentation';
import { StatePanel } from '@/components/v2/ui/StatePanel';
import { PageContainer, WithRules } from '@/components/v2/views';
import { useCapability } from '@/v2/capability';
import { useOp } from '@/v2/runtime';
import { privateHead } from '@/v2/seo';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/_app/ahora')({
  head: () => privateHead('Ahora'),
  component: Ahora,
});

/** Presence dot only for real `online` evidence; never inferred. */
function PresenceAvatar({ photo, name, online, size = 'md' }: { photo: PhotoPresentation; name: string; online?: boolean; size?: 'md' | 'lg' }) {
  return (
    <span className="relative inline-flex shrink-0">
      <BlurredAvatar photo={photo} name={name} size={size} />
      {online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-success ring-2 ring-surface"><span className="sr-only">En línea</span></span>}
    </span>
  );
}

function Panel({ title, icon, link, children, className }: { title: string; icon?: React.ReactNode; link?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-e1 sm:p-5', className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[17px] font-bold tracking-tight text-fg">{icon}{title}</h2>
        {link}
      </div>
      {children}
    </section>
  );
}

const SECTION_LOADING: Resource<never> = { status: 'loading', data: null, error: null, scopeRevision: '' };

type SummarySectionState = 'loading' | 'unavailable';

/**
 * One panel of `ahora.getSummary`. The panel never spreads the summary resource:
 * while the summary is pending it shows its own loading view, and when the summary
 * failed it says so with a real retry. That way no panel can inherit another
 * panel's error or emptiness, and no retry is a silent no-op.
 */
function SummarySection<T>({ source, retry, canRetry, state, empty, children }: {
  source: Resource<T> | null;
  retry: () => void;
  canRetry: boolean;
  state: SummarySectionState;
  empty: { title: string; description?: string };
  children: (data: T) => React.ReactNode;
}) {
  if (source) return <ResourceView compact resource={{ ...source, retry }} empty={empty}>{children}</ResourceView>;
  if (state === 'loading') return <ResourceView compact resource={SECTION_LOADING} empty={empty}>{children}</ResourceView>;
  return (
    <StatePanel
      compact
      kind="pending"
      title="Aún no disponible"
      description="Esta sección depende de Ahora. Cuando responda, aparecerá aquí."
      action={canRetry ? { label: 'Reintentar', onClick: retry, icon: <RotateCwIcon className="h-4 w-4" /> } : undefined}
    />
  );
}

const linkCls = 'text-sm font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded';

function PeopleSection({ source, retry, canRetry, state }: { source: Resource<{ items: PersonVM[] }> | null; retry: () => void; canRetry: boolean; state: SummarySectionState }) {
  return (
    <Panel title="Disponibles ahora" link={<Link to="/personas" className={linkCls}>Personas</Link>}>
      <SummarySection source={source} retry={retry} canRetry={canRetry} state={state} empty={{ title: 'Nadie disponible ahora' }}>
        {(p) => (
          <ul aria-label="Personas disponibles ahora" className="flex gap-3 overflow-x-auto pb-1 md:block md:space-y-1 md:overflow-visible">
            {p.items.filter((x) => x.presence === 'online').slice(0, 3).map((x) => {
              const body = (
                <>
                  <PresenceAvatar photo={x.photo} name={x.displayName} online={x.presence === 'online'} size="lg" />
                  <span className="min-w-0 w-full text-center md:text-left">
                    <span className="block break-words text-[15px] font-bold leading-5 text-fg">{x.displayName}</span>
                    <span className="block break-words text-[12px] text-fg-muted">{x.city}</span>
                  </span>
                </>
              );
              return (
                <li key={x.id} className="w-36 shrink-0 md:w-auto">
                  {x.canOpenProfile
                    ? <Link to="/u/$personId" params={{ personId: x.id }} className="group flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface-muted px-2 py-3 text-center transition-colors hover:border-line-strong hover:bg-line/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand md:min-h-0 md:flex-row md:justify-start md:rounded-xl md:px-2.5 md:py-2 md:text-left">{body}</Link>
                    : <div className="flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface-muted px-2 py-3 text-center md:min-h-0 md:flex-row md:justify-start md:rounded-xl md:px-2.5 md:py-2 md:text-left">{body}</div>}
                </li>
              );
            })}
          </ul>
        )}
      </SummarySection>
    </Panel>
  );
}

function RoomsList({ source, retry, canRetry, state }: { source: Resource<{ items: RoomVM[] }> | null; retry: () => void; canRetry: boolean; state: SummarySectionState }) {
  return (
    <section aria-labelledby="ahora-salas" className="min-w-0">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="ahora-salas" className="text-[17px] font-bold tracking-tight text-fg">Salas con conversación</h2>
        <Link to="/chat/salas" className={linkCls}>Ver salas</Link>
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-e1">
        <SummarySection source={source} retry={retry} canRetry={canRetry} state={state} empty={{ title: 'No hay salas abiertas' }}>
          {(p) => (
            <ul className="divide-y divide-line">
              {p.items.map((r) => (
                <li key={r.id}>
                  <Link to="/chat/salas/$threadId" params={{ threadId: r.id }} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-muted">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"><MessagesSquareIcon className="h-[18px] w-[18px]" aria-hidden /></span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-fg">{r.title}</span>
                      {r.description && <span className="block truncate text-[13px] text-fg-muted">{r.description}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SummarySection>
      </div>
    </section>
  );
}

function AhoraBody() {
  // `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED`: sin presencia certificada no se
  // muestra el bloque «Disponibles ahora» — un estado «en línea» inventado sería
  // exactamente la promesa que este lanzamiento retira.
  const presenceCertified = useCapability('presence.join').allowed;
  const own = useOp('profile.getOwn', undefined as never);
  const summary = useOp('ahora.getSummary', undefined as never);

  const name = own.status === 'populated' ? own.data?.displayName : null;
  const s = summary.status === 'populated' ? summary.data : null;
  const sectionState: SummarySectionState = summary.status === 'loading' || summary.status === 'idle' ? 'loading' : 'unavailable';
  const sectionRetry = summary.retry;
  const sectionCanRetry = summary.error?.retryable ?? false;

  return (
    <PageContainer className="max-w-7xl space-y-8">
      <header>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-fg sm:text-[32px]">{name ? `Hola, ${name}` : 'Hola'}</h1>
        <p className="mt-1 text-[15px] text-fg-muted">
          Lo que está pasando en Chactivo en este momento.
        </p>
      </header>

      {presenceCertified && (
        <PeopleSection source={s ? s.people : null} retry={sectionRetry} canRetry={sectionCanRetry} state={sectionState} />
      )}

      <RoomsList source={s ? s.rooms : null} retry={sectionRetry} canRetry={sectionCanRetry} state={sectionState} />
    </PageContainer>
  );
}

function Ahora() {
  return <WithRules>{() => <AhoraBody />}</WithRules>;
}
