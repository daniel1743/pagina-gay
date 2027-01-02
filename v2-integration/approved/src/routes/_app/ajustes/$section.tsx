import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useCapability } from '@/v2/capability';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import {
  BadgeCheckIcon, BanIcon, BellIcon, ChevronRightIcon, CookieIcon, FileTextIcon, KeyRoundIcon, LockIcon, MailIcon,
  MonitorSmartphoneIcon, MoonIcon, ShieldCheckIcon, Trash2Icon,
} from 'lucide-react';
import { ResourceView } from '@/components/v2/ResourceView';
import { Badge } from '@/components/v2/ui/Badge';
import { RadioCard, Switch } from '@/components/v2/ui/FormControls';
import { PageContainer, PersonRow, WithRules } from '@/components/v2/views';
import { ports, useApp, useMutation, useOp } from '@/v2/runtime';
import { privateHead } from '@/v2/seo';
import { cn } from '@/lib/utils';
import { BlockAction } from '@/components/v2/SafetyActions';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { NotificationSettings } from '@/components/v2/notifications/NotificationOptIn';

const SECTIONS = {
  privacidad: 'Privacidad',
  notificaciones: 'Notificaciones',
  bloqueos: 'Bloqueados',
  apariencia: 'Apariencia',
  seguridad: 'Seguridad',
  cuenta: 'Cuenta',
} as const;
type Section = keyof typeof SECTIONS;

const SECTION_DETAILS: Record<Section, { title: string; description: string }> = {
  privacidad: { title: 'Privacidad', description: 'Tú decides qué compartes, quién lo ve y quién puede ponerse en contacto contigo.' },
  notificaciones: { title: 'Notificaciones', description: 'Gestiona el permiso del navegador y revisa cómo se organiza tu actividad.' },
  bloqueos: { title: 'Personas bloqueadas', description: 'Las personas bloqueadas no pueden escribirte ni interactuar contigo.' },
  apariencia: { title: 'Apariencia', description: 'Personaliza la apariencia de Chactivo en este dispositivo.' },
  seguridad: { title: 'Seguridad y verificación', description: 'Protege tu cuenta y revisa dónde tienes sesión abierta.' },
  cuenta: { title: 'Eliminar cuenta', description: 'Revisa qué ocurre con tus datos cuando solicites la baja.' },
};

const SECTION_ICONS = {
  privacidad: LockIcon,
  notificaciones: BellIcon,
  bloqueos: BanIcon,
  apariencia: MoonIcon,
  seguridad: ShieldCheckIcon,
  cuenta: Trash2Icon,
} as const;

export const Route = createFileRoute('/_app/ajustes/$section')({
  beforeLoad: ({ params }) => { if (!(params.section in SECTIONS)) throw notFound(); },
  head: () => privateHead('Ajustes'),
  component: Settings,
});

/** Disabled action with its reason in text, never a silent dead control. */
function PendingAction({ children }: { children: ReactNode }) {
  return <button type="button" disabled className="inline-flex h-9 cursor-not-allowed items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg opacity-60">{children}</button>;
}

function Privacy() {
  const prefs = useOp('preferences.get', undefined as never);
  const update = useMutation('preferences.updatePrivacy');
  const canUpdate = useCapability('preferences.updatePrivacy').allowed;
  const noteId = useId();
  const pendingId = useId();
  // Leer las preferencias sin poder cambiarlas es un estado real (y el único que
  // verá nadie mientras `preferences.updatePrivacy` siga sin certificar): tres
  // interruptores apagados sin motivo se leen como una pantalla rota.
  const readOnly = !canUpdate;
  return (
    <ResourceView resource={prefs} empty={{ title: 'Sin preferencias' }}>
      {(p) => {
        const save = (patch: Partial<typeof p>) => {
          void update.run({ patch: { hiddenFromDiscovery: p.hiddenFromDiscovery, showOnlineStatus: p.showOnlineStatus, allowPrivateRequests: p.allowPrivateRequests, ...patch } }).then(() => prefs.retry());
        };
        return (
          <div className="space-y-8">
            {update.error && <FormAlert tone="error" title={update.error.message} />}
            {readOnly && (
              <div id={noteId}>
                <FormAlert tone="info" title="Todavía no puedes cambiar estas preferencias" />
                <p className="mt-2 text-[13px] leading-relaxed text-fg-muted">El servicio de privacidad aún no está certificado. Los controles muestran tu estado actual y se podrán cambiar cuando lo esté.</p>
              </div>
            )}

            <fieldset>
              <legend className="mb-2 text-[15px] font-bold text-fg">¿Quién puede ver tu perfil?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                <RadioCard name="profile-visibility" value="todos" checked={!p.hiddenFromDiscovery} disabled={!canUpdate || update.pending}
                  onChange={() => save({ hiddenFromDiscovery: false })} label="Personas registradas" description="Apareces en Personas y salas." />
                <RadioCard name="profile-visibility" value="conversaciones" checked={p.hiddenFromDiscovery} disabled={!canUpdate || update.pending}
                  onChange={() => save({ hiddenFromDiscovery: true })} label="Sólo mis conversaciones" description="No apareces en Personas." />
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 flex flex-wrap items-center gap-2 text-[15px] font-bold text-fg">
                ¿Quién puede ver tus fotos adicionales?
                <Badge>Próximamente</Badge>
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                <RadioCard name="photo-visibility" value="perfil" checked disabled onChange={() => undefined} label="Quienes ven mi perfil" />
                <RadioCard name="photo-visibility" value="privadas" checked={false} disabled onChange={() => undefined} label="Sólo en conversaciones privadas" description="Tu foto principal sigue visible." />
              </div>
              <p className="mt-2 text-[13px] text-fg-muted">La visibilidad de fotos adicionales se habilitará cuando su servicio esté certificado.</p>
            </fieldset>

            <div id={pendingId} className="divide-y divide-line rounded-2xl border border-line bg-surface px-4">
              <Switch label="Mostrar cuando estoy en línea" description="Si lo desactivas, tampoco verás la presencia de otros." checked={p.showOnlineStatus} disabled={!canUpdate || update.pending} describedBy={readOnly ? noteId : undefined} onChange={(v) => save({ showOnlineStatus: v })} />
              <Switch label="Recibir solicitudes de chat" description="Personas registradas podrán pedirte conversar." checked={p.allowPrivateRequests} disabled={!canUpdate || update.pending} describedBy={readOnly ? noteId : undefined} onChange={(v) => save({ allowPrivateRequests: v })} />
              <Switch label="Mostrar mi comuna" description="Nunca mostramos tu ubicación exacta ni distancias." checked={false} disabled describedBy={readOnly ? noteId : undefined} trailing={<Badge>Próximamente</Badge>} onChange={() => undefined} />
              <Switch label="Recibir comentarios privados en mi perfil" description="Sólo tú puedes leerlos." checked={false} disabled describedBy={readOnly ? noteId : undefined} trailing={<Badge>Próximamente</Badge>} onChange={() => undefined} />
              <Switch label="Revelar fotos de forma selectiva" description="Tú eliges a quién mostrar fotos difuminadas y puedes revocarlo." checked={false} disabled describedBy={readOnly ? noteId : undefined} trailing={<Badge>Próximamente</Badge>} onChange={() => undefined} />
            </div>
          </div>
        );
      }}
    </ResourceView>
  );
}

function Blocked() {
  return (
    <WithRules>{(rules) => <BlockedList limit={rules.pageLimitMax} />}</WithRules>
  );
}
function BlockedList({ limit }: { limit: number }) {
  const list = useOp('safety.listBlocked', { cursor: null, limit });
  return (
    <ResourceView resource={list} empty={{ title: 'No has bloqueado a nadie' }}>
      {(p) => <div className="divide-y divide-line rounded-2xl border border-line bg-surface px-4">{p.items.map((x) => <div key={x.id}><PersonRow p={x} /><div className="px-4 pb-3"><BlockAction profileId={x.id} unblock refresh={list.retry} /></div></div>)}</div>}
    </ResourceView>
  );
}

function Appearance() {
  const { theme, toggleTheme } = useApp();
  return <div className="divide-y divide-line rounded-2xl border border-line bg-surface px-4"><Switch label="Tema oscuro" description="Sólo en este dispositivo y sesión." checked={theme === 'dark'} onChange={toggleTheme} /></div>;
}

/**
 * Seguridad: composición de Magic con los datos que el contrato sí expone.
 * Correo, contraseña, verificación y cierre de sesiones remotos todavía no
 * tienen operación certificada: se muestran como superficie pendiente, sin
 * inventar valores ni simular éxito.
 */
function Security() {
  const { scopeRevision } = useApp();
  const own = useOp('profile.getOwn', undefined as never);
  const canRecover = useCapability('auth.requestRecovery').allowed;
  const email = own.status === 'populated' && own.data?.email ? own.data.email : null;
  const [sendingRecovery, setSendingRecovery] = useState(false);
  const [recoverySent, setRecoverySent] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  const handleRequestPasswordChange = async () => {
    if (!email || !canRecover || sendingRecovery) return;
    setSendingRecovery(true);
    setRecoveryError(null);
    setRecoverySent(false);
    const result = await ports.invoke('auth.requestRecovery', { email }, { scopeRevision });
    setSendingRecovery(false);
    if (result.ok) {
      setRecoverySent(true);
    } else {
      setRecoveryError(result.message || 'No pudimos enviar el enlace de recuperación.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-4">
        <BadgeCheckIcon className="h-7 w-7 shrink-0 text-fg-subtle" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-fg">Verifica tu perfil</p>
          <p className="text-[13px] text-fg-muted">Una selfie rápida confirma que tu foto principal eres tú. No se publica.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2"><Badge>Próximamente</Badge><PendingAction>Verificar</PendingAction></div>
      </div>

      {recoverySent && (
        <FormAlert tone="info" title="Enlace enviado a tu correo">
          Revisa tu bandeja de entrada ({email}) para restablecer tu contraseña.
        </FormAlert>
      )}
      {recoveryError && <FormAlert tone="error" title={recoveryError} />}

      <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-start gap-3">
            <MailIcon className="mt-0.5 h-5 w-5 shrink-0 text-fg-muted" aria-hidden />
            <div className="min-w-0">
              <p className="text-[15px] font-medium text-fg">Correo</p>
              {email ? (
                <p className="break-all text-[13.5px] font-semibold text-fg" data-account-email>
                  {email}
                </p>
              ) : (
                <p className="text-[13px] text-fg-muted">
                  Vinculado a tu cuenta de Chactivo.
                </p>
              )}
              <p className="mt-0.5 text-[12px] text-fg-muted">
                Correo registrado en tu cuenta. La edición se habilitará con el servicio de cuenta.
              </p>
            </div>
          </div>
          {email && <Badge tone="success">Cuenta activa</Badge>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-start gap-3">
            <KeyRoundIcon className="mt-0.5 h-5 w-5 shrink-0 text-fg-muted" aria-hidden />
            <div><p className="text-[15px] font-medium text-fg">Contraseña</p><p className="text-[13px] text-fg-muted">Te enviaremos un enlace para cambiarla.</p></div>
          </div>
          {canRecover && email ? (
            <button
              type="button"
              disabled={sendingRecovery}
              onClick={() => { void handleRequestPasswordChange(); }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg hover:bg-surface-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {sendingRecovery ? 'Enviando…' : 'Enviar enlace'}
            </button>
          ) : canRecover ? (
            <Link to="/recuperar" className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
              Cambiar
            </Link>
          ) : (
            <div className="flex shrink-0 items-center gap-2"><Badge>Próximamente</Badge><PendingAction>Cambiar</PendingAction></div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-start gap-3">
            <CookieIcon className="mt-0.5 h-5 w-5 shrink-0 text-fg-muted" aria-hidden />
            <div><p className="text-[15px] font-medium text-fg">Cookies</p><p className="text-[13px] text-fg-muted">Revisa qué cookies aceptaste.</p></div>
          </div>
          <Link to="/legal/$slug" params={{ slug: 'privacidad' }} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">Configurar</Link>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-[15px] font-bold text-fg">Sesiones activas</h3>
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          <li className="flex items-center gap-3 px-4 py-3">
            <MonitorSmartphoneIcon className="h-5 w-5 text-fg-muted" aria-hidden />
            <div className="min-w-0 flex-1"><p className="text-[15px] font-medium text-fg">Sesión actual</p><p className="text-[13px] text-fg-muted">Este navegador · ahora</p></div>
            <Badge tone="success">Este dispositivo</Badge>
          </li>
        </ul>
        <p className="mt-2 text-[13px] text-fg-muted">El historial de otros dispositivos y el cierre remoto de sesiones se habilitarán cuando el servicio de seguridad los exponga.</p>
      </div>
    </div>
  );
}

/** Cuenta: anatomía de baja de Magic, sin ejecutar ni prometer una operación. */
function Account() {
  const noteId = useId();
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-line bg-surface p-5">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-fg-muted">
          <li>Borramos tus fotos, mensajes privados y datos personales.</li>
          <li>El contenido público que deba conservarse se anonimiza.</li>
          <li>Los registros de moderación se conservan de forma anónima.</li>
        </ul>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" disabled aria-describedby={noteId} className="inline-flex h-11 cursor-not-allowed items-center gap-2 rounded-xl bg-danger px-5 text-sm font-semibold text-white opacity-50"><Trash2Icon className="h-4 w-4" aria-hidden />Eliminar mi cuenta</button>
          <Badge tone="warning">Próximamente</Badge>
        </div>
        <p id={noteId} className="mt-3 text-[13px] leading-relaxed text-fg-muted">La baja de cuenta todavía no está habilitada. Este botón no ejecuta ninguna operación ni envía datos.</p>
      </div>
      <div className="rounded-2xl border border-line bg-surface-muted p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-fg"><ShieldCheckIcon className="h-4 w-4 text-fg-muted" aria-hidden />Antes de irte</p>
        <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">Puedes revisar la <Link to="/legal/$slug" params={{ slug: 'privacidad' }} className="font-semibold text-brand hover:underline">política de privacidad</Link> y el <Link to="/legal/$slug" params={{ slug: 'seguridad' }} className="font-semibold text-brand hover:underline">centro de seguridad</Link>.</p>
      </div>
    </div>
  );
}

function Settings() {
  const { section } = Route.useParams() as { section: Section };
  const details = SECTION_DETAILS[section];
  return (
    <PageContainer className="max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="grid gap-8 md:grid-cols-[220px_minmax(0,1fr)]">
        <SettingsNav section={section} />
        <main className="min-w-0" aria-labelledby="settings-section-title">
          <section className="space-y-8">
            <div>
              <h2 id="settings-section-title" className="text-2xl font-extrabold tracking-tight text-fg">{details.title}</h2>
              <p className="mt-1 text-[15px] text-fg-muted">{details.description}</p>
            </div>
            <div className="min-w-0">
              {section === 'privacidad' ? <Privacy /> : section === 'notificaciones' ? <div className="rounded-2xl border border-line bg-surface"><NotificationSettings /></div> : section === 'bloqueos' ? <Blocked /> : section === 'seguridad' ? <Security /> : section === 'cuenta' ? <Account /> : <Appearance />}
            </div>
          </section>
        </main>
      </div>
    </PageContainer>
  );
}

/**
 * Navegación local de ajustes. En móvil se mantiene vertical para evitar
 * scroll horizontal; el foco activo se revela para enlaces profundos.
 */
export function SettingsNav({ section }: { section: Section }) {
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    let cancelled = false;
    const reveal = () => {
      if (cancelled) return;
      nav.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    reveal();
    // La tipografía Web puede cambiar el ancho de los tabs después del montaje.
    void document.fonts?.ready.then(reveal);
    return () => { cancelled = true; };
  }, [section]);
  return (
    <nav ref={navRef} aria-label="Secciones de ajustes">
      <h1 className="mb-4 text-[28px] font-extrabold tracking-tight text-fg">Ajustes</h1>
      <ul className="overflow-hidden rounded-2xl border border-line bg-surface md:border-0 md:bg-transparent">
        {(Object.keys(SECTIONS) as Section[]).map((k) => {
          const Icon = SECTION_ICONS[k];
          const active = k === section;
          return (
            <li key={k} className="border-b border-line last:border-0 md:border-0">
              <Link
                to="/ajustes/$section"
                params={{ section: k }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-w-0 items-center gap-3 px-4 py-3.5 text-[15px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset md:rounded-xl md:py-2.5',
                  active ? 'bg-surface text-fg md:shadow-e1' : 'text-fg-muted hover:text-fg'
                )}>
                <Icon className={cn('h-5 w-5 shrink-0', active ? 'text-brand' : 'text-fg-muted')} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{SECTIONS[k]}</span>
                <ChevronRightIcon className="h-4 w-4 shrink-0 md:hidden" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 space-y-1 px-1 text-sm">
        <Link to="/legal/$slug" params={{ slug: 'privacidad' }} className="flex items-center gap-2 py-1.5 text-fg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><FileTextIcon className="h-4 w-4" aria-hidden />Política de privacidad</Link>
        <Link to="/legal/$slug" params={{ slug: 'seguridad' }} className="flex items-center gap-2 py-1.5 text-fg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><ShieldCheckIcon className="h-4 w-4" aria-hidden />Centro de seguridad</Link>
      </div>
    </nav>
  );
}
