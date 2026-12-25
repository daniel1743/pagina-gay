import { useEffect, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { MoonIcon, ShieldCheckIcon, SunIcon } from 'lucide-react';
import { Logo } from '@/components/v2/brand/Logo';
import { cn } from '@/lib/utils';

export type EditorialNavItem = {
  to: string;
  label: string;
  shortLabel?: string;
};

export const INSTITUTIONAL_NAV: readonly EditorialNavItem[] = [
  { to: '/sobre-chactivo', label: 'Sobre Chactivo', shortLabel: 'Sobre' },
  { to: '/como-funciona', label: 'Cómo funciona', shortLabel: 'Cómo funciona' },
  { to: '/legal/seguridad', label: 'Seguridad', shortLabel: 'Seguridad' },
  { to: '/faq', label: 'Preguntas frecuentes', shortLabel: 'FAQ' },
  { to: '/contacto', label: 'Contacto', shortLabel: 'Contacto' },
];

export const LEGAL_DOCS_NAV: readonly { slug: 'terminos' | 'privacidad' | 'normas' | 'seguridad'; label: string }[] = [
  { slug: 'terminos', label: 'Términos de uso' },
  { slug: 'privacidad', label: 'Política de privacidad' },
  { slug: 'normas', label: 'Normas de la comunidad' },
  { slug: 'seguridad', label: 'Centro de seguridad' },
];

type EditorialShellProps = {
  currentPath: string;
  badge: string;
  badgeTone?: 'brand' | 'warning';
  title: string;
  lead: string;
  metaNote?: string;
  skipTargetId?: string;
  skipLabel?: string;
  subnav?: ReactNode;
  children: ReactNode;
};

/**
 * Superficie institucional, legal y de confianza de Chactivo V2.
 *
 * Reutiliza estrictamente los tokens oficiales (`bg-chrome`, `bg-canvas`,
 * `bg-surface`, `bg-brand`, `bg-accent-strong`, `text-fg`, `border-line`),
 * el logotipo oficial `<Logo />` y la tipografía Inter local, respetando modo
 * claro y oscuro sin depender de `AppProvider` en tests aislados.
 */
export function EditorialShell({
  currentPath,
  badge,
  badgeTone = 'brand',
  title,
  lead,
  metaNote,
  skipTargetId = 'editorial-main',
  skipLabel = 'Saltar al contenido principal',
  subnav,
  children,
}: EditorialShellProps) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    if (typeof document === 'undefined') return;
    const nextDark = !dark;
    setDark(nextDark);
    document.documentElement.classList.toggle('dark', nextDark);
    document.documentElement.classList.toggle('light', !nextDark);
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-canvas text-fg transition-colors duration-200">
      <a
        href={`#${skipTargetId}`}
        className="sr-only z-toast rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        {skipLabel}
      </a>

      <header className="sticky top-0 z-nav border-b border-white/10 bg-chrome">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          <Link
            to="/"
            aria-label="Chactivo, inicio"
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Logo tone="light" size="sm" showTagline={false} className="sm:hidden" />
            <Logo tone="light" size="sm" className="hidden sm:inline-flex" />
          </Link>

          <nav aria-label="Navegación institucional" className="hidden items-center gap-1 lg:flex">
            {INSTITUTIONAL_NAV.map((item) => {
              const active = currentPath === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-11 items-center rounded-xl px-3 text-sm font-semibold transition-colors',
                    active ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10 hover:text-white',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? 'Activar modo claro' : 'Activar modo oscuro'}
              className="hidden h-11 w-11 items-center justify-center rounded-xl text-white/85 transition-colors hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              {dark ? <SunIcon className="h-5 w-5" aria-hidden /> : <MoonIcon className="h-5 w-5" aria-hidden />}
            </button>
            <Link
              to="/entrar"
              className="inline-flex h-11 items-center whitespace-nowrap rounded-xl px-2.5 text-sm font-semibold text-white/90 transition-colors hover:bg-white/10 hover:text-white sm:px-3.5"
            >
              Entrar
            </Link>
            <Link
              to="/crear-cuenta"
              className="inline-flex h-11 items-center whitespace-nowrap rounded-xl bg-accent-strong px-3 text-[13px] font-bold text-white transition-all hover:brightness-95 sm:px-4 sm:text-sm"
            >
              Crear cuenta
            </Link>
          </div>
        </div>

        {/* Franja móvil compacta con indicador visual de scroll horizontal y control de tema */}
        <div className="flex items-center border-t border-white/10 lg:hidden">
          <div className="relative min-w-0 flex-1">
            <nav
              aria-label="Secciones institucionales"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-1.5 pl-3 pr-8 sm:pl-6"
            >
              {INSTITUTIONAL_NAV.map((item) => {
                const active = currentPath === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-colors',
                      active ? 'bg-brand text-white' : 'bg-white/10 text-white/85 hover:bg-white/15 hover:text-white',
                    )}
                  >
                    {item.shortLabel ?? item.label}
                  </Link>
                );
              })}
            </nav>
            <div
              aria-hidden
              data-scroll-hint="institutional-nav"
              className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-chrome via-chrome/80 to-transparent"
            />
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? 'Activar modo claro' : 'Activar modo oscuro'}
            className="mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white/85 transition-colors hover:bg-white/10 hover:text-white sm:hidden"
          >
            {dark ? <SunIcon className="h-5 w-5" aria-hidden /> : <MoonIcon className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </header>

      <main id={skipTargetId} className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        {subnav && <div className="mb-6">{subnav}</div>}

        <section className="relative overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-10">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-brand-soft opacity-70" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 right-16 h-44 w-44 rounded-full bg-accent-soft opacity-50" />
          <div className="relative max-w-3xl">
            <p
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-bold uppercase tracking-wide',
                badgeTone === 'warning'
                  ? 'border-warning/30 bg-warning-soft text-warning-strong'
                  : 'border-brand/20 bg-brand-soft text-brand-strong',
              )}
            >
              {badgeTone === 'warning' && <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0" aria-hidden />}
              {badge}
            </p>
            <h1 className="mt-4 text-[32px] font-extrabold leading-[1.08] tracking-tight text-fg sm:text-[42px]">
              {title}
            </h1>
            <p className="mt-4 text-[16px] leading-7 text-fg-muted sm:text-[18px]">{lead}</p>
            {metaNote && <p className="mt-4 text-[13px] font-medium text-fg-subtle">{metaNote}</p>}
          </div>
        </section>

        <div className="mt-8 space-y-8 sm:mt-10 sm:space-y-10">{children}</div>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" aria-label="Chactivo, inicio" className="inline-flex rounded-lg">
              <Logo size="sm" />
            </Link>
            <p className="text-[13px] leading-6 text-fg-muted">
              Comunidad de chat gay en vivo en Chile para mayores de 18 años. Conversación real, privacidad clara y personas reales.
            </p>
            <p className="text-[12px] font-semibold text-fg-subtle">© 2026 Chactivo · Sólo mayores de 18 años</p>
          </div>

          <nav aria-label="Institucional" className="space-y-2">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-fg-subtle">Chactivo</h2>
            <ul className="space-y-0.5 text-[14px] text-fg-muted sm:space-y-1.5">
              <li><Link to="/sobre-chactivo" className="inline-flex min-h-11 items-center hover:text-fg sm:min-h-0 sm:py-0.5">Sobre Chactivo</Link></li>
              <li><Link to="/como-funciona" className="inline-flex min-h-11 items-center hover:text-fg sm:min-h-0 sm:py-0.5">Cómo funciona</Link></li>
              <li><Link to="/faq" className="inline-flex min-h-11 items-center hover:text-fg sm:min-h-0 sm:py-0.5">Preguntas frecuentes</Link></li>
              <li><Link to="/contacto" className="inline-flex min-h-11 items-center hover:text-fg sm:min-h-0 sm:py-0.5">Contacto</Link></li>
            </ul>
          </nav>

          <nav aria-label="Legal y confianza" className="space-y-2">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-fg-subtle">Legal y confianza</h2>
            <ul className="space-y-0.5 text-[14px] text-fg-muted sm:space-y-1.5">
              {LEGAL_DOCS_NAV.map((doc) => (
                <li key={doc.slug}>
                  <Link to="/legal/$slug" params={{ slug: doc.slug }} className="inline-flex min-h-11 items-center hover:text-fg sm:min-h-0 sm:py-0.5">
                    {doc.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Comunidad en Chile" className="space-y-2">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-fg-subtle">Comunidad</h2>
            <ul className="space-y-0.5 text-[14px] text-fg-muted sm:space-y-1.5">
              <li><Link to="/" className="inline-flex min-h-11 items-center hover:text-fg sm:min-h-0 sm:py-0.5">Inicio</Link></li>
              <li><Link to="/global" className="inline-flex min-h-11 items-center hover:text-fg sm:min-h-0 sm:py-0.5">Chat gay Chile</Link></li>
              <li><Link to="/santiago" className="inline-flex min-h-11 items-center hover:text-fg sm:min-h-0 sm:py-0.5">Chat gay Santiago</Link></li>
              <li><Link to="/mas-30" className="inline-flex min-h-11 items-center hover:text-fg sm:min-h-0 sm:py-0.5">Chat gay mayores de 30</Link></li>
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  );
}
