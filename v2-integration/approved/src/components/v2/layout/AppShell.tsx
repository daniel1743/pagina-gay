import { useCapability } from '@/v2/capability';
import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import {
  ChevronDownIcon, LifeBuoyIcon, LogOutIcon, MessageSquareQuoteIcon, MessagesSquareIcon, MoonIcon,
  SettingsIcon, ShieldCheckIcon, SunIcon, UserRoundIcon, UsersIcon, ZapIcon, type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp, useOp, ports } from '@/v2/runtime';
import { markTemporaryAvatarSessionEnded } from '@/v2/temporary-avatar-visit';
import { localVisualQa } from '@/qa/session';
import { useLocalVisualQa } from '@/qa/use-local-visual-qa';
import { failureView } from '../ResourceView';
import { Logo } from '../brand/Logo';
import { Avatar } from '../ui/Avatar';
import { PhotoAvatar } from '../views';
import { IconButton } from '../ui/IconButton';
import { Menu, type MenuItem } from '../ui/Menu';
import { GlobalNotificationPrompt, NotificationBell } from '../notifications/NotificationOptIn';
import { TemporaryAvatarStatus } from '../TemporaryAvatar';
import { cn } from '@/lib/utils';
import { devReviewActive } from 'virtual:chactivo-review';

type NavId = 'ahora' | 'opin' | 'chat' | 'personas' | 'perfil';
// OPIN ocupa su posición canónica. En producción conserva el fail-closed del
// backend; en el review local el enlace abre la composición visual para que el
// owner pueda revisarla sin habilitar mutaciones ni acceso de datos.
const NAV: { id: NavId; label: string; to: '/ahora' | '/opin' | '/chat/salas' | '/personas' | '/perfil'; icon: LucideIcon; disabled?: boolean }[] = [
  { id: 'ahora', label: 'Ahora', to: '/ahora', icon: ZapIcon },
  { id: 'opin', label: 'OPIN', to: '/opin', icon: MessageSquareQuoteIcon, disabled: true },
  { id: 'chat', label: 'Chat', to: '/chat/salas', icon: MessagesSquareIcon },
  { id: 'personas', label: 'Personas', to: '/personas', icon: UsersIcon },
  { id: 'perfil', label: 'Perfil', to: '/perfil', icon: UserRoundIcon },
];

function activeNav(p: string): NavId | null {
  if (p.startsWith('/ahora')) return 'ahora';
  if (p.startsWith('/opin')) return 'opin';
  if (p.startsWith('/chat')) return 'chat';
  if (p.startsWith('/personas') || p.startsWith('/u/')) return 'personas';
  if (p.startsWith('/perfil') || p.startsWith('/ajustes')) return 'perfil';
  return null;
}

function ChatNavBadge() {
  const rules = useOp('app.getRules', undefined as never);
  const limit = rules.status === 'populated' && rules.data ? rules.data.pageLimitMax : null;
  const chats = useOp('privateChat.list', { cursor: null, limit: limit ?? 1 });
  const requests = useOp('requests.list', { direction: 'incoming', cursor: null, limit: limit ?? 1 });
  if (limit == null || chats.status !== 'populated' || requests.status !== 'populated' || !chats.data || !requests.data) return null;
  const count = chats.data.items.reduce((n, c) => n + c.unreadCount, 0) + requests.data.items.filter((r) => r.status === 'pending').length;
  return count > 0 ? <span aria-label={`${count} pendientes`} className="relative flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent-strong px-1 text-[11px] font-bold leading-[18px] text-white">{count > 99 ? '99+' : count}</span> : null;
}

function NavItem({ item, active, desktop = false, reviewOnlyInteractive = false }: { item: (typeof NAV)[number]; active: boolean; desktop?: boolean; reviewOnlyInteractive?: boolean }) {
  if (desktop) {
    const className = cn(
      'relative flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-colors duration-150',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
      active ? 'text-white' : 'text-white/65 hover:text-white',
    );
    if (item.disabled && !reviewOnlyInteractive) return <span aria-disabled="true" title="OPIN estará disponible cuando el servicio esté certificado" className={cn(className, 'cursor-not-allowed text-white/45 hover:text-white/45')}><item.icon className="relative h-[18px] w-[18px]" aria-hidden /><span className="relative">{item.label}</span></span>;
    return <Link to={item.to} aria-current={active ? 'page' : undefined} title={item.disabled ? 'Abrir OPIN en modo revisión local' : undefined} className={className}>{active && <motion.span layoutId="topnav-active" className="absolute inset-0 rounded-xl bg-white/10" transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }} />}<item.icon className="relative h-[18px] w-[18px]" aria-hidden /><span className="relative">{item.label}</span>{item.id === 'chat' && <ChatNavBadge />}</Link>;
  }
  const className = cn('relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors duration-150', active ? 'text-brand' : 'text-fg-muted');
  if (item.disabled && !reviewOnlyInteractive) return <li><span aria-disabled="true" title="OPIN estará disponible cuando el servicio esté certificado" className={cn(className, 'cursor-not-allowed text-fg-subtle')}><item.icon className="h-[22px] w-[22px]" aria-hidden /><span>{item.label}</span></span></li>;
  return <li><Link to={item.to} aria-current={active ? 'page' : undefined} title={item.disabled ? 'Abrir OPIN en modo revisión local' : undefined} className={className}>{active && <motion.span layoutId="bottomnav-active" className="absolute top-0 h-0.5 w-8 rounded-full bg-brand" transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }} />}<item.icon className="h-[22px] w-[22px]" aria-hidden /><span>{item.label}</span>{item.id === 'chat' && <ChatNavBadge />}</Link></li>;
}

export function AppShell() {
  const { theme, toggleTheme, bumpScope, scopeRevision, session } = useApp();
  const onboarding = useOp('onboarding.getState', undefined as never);
  const own = useOp('profile.getOwn', undefined as never);
  const onboardingState = session.data?.onboarding ?? onboarding.data;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = activeNav(pathname);
  const inThread = /^\/chat\/(salas|privados)\/[^/]+/.test(pathname);

  // Reconciliación silenciosa: si una foto quedó en processing, el estado se
  // vuelve a leer mientras la persona navega por la app. No consulta cuando la
  // pestaña está oculta y evita llamadas simultáneas. La autoridad sigue siendo
  // el servidor; esto solo recoge una confirmación ya persistida.
  const photoPollInFlight = useRef(false);
  const observedPhotoVersion = useRef(onboarding.data?.photoVersion ?? null);
  useEffect(() => {
    const photoVersion = onboarding.data?.photoVersion ?? null;
    if (photoVersion !== null && photoVersion !== observedPhotoVersion.current) {
      observedPhotoVersion.current = photoVersion;
      bumpScope();
    }
  }, [bumpScope, onboarding.data?.photoVersion]);
  useEffect(() => {
    const state = onboarding.data;
    if (!state || (state.stage !== 'processing' && state.photoOperationId === null)) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const poll = async () => {
      if (!active) return;
      if (document.visibilityState !== 'hidden' && !photoPollInFlight.current) {
        photoPollInFlight.current = true;
        try { await onboarding.retry(); } finally { photoPollInFlight.current = false; }
      }
      if (active) timer = setTimeout(poll, 4000);
    };
    timer = setTimeout(poll, 2500);
    return () => {
      active = false;
      if (timer !== null) clearTimeout(timer);
    };
  }, [onboarding.data?.photoOperationId, onboarding.data?.stage, onboarding.retry]);

  const qa = useLocalVisualQa();
  const reviewOnlyInteractive = qa.active || devReviewActive();
  const canSignOut = useCapability('auth.signOut').allowed || qa.active;
  const signOut = async () => {
    // LOCAL VISUAL QA: there is no real session to close — only the local flag.
    if (qa.active) {
      localVisualQa.reset();
      bumpScope();
      void navigate({ to: '/entrar', replace: true });
      return;
    }
    if (!canSignOut) return;
    const r = await ports.invoke('auth.signOut', undefined as never, { scopeRevision });
    if (r.ok) {
      markTemporaryAvatarSessionEnded(session.data?.ownProfileId);
      bumpScope();
      navigate({ to: '/entrar', replace: true });
    } else toast(failureView(r).title, { description: 'Cerrar sesión estará disponible cuando se habilite el acceso.' });
  };

  const accountItems: Array<MenuItem | 'separator'> = [
    { label: 'Mi perfil', icon: UserRoundIcon, onSelect: () => navigate({ to: '/perfil' }) },
    { label: 'Ajustes y privacidad', icon: SettingsIcon, onSelect: () => navigate({ to: '/ajustes/$section', params: { section: 'privacidad' } }) },
    { label: 'Centro de seguridad', icon: ShieldCheckIcon, onSelect: () => navigate({ to: '/legal/$slug', params: { slug: 'seguridad' } }) },
    { label: 'Ayuda y soporte', icon: LifeBuoyIcon, onSelect: () => navigate({ to: '/soporte' }) },
    'separator',
    { label: qa.active ? 'Salir del modo QA' : 'Cerrar sesión', icon: LogOutIcon, tone: 'danger', disabled: !canSignOut, onSelect: signOut },
  ];

  const themeBtn = (
    <IconButton
      label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      variant="chrome"
      icon={theme === 'dark' ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
      onClick={toggleTheme}
    />
  );

  const accountTrigger = (full: boolean, displayName?: string, photo?: Parameters<typeof PhotoAvatar>[0]['photo']) => (p: Record<string, unknown>) => (
    <button
      type="button"
      {...p}
      aria-haspopup="menu"
      aria-label="Menú de cuenta"
      className="ml-1 flex h-11 items-center gap-2 rounded-full py-1 pl-1 pr-2 text-white transition-colors duration-150 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      {photo ? <PhotoAvatar photo={photo} name={displayName ?? 'Mi cuenta'} size="sm" /> : <Avatar name={displayName ?? ''} size="sm" />}
      {full && <span className="hidden max-w-32 truncate text-sm font-semibold lg:inline">{displayName ?? 'Mi cuenta'}</span>}
      <ChevronDownIcon className="h-4 w-4 text-white/60" aria-hidden />
    </button>
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-canvas">
      <a href="#contenido" className="sr-only z-toast rounded-lg bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Saltar al contenido
      </a>

      <header className="sticky top-0 z-nav hidden h-16 bg-chrome md:flex">
        <div className="mx-auto flex h-full w-full max-w-7xl items-center gap-4 px-4 lg:px-6">
          <Link to="/ahora" aria-label="Chactivo, ir a Ahora" className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <Logo tone="light" size="sm" showTagline={false} className="lg:hidden" />
            <Logo tone="light" size="md" className="hidden lg:inline-flex" />
          </Link>
          <nav aria-label="Principal" className="mx-auto flex items-center gap-1">
            {NAV.map((item) => <NavItem key={item.id} item={item} active={current === item.id} desktop reviewOnlyInteractive={reviewOnlyInteractive} />)}
          </nav>
          <div className="flex shrink-0 items-center gap-1">
            {themeBtn}
            <NotificationBell />
            <Menu label="Menú de cuenta" items={accountItems} trigger={accountTrigger(true, own.data?.displayName, own.data?.photo)} />
          </div>
        </div>
      </header>

      {!inThread && (
        <header className="pt-safe sticky top-0 z-nav flex h-14 items-center justify-between bg-chrome px-3 md:hidden">
          <Link to="/ahora" aria-label="Chactivo, ir a Ahora">
            <Logo tone="light" size="sm" showTagline={false} />
          </Link>
          <div className="flex items-center">
            {themeBtn}
            <NotificationBell />
            <Menu label="Menú de cuenta" items={accountItems} trigger={accountTrigger(false, own.data?.displayName, own.data?.photo)} />
          </div>
        </header>
      )}

      <main id="contenido" className={cn('min-w-0 flex-1', !inThread && 'pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-0')}>
        <TemporaryAvatarStatus state={onboardingState} />
        <Outlet />
      </main>

      {!reviewOnlyInteractive && <GlobalNotificationPrompt />}

      {!inThread && (
        <nav aria-label="Principal" className="pb-safe fixed inset-x-0 bottom-0 z-nav border-t border-line bg-surface/95 backdrop-blur md:hidden">
          <ul className="grid h-[68px] grid-cols-5">
            {NAV.map((item) => <NavItem key={item.id} item={item} active={current === item.id} reviewOnlyInteractive={reviewOnlyInteractive} />)}
          </ul>
        </nav>
      )}
    </div>
  );
}
