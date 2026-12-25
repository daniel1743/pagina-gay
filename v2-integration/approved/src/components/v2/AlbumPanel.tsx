import { useState } from 'react';
import { ImagesIcon, LockIcon, StarIcon, TicketIcon } from 'lucide-react';
import { albumPorts, canShareAdditional, canUseAlbumPass, grantValid, visibleAlbum, type AlbumPhoto, type AlbumPorts, type AlbumAction, type OwnerSharingAlbum } from '@/proposals/album';
import { useProposalMutation, useProposalResource } from '@/v2/proposal';
import { useApp } from '@/v2/runtime';
import { ResourceView } from './ResourceView';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { Modal } from './ui/Modal';
import { FormAlert } from './layout/FormAlert';
import { Card } from './views';

function PhotoTile({ photo, shared, children }: { photo: AlbumPhoto; shared?: boolean; children?: React.ReactNode }) {
  return <li className="rounded-xl border border-line bg-surface-muted p-3">
    <div className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand" aria-hidden>{photo.isPrimary ? <StarIcon className="h-5 w-5" /> : <ImagesIcon className="h-5 w-5" />}</span>
      <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-fg">{photo.isPrimary ? 'Foto principal' : 'Foto adicional'}</p><p className="text-[13px] text-fg-muted">{photo.id}</p></div>
      {shared !== undefined && <Badge tone={shared ? 'brand' : 'neutral'}>{shared ? 'Compartida' : 'Privada'}</Badge>}
    </div>{children && <div className="mt-2.5">{children}</div>}
  </li>;
}
function AlbumHeading({ title, copy }: { title: string; copy: string }) {
  return <div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand"><ImagesIcon className="h-5 w-5" aria-hidden /></span><div className="min-w-0 flex-1"><p className="font-semibold text-fg">{title}</p><p className="text-[13px] text-fg-muted">{copy}</p></div></div>;
}
function useAlbumCapability(adapter: AlbumPorts) {
  const { scopeRevision } = useApp();
  return (action: AlbumAction, entityAllows: boolean) => {
    const c = adapter.certification(action);
    return scopeRevision.length > 0 && entityAllows && c.classification === 'CERTIFIED_AVAILABLE' && c.available && c.evidence !== null;
  };
}
export function OwnAlbumPanel({ adapter = albumPorts }: { adapter?: AlbumPorts }) {
  const album = useProposalResource(() => adapter.getOwnAlbum(), [adapter]);
  return <Card className="p-4"><AlbumHeading title="Tu álbum" copy="Tú decides qué fotos compartes con cada persona." /><div className="mt-3"><ResourceView compact resource={album} empty={{ title: 'Álbum no disponible' }}>{(a) => <ul className="space-y-2.5" aria-label="Fotos de tu álbum">{a.photos.map((p) => <PhotoTile key={p.id} photo={p} />)}</ul>}</ResourceView></div></Card>;
}
export function OwnerSharingPanel({ viewerProfileId, adapter = albumPorts }: { viewerProfileId: string; adapter?: AlbumPorts }) {
  const { scopeRevision } = useApp();
  return <OwnerSharingResource key={`${scopeRevision}:${viewerProfileId}`} viewerProfileId={viewerProfileId} adapter={adapter} />;
}
function OwnerSharingResource({ viewerProfileId, adapter }: { viewerProfileId: string; adapter: AlbumPorts }) {
  const album = useProposalResource(() => adapter.getSharingAlbum({ viewerProfileId }), [viewerProfileId, adapter]);
  return <Card className="p-4"><AlbumHeading title="Compartir mis fotos con esta persona" copy="Los permisos sólo se aplican a esta persona." /><div className="mt-3"><ResourceView compact resource={album} empty={{ title: 'Álbum no disponible' }}>{(a) => a.viewerProfileId === viewerProfileId ? <OwnerSharingControls album={a} adapter={adapter} refresh={album.retry} /> : <FormAlert tone="error" title="Los permisos no corresponden a esta persona." />}</ResourceView></div></Card>;
}
function OwnerSharingControls({ album: a, adapter, refresh }: { album: OwnerSharingAlbum; adapter: AlbumPorts; refresh: () => void }) {
  const allow = useAlbumCapability(adapter);
  const grant = useProposalMutation(adapter.grantPhoto);
  const revoke = useProposalMutation(adapter.revokePhoto);
  const revokeAll = useProposalMutation(adapter.revokeAll);
  const error = grant.error ?? revoke.error ?? revokeAll.error;
  const freeLimited = a.viewerPlan === 'free' && !a.albumPassActive;
  return <div className="space-y-2.5"><ul className="space-y-2.5" aria-label="Mis fotos para esta persona">{a.photos.map((p) => {
    const shared = a.grants.some((g) => grantValid(g, p, a.viewerProfileId));
    const canGrant = allow('grantPhoto', a.canManage) && (p.isPrimary || canShareAdditional(a, p.id).allowed);
    return <PhotoTile key={p.id} photo={p} shared={shared}><div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant={shared ? 'ghost' : 'secondary'} disabled={shared ? !allow('revokePhoto', a.canManage) : !canGrant} loading={grant.pending || revoke.pending} onClick={async () => {
        const input = { viewerProfileId: a.viewerProfileId, photoId: p.id, photoVersion: p.photoVersion };
        const r = shared ? await revoke.run(input) : await grant.run({ ...input, selectAsFreeAdditional: freeLimited && !p.isPrimary });
        if (r.ok) refresh();
      }}>{shared ? 'Dejar de compartir' : freeLimited && !p.isPrimary ? 'Elegir esta adicional' : 'Compartir'}</Button>
      {a.selectedAdditionalPhotoId === p.id && freeLimited && <Badge tone="brand">Adicional elegida</Badge>}
      {!p.isPrimary && !canShareAdditional(a, p.id).allowed && <span className="text-[12px] text-fg-muted">Comparte primero tu foto principal.</span>}
    </div></PhotoTile>;
  })}</ul>
    <Button className="h-auto min-h-9 whitespace-normal text-left" size="sm" variant="ghost" disabled={!allow('revokeAll', a.canManage)} loading={revokeAll.pending} onClick={async () => { const r = await revokeAll.run({ viewerProfileId: a.viewerProfileId }); if (r.ok) refresh(); }}>Revocar todas las fotos para esta persona</Button>
    {error && <FormAlert tone="error" title={error.message} />}
    {a.ownerPlan === 'premium' && a.viewerPlan === 'free' && <AlbumPassAction album={a} adapter={adapter} refresh={refresh} />}
  </div>;
}
export function AlbumPassAction({ album: a, adapter = albumPorts, refresh }: { album: OwnerSharingAlbum; adapter?: AlbumPorts; refresh?: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const use = useProposalMutation(adapter.useAlbumPass);
  const revoke = useProposalMutation(adapter.revokeAlbumAccess);
  const allow = useAlbumCapability(adapter);
  const decision = canUseAlbumPass({ actorIsOwner: true, ownerPlan: a.ownerPlan, viewerPlan: a.viewerPlan, passBalance: a.ownerPassBalance, passAlreadyActive: a.albumPassActive });
  const canSpend = decision.allowed && allow('useAlbumPass', a.canUsePass && a.canManage);
  const error = use.error ?? revoke.error;
  return <div className="rounded-xl border border-line bg-surface-muted px-4 py-3"><div className="flex flex-wrap items-center gap-3">
    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand"><TicketIcon className="h-[18px] w-[18px]" aria-hidden /></span>
    <div className="min-w-0 flex-[1_1_180px]"><p className="text-sm font-semibold text-fg">Compartir mi álbum completo con esta persona</p><p className="text-[13px] text-fg-muted">{a.albumPassActive ? 'Pase activo para esta persona. Sólo verá las fotos que autorices.' : a.ownerPassBalance == null ? 'Tus Pases de Álbum se mostrarán cuando el servicio esté certificado.' : `Tus Pases disponibles: ${a.ownerPassBalance}. El Pase no comparte fotos automáticamente.`}</p></div>
    {!a.albumPassActive && <Button size="sm" variant="secondary" disabled={!canSpend} onClick={() => setConfirming(true)}>Usar 1 Pase de Álbum</Button>}
    {a.albumPassActive && <Button size="sm" variant="ghost" disabled={!allow('revokeAlbumAccess', a.canManage)} loading={revoke.pending} onClick={async () => { const r = await revoke.run({ viewerProfileId: a.viewerProfileId }); if (r.ok) refresh?.(); }}>Revocar acceso</Button>}
    {decision.reason === 'insufficient_passes' && a.ownerPassBalance !== null && <span className="text-[13px] font-semibold text-fg-muted" role="status">Sin Pases disponibles</span>}
  </div>{error && <div className="mt-2"><FormAlert tone="error" title={error.message} /></div>}
    <Modal open={confirming} onClose={() => setConfirming(false)} title="Usar 1 Pase de Álbum"><p className="mb-3 text-sm text-fg-muted">Se descontará 1 Pase de tu cuenta para ampliar el acceso de esta persona Free. Sólo verá las fotos que tú autorices. Puedes revocar el acceso cuando quieras.</p>{use.error && <FormAlert tone="error" title={use.error.message} />}<Button disabled={!canSpend} loading={use.pending} onClick={async () => { if (!canSpend) return; const r = await use.run({ viewerProfileId: a.viewerProfileId }); if (r.ok) { setConfirming(false); refresh?.(); } }}>Confirmar uso de 1 Pase</Button></Modal>
  </div>;
}
export function ViewerAlbumPanel({ profileId, adapter = albumPorts }: { profileId: string; adapter?: AlbumPorts }) {
  const album = useProposalResource(() => adapter.getViewerAlbum({ profileId }), [profileId, adapter]);
  return <Card className="p-4"><AlbumHeading title="Fotos que esta persona comparte conmigo" copy="Sólo las fotos autorizadas para ti." /><div className="mt-3"><ResourceView compact resource={album} empty={{ title: 'Álbum no disponible' }}>{(a) => {
    const visible = visibleAlbum(a);
    return <div className="space-y-2.5"><p className="text-[13px] text-fg-muted">{a.viewerPlan === 'premium' ? 'Con tu cuenta Premium puedes ver todas las fotos que esta persona decida compartir contigo.' : 'Sin Pase, puedes ver su foto principal y una adicional elegida por esta persona para ti.'}</p>{visible.length === 0 ? <p className="flex items-center gap-1.5 text-[13px] text-fg-muted"><LockIcon className="h-3.5 w-3.5" aria-hidden />Esta persona aún no comparte fotos contigo.</p> : <ul className="space-y-2.5" aria-label="Fotos compartidas contigo">{visible.map((p) => <PhotoTile key={p.id} photo={p} shared />)}</ul>}<p className="text-[13px] text-fg-muted">{visible.length} fotos visibles para ti{a.albumPassActive ? ' · Pase de Álbum activo' : ''}</p></div>;
  }}</ResourceView></div></Card>;
}
