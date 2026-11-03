import { useCapability } from '@/v2/capability';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import type { Failure, PhotoOperation, PhotoRules } from '@/contracts/models';
import { ports, useApp, useMutation, useOp } from '@/v2/runtime';
import { ResourceView } from './ResourceView';
import { FormAlert } from './layout/FormAlert';
import { Button } from './ui/Button';
import { OperationalButton } from './ui/OperationalButton';
import { BlurredAvatar } from './PhotoPresentation';
import { ReadOnlyNotice, TemporaryAvatarStatus } from './TemporaryAvatar';

/** Las cifras siguen viniendo de `photo.getRules`; sólo se presentan en unidades humanas. */
function mbLabel(maxBytes: number) {
  return `${Math.max(1, Math.floor(maxBytes / (1024 * 1024)))} MB`;
}

const MIME_LABEL: Record<string, string> = { 'image/jpeg': 'JPG', 'image/jpg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WEBP', 'image/heic': 'HEIC' };

function formatsLabel(mimeTypes: string[]) {
  const names = mimeTypes.map((t) => MIME_LABEL[t]).filter((t): t is string => Boolean(t));
  return names.length === 0 ? 'compatible' : names.join(' o ');
}

type Step = 'empty' | 'selected' | 'uploading' | 'processing' | 'ready' | 'failed';

const STEP_COPY: Record<Step, { title: string; body?: string }> = {
  empty: { title: 'Aún no tienes foto.', body: 'Puedes usar un avatar temporal o subir una foto real para participar sin límite.' },
  selected: { title: 'Foto elegida.', body: 'Revísala antes de subirla.' },
  uploading: { title: 'Subiendo tu foto…' },
  processing: { title: 'Estamos preparando tu foto.', body: 'Suele tardar menos de un minuto. Puedes salir y volver: seguimos trabajando.' },
  ready: { title: 'Tu foto está lista.', body: 'Los demás ya la ven desenfocada.' },
  failed: { title: 'No pudimos preparar tu foto.', body: 'Puede que el archivo esté dañado. Prueba con otra imagen.' },
};

/**
 * Quien ya completó la incorporación y sólo viene a cambiar su foto no está «sin
 * foto» ni intenta «entrar»: ya está dentro. Se cambian únicamente los dos estados
 * en los que el texto de incorporación sería falso —el de partida y el de foto
 * lista—; subir, procesar y fallar se cuentan exactamente igual en los dos casos.
 */
const CHANGE_COPY: Partial<Record<Step, { title: string; body?: string }>> = {
  empty: { title: 'Vas a cambiar tu foto.', body: 'Tu foto actual sigue siendo la que ven los demás hasta que guardes la nueva.' },
  ready: { title: 'Tu nueva foto está lista.', body: 'Los demás ya la ven desenfocada. Al guardar, la anterior deja de mostrarse.' },
};

export function PhotoPipeline() {
  const rules = useOp('photo.getRules', undefined as never);
  const onboarding = useOp('onboarding.getState', undefined as never);
  return <div className="space-y-4">
    <TemporaryAvatarStatus state={onboarding.data} />
    <ReadOnlyNotice state={onboarding.data} />
    <ResourceView resource={rules} empty={{ title: 'Reglas de foto no disponibles' }}>{(r) => <ResourceView resource={onboarding} empty={{ title: 'Estado no disponible' }}>{(s) => <Pipeline rules={r} expectedPhotoVersion={s.photoVersion} existingId={s.photoOperationId} canRetry={s.canRetry} changing={s.stage === 'complete'} />}</ResourceView>}</ResourceView>
  </div>;
}

function Pipeline({ rules, expectedPhotoVersion, existingId, canRetry, changing }: { rules: PhotoRules; expectedPhotoVersion: string | null; existingId: string | null; canRetry: boolean; changing: boolean }) {
  const { scopeRevision, bumpScope } = useApp();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [operation, setOperation] = useState<PhotoOperation | null>(null);
  const [fail, setFail] = useState<Failure | null>(null);
  const [validation, setValidation] = useState<{ title: string; body: string } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const begin = useMutation('photo.beginUpload');
  const upload = useMutation('photo.upload');
  const activate = useMutation('photo.activate');
  const cancel = useMutation('photo.cancel');
  const canInspect = useCapability('photo.getOperation').allowed;
  const canBegin = useCapability('photo.beginUpload').allowed;
  const canUpload = useCapability('photo.upload').allowed;
  const canActivate = useCapability('photo.activate').allowed;
  const id = operation?.operationId ?? existingId;
  const inspect = async () => {
    if (!id || !canInspect) return;
    const r = await ports.invoke('photo.getOperation', { operationId: id }, { scopeRevision });
    if (r.ok) { setOperation(r.data); setFail(null); } else setFail(r);
  };
  useEffect(() => { if (existingId) void inspect(); }, [existingId]);
  const setResult = (r: Awaited<ReturnType<typeof begin.run>>) => { if (r.ok) { setOperation(r.data); setFail(null); } else setFail(r); };
  /**
   * Subir y activar son dos pasos del MISMO gesto: `photo.upload` sólo escribe
   * los bytes en la ruta que fijó el servidor, y `photo.activate` es lo que
   * pasa la versión a `processing` y avisa al worker. Sin este segundo paso la
   * foto se quedaría en `pending_upload` y el derivado nunca se produciría.
   * `expectedPhotoVersion` viaja aquí para que un reemplazo concurrente se
   * rechace con `PHOTO_VERSION_CHANGED` en vez de pisar una versión ajena.
   */
  const uploadAndActivate = async (id: string) => {
    if (!file) return null;
    const uploaded = await upload.run({ operationId: id, bytes: file });
    setResult(uploaded);
    if (!uploaded.ok) return null;
    const activated = await activate.run({ operationId: uploaded.data.operationId, expectedPhotoVersion });
    setResult(activated);
    return activated;
  };
  const send = async () => {
    if (!file || !canUpload || !canBegin) return;
    setValidation(null);
    if (operation?.state === 'pending_upload') { await uploadAndActivate(operation.operationId); return; }
    const r = await begin.run({ byteSize: file.size, mimeType: file.type });
    setResult(r);
    if (r.ok && r.data.state === 'pending_upload') await uploadAndActivate(r.data.operationId);
  };
  const select = async (selected: File | null) => {
    setFile(null); setValidation(null); setFail(null);
    if (!selected) return;
    if (!rules.mimeTypes.includes(selected.type) || selected.size > rules.maxBytes) {
      setValidation({ title: 'Ese archivo no sirve.', body: `Usa una imagen ${formatsLabel(rules.mimeTypes)} de hasta ${mbLabel(rules.maxBytes)}.` });
      return;
    }
    try {
      const image = await createImageBitmap(selected);
      const width = image.width;
      const height = image.height;
      image.close();
      if (width < rules.minWidth || height < rules.minHeight) {
        setValidation({ title: 'La imagen es muy pequeña.', body: `Necesita al menos ${rules.minWidth} × ${rules.minHeight} píxeles.` });
        return;
      }
      if (width * height > rules.maxPixels) {
        setValidation({ title: 'La imagen es muy grande.', body: 'Prueba con otra imagen.' });
        return;
      }
      setFile(selected);
    } catch { setValidation({ title: 'No pudimos abrir ese archivo.', body: 'Prueba con otra imagen.' }); }
  };
  const discard = async () => {
    if (!operation) return;
    const r = await cancel.run({ operationId: operation.operationId });
    setConfirmCancel(false);
    if (r.ok) { setOperation(null); setFile(null); setValidation(null); setFail(null); } else setFail(r);
  };
  /**
   * «Continuar» no vuelve a activar: la activación ya ocurrió en el mismo gesto
   * que la subida (`uploadAndActivate`). Reactivar con la versión esperada que
   * traía `onboarding.getState` fallaría con `PHOTO_VERSION_CHANGED` en cuanto
   * la nueva versión fuese la vigente. Aquí sólo se confirma el `ready` que ya
   * devolvió el servidor y se navega: al perfil si se estaba cambiando la foto,
   * o a la incorporación si es la primera.
   */
  const finish = () => {
    if (!operation || operation.state !== 'ready') return;
    setFile(null);
    bumpScope();
    if (changing) void navigate({ to: '/perfil' });
    else void navigate({ to: '/incorporacion', search: { motivo: undefined } });
  };
  const busy = begin.pending || upload.pending || activate.pending || cancel.pending;
  const step: Step =
    upload.pending ? 'uploading'
      : operation?.state === 'processing' ? 'processing'
        : operation?.state === 'ready' ? 'ready'
          : operation?.state === 'failed' ? 'failed'
            : file ? 'selected'
              : 'empty';
  const copy = (changing ? CHANGE_COPY[step] : undefined) ?? STEP_COPY[step];
  const canPick = canBegin && canUpload && !busy && step !== 'processing' && step !== 'ready';
  /**
   * Los controles se apagan porque el servicio de fotos no está certificado, no
   * por nada que el usuario haya hecho. Un control apagado sin motivo se lee como
   * un fallo de la página, así que se explica aquí —y se enlaza con
   * `aria-describedby` para que también lo diga el lector de pantalla.
   *
   * La nota acompaña a la acción que de verdad toca en cada estado: elegir/subir,
   * actualizar el procesamiento o guardar la foto ya lista. Nunca hay un estado
   * que sólo muestre un botón apagado, ni uno que no muestre ningún botón.
   */
  const serviceUnavailable = !canBegin || !canUpload;
  const unavailableId = 'photo-service-unavailable';
  const pickable = step === 'empty' || step === 'selected' || step === 'failed';
  const unavailableNote =
    pickable
      ? serviceUnavailable ? 'Esta opción se habilitará cuando el servicio de fotos esté disponible.' : null
      : step === 'processing'
        ? canInspect ? null : 'Actualizar se habilitará cuando el servicio de fotos esté disponible.'
        : step === 'ready'
          ? canActivate ? null : `${changing ? 'Guardar' : 'Continuar'} se habilitará cuando el servicio de fotos esté disponible.`
          : null;
  const describedBy = unavailableNote ? unavailableId : undefined;
  const pick = () => input.current?.click();
  const pickLabel = step === 'empty' ? 'Elegir foto' : step === 'failed' ? 'Elegir otra foto' : 'Elegir otra';
  const cancellable = operation != null && (operation.state === 'pending_upload' || operation.state === 'processing');
  return <div className="space-y-4">
    <input ref={input} type="file" accept={rules.mimeTypes.join(',')} aria-label="Elegir foto" aria-describedby={pickable ? describedBy : undefined} className="sr-only" onChange={(e) => { void select(e.target.files?.[0] ?? null); }} disabled={!canPick} />
    <div aria-live="polite" className="space-y-1">
      <p role="status" className="text-sm font-semibold text-fg">{copy.title}</p>
      {copy.body && <p className="text-[13px] leading-relaxed text-fg-muted">{copy.body}</p>}
    </div>
    {file && <p className="break-words text-sm text-fg">{file.name}</p>}
    <p className="text-sm text-fg-muted">Hasta {mbLabel(rules.maxBytes)} · mínimo {rules.minWidth} × {rules.minHeight} píxeles.</p>
    {validation && <FormAlert tone="error" title={validation.title}>{validation.body}</FormAlert>}
    {operation && operation.presentation.kind !== 'none' && <BlurredAvatar photo={operation.presentation} name="Mi foto" size="xl" />}
    {operation?.error && <FormAlert tone="error" title={operation.error.message} />}
    {fail && <FormAlert tone="error" title={fail.message} />}
    {unavailableNote && (
      <p id={unavailableId} className="text-[13px] leading-relaxed text-fg-muted">{unavailableNote}</p>
    )}
    <div className="flex flex-wrap gap-2">
      {pickable && (
        <OperationalButton operation="photo.beginUpload" fullWidth={step !== 'failed'} variant={step === 'failed' ? 'primary' : 'secondary'} disabled={!canPick} aria-describedby={describedBy} onClick={pick}>{pickLabel}</OperationalButton>
      )}
      {step === 'selected' && <OperationalButton operation={operation?.state === 'pending_upload' ? 'photo.upload' : 'photo.beginUpload'} disabled={!file || !canUpload} loading={begin.pending || upload.pending} aria-describedby={describedBy} onClick={send}>Subir foto</OperationalButton>}
      {step === 'processing' && id && <OperationalButton operation="photo.getOperation" variant="secondary" disabled={busy} aria-describedby={describedBy} onClick={inspect}>Actualizar</OperationalButton>}
      {step === 'ready' && <OperationalButton operation="photo.activate" loading={activate.pending} aria-describedby={describedBy} onClick={finish}>{changing ? 'Guardar' : 'Continuar'}</OperationalButton>}
      {step === 'failed' && canRetry && file && <OperationalButton operation="photo.beginUpload" variant="secondary" disabled={busy} onClick={() => void send()}>Reintentar</OperationalButton>}
      {cancellable && !confirmCancel && <OperationalButton operation="photo.cancel" variant="secondary" disabled={busy} onClick={() => setConfirmCancel(true)}>Cancelar</OperationalButton>}
    </div>
    {confirmCancel && <div className="space-y-2 rounded-xl border border-line bg-surface-muted/60 p-3">
      <p className="text-sm font-semibold text-fg">¿Descartar esta foto?</p>
      <p className="text-[13px] text-fg-muted">No se guardará nada.</p>
      <div className="flex flex-wrap gap-2">
        <OperationalButton operation="photo.cancel" loading={cancel.pending} onClick={discard}>Descartar</OperationalButton>
        <Button variant="secondary" disabled={cancel.pending} onClick={() => setConfirmCancel(false)}>Seguir</Button>
      </div>
    </div>}
  </div>;
}
