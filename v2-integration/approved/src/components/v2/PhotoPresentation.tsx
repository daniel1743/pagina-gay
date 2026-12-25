import { useCapability } from '@/v2/capability';
import { useEffect, useState, type ReactNode } from 'react';
import type { PhotoPresentation } from '@/contracts/models';
import { useApp, useMutation, useOp, useStream } from '@/v2/runtime';
import { ResourceView } from './ResourceView';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { FormAlert } from './layout/FormAlert';
import { OWN_PHOTO_COPY, REVEAL_COPY, asRevealState, canOpenOriginal, isOwnPhoto } from './reveal-state';

/**
 * Sin foto no hay imagen que describir: el hueco es decorativo y se anuncia
 * como tal. Con foto desenfocada el `role="img"` y su etiqueta los pone
 * `Blurred`, que es quien conoce el `alt` del contrato.
 */
export function BlurredAvatar({ photo, name, size = 'md', fallback }: { photo: PhotoPresentation; name: string; size?: 'sm' | 'md' | 'lg' | 'xl'; fallback?: ReactNode }) {
  return photo.kind === 'none'
    ? <span aria-hidden="true"><Avatar name="" size={size} /></span>
    : <Blurred photo={photo} name={name} size={size} fallback={fallback} />;
}
function Blurred({ photo, name, size, fallback }: { photo: Extract<PhotoPresentation, { kind: 'blurred' }>; name: string; size: 'sm' | 'md' | 'lg' | 'xl'; fallback?: ReactNode }) {
  const blob = useOp('photo.readBlurred', { presentationHandle: photo.presentationHandle, photoVersion: photo.photoVersion }, [photo.presentationHandle, photo.photoVersion]);
  const url = useBlobUrl(blob.data, `${blob.scopeRevision}:${photo.photoVersion}:${photo.presentationHandle}`);
  /*
    Este es un hueco de retrato, no una superficie de contenido: una imagen de
    40 px junto a un nombre. Un `ResourceView` completo —carga o panel de
    error— mide ~384 px y arrastraba a 476 el panel de `/ahora` en una columna
    de 358 (RESP-01), porque el hueco no puede encogerse. Aquí el hueco resuelve
    sus propios estados y ocupa siempre el mismo cuadrado: con foto se ve la
    foto; sin ella, el marcador.

    El fallo no se calla por encogerse: deja de anunciarse como imagen —no hay
    imagen que describir— y el hueco lo dice en texto para quien no la ve. La
    explicación accionable sigue viviendo en `PhotoControls`, sobre el perfil.
  */
  const label = photo.alt || name;
  if (blob.status === 'error') {
    return (
      <>
        {fallback ?? <span aria-hidden="true"><Avatar name="" size={size} /></span>}
        <span className="sr-only">Contenido no disponible</span>
      </>
    );
  }
  return (
    <span role="img" aria-label={label}>
      <Avatar src={url ?? undefined} name="" size={size} />
      {blob.status === 'loading' && <span aria-label="Cargando" aria-busy="true" className="sr-only" />}
    </span>
  );
}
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

export function PhotoControls({ profileId, photo, refresh }: { profileId: string; photo: PhotoPresentation; refresh: () => void }) {
  const request = useMutation('photo.requestReveal');
  const canRequest = useCapability('photo.requestReveal', photo.kind === 'blurred' && photo.canRequestReveal === true).allowed;
  // D-PHOTO-SELF-01: la foto propia se abre sin concesión y sin fabricar una; la
  // ajena sigue exigiendo `granted`. La regla vive en `reveal-state.ts` para que
  // el botón y el modal no puedan discrepar.
  const openable = canOpenOriginal(photo);
  const canOpen = useCapability('photo.readOriginal', openable).allowed;
  const own = isOwnPhoto(photo);
  const copy = own ? OWN_PHOTO_COPY : REVEAL_COPY[asRevealState(photo.kind === 'blurred' ? photo.revealState : 'none')];
  const { scopeRevision } = useApp();
  const [openedIdentity, setOpenedIdentity] = useState<string | null>(null);
  const identity = photo.kind === 'blurred' ? `${scopeRevision}:${photo.photoVersion}:${photo.presentationHandle}` : null;
  const open = identity !== null && openedIdentity === identity;
  useStream({ kind: 'reveal' }, () => { setOpenedIdentity(null); refresh(); });
  if (photo.kind === 'none') return null;
  return <div className="space-y-3">
    <p className="text-sm text-fg-muted">{copy.label}{copy.hint && <span className="block text-fg-muted">{copy.hint}</span>}</p>
    <div className="flex flex-wrap gap-2">
      {photo.canRequestReveal && <Button disabled={!canRequest} variant="secondary" loading={request.pending} onClick={async () => { const r = await request.run({ profileId, photoVersion: photo.photoVersion }); if (r.ok) refresh(); }}>Solicitar ver foto</Button>}
      {openable && <Button disabled={!canOpen} variant="secondary" onClick={() => setOpenedIdentity(identity)}>Ver foto original</Button>}
    </div>
    {request.error && <FormAlert tone="error" title={request.error.message} />}
    {open && canOpen && openable && <Modal open onClose={() => setOpenedIdentity(null)} title={own ? 'Tu foto' : 'Foto compartida'}><Original key={identity} photo={photo} /></Modal>}
  </div>;
}
function Original({ photo }: { photo: Extract<PhotoPresentation, { kind: 'blurred' }> }) {
  const result = useOp('photo.readOriginal', { presentationHandle: photo.presentationHandle, photoVersion: photo.photoVersion, range: null }, [photo.photoVersion, photo.presentationHandle]);
  const url = useBlobUrl(result.data, `${result.scopeRevision}:${photo.photoVersion}:${photo.presentationHandle}`);
  return <ResourceView resource={result} empty={{ title: 'Foto no disponible' }}>{() => url ? <img src={url} alt={photo.alt} className="max-h-[65svh] w-full object-contain" /> : null}</ResourceView>;
}
