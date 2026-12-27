import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowRightIcon, CameraIcon, CheckCircle2Icon, LockIcon } from 'lucide-react';
import { AuthLayout, AuthTitle } from '@/components/v2/layout/AuthLayout';
import { ResourceView } from '@/components/v2/ResourceView';
import { useApp, useMutation, useOp } from '@/v2/runtime';
import { useState } from 'react';
import type { OnboardingState, OwnProfileVM } from '@/contracts/models';
import { agePolicyComplete, policyVersions } from '@/v2/presentation-rules';
import { temporaryAvatarOf } from '@/v2/temporary-avatar';
import { EligibilityGate } from '@/components/v2/EligibilityGate';
import { TemporaryAvatarChoicePanel, TemporaryAvatarVisual } from '@/components/v2/TemporaryAvatar';
import { OperationalButton } from '@/components/v2/ui/OperationalButton';
import { Checkbox } from '@/components/v2/ui/FormControls';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { HelpExit, OnboardingSessionControls } from '@/components/v2/HelpExit';
import { privateHead } from '@/v2/seo';
import { PhotoAvatar } from '@/components/v2/views';

export const Route = createFileRoute('/incorporacion/')({
  validateSearch: (search: Record<string, unknown>) => ({ motivo: search.motivo === 'foto' ? ('foto' as const) : undefined }),
  head: () => privateHead('Incorporación'),
  component: () => <EligibilityGate onboarding><Onboarding /></EligibilityGate>,
});

/**
 * La aceptación de normas se registra como recibo independiente mediante el RPC
 * legal canónico después de la atestación de edad. La casilla no se premarca.
 */
const NORMS_RECORDABLE = true;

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
  const [attested, setAttested] = useState(false);
  const [normsAccepted, setNormsAccepted] = useState(false);
  const accept = useMutation('onboarding.acceptPolicyAge');
  const acceptLegal = useMutation('legal.acceptDocument');
  const complete = useMutation('onboarding.complete');
  const { bumpScope } = useApp();
  const navigate = useNavigate();
  const versions = policyVersions(state);
  const temporary = temporaryAvatarOf(state);
  const canEnterWithTemporary = state.canParticipate === true &&
    temporary?.photoRequirementState === 'TEMPORARY_AVATAR_ACTIVE' && temporary.canParticipatePublic === true;
  const canEnterWithRealPhoto = state.canParticipate === true && temporary?.photoRequirementState === 'REAL_PHOTO';
  const policy = state.requirements.find((requirement) => requirement.key === 'policy');
  const policySatisfied = Boolean(policy?.satisfied && policy.requiredVersion);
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
    {state.stage === 'age_policy' && (versions ? <div className="space-y-2 rounded-xl border border-line bg-surface-muted/40 p-3">
      <p className="text-sm font-semibold text-fg">Necesitamos confirmar tu edad.</p>
      <p className="text-sm text-fg-muted">Chactivo es sólo para personas de 18 años o más.</p>
      <Checkbox checked={attested} onChange={setAttested}>Confirmo que tengo 18 años o más.</Checkbox>
      {NORMS_RECORDABLE ? (
        <OperationalButton
          operation="onboarding.acceptPolicyAge"
          disabled={!attested || !normsAccepted}
          loading={accept.pending || acceptLegal.pending}
          onClick={async () => {
            const r = await accept.run({ ...versions, ageAttestation: attested });
            if (!r.ok) return;
            const legal = await acceptLegal.run({ documentType: 'community_policy', acceptanceSource: 'onboarding' });
            if (legal.ok) refresh();
          }}
        >Aceptar y continuar</OperationalButton>
      ) : (
        <p className="rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-[13px] leading-relaxed text-fg" role="status">
          La edad se podrá confirmar cuando las normas definitivas estén aprobadas y su aceptación pueda quedar registrada.
        </p>
      )}
    </div> : <FormAlert tone="info" title="Las condiciones vigentes aún no están disponibles" />)}
    {state.stage === 'age_policy' && !policySatisfied && <div className="space-y-2 rounded-xl border border-warning/30 bg-warning-soft/40 p-3">
      <p className="text-sm font-semibold text-fg">Las normas de la comunidad</p>
      <p className="text-sm text-fg-muted">Son las reglas de convivencia vigentes en su versión 1.0.</p>
      <Link to="/legal/$slug" params={{ slug: 'normas' }} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-brand hover:bg-surface-muted">
        <LockIcon className="h-4 w-4" aria-hidden />
        Leer las normas
      </Link>
      {/* El requisito lo satisface un recibo versionado del servidor, no una marca local. */}
      <Checkbox checked={normsAccepted} onChange={setNormsAccepted} disabled={!NORMS_RECORDABLE}>He leído y acepto las normas de la comunidad.</Checkbox>
      {!NORMS_RECORDABLE && (
        <p className="rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-[13px] leading-snug text-fg">
          La entrada se habilitará cuando exista una versión que el servidor pueda registrar.
        </p>
      )}
    </div>}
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
    {(accept.error || acceptLegal.error || complete.error || state.error) && <FormAlert tone="error" title={(accept.error ?? acceptLegal.error ?? complete.error ?? state.error)?.message ?? 'No se pudo continuar'} />}
  </div>;
}
