import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { sessionDestination } from '@/v2/presentation-rules';
import { EyeIcon, EyeOffIcon, FlaskConicalIcon, LockIcon, MailIcon, UserRoundIcon } from 'lucide-react';
import type { Failure } from '@/contracts/models';
import { ports, useApp } from '@/v2/runtime';
import { QA_ENTRY_LABEL, QA_ENTRY_TITLE, QA_NOTICE, localVisualQa } from '@/qa/session';
import { useLocalVisualQa } from '@/qa/use-local-visual-qa';
import { Input } from './ui/Input';
import { OperationalButton } from './ui/OperationalButton';
import { IconButton } from './ui/IconButton';
import { useEffect } from 'react';
import { Checkbox } from './ui/FormControls';
import { FormAlert } from './layout/FormAlert';
import { AuthLayout, AuthTitle } from './layout/AuthLayout';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function FailureAlert({ f }: { f: Failure }) {
  if (f.code === 'BACKEND_NOT_READY') {
    return (
      <FormAlert tone="info" title="El acceso aún no está habilitado">
        Estamos preparando las cuentas. Tus datos no se enviaron ni se guardaron; puedes intentarlo más adelante.
      </FormAlert>
    );
  }
  return <FormAlert tone="error" title={f.message} />;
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
 * LOCAL VISUAL QA — entrada separada del login real.
 * Sólo aparece en `vite dev` con `VITE_LOCAL_VISUAL_QA=true`. No autentica:
 * no envía correo ni contraseña, no llama a ningún servicio y no crea tokens;
 * únicamente enciende una marca local de presentación y refresca la sesión.
 */
function LocalVisualQaEntry() {
  const qa = useLocalVisualQa();
  const { bumpScope } = useApp();
  const navigate = useNavigate();
  if (!qa.available) return null;
  const enter = () => {
    if (!localVisualQa.activate()) return;
    bumpScope();
    void navigate({ to: '/ahora', replace: true });
  };
  return (
    <section aria-labelledby="qa-visual-entry" className="mt-8 rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 p-4">
      <h2 id="qa-visual-entry" className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-fg-subtle">
        <FlaskConicalIcon className="h-4 w-4" aria-hidden />
        {QA_ENTRY_TITLE}
      </h2>
      <button
        type="button"
        onClick={enter}
        className="mt-2.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 text-sm font-semibold text-fg transition-colors hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        {QA_ENTRY_LABEL}
      </button>
      <p className="mt-2 text-center text-[12px] leading-snug text-fg-muted">{QA_NOTICE}</p>
    </section>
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
    if (!EMAIL_RE.test(email) || password.length === 0) return;
    setBusy(true);
    const r = await ports.invoke('auth.signIn', { email, password }, { scopeRevision });
    setBusy(false);
    if (!r.ok) setFail(r); // draft preserved (email y contraseña); never logged
    else { setPassword(''); bumpScope(); const to = sessionDestination(r.data.status); if (to) void navigate({ to, replace: true }); }
  };

  return (
    <AuthLayout>
      <AuthTitle title="Entrar" subtitle="Entra con tu cuenta de Chactivo." />
      <form onSubmit={submit} noValidate className="space-y-4">
        {fail && (fail.code === 'BACKEND_NOT_READY' ? <FailureAlert f={fail} /> : <CredentialsAlert />)}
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
      <LocalVisualQaEntry />
    </AuthLayout>
  );
}

export function RegisterForm() {
  const { scopeRevision, bumpScope } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adult, setAdult] = useState(false);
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
    if (!valid) return;
    setBusy(true);
    const r = await ports.invoke('auth.signUp', { email, password, displayName: name.trim() }, { scopeRevision });
    setBusy(false);
    if (!r.ok) setFail(r);
    else { setPassword(''); bumpScope(); if (r.data.confirmationRequired) setConfirm(true); else setCreated(true); }
  };

  return (
    <AuthLayout>
      <AuthTitle title="Crear cuenta" subtitle="Es gratis. Después completarás tu perfil con una foto." />
      {confirm ? (
        <FormAlert tone="success" title="Revisa tu correo">Te enviamos un enlace para confirmar tu cuenta.</FormAlert>
      ) : created ? (
        <div className="space-y-4">
          <FormAlert tone="success" title="Tu cuenta está creada.">Ya puedes entrar.</FormAlert>
          <Link to="/entrar" className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand px-6 text-base font-semibold text-white hover:bg-brand-strong">Entrar</Link>
        </div>
      ) : (
        <>
          <div className="mb-4 rounded-xl border border-line bg-surface-muted/60 px-4 py-3 text-sm text-fg-muted">
            <p className="font-semibold text-fg">Esta es una cuenta nueva.</p>
            <p className="mt-0.5">No recuperamos cuentas anteriores: empiezas de cero, con tu nombre y tu foto.</p>
          </div>
          <form onSubmit={submit} noValidate className="space-y-4">
            {fail && (fail.code === 'BACKEND_NOT_READY' ? <FailureAlert f={fail} /> : (
              <div className="space-y-2">
                <FormAlert tone="error" title="No pudimos crear tu cuenta.">Inténtalo de nuevo en un momento.</FormAlert>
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
            <p className="-mt-1 text-[13px] leading-snug text-fg-muted">
              Antes de participar verás y aceptarás los{' '}
              <Link to="/legal/$slug" params={{ slug: 'terminos' }} className="font-semibold text-brand hover:underline">términos</Link>, la{' '}
              <Link to="/legal/$slug" params={{ slug: 'privacidad' }} className="font-semibold text-brand hover:underline">privacidad</Link> y las{' '}
              <Link to="/legal/$slug" params={{ slug: 'normas' }} className="font-semibold text-brand hover:underline">normas</Link>{' '}
              cuando estén publicados. Todavía no hay una versión aprobada, así que ahora no te pedimos aceptar un texto que no existe.
            </p>
            <OperationalButton operation="auth.signUp" type="submit" fullWidth size="lg" loading={busy}>{busy ? 'Creando tu cuenta…' : 'Crear cuenta'}</OperationalButton>
          </form>
        </>
      )}
      <p className="mt-6 text-center text-sm text-fg-muted">
        ¿Ya tienes cuenta? <Link to="/entrar" className="font-semibold text-brand hover:underline">Entrar</Link>
      </p>
    </AuthLayout>
  );
}

export function RecoverForm() {
  const { scopeRevision } = useApp();
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<Failure | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setFail(null);
    if (!EMAIL_RE.test(email)) return;
    setBusy(true);
    const r = await ports.invoke('auth.requestRecovery', { email }, { scopeRevision });
    setBusy(false);
    if (r.ok) setSent(true);
    else setFail(r);
  };

  return (
    <AuthLayout>
      <AuthTitle title="Recuperar acceso" subtitle="Te enviaremos un enlace para crear una nueva contraseña." />
      {sent ? (
        <FormAlert tone="success" title="Si el correo existe, recibirás un enlace">Revisa también tu carpeta de spam.</FormAlert>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {fail && <FailureAlert f={fail} />}
          <Input label="Correo" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={touched && !EMAIL_RE.test(email) ? 'Escribe un correo válido' : undefined} leftIcon={<MailIcon className="h-4 w-4" />} />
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
        <FormAlert tone="success" title="Contraseña actualizada">Ya puedes <Link to="/entrar" className="font-semibold underline">entrar</Link>.</FormAlert>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {fail && <FailureAlert f={fail} />}
          <PasswordField label="Nueva contraseña" autoComplete="new-password" value={password} onChange={setPassword} error={touched && password.length < 8 ? 'Al menos 8 caracteres' : undefined} />
          <PasswordField label="Repite la contraseña" autoComplete="new-password" value={again} onChange={setAgain} error={touched && again !== password ? 'Las contraseñas no coinciden' : undefined} />
          <OperationalButton operation="auth.completeRecovery" type="submit" fullWidth size="lg" loading={busy}>Guardar contraseña</OperationalButton>
        </form>
      )}
    </AuthLayout>
  );
}
