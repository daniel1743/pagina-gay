import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowRightIcon, CameraIcon, CheckCircle2Icon } from 'lucide-react';
import { AuthLayout, AuthTitle } from '@/components/v2/layout/AuthLayout';
import { ResourceView } from '@/components/v2/ResourceView';
import { useApp, useMutation, useOp } from '@/v2/runtime';
import { useState } from 'react';
import type { OnboardingState, OwnProfileVM } from '@/contracts/models';
import { temporaryAvatarOf } from '@/v2/temporary-avatar';
import { EligibilityGate } from '@/components/v2/EligibilityGate';
import { TemporaryAvatarChoicePanel, TemporaryAvatarVisual } from '@/components/v2/TemporaryAvatar';
import { OperationalButton } from '@/components/v2/ui/OperationalButton';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { HelpExit, OnboardingSessionControls } from '@/components/v2/HelpExit';
import { privateHead } from '@/v2/seo';
import { PhotoAvatar } from '@/components/v2/views';

export const Route = createFileRoute('/incorporacion/')({
  validateSearch: (search: Record<string, unknown>) => ({ motivo: search.motivo === 'foto' ? ('foto' as const) : undefined }),
  head: () => privateHead('Incorporación'),
  component: () => <EligibilityGate onboarding><Onboarding /></EligibilityGate>,
});

function Onboarding() {
  const state = useOp('onboarding.getState', undefined as never);
  const own = useOp('profile.getOwn', undefined as never);
  const { motivo } = Route.useSearch();
  return (
    <AuthLayout>
      <AuthTitle title="Termina tu incorporación" subtitle="Completa lo que falta para entrar a Principal." />
      {motivo === 'foto' && (
        <p role="status" className="mb-4 rounded-xl border border-brand/30 bg-brand-soft px-4 py-3 text-sm font-semibold text-fg">
          Completa tu foto de perfil para acceder a Chactivo.
        </p>
      )}
      <div className="mb-4">
        <CurrentPhotoSummary state={state.data} profile={own.data} />
      </div>
      <div className="rounded-2xl border border-line bg-surface">
        <ResourceView compact resource={state} empty={{ title: 'Sin pasos pendientes' }}>
          {(s) => <Requirements state={s} refresh={state.retry} />}
        </ResourceView>
      </div>
      <OnboardingSessionControls />
      <HelpExit />
    </AuthLayout>
  );
}

function CurrentPhotoSummary({ state, profile }: { state: OnboardingState | null; profile: OwnProfileVM | null }) {
  const photo = profile?.photo;
  const temporary = temporaryAvatarOf(state);
  const temporaryFallback = temporary?.photoRequirementState === 'TEMPORARY_AVATAR_ACTIVE' && temporary.variant !== null
    ? <TemporaryAvatarVisual variant={temporary.variant} size="lg" />
    : undefined;
  const readyByState = state?.stage === 'complete' || (state?.stage === 'photo' && state.canComplete === true);
  const hasServerPhoto = photo?.kind === 'blurred' || readyByState;
  if (!hasServerPhoto) return null;

  return (
    <section aria-labelledby="current-photo-title" className="flex items-center gap-3 rounded-2xl border border-success/25 bg-success-soft/50 p-3.5">
      {photo?.kind === 'blurred' ? (
        <PhotoAvatar photo={photo} name={profile?.displayName ?? 'Mi foto'} size="lg" fallback={temporaryFallback} />
      ) : (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-strong">
          <CheckCircle2Icon className="h-7 w-7" aria-hidden />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h2 id="current-photo-title" className="text-sm font-bold text-fg">Fotografía guardada</h2>
        <p className="mt-0.5 text-[13px] leading-relaxed text-fg-muted">
          {photo?.kind === 'blurred'
            ? 'Esta es la versión desenfocada que verá la comunidad. Tu original permanece privada.'
            : 'El servidor confirmó tu fotografía. La miniatura aparecerá cuando esté disponible.'}
        </p>
        <Link to="/incorporacion/foto" className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline">
          Cambiar fotografía (opcional)
          <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

function Requirements({ state, refresh }: { state: OnboardingState; refresh: () => void }) {
  const complete = useMutation('onboarding.complete');
  const { bumpScope } = useApp();
  const navigate = useNavigate();
  const temporary = temporaryAvatarOf(state);
  const canEnterWithTemporary = state.canParticipate === true &&
    temporary?.photoRequirementState === 'TEMPORARY_AVATAR_ACTIVE' && temporary.canParticipatePublic === true;
  const canEnterWithRealPhoto = state.canParticipate === true && temporary?.photoRequirementState === 'REAL_PHOTO';
  const [variant, setVariant] = useState<number | null>(temporary?.variant ?? null);
  const showChoice =
    temporary?.photoRequirementState === 'TEMPORARY_AVATAR_AVAILABLE' ||
    temporary?.photoRequirementState === 'TEMPORARY_AVATAR_ACTIVE';
  return <div className="space-y-4 p-4">
    {showChoice && (
      <TemporaryAvatarChoicePanel
        state={state}
        value={variant}
        onSelect={setVariant}
      />
    )}
    {state.stage === 'auth_confirmation' && <p className="text-sm text-fg-muted">Confirma tu correo para continuar.</p>}
    {state.stage === 'blocked' && <FormAlert tone="error" title="Incorporación bloqueada" />}
    {state.stage === 'age_policy' && (
      <FormAlert tone="info" title="Completa la aceptación durante el registro">
        La mayoría de edad y los documentos legales se aceptan una sola vez al crear la cuenta. Puedes consultar las normas vigentes en{' '}
        <Link to="/legal/$slug" params={{ slug: 'normas' }} className="font-semibold text-brand hover:underline">Normas de la comunidad</Link>.
      </FormAlert>
    )}
    {state.stage === 'processing' && <p role="status" className="text-sm text-fg-muted">Tu foto se está procesando.</p>}
    {state.canComplete && state.photoVersion && <OperationalButton operation="onboarding.complete" loading={complete.pending} onClick={async () => { if (!state.photoVersion) return; const r = await complete.run({ expectedPhotoVersion: state.photoVersion }); if (r.ok && r.data.stage === 'complete') { bumpScope(); void navigate({ to: '/chat/salas' }); } else if (r.ok) refresh(); }}>Continuar a Principal <ArrowRightIcon className="ml-1.5 h-4 w-4" aria-hidden /></OperationalButton>}
    {state.stage === 'complete' && (
      <Link to="/chat/salas" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-white hover:bg-brand-strong">
        Continuar a Principal <ArrowRightIcon className="h-4 w-4" aria-hidden />
      </Link>
    )}
    {(canEnterWithTemporary || canEnterWithRealPhoto) && state.stage !== 'complete' && !(state.canComplete && state.photoVersion) && (
      <Link to="/chat/salas" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-white hover:bg-brand-strong">
        Entrar a Sala Principal <ArrowRightIcon className="h-4 w-4" aria-hidden />
      </Link>
    )}
    {state.stage === 'photo' && !state.photoVersion && (
      <Link to="/incorporacion/foto" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-white hover:bg-brand-strong">
        Continuar con tu fotografía <CameraIcon className="h-4 w-4" aria-hidden />
      </Link>
    )}
    {(complete.error || state.error) && <FormAlert tone="error" title={(complete.error ?? state.error)?.message ?? 'No se pudo continuar'} />}
  </div>;
}
