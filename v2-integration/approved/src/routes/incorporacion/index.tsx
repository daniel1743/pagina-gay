import { createFileRoute, Link } from '@tanstack/react-router';
import { BookOpenIcon, CameraIcon, CheckCircle2Icon, FileCheck2Icon, MailCheckIcon } from 'lucide-react';
import { AuthLayout, AuthTitle } from '@/components/v2/layout/AuthLayout';
import { ResourceView } from '@/components/v2/ResourceView';
import { useApp, useMutation, useOp } from '@/v2/runtime';
import { useState } from 'react';
import type { OnboardingState } from '@/contracts/models';
import { agePolicyComplete, policyVersions } from '@/v2/presentation-rules';
import { temporaryAvatarOf } from '@/v2/temporary-avatar';
import { EligibilityGate } from '@/components/v2/EligibilityGate';
import { ReadOnlyNotice, TemporaryAvatarChoicePanel, TemporaryAvatarStatus } from '@/components/v2/TemporaryAvatar';
import { OperationalButton } from '@/components/v2/ui/OperationalButton';
import { Checkbox } from '@/components/v2/ui/FormControls';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { HelpExit } from '@/components/v2/HelpExit';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/incorporacion/')({
  validateSearch: (search: Record<string, unknown>) => ({ motivo: search.motivo === 'foto' ? ('foto' as const) : undefined }),
  head: () => privateHead('Incorporación'),
  component: () => <EligibilityGate onboarding><Onboarding /></EligibilityGate>,
});

/**
 * `2.0.0-design.2` no expone ninguna operación que registre la aceptación de las
 * normas (T-B-07): ni clave de requisito, ni versión exigida, ni recibo. Hasta
 * que exista, la casilla se muestra apagada en vez de simular una aceptación que
 * nadie guarda, y el paso nunca se marca como cumplido.
 */
const NORMS_RECORDABLE = false;

const STEPS = [
  { key: 'auth_confirmation', icon: MailCheckIcon, title: 'Confirma tu correo' },
  { key: 'age_policy', icon: FileCheck2Icon, title: 'Tu edad' },
  { key: 'norms', icon: BookOpenIcon, title: 'Las normas de la comunidad' },
  { key: 'photo', icon: CameraIcon, title: 'Tu foto' },
];

function Onboarding() {
  const state = useOp('onboarding.getState', undefined as never);
  const { motivo } = Route.useSearch();
  return (
    <AuthLayout>
      <AuthTitle title="Completa tu incorporación" subtitle="Cuatro pasos para empezar a participar." />
      {motivo === 'foto' && (
        <p role="status" className="mb-4 rounded-xl border border-brand/30 bg-brand-soft px-4 py-3 text-sm font-semibold text-fg">
          Completa tu foto de perfil para acceder a Chactivo.
        </p>
      )}
      <div className="mb-4 space-y-3">
        <TemporaryAvatarStatus state={state.data} />
        <ReadOnlyNotice state={state.data} />
      </div>
      <ol className="mb-6 space-y-2">
        {STEPS.map((s, i) => {
          // Las normas no se marcan hasta que exista un recibo persistido (T-B-07).
          const complete = s.key === 'norms'
            ? false
            : s.key === 'age_policy'
              ? state.data != null && agePolicyComplete(state.data)
              : state.data?.requirements.find((r) => r.key === s.key)?.satisfied;
          return (
          <li key={s.key} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand"><s.icon className="h-[18px] w-[18px]" aria-hidden /></span>
            <span className="flex-1 text-sm font-semibold text-fg">{i + 1}. {s.title}</span>
            {complete && <CheckCircle2Icon className="h-5 w-5 text-success" aria-label="Completado" />}
          </li>
          );
        })}
      </ol>
      <div className="rounded-2xl border border-line bg-surface">
        <ResourceView compact resource={state} empty={{ title: 'Sin pasos pendientes' }}>
          {(s) => <Requirements state={s} refresh={state.retry} />}
        </ResourceView>
      </div>
      <Link to="/incorporacion/foto" className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand text-base font-semibold text-white hover:bg-brand-strong">
        Ir a mi foto
      </Link>
      {/* D-SUP-01: aquí es donde aterriza quien queda atrapado en la
          incorporación, así que la salida de ayuda tiene que estar en esta
          pantalla y no sólo en el gate de las rutas protegidas. */}
      <HelpExit />
    </AuthLayout>
  );
}

function Requirements({ state, refresh }: { state: OnboardingState; refresh: () => void }) {
  const [attested, setAttested] = useState(false);
  const [normsAccepted, setNormsAccepted] = useState(false);
  const accept = useMutation('onboarding.acceptPolicyAge');
  const complete = useMutation('onboarding.complete');
  const { bumpScope } = useApp();
  const versions = policyVersions(state);
  const temporary = temporaryAvatarOf(state);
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
      <p className="text-sm text-fg-muted">Chactivo es sólo para mayores de 18 años.</p>
      <Checkbox checked={attested} onChange={setAttested}>Confirmo que tengo 18 años o más.</Checkbox>
      <OperationalButton operation="onboarding.acceptPolicyAge" disabled={!attested} loading={accept.pending} onClick={async () => { const r = await accept.run({ ...versions, ageAttestation: attested }); if (r.ok) refresh(); }}>Aceptar y continuar</OperationalButton>
    </div> : <FormAlert tone="info" title="Las condiciones vigentes aún no están disponibles" />)}
    {state.stage === 'age_policy' && <div className="space-y-2 rounded-xl border border-line bg-surface-muted/40 p-3">
      <p className="text-sm font-semibold text-fg">Las normas de la comunidad</p>
      <p className="text-sm text-fg-muted">Son las reglas de convivencia. Léelas antes de aceptarlas.</p>
      <Link to="/legal/$slug" params={{ slug: 'normas' }} className="inline-flex text-sm font-semibold text-brand hover:underline">Leer las normas</Link>
      {/* El requisito lo satisface un recibo del servidor, no una marca local: mientras
          no exista la operación que lo registre, la casilla está apagada, el paso sigue
          pendiente y el motivo se dice junto al control —igual que el resto de acciones
          no certificadas. Nada se guarda en el navegador como prueba de aceptación. */}
      <Checkbox checked={normsAccepted} onChange={setNormsAccepted} disabled={!NORMS_RECORDABLE}>He leído y acepto las normas de la comunidad.</Checkbox>
      {!NORMS_RECORDABLE && (
        <p className="text-[13px] leading-snug text-fg-muted">
          Paso pendiente: falta aceptar las normas. La aceptación sólo cuenta cuando queda registrada en el servidor,
          y ese registro todavía no existe, así que esta casilla no se puede marcar.
        </p>
      )}
    </div>}
    {state.stage === 'processing' && <p role="status" className="text-sm text-fg-muted">Tu foto se está procesando.</p>}
    <OperationalButton operation="onboarding.getState" variant="secondary" onClick={refresh}>Consultar incorporación</OperationalButton>
    {state.canComplete && state.photoVersion && <OperationalButton operation="onboarding.complete" loading={complete.pending} onClick={async () => { if (!state.photoVersion) return; const r = await complete.run({ expectedPhotoVersion: state.photoVersion }); if (r.ok && r.data.stage === 'complete') bumpScope(); else if (r.ok) refresh(); }}>Completar incorporación</OperationalButton>}
    {(accept.error || complete.error || state.error) && <FormAlert tone="error" title={(accept.error ?? complete.error ?? state.error)?.message ?? 'No se pudo continuar'} />}
  </div>;
}
