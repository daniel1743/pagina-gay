import { useCapability } from '@/v2/capability';
import { Link, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import {
  ChevronDownIcon, LifeBuoyIcon, LogOutIcon, MessagesSquareIcon, MoonIcon,
  SettingsIcon, ShieldCheckIcon, SunIcon, UserRoundIcon, UsersIcon, ZapIcon, type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp, useOp, ports } from '@/v2/runtime';
import { localVisualQa } from '@/qa/session';
import { useLocalVisualQa } from '@/qa/use-local-visual-qa';
import { failureView } from '../ResourceView';
import { Logo } from '../brand/Logo';
import { Avatar } from '../ui/Avatar';
import { IconButton } from '../ui/IconButton';
import { Menu, type MenuItem } from '../ui/Menu';
import { GlobalNotificationPrompt, NotificationBell } from '../notifications/NotificationOptIn';
import { TemporaryAvatarStatus } from '../TemporaryAvatar';
import { cn } from '@/lib/utils';

type NavId = 'ahora' | 'chat' | 'personas' | 'perfil';
// `HIDE_UNTIL_READY`: OPIN y Esencias no entran en la nav hasta estar habilitadas.
// Las rutas siguen existiendo para quien llega por un enlace guardado (ver CP-HID-01/02).
const NAV: { id: NavId; label: string; to: '/ahora' | '/chat/salas' | '/personas' | '/perfil'; icon: LucideIcon }[] = [
  { id: 'ahora', label: 'Ahora', to: '/ahora', icon: ZapIcon },
  { id: 'chat', label: 'Chat', to: '/chat/salas', icon: MessagesSquareIcon },
  { id: 'personas', label: 'Personas', to: '/personas', icon: UsersIcon },
  { id: 'perfil', label: 'Perfil', to: '/perfil', icon: UserRoundIcon },
];

function activeNav(p: string): NavId | null {
  if (p.startsWith('/ahora')) return 'ahora';
  if (p.startsWith('/chat')) return 'chat';
  if (p.startsWith('/personas') || p.startsWith('/u/')) return 'personas';
  if (p.startsWith('/perfil') || p.startsWith('/ajustes')) return 'perfil';
  return null;
}

export function AppShell() {
  const { theme, toggleTheme, bumpScope, scopeRevision, session } = useApp();
  const onboarding = useOp('onboarding.getState', undefined as never);
  const onboardingState = session.data?.onboarding ?? onboarding.data;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = activeNav(pathname);
  const inThread = /^\/chat\/(salas|privados)\/[^/]+/.test(pathname);

  const qa = useLocalVisualQa();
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

  const accountTrigger = (full: boolean) => (p: Record<string, unknown>) => (
    <button
      type="button"
      {...p}
      aria-haspopup="menu"
      aria-label="Menú de cuenta"
      className="ml-1 flex h-11 items-center gap-2 rounded-full py-1 pl-1 pr-2 text-white transition-colors duration-150 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <Avatar name="" size="sm" />
      {full && <span className="hidden text-sm font-semibold lg:inline">Mi cuenta</span>}
      <ChevronDownIcon className="h-4 w-4 text-white/60" aria-hidden />
    </button>
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-canvas">
      <a href="#contenido" className="sr-only z-toast rounded-lg bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Saltar al contenido
      </a>

      <header className="sticky top-0 z-nav hidden h-16 items-center gap-4 bg-chrome px-4 md:flex lg:px-6">
        <Link to="/ahora" aria-label="Chactivo, ir a Ahora" className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <Logo tone="light" size="sm" showTagline={false} className="lg:hidden" />
          <Logo tone="light" size="md" className="hidden lg:inline-flex" />
        </Link>
        <nav aria-label="Principal" className="mx-auto flex items-center gap-1">
          {NAV.map((item) => {
            const active = current === item.id;
            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-colors duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                  active ? 'text-white' : 'text-white/65 hover:text-white',
                )}
              >
                {active && (
                  <motion.span layoutId="topnav-active" className="absolute inset-0 rounded-xl bg-white/10" transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }} />
                )}
                <item.icon className="relative h-[18px] w-[18px]" aria-hidden />
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-1">
          {themeBtn}
          <NotificationBell />
          <Menu label="Menú de cuenta" items={accountItems} trigger={accountTrigger(true)} />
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
            <Menu label="Menú de cuenta" items={accountItems} trigger={accountTrigger(false)} />
          </div>
        </header>
      )}

      <main id="contenido" className={cn('min-w-0 flex-1', !inThread && 'pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-0')}>
        <TemporaryAvatarStatus state={onboardingState} />
        <Outlet />
      </main>

      <GlobalNotificationPrompt />

      {!inThread && (
        <nav aria-label="Principal" className="pb-safe fixed inset-x-0 bottom-0 z-nav border-t border-line bg-surface/95 backdrop-blur md:hidden">
          <ul className="grid h-[68px] grid-cols-4">
            {NAV.map((item) => {
              const active = current === item.id;
              return (
                <li key={item.id}>
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors duration-150',
                      active ? 'text-brand' : 'text-fg-muted',
                    )}
                  >
                    {active && <motion.span layoutId="bottomnav-active" className="absolute top-0 h-0.5 w-8 rounded-full bg-brand" transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }} />}
                    <item.icon className="h-[22px] w-[22px]" aria-hidden />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
