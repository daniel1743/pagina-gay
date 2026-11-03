import { useEffect, useId, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { BookmarkIcon, FlagIcon, HeartIcon, MessageCircleIcon, PlusIcon, Repeat2Icon, Share2Icon, Trash2Icon, XIcon } from 'lucide-react';
import { essencesPorts, type EssenceDTO, type EssenceFilter, type EssenceReplyDTO, type EssenceType, type EssencesPorts } from '@/proposals/essences';
import { useProposalMutation, useProposalResource } from '@/v2/proposal';
import { ResourceView } from './ResourceView';
import { Avatar } from './ui/Avatar';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Menu } from './ui/Menu';
import { Modal } from './ui/Modal';
import { SegmentedTabs } from './ui/SegmentedTabs';
import { Textarea } from './ui/Textarea';
import { FormAlert } from './layout/FormAlert';
import { Card } from './views';
import { cn } from '@/lib/utils';

/**
 * Esencias — superficie de PRESENTACIÓN. La composición de producción usa
 * createUnavailableEssencesPorts(): sin feed falso, sin conteos inventados.
 * Los `adapter` inyectables existen sólo para pruebas aisladas.
 */

const FILTER_ITEMS: { id: EssenceFilter; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'essences', label: 'Esencias' },
  { id: 'topics', label: 'Temas' },
];

/**
 * `onCancel` sólo añade los controles de cierre (X y Cancelar) cuando el
 * compositor se despliega: el formulario, sus validaciones y sus estados no
 * cambian. `onPublished` NO se dispara al publicar: sólo con confirmación real
 * de éxito (`ProposalResult.ok`), nunca al abrir ni al cerrar.
 */
export function EssenceComposer({ adapter = essencesPorts, onPublished, onCancel }: { adapter?: EssencesPorts; onPublished?: () => void; onCancel?: () => void }) {
  const [type, setType] = useState<EssenceType>('essence');
  const [text, setText] = useState('');
  const create = useProposalMutation(adapter.createEssence);
  const submit = async () => {
    const r = await create.run({ type, content: text.trim() });
    if (r.ok) { setText(''); setType('essence'); onPublished?.(); }
    // En fallo el borrador (texto y tipo) se conserva intacto y el panel sigue abierto.
  };
  return (
    <div className="space-y-3 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <SegmentedTabs
          ariaLabel="Tipo de publicación"
          items={[{ id: 'essence', label: 'Esencia' }, { id: 'topic', label: 'Tema Esencia' }]}
          value={type}
          onChange={(v) => setType(v as EssenceType)}
        />
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar compositor de Esencia"
            className="-mr-1 -mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-fg-muted hover:bg-surface-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <XIcon className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
      <Textarea
        label={type === 'topic' ? 'Abre un tema para la comunidad' : 'Comparte una Esencia'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={type === 'topic' ? '¿Qué tema quieres abrir a conversación?' : '¿Qué estás pensando?'}
      />
      {create.error && <FormAlert tone="error" title="No se pudo publicar">{create.error.message}</FormAlert>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {onCancel && <Button variant="secondary" onClick={onCancel}>Cancelar</Button>}
        <Button loading={create.pending} disabled={text.trim().length === 0} onClick={submit}>
          {create.pending ? 'Publicando…' : 'Publicar'}
        </Button>
      </div>
    </div>
  );
}

const CREATE_ESSENCE_CLS =
  'inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-primary-foreground transition-transform duration-150 hover:bg-brand-strong active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas';

/**
 * Esencias abre en modo compacto, como OPIN: primero el listado y un botón azul
 * «Crear Esencia» que despliega el compositor de siempre. Sólo cambia la
 * apertura/cierre — el botón es de PRESENTACIÓN, no una acción de backend, así
 * que abrir el panel no escribe nada ni pide permiso a capabilities.
 *
 * Cierre: X, Cancelar y el propio trigger comparten `close()` — plegar, devolver
 * el foco y NO publicar. Tras un alta confirmada también se cierra, y se avisa
 * con `onPublished` para que el listado se vuelva a leer.
 */
export function EssenceComposerSection({ adapter = essencesPorts, onPublished }: { adapter?: EssencesPorts; onPublished?: () => void }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    // El foco entra al primer campo: se puede escribir sin tabular dentro del panel.
    panelRef.current?.querySelector<HTMLElement>('textarea')?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className="mb-4">
      <div className="mb-4 flex justify-end">
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={() => (open ? close() : setOpen(true))}
          className={CREATE_ESSENCE_CLS}
        >
          <PlusIcon className="h-4 w-4" aria-hidden />Crear Esencia
        </button>
      </div>
      {open && (
        <div ref={panelRef} id={panelId} role="region" aria-label="Crear Esencia">
          <Card>
            <EssenceComposer adapter={adapter} onCancel={close} onPublished={() => { close(); onPublished?.(); }} />
          </Card>
        </div>
      )}
    </div>
  );
}

export function EssenceCard({ essence: e, adapter = essencesPorts, refresh }: { essence: EssenceDTO; adapter?: EssencesPorts; refresh?: () => void }) {
  const like = useProposalMutation(adapter.setEssenceLike);
  const repost = useProposalMutation(adapter.repostEssence);
  const removeRepost = useProposalMutation(adapter.removeRepost);
  const save = useProposalMutation(adapter.saveEssence);
  const unsave = useProposalMutation(adapter.unsaveEssence);
  const report = useProposalMutation(adapter.reportEssence);
  const remove = useProposalMutation(adapter.deleteOwnEssence);
  const [reporting, setReporting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [reportText, setReportText] = useState('');
  const [share, setShare] = useState(false);
  const date = new Date(e.createdAt).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
  const error = like.error ?? repost.error ?? removeRepost.error ?? save.error ?? unsave.error ?? remove.error;
  const internalRoute = `/esencias/${encodeURIComponent(e.id)}`;
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <Avatar name={e.author.displayName} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {e.author.canOpenProfile ? (
              <Link to="/u/$personId" params={{ personId: e.author.id }} className="truncate font-semibold text-fg hover:underline">{e.author.displayName}</Link>
            ) : (
              <span className="truncate font-semibold text-fg">{e.author.displayName}</span>
            )}
            {e.type === 'topic' && <Badge tone="brand">Tema Esencia</Badge>}
          </div>
          <p className="text-[13px] text-fg-muted">{date}{e.type === 'topic' && ' · Abierto a respuestas'}</p>
        </div>
        {e.canRemove && (
          <Menu
            label="Más opciones"
            align="end"
            items={[{ label: 'Eliminar', icon: Trash2Icon, tone: 'danger', onSelect: () => setRemoving(true) }]}
          />
        )}
      </div>
      {e.repostOf && (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-surface-muted px-3 py-2 text-[13px] text-fg-muted">
          <Repeat2Icon className="h-3.5 w-3.5" aria-hidden />
          Republicado de <span className="font-semibold text-fg">{e.repostOf.authorName}</span>
          <span className="truncate">· {e.repostOf.preview}</span>
        </p>
      )}
      <Link to="/esencias/$essenceId" params={{ essenceId: e.id }} className="mt-3 block whitespace-pre-line text-[15px] leading-relaxed text-fg hover:text-fg-muted">
        {e.content}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-1 text-[13px] text-fg-muted">
        {e.canReply && (
          <Link to="/esencias/$essenceId" params={{ essenceId: e.id }} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-surface-muted hover:text-fg">
            <MessageCircleIcon className="h-4 w-4" aria-hidden />{e.replyCount}<span className="sr-only"> respuestas</span>
          </Link>
        )}
        {e.canLike && (
          <Button size="sm" variant="ghost" aria-pressed={e.myLike} loading={like.pending} leftIcon={<HeartIcon className={cn('h-4 w-4', e.myLike && 'fill-accent text-accent')} />}
            onClick={async () => { const r = await like.run({ essenceId: e.id, desired: !e.myLike }); if (r.ok) refresh?.(); }}>
            {e.likeCount}
          </Button>
        )}
        {e.canRepost && (
          <Button size="sm" variant="ghost" aria-pressed={e.myRepost} loading={repost.pending || removeRepost.pending} leftIcon={<Repeat2Icon className={cn('h-4 w-4', e.myRepost && 'text-brand')} />}
            onClick={async () => { const r = e.myRepost ? await removeRepost.run({ essenceId: e.id }) : await repost.run({ essenceId: e.id }); if (r.ok) refresh?.(); }}>
            {e.repostCount}
          </Button>
        )}
        {e.canSave && (
          <Button size="sm" variant="ghost" aria-pressed={e.mySave} loading={save.pending || unsave.pending} leftIcon={<BookmarkIcon className={cn('h-4 w-4', e.mySave && 'fill-brand text-brand')} />}
            onClick={async () => { const r = e.mySave ? await unsave.run({ essenceId: e.id }) : await save.run({ essenceId: e.id }); if (r.ok) refresh?.(); }}>
            <span>{e.mySave ? 'Guardada' : 'Guardar'}<span className="sr-only"> (sólo visible para ti)</span></span>
          </Button>
        )}
        {e.canShare && (
          <Button size="sm" variant="ghost" aria-expanded={share} leftIcon={<Share2Icon className="h-4 w-4" />} onClick={() => setShare((v) => !v)}>Compartir</Button>
        )}
        {e.canReport && (
          <Button size="sm" variant="ghost" leftIcon={<FlagIcon className="h-4 w-4" />} onClick={() => setReporting(true)}>Reportar</Button>
        )}
      </div>
      {share && (
        <p className="mt-2 break-all rounded-lg bg-surface-muted px-3 py-2 text-[13px] text-fg-muted">
          Enlace interno: <Link to="/esencias/$essenceId" params={{ essenceId: e.id }} className="text-brand underline">{internalRoute}</Link>
        </p>
      )}
      {error && <FormAlert tone="error" title={error.message} />}
      <Modal open={reporting} onClose={() => setReporting(false)} title="Reportar Esencia">
        <div className="space-y-3">
          <Textarea label="Describe el motivo" value={reportText} onChange={(ev) => setReportText(ev.target.value)} />
          {report.error && <FormAlert tone="error" title={report.error.message} />}
          <Button variant="danger" loading={report.pending} disabled={reportText.trim().length === 0}
            onClick={async () => { const r = await report.run({ essenceId: e.id, category: 'contenido', details: reportText.trim() }); if (r.ok) { setReporting(false); setReportText(''); } }}>
            Enviar reporte
          </Button>
        </div>
      </Modal>
      <Modal open={removing} onClose={() => setRemoving(false)} title="Eliminar Esencia">
        {remove.error && <FormAlert tone="error" title={remove.error.message} />}
        <Button variant="danger" loading={remove.pending}
          onClick={async () => { const r = await remove.run({ essenceId: e.id }); if (r.ok) { setRemoving(false); refresh?.(); } }}>
          Confirmar eliminación
        </Button>
      </Modal>
    </Card>
  );
}

/** `revision` fuerza una relectura (p. ej. tras publicar) sin perder el filtro activo. */
export function EssenceFeed({ adapter = essencesPorts, limit, revision = 0 }: { adapter?: EssencesPorts; limit: number; revision?: number }) {
  const [filter, setFilter] = useState<EssenceFilter>('all');
  const feed = useProposalResource((signal) => (signal.aborted ? Promise.resolve({ ok: false as const, code: 'SERVICE_ERROR' as const, message: '', retryable: false }) : adapter.listEssences({ filter, cursor: null, limit })), [filter, limit, adapter, revision]);
  return (
    <div className="space-y-4">
      <SegmentedTabs ariaLabel="Filtro de Esencias" items={FILTER_ITEMS} value={filter} onChange={setFilter} fullWidth />
      <ResourceView resource={feed} empty={{ title: 'Aún no hay Esencias', description: 'Cuando el servicio esté disponible, aquí verás las publicaciones de la comunidad.' }}>
        {(page) => (
          <ul className="space-y-4">
            {page.items.map((e) => <li key={e.id}><EssenceCard essence={e} adapter={adapter} refresh={feed.retry} /></li>)}
          </ul>
        )}
      </ResourceView>
    </div>
  );
}

export function EssenceReplies({ essenceId, adapter = essencesPorts, limit }: { essenceId: string; adapter?: EssencesPorts; limit: number }) {
  const replies = useProposalResource(() => adapter.listEssenceReplies({ essenceId, cursor: null, limit }), [essenceId, limit, adapter]);
  const [text, setText] = useState('');
  const reply = useProposalMutation(adapter.replyEssence);
  return (
    <Card className="p-4 sm:p-5">
      <h2 className="mb-3 text-base font-bold text-fg">Respuestas</h2>
      <div className="space-y-3">
        <Textarea label="Escribe una respuesta" value={text} onChange={(e) => setText(e.target.value)} />
        {reply.error && <FormAlert tone="error" title={reply.error.message} />}
        <div className="flex justify-end">
          <Button size="sm" loading={reply.pending} disabled={text.trim().length === 0}
            onClick={async () => { const r = await reply.run({ essenceId, content: text.trim() }); if (r.ok) { setText(''); replies.retry(); } }}>
            Responder
          </Button>
        </div>
      </div>
      <div className="mt-4">
        <ResourceView compact resource={replies} empty={{ title: 'Sin respuestas todavía' }}>
          {(page) => (
            <ul className="divide-y divide-line">
              {page.items.map((r: EssenceReplyDTO) => (
                <li key={r.id} className="py-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Avatar name={r.author.displayName} size="sm" />
                    <span className="font-semibold text-fg">{r.author.displayName}</span>
                    <span className="text-[13px] text-fg-muted">{new Date(r.createdAt).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })}</span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-sm text-fg">{r.content}</p>
                </li>
              ))}
            </ul>
          )}
        </ResourceView>
      </div>
    </Card>
  );
}
