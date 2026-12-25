import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { sessionDestination } from '@/v2/presentation-rules';
import { EyeIcon, EyeOffIcon, LockIcon, MailIcon, UserRoundIcon } from 'lucide-react';
import type { Failure } from '@/contracts/models';
import { ports, useApp } from '@/v2/runtime';
import { parseRecoveryRedirectParams, type RecoveryLinkError } from '@/v2/auth/supabase-auth-session';
import { Input } from './ui/Input';
import { OperationalButton } from './ui/OperationalButton';
import { IconButton } from './ui/IconButton';
import { useEffect } from 'react';
import { Checkbox } from './ui/FormControls';
import { FormAlert } from './layout/FormAlert';
import { AuthLayout, AuthTitle } from './layout/AuthLayout';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Las versiones legales siguen siendo borradores. Se mantienen separadas y
// enlazadas, pero no se habilitan hasta que exista un recibo server-side para
// cada documento aprobado.
const LEGAL_ACCEPTANCE_ENABLED = false;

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
  const valid = name.trim().length >= 2 && EMAIL_RE.test(email) && password.length >= 8 && adult;

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    setTouched(true);
    setFail(null);
    const cleanEmail = email.trim().toLowerCase();
    if (name.trim().length < 2 || !EMAIL_RE.test(cleanEmail) || password.length < 8 || !adult) return;
    setBusy(true);
    const r = await ports.invoke('auth.signUp', { email: cleanEmail, password, displayName: name.trim() }, { scopeRevision });
    setBusy(false);
    if (!r.ok) setFail(r);
    else { setPassword(''); bumpScope(); if (r.data.confirmationRequired) setConfirm(true); else setCreated(true); }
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
          <div className="mb-3 rounded-xl border border-line bg-surface-muted/60 px-3.5 py-2.5 text-[13px] leading-snug text-fg-muted">
            <p className="font-semibold text-fg">Esta es una cuenta nueva.</p>
            <p className="mt-0.5">No recuperamos cuentas anteriores: empiezas de cero, con tu nombre y tu foto.</p>
          </div>
          <form onSubmit={submit} noValidate className="space-y-3">
            {fail && (fail.code === 'BACKEND_NOT_READY' || fail.code === 'NOT_CONFIRMED' || fail.code === 'RATE_LIMITED' || fail.code === 'SERVICE_ERROR' ? <AuthFailureAlert f={fail} register /> : (
              <div className="space-y-2">
                <AuthFailureAlert f={fail} register />
                <button type="button" onClick={() => void submit()} className="inline-flex h-9 items-center rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg hover:bg-surface-muted">Reintentar</button>
              </div>
            ))}
            <Input label="Nombre visible" hint="Así te verán los demás." autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} error={touched && name.trim().length < 2 ? 'Escribe al menos 2 caracteres.' : undefined} leftIcon={<UserRoundIcon className="h-4 w-4" />} />
            <Input label="Correo" hint="Lo usaremos para confirmar tu cuenta." type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={touched && !EMAIL_RE.test(email) ? 'Escribe un correo válido.' : undefined} leftIcon={<MailIcon className="h-4 w-4" />} />
            <PasswordField label="Contraseña" hint="Al menos 8 caracteres." autoComplete="new-password" value={password} onChange={setPassword} error={touched && password.length < 8 ? 'La contraseña necesita al menos 8 caracteres.' : undefined} />
            {/* La casilla es una autodeclaración de edad, no un recibo: `auth.signUp`
                sólo recibe correo, contraseña y nombre, así que nada de esto queda
                registrado todavía. Por eso no dice «acepto» un documento que aún no
                está publicado, y no se guarda nada en el navegador a modo de prueba. */}
            <Checkbox checked={adult} onChange={setAdult} error={touched && !adult}>
              Tengo 18 años o más.
            </Checkbox>
            <fieldset className="space-y-2 rounded-xl border border-line bg-surface-muted/50 p-3.5" aria-describedby="legal-acceptance-status">
              <legend className="px-1 text-sm font-semibold text-fg">Aceptaciones legales</legend>
              <Checkbox checked={termsAccepted} onChange={setTermsAccepted} disabled={!LEGAL_ACCEPTANCE_ENABLED}>
                Acepto los <Link to="/legal/$slug" params={{ slug: 'terminos' }} className="font-semibold text-brand hover:underline">Términos y condiciones</Link>.
              </Checkbox>
              <Checkbox checked={privacyAccepted} onChange={setPrivacyAccepted} disabled={!LEGAL_ACCEPTANCE_ENABLED}>
                Acepto la <Link to="/legal/$slug" params={{ slug: 'privacidad' }} className="font-semibold text-brand hover:underline">Política de privacidad</Link>.
              </Checkbox>
              <Checkbox checked={normsAccepted} onChange={setNormsAccepted} disabled={!LEGAL_ACCEPTANCE_ENABLED}>
                Acepto las <Link to="/legal/$slug" params={{ slug: 'normas' }} className="font-semibold text-brand hover:underline">Normas de la comunidad</Link>.
              </Checkbox>
              <p id="legal-acceptance-status" className="text-[12.5px] leading-snug text-fg-muted">
                Puedes leer cada documento. La aceptación se habilitará cuando las versiones definitivas estén aprobadas
                y el servidor pueda guardar el recibo correspondiente.
              </p>
            </fieldset>
            <p className="-mt-1 text-[12.5px] leading-snug text-fg-muted">
              El registro sólo solicita los datos indispensables. No se guarda ninguna aceptación mientras los
              documentos sigan pendientes de aprobación.
            </p>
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
    if (parsed.linkError !== null) {
      setLinkError(parsed.linkError);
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
