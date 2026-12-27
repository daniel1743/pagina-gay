import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { sessionDestination } from '@/v2/presentation-rules';
import { EyeIcon, EyeOffIcon, LockIcon, MailIcon, UserRoundIcon } from 'lucide-react';
import type { Failure } from '@/contracts/models';
import { newMutationId, ports, useApp } from '@/v2/runtime';
import { consumePendingRecoveryLinkError, parseRecoveryRedirectParams, type RecoveryLinkError } from '@/v2/auth/supabase-auth-session';
import { Input } from './ui/Input';
import { OperationalButton } from './ui/OperationalButton';
import { IconButton } from './ui/IconButton';
import { useEffect } from 'react';
import { Checkbox } from './ui/FormControls';
import { FormAlert } from './layout/FormAlert';
import { AuthLayout, AuthTitle } from './layout/AuthLayout';
import { policyVersions } from '@/v2/presentation-rules';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LEGAL_ACCEPTANCE_ENABLED = true;

function FailureAlert({ f }: { f: Failure }) {
  if (f.code === 'BACKEND_NOT_READY') {
    return (
      <FormAlert tone="info" title="El acceso aún no está habilitado">
        Estamos preparando las cuentas. Tus datos no se enviaron ni se guardaron; puedes intentarlo más adelante.
      </FormAlert>
    );
  }
  if (f.code === 'NOT_CONFIRMED') {
    return <FormAlert tone="info" title="Confirma tu correo">Revisa el enlace que enviamos antes de volver a entrar.</FormAlert>;
  }
  return <FormAlert tone="error" title={f.message} />;
}

function AuthFailureAlert({ f, register = false }: { f: Failure; register?: boolean }) {
  if (f.code === 'BACKEND_NOT_READY') return <FailureAlert f={f} />;
  if (f.code === 'NOT_CONFIRMED') {
    return <FormAlert tone="info" title="Confirma tu correo">Revisa el enlace que enviamos antes de volver a entrar.</FormAlert>;
  }
  if (f.code === 'RATE_LIMITED') {
    return <FormAlert tone="error" title="Demasiados intentos">Espera unos minutos antes de volver a intentarlo.</FormAlert>;
  }
  if (f.code === 'SERVICE_ERROR') {
    return <FormAlert tone="error" title="No pudimos conectar con el servicio">Inténtalo de nuevo en un momento.</FormAlert>;
  }
  return register
    ? <FormAlert tone="error" title="No pudimos crear tu cuenta.">Revisa los datos e inténtalo de nuevo.</FormAlert>
    : <CredentialsAlert />;
}

function PasswordField({ value, onChange, label, error, hint, autoComplete }: { value: string; onChange: (v: string) => void; label: string; error?: string; hint?: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <Input
      label={label}
      hint={hint}
      type={show ? 'text' : 'password'}
      autoComplete={autoComplete}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
      leftIcon={<LockIcon className="h-4 w-4" />}
      rightSlot={
        <IconButton size="sm" onClick={() => setShow((s) => !s)} label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} icon={show ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />} />
      }
    />
  );
}

/**
 * Credenciales que no coinciden. Un solo mensaje, sin revelar si el correo existe,
 * y con el contexto de la versión anterior fuera del error de escritura.
 */
function CredentialsAlert() {
  return (
    <FormAlert tone="error" title="El correo o la contraseña no coinciden.">
      Si venías de la versión anterior, tu contraseña no funciona aquí.{' '}
      <Link to="/crear-cuenta" className="font-semibold text-brand hover:underline">Crear cuenta</Link>
    </FormAlert>
  );
}

export function LoginForm() {
  const { scopeRevision, bumpScope, session } = useApp();
  const navigate = useNavigate();
  useEffect(() => { if (session.data?.status === 'eligible' || session.data?.status === 'read_only' || session.data?.status === 'bootstrap') { const to = sessionDestination(session.data.status); if (to) void navigate({ to, replace: true }); } }, [session.data, navigate]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<Failure | null>(null);
  // CP-LOG-03: el login no valida longitud; una contraseña V1 corta es válida aquí.
  const emailError = touched && !EMAIL_RE.test(email) ? 'Escribe un correo válido.' : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setFail(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail) || password.length === 0) return;
    setBusy(true);
    const r = await ports.invoke('auth.signIn', { email: cleanEmail, password }, { scopeRevision });
    setBusy(false);
    if (!r.ok) setFail(r); // draft preserved (email y contraseña); never logged
    else { setPassword(''); bumpScope(); const to = sessionDestination(r.data.status); if (to) void navigate({ to, replace: true }); }
  };

  return (
    <AuthLayout>
      <AuthTitle title="Entrar" subtitle="Entra con tu cuenta de Chactivo." />
      <form onSubmit={submit} noValidate className="space-y-4">
        {fail && <AuthFailureAlert f={fail} />}
        <Input label="Correo" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={emailError} leftIcon={<MailIcon className="h-4 w-4" />} />
        <PasswordField label="Contraseña" autoComplete="current-password" value={password} onChange={setPassword} />
        <div className="flex justify-end">
          <Link to="/recuperar" className="text-sm font-semibold text-brand hover:underline">¿Olvidaste tu contraseña?</Link>
        </div>
        <OperationalButton operation="auth.signIn" type="submit" fullWidth size="lg" loading={busy}>Entrar</OperationalButton>
      </form>
      <div className="mt-6 rounded-xl border border-line bg-surface-muted/60 px-4 py-3 text-sm text-fg-muted">
        <p className="font-semibold text-fg">¿Tenías cuenta en la versión anterior?</p>
        <p className="mt-0.5">Esa cuenta no continúa aquí. Crea una nueva y entras en un minuto.</p>
        <Link to="/crear-cuenta" className="mt-2 inline-flex font-semibold text-brand hover:underline">Crear cuenta</Link>
      </div>
    </AuthLayout>
  );
}

export function RegisterForm() {
  const { scopeRevision, bumpScope } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adult, setAdult] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [normsAccepted, setNormsAccepted] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<Failure | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [created, setCreated] = useState(false);
  const legalReady = termsAccepted && privacyAccepted && normsAccepted;

  async function recordRegistrationAcceptances(): Promise<Failure | null> {
    const onboarding = await ports.invoke('onboarding.getState', undefined as never, { scopeRevision });
    if (!onboarding.ok) return onboarding;
    const versions = policyVersions(onboarding.data);
    if (!versions) return { ok: false, code: 'NOT_CONFIRMED', message: 'No pudimos confirmar la versión legal vigente.', retryable: true };

    // La edad sigue siendo un requisito de elegibilidad del servidor, pero la
    // decisión visible ocurre una sola vez, aquí, durante el alta.
    const age = await ports.invoke('onboarding.acceptPolicyAge', {
      ...versions,
      ageAttestation: true,
      clientMutationId: newMutationId(),
    } as never, { scopeRevision });
    if (!age.ok) return age;

    for (const documentType of ['terms', 'privacy', 'community_policy'] as const) {
      const receipt = await ports.invoke('legal.acceptDocument', {
        documentType,
        acceptanceSource: 'registration',
        clientMutationId: newMutationId(),
      } as never, { scopeRevision });
      if (!receipt.ok) return receipt;
    }
    return null;
  }

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    setTouched(true);
    setFail(null);
    const cleanEmail = email.trim().toLowerCase();
    if (name.trim().length < 2 || !EMAIL_RE.test(cleanEmail) || password.length < 8 || !adult || !legalReady) return;
    setBusy(true);
    const r = await ports.invoke('auth.signUp', { email: cleanEmail, password, displayName: name.trim() }, { scopeRevision });
    if (!r.ok) { setBusy(false); setFail(r); }
    else if (r.data.confirmationRequired) {
      setBusy(false);
      setPassword('');
      setConfirm(true);
    } else {
      const acceptanceFailure = await recordRegistrationAcceptances();
      setBusy(false);
      if (acceptanceFailure) { setPassword(''); setFail(acceptanceFailure); }
      else { setPassword(''); bumpScope(); setCreated(true); }
    }
  };

  return (
    <AuthLayout compact>
      <AuthTitle compact title="Crear cuenta" subtitle="Es gratis. Después completarás tu perfil con una foto." />
      {confirm ? (
        <FormAlert tone="success" title="Revisa tu correo">Te enviamos un enlace para confirmar tu cuenta.</FormAlert>
      ) : created ? (
        <div className="space-y-4">
          <FormAlert tone="success" title="Tu cuenta está creada.">Ya puedes entrar.</FormAlert>
          <Link to="/entrar" className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand px-6 text-base font-semibold text-white hover:bg-brand-strong">Entrar</Link>
        </div>
      ) : (
        <>
          <div className="mb-2 rounded-xl border border-line bg-surface-muted/60 px-3 py-2 text-xs leading-tight text-fg-muted">
            <p className="font-semibold text-fg">Esta es una cuenta nueva.</p>
            <p className="mt-0.5">No recuperamos cuentas anteriores: empiezas de cero, con tu nombre y tu foto.</p>
          </div>
          <form onSubmit={submit} noValidate className="space-y-3 xl:space-y-2.5">
            {fail && (fail.code === 'BACKEND_NOT_READY' || fail.code === 'NOT_CONFIRMED' || fail.code === 'RATE_LIMITED' || fail.code === 'SERVICE_ERROR' ? <AuthFailureAlert f={fail} register /> : (
              <div className="space-y-2">
                <AuthFailureAlert f={fail} register />
                <button type="button" onClick={() => void submit()} className="inline-flex h-9 items-center rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg hover:bg-surface-muted">Reintentar</button>
              </div>
            ))}
            <div className="grid gap-3 xl:grid-cols-2 xl:gap-2.5">
            <Input label="Nombre visible" hint="Así te verán los demás." autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} error={touched && name.trim().length < 2 ? 'Escribe al menos 2 caracteres.' : undefined} leftIcon={<UserRoundIcon className="h-4 w-4" />} />
            <Input label="Correo" hint="Lo usaremos para confirmar tu cuenta." type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={touched && !EMAIL_RE.test(email) ? 'Escribe un correo válido.' : undefined} leftIcon={<MailIcon className="h-4 w-4" />} />
            </div>
            <PasswordField label="Contraseña" hint="Al menos 8 caracteres." autoComplete="new-password" value={password} onChange={setPassword} error={touched && password.length < 8 ? 'La contraseña necesita al menos 8 caracteres.' : undefined} />
            {/* La edad es una atestación separada. Las tres aceptaciones son
                independientes, no vienen premarcadas y nunca se guardan en el
                navegador; el recibo versionado lo emite el RPC server-side. */}
            <Checkbox checked={adult} onChange={setAdult} error={touched && !adult}>
              Tengo 18 años o más.
            </Checkbox>
            <fieldset className="space-y-1.5 rounded-xl border border-line bg-surface-muted/50 p-3" aria-describedby="legal-acceptance-status">
              <legend className="px-1 text-sm font-semibold text-fg">Aceptaciones legales</legend>
              <Checkbox checked={termsAccepted} onChange={setTermsAccepted} disabled={!LEGAL_ACCEPTANCE_ENABLED} error={touched && !termsAccepted}>
                Acepto los <Link to="/legal/$slug" params={{ slug: 'terminos' }} className="font-semibold text-brand hover:underline">Términos y condiciones</Link>.
              </Checkbox>
              <Checkbox checked={privacyAccepted} onChange={setPrivacyAccepted} disabled={!LEGAL_ACCEPTANCE_ENABLED} error={touched && !privacyAccepted}>
                Acepto la <Link to="/legal/$slug" params={{ slug: 'privacidad' }} className="font-semibold text-brand hover:underline">Política de privacidad</Link>.
              </Checkbox>
              <Checkbox checked={normsAccepted} onChange={setNormsAccepted} disabled={!LEGAL_ACCEPTANCE_ENABLED} error={touched && !normsAccepted}>
                Acepto las <Link to="/legal/$slug" params={{ slug: 'normas' }} className="font-semibold text-brand hover:underline">Normas de la comunidad</Link>.
              </Checkbox>
              <p id="legal-acceptance-status" className="text-xs leading-tight text-fg-muted">
                Debes aceptar cada documento por separado. La versión 1.0 se registra mediante recibos server-side;
                no guardamos aceptaciones en el navegador.
              </p>
            </fieldset>
            <OperationalButton operation="auth.signUp" type="submit" fullWidth size="lg" loading={busy}>{busy ? 'Creando tu cuenta…' : 'Crear cuenta'}</OperationalButton>
          </form>
        </>
      )}
      <p className="mt-4 text-center text-sm text-fg-muted">
        ¿Ya tienes cuenta? <Link to="/entrar" className="font-semibold text-brand hover:underline">Entrar</Link>
      </p>
    </AuthLayout>
  );
}

function RecoveryFailureAlert({ f, mode }: { f: Failure; mode: 'request' | 'complete' }) {
  if (f.code === 'BACKEND_NOT_READY') return <FailureAlert f={f} />;
  if (f.code === 'RATE_LIMITED') {
    return <FormAlert tone="error" title="Demasiados intentos">Espera unos minutos antes de volver a intentarlo.</FormAlert>;
  }
  if (f.code === 'SERVICE_ERROR') {
    return <FormAlert tone="error" title="No pudimos conectar con el servicio">Inténtalo de nuevo en un momento.</FormAlert>;
  }
  if (mode === 'complete' && f.code === 'AUTH_REQUIRED') {
    return (
      <FormAlert tone="error" title="El enlace de recuperación venció o no es válido.">
        Solicita un enlace nuevo para restablecer tu contraseña.{' '}
        <Link to="/recuperar" className="font-semibold text-brand hover:underline">Solicitar nuevo enlace</Link>
      </FormAlert>
    );
  }
  if (mode === 'complete' && f.code === 'INVALID_INPUT') {
    return (
      <FormAlert tone="error" title="No pudimos guardar esa contraseña.">
        Elige una contraseña nueva de al menos 8 caracteres distinta de la anterior.
      </FormAlert>
    );
  }
  return <FormAlert tone="error" title="No pudimos completar la solicitud.">Revisa los datos e inténtalo de nuevo.</FormAlert>;
}

export function RecoverForm() {
  const { scopeRevision } = useApp();
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<Failure | null>(null);
  const [sent, setSent] = useState(false);
  const cleanEmail = email.trim().toLowerCase();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setFail(null);
    if (!EMAIL_RE.test(cleanEmail)) return;
    setBusy(true);
    const r = await ports.invoke('auth.requestRecovery', { email: cleanEmail }, { scopeRevision });
    setBusy(false);
    if (r.ok) setSent(true);
    else setFail(r);
  };

  return (
    <AuthLayout>
      <AuthTitle title="Recuperar acceso" subtitle="Te enviaremos un enlace para crear una nueva contraseña." />
      {sent ? (
        <FormAlert tone="success" title="Si el correo existe, recibirás un enlace">Revisa también tu carpeta de spam. El enlace tiene una validez limitada.</FormAlert>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {fail && <RecoveryFailureAlert f={fail} mode="request" />}
          <Input label="Correo" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={touched && !EMAIL_RE.test(cleanEmail) ? 'Escribe un correo válido.' : undefined} leftIcon={<MailIcon className="h-4 w-4" />} />
          <OperationalButton operation="auth.requestRecovery" type="submit" fullWidth size="lg" loading={busy}>Enviar enlace</OperationalButton>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/entrar" className="font-semibold text-brand hover:underline">Volver a entrar</Link></p>
    </AuthLayout>
  );
}

export function ResetForm() {
  const { scopeRevision, bumpScope } = useApp();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<Failure | null>(null);
  const [done, setDone] = useState(false);
  const [linkError, setLinkError] = useState<RecoveryLinkError | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const parsed = parseRecoveryRedirectParams(window.location.hash, window.location.search);
    const pending = consumePendingRecoveryLinkError();
    const error = parsed.linkError ?? pending;
    if (error !== null) {
      setLinkError(error);
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch {
        // No bloquear el aviso si replaceState no está disponible.
      }
    }
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setFail(null);
    if (password.length < 8 || password !== again) return;
    setBusy(true);
    const r = await ports.invoke('auth.completeRecovery', { password }, { scopeRevision });
    setBusy(false);
    if (r.ok) { setPassword(''); setAgain(''); bumpScope(); setDone(true); }
    else setFail(r);
  };

  return (
    <AuthLayout>
      <AuthTitle title="Nueva contraseña" subtitle="Elige una contraseña segura de al menos 8 caracteres." />
      {done ? (
        <div className="space-y-4">
          <FormAlert tone="success" title="Contraseña actualizada">Ya puedes iniciar sesión con tu nueva contraseña.</FormAlert>
          <Link to="/entrar" className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand px-6 text-base font-semibold text-white hover:bg-brand-strong">Entrar</Link>
        </div>
      ) : linkError !== null ? (
        <div className="space-y-4">
          <FormAlert
            tone="error"
            title={linkError === 'expired' ? 'El enlace de recuperación venció.' : 'El enlace de recuperación no es válido.'}
          >
            Por seguridad, los enlaces de recuperación caducan o sirven una sola vez. Solicita uno nuevo para continuar.
          </FormAlert>
          <Link to="/recuperar" className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand px-6 text-base font-semibold text-white hover:bg-brand-strong">Solicitar nuevo enlace</Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {fail && <RecoveryFailureAlert f={fail} mode="complete" />}
          <PasswordField label="Nueva contraseña" autoComplete="new-password" value={password} onChange={setPassword} error={touched && password.length < 8 ? 'Al menos 8 caracteres.' : undefined} />
          <PasswordField label="Repite la contraseña" autoComplete="new-password" value={again} onChange={setAgain} error={touched && again !== password ? 'Las contraseñas no coinciden.' : undefined} />
          <OperationalButton operation="auth.completeRecovery" type="submit" fullWidth size="lg" loading={busy}>Guardar contraseña</OperationalButton>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/entrar" className="font-semibold text-brand hover:underline">Volver a entrar</Link></p>
    </AuthLayout>
  );
}
