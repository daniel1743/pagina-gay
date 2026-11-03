import { useState, type ReactNode } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { LockIcon, MessagesSquareIcon, MoonIcon, RadioIcon, SunIcon, UsersIcon } from 'lucide-react';
import { Logo } from '@/components/v2/brand/Logo';
import { Assistant } from '@/components/v2/Assistant';
import { useApp } from '@/v2/runtime';
import { publicLandingHead } from '@/v2/seo';

export const Route = createFileRoute('/')({
  // Título, descripción, canonical, robots y clúster hreflang vienen de
  // `public-routes.json`, la misma fuente que genera el sitemap.
  head: () => publicLandingHead('/'),
  component: Landing,
});

// Sólo funciones que existen: OPIN y Esencias quedan fuera hasta estar habilitadas.
const shortcuts = [
  { icon: MessagesSquareIcon, label: 'Chat' },
  { icon: RadioIcon, label: 'Sala principal' },
  { icon: UsersIcon, label: 'Personas' },
];

// Copy aprobado (CP-LAND-05/06/07): qué es ahora, qué pasa con la foto y qué se promete.
const promises = [
  { title: 'Aquí se conversa con personas, no con perfiles inventados.', detail: 'Por eso cada cuenta tiene una foto.' },
  { title: 'Tu foto se ve desenfocada.', detail: 'Tu imagen original es privada.' },
  { title: 'Una cuenta, una persona.', detail: 'Sin cuentas paralelas ni suplantaciones.' },
];

const legalLinks = [
  { slug: 'terminos', label: 'Términos' },
  { slug: 'privacidad', label: 'Privacidad' },
  { slug: 'normas', label: 'Normas' },
  { slug: 'seguridad', label: 'Seguridad' },
];

function Landing() {
  const [conversation, setConversation] = useState(false);
  return (
    <LandingShell conversation={conversation}>
      <Assistant onConversationChange={setConversation} />
    </LandingShell>
  );
}

/**
 * Superficie del landing. `conversation` sólo ajusta el estado expuesto en
 * `data-landing-mode`: NINGÚN elemento (hero, H1, shortcuts, aviso 18+, footer)
 * se monta condicionalmente. Conversar o fallar no desmonta el landing.
 */
export function LandingShell({ conversation, children }: { conversation: boolean; children: ReactNode }) {
  const { theme, toggleTheme } = useApp();

  return (
    <div className="relative isolate flex h-viewport w-full flex-col overflow-hidden bg-chrome transition-colors duration-500" data-landing-mode={conversation ? 'conversation' : 'landing'}>
      <div className="absolute inset-0 -z-10" data-hero-visual>
        <img src="/hero.jpg" alt="" className="h-full w-full object-cover object-[65%_center]" />
        <div className="absolute inset-0 bg-chrome/60" aria-hidden />
      </div>

      <header className="pt-safe flex h-16 shrink-0 items-center justify-between px-4 sm:h-20 sm:px-10">
        <Link to="/" aria-label="Chactivo, inicio">
          <Logo tone="light" size="sm" showTagline={false} className="sm:hidden" />
          <Logo tone="light" size="sm" className="hidden sm:inline-flex" />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-3">
          <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'} className="hidden h-10 w-10 items-center justify-center rounded-xl text-white hover:bg-white/10 sm:inline-flex">
            {theme === 'dark' ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
          </button>
          <Link to="/entrar" className="inline-flex h-10 items-center whitespace-nowrap rounded-xl px-2.5 text-sm font-semibold text-white hover:bg-white/10 sm:px-4 sm:text-base">
            Entrar
          </Link>
          <Link to="/crear-cuenta" className="inline-flex h-10 items-center whitespace-nowrap rounded-xl bg-accent-strong px-3.5 text-sm font-semibold text-white hover:brightness-95 sm:h-11 sm:px-5 sm:text-base">
            Crear cuenta
          </Link>
        </nav>
      </header>

      <main className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 py-4 sm:px-6">
        <div className="my-auto flex w-full max-w-3xl flex-col items-center text-center">
          <h1 className="text-[30px] font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl">
            Conecta, conversa y <span className="text-accent">comparte.</span>
          </h1>
          <p className="mt-2 text-[15px] font-semibold text-white sm:text-lg">Conversación en vivo y personas reales.</p>
          <ul className="mt-3 w-full space-y-1 text-[13px] leading-snug text-white/75 sm:text-sm" aria-label="Cómo funciona Chactivo">
            {promises.map((p) => (
              <li key={p.title}><span className="font-semibold text-white">{p.title}</span> {p.detail}</li>
            ))}
          </ul>
          <ul className="mt-4 flex w-full flex-nowrap justify-start gap-2 overflow-x-auto no-scrollbar sm:flex-wrap sm:justify-center sm:gap-2.5" aria-label="Funciones de Chactivo">
            {shortcuts.map((c) => (
              <li key={c.label} className="shrink-0">
                <Link to="/crear-cuenta" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/10 py-1 pl-1 pr-3.5 text-[15px] font-semibold text-white backdrop-blur transition-colors hover:bg-white/20">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand"><c.icon className="h-4 w-4" aria-hidden /></span>
                  {c.label}
                  <LockIcon className="h-3.5 w-3.5 text-white/70" aria-label="Requiere cuenta" />
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-4 w-full max-w-[740px]">{children}</div>

          <div className="mt-4 w-full max-w-[520px] rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-[13px] leading-snug text-white/85 backdrop-blur">
            <p><span className="font-bold text-white">Chactivo es nuevo.</span> Si venías de antes, necesitas crear una cuenta nueva.</p>
            <Link to="/crear-cuenta" className="mt-1 inline-flex font-semibold text-white hover:underline">Crear cuenta</Link>
          </div>

          <div className="mt-4 flex flex-col items-center gap-1 text-[14px] text-white/80">
            <p className="flex items-center gap-2"><LockIcon className="h-3.5 w-3.5 shrink-0" aria-hidden /> Sólo para mayores de 18 años.</p>
            <Link to="/crear-cuenta" className="font-semibold text-white hover:underline">Crear cuenta es gratis</Link>
          </div>
        </div>
      </main>

      <footer className="pb-safe shrink-0">
        <nav aria-label="Legal" className="flex min-h-10 flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-3 text-[13px] text-white/70">
          <span>© 2026 Chactivo</span>
          {legalLinks.map((l) => (
            <Link key={l.slug} to="/legal/$slug" params={{ slug: l.slug }} className="hover:text-white">{l.label}</Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}
