import { useEffect, useMemo, useRef, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { InfoIcon, LockIcon, MapPinIcon, SearchIcon } from 'lucide-react';
import type { Failure, PersonVM, PhotoPresentation, ProductRules } from '@/contracts/models';
import { ResourceView, failureView } from '@/components/v2/ResourceView';
import { Button } from '@/components/v2/ui/Button';
import { Chip } from '@/components/v2/ui/Chip';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { PageContainer, WithRules } from '@/components/v2/views';
import { Modal } from '@/components/v2/ui/Modal';
import { ports, useApp, useOp } from '@/v2/runtime';
import { privateHead } from '@/v2/seo';
import { displayComunaName } from '@/v2/comunas-chile';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/_app/personas')({ head: () => privateHead('Personas'), component: Personas });

type Mode = 'all' | 'online';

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

/** Compact cover: only the blurred presentation through the photo port; never an original. */
function Cover({ photo, name, compact = false }: { photo: Extract<PhotoPresentation, { kind: 'blurred' }>; name: string; compact?: boolean }) {
  const blob = useOp('photo.readBlurred', { presentationHandle: photo.presentationHandle, photoVersion: photo.photoVersion }, [photo.presentationHandle, photo.photoVersion]);
  const url = useBlobUrl(blob.data, `${blob.scopeRevision}:${photo.photoVersion}:${photo.presentationHandle}`);
  return (
    <div role="img" aria-label={photo.alt || name} className="absolute inset-0">
      {url && <img src={url} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />}
      {photo.revealState !== 'granted' && (
        <span
          title="Foto desenfocada"
          className={cn(
            'absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-chrome/75 text-[10.5px] font-semibold text-white backdrop-blur',
            compact ? 'p-1.5' : 'px-2 py-0.5',
          )}
        >
          <LockIcon className="h-3 w-3 shrink-0" aria-hidden />
          <span className={compact ? 'sr-only' : 'sr-only sm:not-sr-only'}>Foto desenfocada</span>
        </span>
      )}
    </div>
  );
}

const PRESENCE: Record<PersonVM['presence'], string | null> = { online: 'En línea', offline: null, hidden: null, unknown: null };

function PersonCard({ p, onOpen }: { p: PersonVM; onOpen: () => void }) {
  const comuna = displayComunaName(p.city);
  const presence = PRESENCE[p.presence];
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Vista rápida de ${p.displayName}`}
      className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-e1 transition-all duration-150 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-e2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-surface-muted">
        {p.photo.kind === 'blurred' ? (
          <Cover photo={p.photo} name={p.displayName} compact />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-3xl font-extrabold text-fg-subtle" aria-hidden>
            {p.displayName.slice(0, 1).toUpperCase()}
          </div>
        )}
        {presence && (
          <span
            title={presence}
            className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-chrome/80 px-2 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
            {presence}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between px-3 py-2.5">
        <p className="truncate text-[14.5px] font-bold leading-snug text-fg">{p.displayName}</p>
        {comuna ? (
          <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-fg-muted">
            <MapPinIcon className="h-3 w-3 shrink-0 text-fg-subtle" aria-hidden />
            <span className="truncate">{comuna}</span>
          </p>
        ) : (
          <p className="mt-0.5 text-[12px] text-fg-subtle">Comunidad Chactivo</p>
        )}
        {presence && <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-fg-muted"><span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />{presence}</p>}
      </div>
    </button>
  );
}

const pendingBtn = 'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface text-[13px] font-semibold text-fg opacity-60 cursor-not-allowed';

/** Quick view: right drawer on desktop, bottom sheet on mobile. Actions without a contract stay pending. */
function QuickView({ p, onClose }: { p: PersonVM | null; onClose: () => void }) {
  return (
    <Modal open={!!p} onClose={onClose} title="Vista rápida" variant="drawer">
      {p && (
        <div className="space-y-4 pb-2">
          <div className="relative aspect-[4/3] max-h-64 w-full overflow-hidden rounded-2xl bg-surface-muted">
            {p.photo.kind === 'blurred'
              ? <Cover photo={p.photo} name={p.displayName} />
              : <div className="absolute inset-0 grid place-items-center text-5xl font-bold text-fg-subtle" aria-hidden>{p.displayName.slice(0, 1).toUpperCase()}</div>}
          </div>
          <div>
            <p className="text-[20px] font-extrabold text-fg">{p.displayName}</p>
            <p className="mt-1 flex flex-wrap items-center gap-1 text-[13px] text-fg-muted">
              {p.city && <><MapPinIcon className="h-3.5 w-3.5" aria-hidden />{p.city}</>}
              {PRESENCE[p.presence] && <span>{p.city ? '· ' : ''}{PRESENCE[p.presence]}</span>}
            </p>
          </div>
          {p.bio && <p className="whitespace-pre-line text-[14px] leading-relaxed text-fg">{p.bio}</p>}
          <div className="grid gap-2 pt-1">
            {p.canOpenProfile
              ? <Link to="/u/$personId" params={{ personId: p.id }} className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-line bg-surface text-sm font-semibold text-fg hover:bg-surface-muted">Ver perfil</Link>
              : <button type="button" disabled title="Pendiente de habilitación" className={pendingBtn + ' h-11 w-full'}>Ver perfil</button>}
          </div>
        </div>
      )}
    </Modal>
  );
}

function Grid({ rules, mode, query }: { rules: ProductRules; mode: Mode; query: string }) {
  const limit = rules.pageLimitMax;
  const { scopeRevision } = useApp();
  const first = useOp('people.list', { cursor: null, limit });

  // Páginas adicionales acumuladas. `cursor` es el siguiente a pedir y `done`
  // marca el fin real del listado; un scope nuevo invalida lo acumulado.
  const [extra, setExtra] = useState<{ items: PersonVM[]; cursor: string | null; done: boolean; phase: 'idle' | 'loading' | 'error'; error: Failure | null; scope: string }>(
    { items: [], cursor: null, done: false, phase: 'idle', error: null, scope: scopeRevision },
  );
  const scopeRef = useRef(scopeRevision);
  scopeRef.current = scopeRevision;

  useEffect(() => {
    setExtra((prev) => (prev.scope === scopeRevision ? prev : { items: [], cursor: null, done: false, phase: 'idle', error: null, scope: scopeRevision }));
  }, [scopeRevision]);

  const page = first.status === 'populated' ? first.data : null;
  const items = useMemo(() => {
    const seen = new Set<string>();
    const all: PersonVM[] = [];
    for (const p of [...(page?.items ?? []), ...extra.items]) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      all.push(p);
    }
    return all;
  }, [page, extra.items]);

  const nextCursor = extra.done ? null : extra.cursor ?? page?.nextCursor ?? null;

  const loadMore = async () => {
    if (!nextCursor || extra.phase === 'loading') return;
    const scope = scopeRevision;
    setExtra((e) => ({ ...e, phase: 'loading', error: null }));
    const r = await ports.invoke('people.list', { cursor: nextCursor, limit }, { scopeRevision: scope });
    if (scopeRef.current !== scope) return; // el scope cambió: lo acumulado ya no vale
    if (!r.ok) {
      setExtra((e) => ({ ...e, phase: 'error', error: r }));
      return;
    }
    setExtra((e) => ({
      ...e,
      items: [...e.items, ...r.data.items],
      cursor: r.data.nextCursor,
      done: r.data.nextCursor === null,
      phase: 'idle',
      error: null,
    }));
  };

  return (
    <ResourceView resource={first} empty={{ title: 'Nadie por aquí todavía' }}>
      {() => (
        <>
          <Filtered items={items} mode={mode} query={query} />
          {items.length > 0 && (
            <div className="mt-6 flex flex-col items-center gap-2">
              {extra.phase === 'error' && extra.error && (
                <div className="w-full max-w-md"><FormAlert tone="error" title={failureView(extra.error).title} /></div>
              )}
              {nextCursor ? (
                <Button variant="secondary" loading={extra.phase === 'loading'} onClick={loadMore}>
                  {extra.phase === 'loading' ? 'Cargando más…' : extra.phase === 'error' ? 'Reintentar' : 'Cargar más'}
                </Button>
              ) : (
                <p role="status" className="text-[13px] text-fg-muted">Has visto a todas las personas disponibles.</p>
              )}
            </div>
          )}
        </>
      )}
    </ResourceView>
  );
}

function Filtered({ items, mode, query }: { items: PersonVM[]; mode: Mode; query: string }) {
  const list = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('es');
    return items.filter((p) => (mode === 'all' || p.presence === 'online')
      && (!q || [p.displayName, p.city, p.bio].some((v) => v?.toLocaleLowerCase('es').includes(q))));
  }, [items, mode, query]);
  const [open, setOpen] = useState<PersonVM | null>(null);
  if (!list.length) return <p className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-fg-muted">No hay personas que coincidan.</p>;
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">{list.map((p) => <PersonCard key={p.id} p={p} onOpen={() => setOpen(p)} />)}<QuickView p={open} onClose={() => setOpen(null)} /></div>;
}

function Personas() {
  const [mode, setMode] = useState<Mode>('all');
  const [query, setQuery] = useState('');
  return (
    <PageContainer className="max-w-7xl">
      <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-fg sm:text-[32px]">Personas</h1>
      <p className="mt-1 text-[15px] text-fg-muted">Gente real con la que podrías tener una buena conversación.</p>
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0 lg:pb-0">
          <Chip size="sm" selected={mode === 'all'} onClick={() => setMode('all')}>Todos</Chip>
          <Chip size="sm" selected={mode === 'online'} onClick={() => setMode('online')}>En línea</Chip>
        </div>
        <label className="relative block w-full lg:w-72">
          <span className="sr-only">Buscar personas</span>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-fg-subtle" aria-hidden />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nombre, comuna o interés"
            className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-[15px] text-fg placeholder:text-fg-muted focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15" />
        </label>
      </div>
      <p className="mt-4 mb-4 flex items-start gap-1.5 text-[12.5px] text-fg-muted">
        <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        Sólo mostramos la comuna que cada persona decide compartir. Nunca distancias ni ubicación exacta.
      </p>
      <WithRules>{(r) => <Grid rules={r} mode={mode} query={query} />}</WithRules>
    </PageContainer>
  );
}
