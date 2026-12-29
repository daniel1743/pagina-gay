import { useCapability } from '@/v2/capability';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowRightIcon, CameraIcon, CheckCircle2Icon, Loader2Icon, LockIcon, RefreshCwIcon, UploadIcon } from 'lucide-react';
import type { Failure, OnboardingState, PhotoOperation, PhotoRules } from '@/contracts/models';
import { ports, useApp, useMutation, useOp } from '@/v2/runtime';
import { participationOf, temporaryAvatarOf } from '@/v2/temporary-avatar';
import { ResourceView } from './ResourceView';
import { FormAlert } from './layout/FormAlert';
import { Button } from './ui/Button';
import { OperationalButton } from './ui/OperationalButton';
import { BlurredAvatar } from './PhotoPresentation';
import { ReadOnlyNotice, TemporaryAvatarChoicePanel, TemporaryAvatarStatus } from './TemporaryAvatar';
import { failure } from '@/contracts/runtime';

/** Las cifras siguen viniendo de `photo.getRules`; sólo se presentan en unidades humanas. */
function mbLabel(maxBytes: number) {
  return `${Math.max(1, Math.floor(maxBytes / (1024 * 1024)))} MB`;
}

function fileSizeLabel(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const MIME_LABEL: Record<string, string> = { 'image/jpeg': 'JPG', 'image/jpg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WEBP', 'image/heic': 'HEIC' };

function formatsLabel(mimeTypes: string[]) {
  const names = mimeTypes.map((t) => MIME_LABEL[t]).filter((t): t is string => Boolean(t));
  return names.length === 0 ? 'compatible' : names.join(', ');
}

type Step = 'empty' | 'selected' | 'uploading' | 'processing' | 'ready' | 'failed';

/**
 * Intervalos de verificación durante el procesamiento server-side.
 * Suma total: 22.3 s (dentro del techo de 20–25 s) para responder rápido si
 * Sharp terminó y evitar esperas prolongadas sin diagnóstico.
 */
export const PHOTO_PROCESSING_POLL_DELAYS_MS = [
  800, 1500, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000,
] as const;

async function readImageDimensions(file: File): Promise<{ width: number; height: number } | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      const image = await createImageBitmap(file);
      const dimensions = { width: image.width, height: image.height };
      image.close();
      return dimensions;
    } catch {
      // Algunos navegadores móviles no decodifican HEIC/HEIF en el cliente.
      // El servidor sigue siendo la autoridad de formato y tamaño.
    }
  }
  if (typeof Image === 'undefined' || typeof URL.createObjectURL !== 'function') return null;
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<{ width: number; height: number } | null>((resolve) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => resolve(null);
      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

const STEP_COPY: Record<Step, { title: string; body?: string; progress?: number }> = {
  empty: {
    title: 'Subir mi fotografía',
    body: 'Elige una foto desde tu galería o cámara. Tu imagen original es privada y los demás ven una versión desenfocada.',
  },
  selected: {
    title: 'Vista previa de tu fotografía',
    body: 'Revisa que se vea bien antes de confirmarla y subirla.',
  },
  uploading: {
    title: 'Subiendo tu fotografía…',
    body: 'Paso 1 de 2 · Enviando imagen de forma segura.',
    progress: 45,
  },
  processing: {
    title: 'Preparando versión desenfocada…',
    body: 'Paso 2 de 2 · Suele tardar unos segundos. Puedes verificar el estado o volver más tarde.',
    progress: 80,
  },
  ready: {
    title: '¡Tu fotografía quedó guardada!',
    body: 'Los demás ya ven la versión desenfocada y tu imagen original sigue privada.',
    progress: 100,
  },
  failed: {
    title: 'No pudimos preparar tu fotografía.',
    body: 'Puede que el archivo esté dañado o en un formato no compatible. Prueba con otra imagen.',
  },
};

const CHANGE_COPY: Partial<Record<Step, { title: string; body?: string; progress?: number }>> = {
  empty: {
    title: 'Cambiar mi fotografía',
    body: 'Tu fotografía actual sigue visible hasta que confirmes y guardes la nueva.',
  },
  ready: {
    title: '¡Tu nueva fotografía quedó guardada!',
    body: 'Los demás ya ven la versión desenfocada actualizada.',
    progress: 100,
  },
};

export function PhotoPipeline() {
  const rules = useOp('photo.getRules', undefined as never);
  const onboarding = useOp('onboarding.getState', undefined as never);
  const temporaryState = temporaryAvatarOf(onboarding.data)?.photoRequirementState;
  return (
    <div className="space-y-4">
      <TemporaryAvatarStatus state={onboarding.data} hideUploadLink />
      {temporaryState !== 'TEMPORARY_AVATAR_EXPIRED' && (
        <ReadOnlyNotice state={onboarding.data} hideUploadLink />
      )}
      <ResourceView resource={rules} empty={{ title: 'Reglas de foto no disponibles' }}>
        {(r) => (
          <ResourceView resource={onboarding} empty={{ title: 'Estado no disponible' }}>
            {(s) => (
              <Pipeline
                rules={r}
                onboarding={s}
                expectedPhotoVersion={s.photoVersion}
                existingId={s.photoOperationId}
                canRetry={s.canRetry}
                changing={s.stage === 'complete'}
              />
            )}
          </ResourceView>
        )}
      </ResourceView>
    </div>
  );
}

function Pipeline({
  rules,
  onboarding,
  expectedPhotoVersion,
  existingId,
  canRetry,
  changing,
}: {
  rules: PhotoRules;
  onboarding: OnboardingState;
  expectedPhotoVersion: string | null;
  existingId: string | null;
  canRetry: boolean;
  changing: boolean;
}) {
  const { scopeRevision, bumpScope } = useApp();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [operation, setOperation] = useState<PhotoOperation | null>(null);
  const [fail, setFail] = useState<Failure | null>(null);
  const [validation, setValidation] = useState<{ title: string; body: string } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [processingTimedOut, setProcessingTimedOut] = useState(false);
  const [processingFailed, setProcessingFailed] = useState(false);
  const [checking, setChecking] = useState(false);

  const temporary = temporaryAvatarOf(onboarding);
  const [tempVariant, setTempVariant] = useState<number | null>(temporary?.variant ?? null);
  // Solo se permite salir mientras la foto se procesa si el servidor ya
  // concedió explícitamente el avatar temporal y la participación pública.
  // Nunca se infiere este permiso desde el estado local del selector.
  const temporaryParticipation = participationOf(onboarding);
  const canContinueWithTemporary =
    temporary?.photoRequirementState === 'TEMPORARY_AVATAR_ACTIVE' &&
    onboarding.canParticipate === true &&
    temporary.canParticipatePublic === true &&
    temporaryParticipation.canParticipate;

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

  useEffect(() => {
    if (!file || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const inspectInFlight = useRef(false);
  const explicitRetryInFlight = useRef(false);
  const inspect = useCallback(async (options?: { retryProcess?: boolean }) => {
    const isExplicitRetry = options?.retryProcess === true;
    if (!id || !canInspect) return;
    if (isExplicitRetry ? explicitRetryInFlight.current : (inspectInFlight.current || explicitRetryInFlight.current)) return;
    if (isExplicitRetry) {
      explicitRetryInFlight.current = true;
      setChecking(true);
      setProcessingTimedOut(false);
      setProcessingFailed(false);
      setFail(null);
    } else {
      inspectInFlight.current = true;
    }
    try {
      const payload = isExplicitRetry ? ({ operationId: id, retryProcess: true } as never) : { operationId: id };
      const r = await ports.invoke('photo.getOperation', payload, { scopeRevision });
      if (r.ok) {
        setOperation(r.data);
        if (isExplicitRetry || r.data.state === 'ready') {
          setProcessingTimedOut(false);
          setProcessingFailed(false);
          setFail(null);
        }
      } else {
        setFail(r);
        if (isExplicitRetry) setProcessingFailed(true);
      }
    } finally {
      if (isExplicitRetry) {
        explicitRetryInFlight.current = false;
        setChecking(false);
      } else {
        inspectInFlight.current = false;
      }
    }
  }, [canInspect, id, scopeRevision]);
  useEffect(() => { if (existingId) void inspect(); }, [existingId]);
  useEffect(() => {
    if (operation?.state !== 'processing' || !id || !canInspect || processingTimedOut || processingFailed) return;
    let active = true;
    let checks = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleNext = (delayMs: number) => {
      timer = setTimeout(poll, delayMs);
    };
    const poll = async () => {
      if (!active) return;
      if (document.visibilityState === 'hidden') {
        scheduleNext(2000);
        return;
      }
      checks += 1;
      await inspect();
      if (!active) return;
      if (checks >= PHOTO_PROCESSING_POLL_DELAYS_MS.length) {
        setProcessingTimedOut(true);
        setFail(failure('PHOTO_PROCESSING', true));
        return;
      }
      scheduleNext(PHOTO_PROCESSING_POLL_DELAYS_MS[checks] ?? 2000);
    };
    scheduleNext(PHOTO_PROCESSING_POLL_DELAYS_MS[0]);
    return () => {
      active = false;
      if (timer !== null) clearTimeout(timer);
    };
  }, [canInspect, id, inspect, operation?.state, processingFailed, processingTimedOut]);

  const setResult = (r: Awaited<ReturnType<typeof begin.run>>) => {
    if (r.ok) {
      setOperation(r.data);
      setProcessingTimedOut(false);
      setProcessingFailed(false);
      setFail(null);
    } else {
      setFail(r);
    }
  };

  const uploadAndActivate = async (opId: string) => {
    if (!file) return null;
    const uploaded = await upload.run({ operationId: opId, bytes: file });
    setResult(uploaded);
    if (!uploaded.ok) return null;
    const activated = await activate.run({ operationId: uploaded.data.operationId, expectedPhotoVersion });
    if (activated.ok) {
      setResult(activated);
    } else {
      setFail(activated);
      setProcessingFailed(true);
    }
    return activated;
  };

  const retryProcessing = async () => {
    if (!id || !canInspect) return;
    await inspect({ retryProcess: true });
  };

  const send = async () => {
    if (!file || !canUpload || !canBegin) return;
    setValidation(null);
    setProcessingFailed(false);
    setProcessingTimedOut(false);
    if (operation?.state === 'pending_upload') { await uploadAndActivate(operation.operationId); return; }
    const r = await begin.run({ byteSize: file.size, mimeType: file.type });
    setResult(r);
    if (r.ok && r.data.state === 'pending_upload') await uploadAndActivate(r.data.operationId);
  };

  const select = async (selected: File | null) => {
    setFile(null); setValidation(null); setFail(null); setProcessingTimedOut(false); setProcessingFailed(false);
    if (!selected) return;
    if (!rules.mimeTypes.includes(selected.type) || selected.size > rules.maxBytes) {
      setValidation({ title: 'Ese archivo no sirve.', body: `Usa una imagen ${formatsLabel(rules.mimeTypes)} de hasta ${mbLabel(rules.maxBytes)}.` });
      return;
    }
    try {
      const dimensions = await readImageDimensions(selected);
      // Si el navegador no puede decodificar un formato admitido, la galería
      // no se bloquea: photo_begin_upload/photo_activate validan en servidor.
      if (dimensions === null) { setFile(selected); return; }
      const { width, height } = dimensions;
      if (width < rules.minWidth || height < rules.minHeight) {
        setValidation({ title: 'La imagen es muy pequeña.', body: `Necesita al menos ${rules.minWidth} × ${rules.minHeight} píxeles.` });
        return;
      }
      if (width * height > rules.maxPixels) {
        setValidation({ title: 'La imagen es muy grande.', body: 'Prueba con otra imagen.' });
        return;
      }
      setFile(selected);
    } catch { setFile(selected); }
  };

  const discard = async () => {
    if (!operation) return;
    const r = await cancel.run({ operationId: operation.operationId });
    setConfirmCancel(false);
    if (r.ok) { setOperation(null); setFile(null); setValidation(null); setFail(null); } else setFail(r);
  };

  const finishToPrincipal = () => {
    if (!operation || operation.state !== 'ready') return;
    setFile(null);
    // Mantener `ready` visible hasta que la persona pulse el CTA. El cambio de
    // scope puede remontar la pantalla y ocultar la confirmación demasiado
    // pronto si se hace al recibir el estado del servidor.
    bumpScope();
    void navigate({ to: '/chat/salas' });
  };

  const continueWithTemporaryAvatar = () => {
    if (!canContinueWithTemporary) return;
    // El servidor conserva operationId/expiry; limpiar el scope solo fuerza a
    // las pantallas siguientes a releer el permiso y no reinicia las 24 horas.
    bumpScope();
    void navigate({ to: '/chat/salas' });
  };

  const continueWhileChanging = () => {
    if (!changing) return;
    bumpScope();
    void navigate({ to: '/perfil' });
  };

  const busy = begin.pending || upload.pending || activate.pending || cancel.pending || checking;
  const step: Step =
    begin.pending || upload.pending || activate.pending ? 'uploading'
      : processingFailed || processingTimedOut ? 'failed'
        : operation?.state === 'processing' ? 'processing'
          : operation?.state === 'ready' ? 'ready'
            : operation?.state === 'failed' ? 'failed'
              : file ? 'selected'
                : 'empty';

  const copy = (changing ? CHANGE_COPY[step] : undefined) ?? STEP_COPY[step];
  const canPick = canBegin && canUpload && !busy && step !== 'processing' && step !== 'ready';
  const serviceUnavailable = !canBegin || !canUpload;
  const unavailableId = 'photo-service-unavailable';
  const pickable = step === 'empty' || step === 'selected' || step === 'failed';
  const unavailableNote =
    pickable
      ? serviceUnavailable ? 'Esta opción se habilitará cuando el servicio de fotos esté disponible.' : null
      : step === 'processing'
        ? canInspect ? null : 'Actualizar se habilitará cuando el servicio de fotos esté disponible.'
        : step === 'ready'
          ? canActivate ? null : 'Continuar se habilitará cuando el servicio de fotos esté disponible.'
          : null;
  const describedBy = unavailableNote ? unavailableId : undefined;
  const pick = () => input.current?.click();
  const cancellable = operation != null && (operation.state === 'pending_upload' || operation.state === 'processing');

  const showTempOption =
    !changing &&
    step !== 'ready' &&
    step !== 'uploading' &&
    step !== 'processing' &&
    (temporary?.photoRequirementState === 'TEMPORARY_AVATAR_AVAILABLE' ||
      temporary?.photoRequirementState === 'TEMPORARY_AVATAR_ACTIVE');

  return (
    <div className="space-y-4">
      {/* Opción 1 (Principal): Subir mi fotografía */}
      <section aria-labelledby="photo-upload-card-title" className="space-y-4 rounded-2xl border border-line bg-surface p-4 shadow-e1 sm:p-5">
        <input
          ref={input}
          type="file"
          accept={rules.mimeTypes.join(',')}
          aria-label="Subir mi fotografía"
          aria-describedby={pickable ? describedBy : undefined}
          className="sr-only"
          onChange={(e) => {
            void select(e.target.files?.[0] ?? null);
            e.target.value = '';
          }}
          disabled={!canPick}
        />

        <div aria-live="polite" className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h2 id="photo-upload-card-title" role="status" className="text-[16px] font-extrabold text-fg">
              {copy.title}
            </h2>
            {!changing && step !== 'ready' && (
              <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold text-brand-strong">
                Opción 1
              </span>
            )}
          </div>
          {copy.body && <p className="text-[13px] leading-relaxed text-fg-muted">{copy.body}</p>}
        </div>

        {/* Barra de progreso comprensible durante subida/procesamiento */}
        {(step === 'uploading' || step === 'processing') && (
          <div className="space-y-1.5">
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={copy.progress ?? 50}
              aria-label={copy.title}
              className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
            >
              <div
                className="h-full rounded-full bg-brand transition-all duration-300"
                style={{ width: `${copy.progress ?? 50}%` }}
              />
            </div>
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-fg-muted">
              <Loader2Icon className="h-3.5 w-3.5 animate-spin text-brand" aria-hidden />
              {step === 'uploading' ? 'Subiendo archivo al servidor…' : 'Generando versión difuminada…'}
            </p>
          </div>
        )}

        {/* Previsualización local de la foto seleccionada */}
        {file && step === 'selected' && (
          <div className="space-y-2.5 rounded-2xl border border-line bg-surface-muted/50 p-3">
            {previewUrl && (
              <div className="relative mx-auto aspect-square w-full max-w-[220px] overflow-hidden rounded-2xl border border-line bg-surface">
                <img src={previewUrl} alt="Vista previa de tu fotografía seleccionada" className="h-full w-full object-cover" />
                <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-chrome/80 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
                  <LockIcon className="h-3 w-3" aria-hidden />
                  Original privada
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 text-[12.5px] text-fg-muted">
              <span className="min-w-0 truncate font-medium text-fg">{file.name}</span>
              <span className="shrink-0 tabular-nums">{fileSizeLabel(file.size)}</span>
            </div>
          </div>
        )}

        {/* Confirmación visual cuando la foto ya quedó procesada */}
        {step === 'ready' && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-success/30 bg-success-soft/60 p-4 text-center">
            {operation && operation.presentation.kind !== 'none' ? (
              <BlurredAvatar photo={operation.presentation} name="Mi foto" size="xl" />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success-strong">
                <CheckCircle2Icon className="h-8 w-8" aria-hidden />
              </span>
            )}
            <p className="text-[13px] font-semibold text-success-strong">
              Foto verificada y guardada en tu cuenta
            </p>
          </div>
        )}

        {/* Vista previa difuminada si ya existe presentación en estados intermedios */}
        {step !== 'ready' && operation && operation.presentation.kind !== 'none' && (
          <div className="flex justify-center">
            <BlurredAvatar photo={operation.presentation} name="Mi foto" size="xl" />
          </div>
        )}

        {step === 'empty' && (
          <p className="text-[12.5px] text-fg-muted">
            Formatos: {formatsLabel(rules.mimeTypes)} · hasta {mbLabel(rules.maxBytes)} · mínimo {rules.minWidth} × {rules.minHeight} px.
          </p>
        )}

        {validation && <FormAlert tone="error" title={validation.title}>{validation.body}</FormAlert>}
        {operation?.error && <FormAlert tone="error" title={operation.error.message} />}
        {fail && <FormAlert tone="error" title={fail.message} />}
        {unavailableNote && (
          <p id={unavailableId} className="text-[13px] leading-relaxed text-fg-muted">{unavailableNote}</p>
        )}

        {/* UN SOLO CTA PRINCIPAL por estado (sin botones redundantes) */}
        <div className="space-y-2">
          {step === 'empty' && (
            <OperationalButton
              operation="photo.beginUpload"
              fullWidth
              variant="primary"
              disabled={!canPick}
              aria-describedby={describedBy}
              onClick={pick}
            >
              <CameraIcon className="mr-1.5 h-4 w-4" aria-hidden />
              Subir mi fotografía
            </OperationalButton>
          )}

          {step === 'selected' && (
            <>
              <OperationalButton
                operation={operation?.state === 'pending_upload' ? 'photo.upload' : 'photo.beginUpload'}
                fullWidth
                variant="primary"
                disabled={!file || !canUpload}
                loading={begin.pending || upload.pending}
                aria-describedby={describedBy}
                onClick={send}
              >
                <UploadIcon className="mr-1.5 h-4 w-4" aria-hidden />
                Confirmar y subir fotografía
              </OperationalButton>
              <button
                type="button"
                disabled={!canPick}
                onClick={pick}
                className="block w-full py-1.5 text-center text-[13px] font-semibold text-brand hover:underline disabled:opacity-50"
              >
                Elegir otra imagen
              </button>
            </>
          )}

          {step === 'processing' && id && (
            <>
              {canContinueWithTemporary && (
                <div className="space-y-2 rounded-xl border border-brand/25 bg-brand-soft/50 p-3" role="status">
                  <p className="text-[13px] leading-relaxed text-fg">
                    Tu fotografía sigue procesándose en segundo plano. Puedes entrar ahora con tu avatar temporal; la foto original permanece privada.
                  </p>
                  <Button fullWidth variant="primary" onClick={continueWithTemporaryAvatar}>
                    Continuar con avatar temporal
                    <ArrowRightIcon className="ml-1.5 h-4 w-4" aria-hidden />
                  </Button>
                </div>
              )}
              {changing && !canContinueWithTemporary && (
                <div className="space-y-2 rounded-xl border border-brand/25 bg-brand-soft/50 p-3" role="status">
                  <p className="text-[13px] leading-relaxed text-fg">
                    Tu foto anterior sigue visible mientras preparamos la nueva. Puedes seguir en Chactivo sin esperar aquí.
                  </p>
                  <Button fullWidth variant="primary" onClick={continueWhileChanging}>
                    Seguir en Chactivo
                    <ArrowRightIcon className="ml-1.5 h-4 w-4" aria-hidden />
                  </Button>
                </div>
              )}
              <OperationalButton
                operation="photo.getOperation"
                fullWidth
                variant={canContinueWithTemporary || changing ? 'secondary' : 'primary'}
                disabled={busy}
                loading={checking}
                aria-describedby={describedBy}
                onClick={() => void retryProcessing()}
              >
                <RefreshCwIcon className="mr-1.5 h-4 w-4" aria-hidden />
                Verificar estado
              </OperationalButton>
            </>
          )}

          {step === 'ready' && (
            <>
              {canContinueWithTemporary && !canActivate ? (
                <Button fullWidth variant="primary" onClick={continueWithTemporaryAvatar}>
                  Continuar con avatar temporal
                  <ArrowRightIcon className="ml-1.5 h-4 w-4" aria-hidden />
                </Button>
              ) : (
                <OperationalButton
                  operation="photo.activate"
                  fullWidth
                  variant="primary"
                  loading={activate.pending}
                  aria-describedby={describedBy}
                  onClick={finishToPrincipal}
                >
                  Continuar
                  <ArrowRightIcon className="ml-1.5 h-4 w-4" aria-hidden />
                </OperationalButton>
              )}
              {changing && (
                <Link to="/perfil" className="block w-full py-1 text-center text-[13px] font-semibold text-brand hover:underline">
                  Volver
                </Link>
              )}
            </>
          )}

          {step === 'failed' && (
            <>
              {canContinueWithTemporary ? (
                <Button fullWidth variant="primary" onClick={continueWithTemporaryAvatar}>
                  Continuar con avatar temporal
                  <ArrowRightIcon className="ml-1.5 h-4 w-4" aria-hidden />
                </Button>
              ) : (processingTimedOut || processingFailed) && id && canInspect ? (
                <OperationalButton
                  operation="photo.getOperation"
                  fullWidth
                  variant="primary"
                  disabled={busy}
                  loading={checking}
                  onClick={() => void retryProcessing()}
                >
                  <RefreshCwIcon className="mr-1.5 h-4 w-4" aria-hidden />
                  Reintentar procesamiento
                </OperationalButton>
              ) : canRetry && file ? (
                <OperationalButton
                  operation="photo.beginUpload"
                  fullWidth
                  variant="primary"
                  disabled={busy}
                  onClick={() => void send()}
                >
                  Reintentar subida
                </OperationalButton>
              ) : (
                <OperationalButton
                  operation="photo.beginUpload"
                  fullWidth
                  variant="primary"
                  disabled={!canPick}
                  aria-describedby={describedBy}
                  onClick={pick}
                >
                  Elegir otra fotografía
                </OperationalButton>
              )}
              {changing && !canContinueWithTemporary && (
                <Button fullWidth variant="secondary" onClick={continueWhileChanging}>
                  Seguir en Chactivo
                  <ArrowRightIcon className="ml-1.5 h-4 w-4" aria-hidden />
                </Button>
              )}
              {((canRetry && file) || ((processingTimedOut || processingFailed) && id)) && (
                <button
                  type="button"
                  disabled={!canPick}
                  onClick={pick}
                  className="block w-full py-1.5 text-center text-[13px] font-semibold text-brand hover:underline"
                >
                  Elegir otra imagen
                </button>
              )}
            </>
          )}

          {cancellable && !confirmCancel && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmCancel(true)}
              className="block w-full py-1.5 text-center text-[13px] font-semibold text-fg-muted hover:text-fg"
            >
              Cancelar subida
            </button>
          )}
        </div>

        {confirmCancel && (
          <div className="space-y-2 rounded-xl border border-line bg-surface-muted/60 p-3">
            <p className="text-sm font-semibold text-fg">¿Descartar esta fotografía?</p>
            <p className="text-[13px] text-fg-muted">No se guardará nada.</p>
            <div className="flex flex-wrap gap-2">
              <OperationalButton operation="photo.cancel" loading={cancel.pending} onClick={discard}>Descartar</OperationalButton>
              <Button variant="secondary" disabled={cancel.pending} onClick={() => setConfirmCancel(false)}>Seguir</Button>
            </div>
          </div>
        )}
      </section>

      {/* Opción 2 (Secundaria): Avatar temporal humano difuminado (primera visita, máx. 24 h) */}
      {showTempOption && (
        <TemporaryAvatarChoicePanel
          state={onboarding}
          value={tempVariant}
          onSelect={setTempVariant}
          showUploadOption={false}
        />
      )}
    </div>
  );
}
