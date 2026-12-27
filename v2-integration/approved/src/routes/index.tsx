import { useState, type ReactNode } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { LockIcon, MapPinIcon, MessagesSquareIcon, MoonIcon, RadioIcon, ShieldCheckIcon, SparklesIcon, SunIcon, UsersIcon } from 'lucide-react';
import { Logo } from '@/components/v2/brand/Logo';
import { Assistant } from '@/components/v2/Assistant';
import { useApp } from '@/v2/runtime';
import { publicLandingHead } from '@/v2/seo';
import { sessionDestination } from '@/v2/presentation-rules';

export const Route = createFileRoute('/')({
  // Título, descripción, canonical, robots y clúster hreflang vienen de
  // `public-routes.json`, la misma fuente que genera el sitemap.
  head: () => publicLandingHead('/'),
  component: Landing,
});

// Sólo funciones activas hoy: OPIN y Esencias se describen aparte con su estado real.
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

const santiagoComunas = [
  'Santiago Centro',
  'Providencia',
  'Ñuñoa',
  'Las Condes',
  'Maipú',
  'La Florida',
  'Macul',
  'San Miguel',
];

const landingFaq = [
  {
    q: '¿Cómo funciona el chat gay en Chile y Santiago dentro de Chactivo?',
    a: 'Creas una cuenta gratuita para mayores de 18 años desde el navegador, eliges tu alias y tu comuna sin compartir ubicación GPS, y entras a la Sala Principal en vivo para conversar con personas reales.',
  },
  {
    q: '¿Cómo se protege mi fotografía y mi privacidad?',
    a: 'Tu fotografía original se guarda en almacenamiento privado y nunca tiene enlace público. La comunidad ve únicamente una versión difuminada irreversible.',
  },
  {
    q: '¿Qué son OPIN y Esencias en Chactivo V2?',
    a: 'OPIN es el espacio de publicaciones comunitarias que estamos preparando para habilitar progresivamente una vez certificada su moderación. Esencias es un espacio reservado para una etapa posterior de la plataforma.',
  },
  {
    q: '¿Puedo usar mi cuenta de la versión anterior?',
    a: 'No. Chactivo V2 comienza con cuentas nuevas para asegurar perfiles reales, privacidad fotográfica y consentimiento claro.',
  },
];

const legalLinks = [
  { slug: 'terminos', label: 'Términos' },
  { slug: 'privacidad', label: 'Privacidad' },
  { slug: 'normas', label: 'Normas' },
  { slug: 'seguridad', label: 'Seguridad' },
];

const exploreLinks = [
  { to: '/chat-gay-chile', label: 'Chat gay Chile' },
  { to: '/santiago', label: 'Chat gay Santiago' },
  { to: '/global', label: 'Global' },
  { to: '/mas-30', label: 'Mayores de 30' },
  { to: '/sobre-chactivo', label: 'Sobre Chactivo' },
  { to: '/como-funciona', label: 'Cómo funciona' },
  { to: '/normas-comunidad', label: 'Normas' },
  { to: '/faq', label: 'Preguntas frecuentes' },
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
 * Superficie del landing. El contenido se desplaza libremente por debajo de la
 * barra flotante del asistente y reserva espacio inferior para que el último
 * bloque y el footer puedan leerse completos.
 */
export function LandingShell({ conversation, children }: { conversation: boolean; children: ReactNode }) {
  const { theme, toggleTheme, session } = useApp();
  const activeSession = session.data?.status === 'bootstrap'
    || session.data?.status === 'eligible'
    || session.data?.status === 'read_only';
  const sessionLink = activeSession ? sessionDestination(session.data!.status) : null;

  return (
    <div
      className="relative flex min-h-dvh w-full flex-col bg-canvas text-fg transition-colors duration-300"
      data-landing-mode={conversation ? 'conversation' : 'landing'}
    >
      {/* Hero principal */}
      <div className="relative isolate flex flex-col bg-chrome text-white">
        <div className="absolute inset-0 -z-10" data-hero-visual>
          <img src="/hero.jpg" alt="" className="h-full w-full object-cover object-[65%_center]" />
          <div className="absolute inset-0 bg-chrome/65" aria-hidden />
        </div>

        <header className="pt-safe flex h-16 shrink-0 items-center justify-between gap-2 px-3 sm:h-20 sm:px-10">
          <Link to="/" aria-label="Chactivo, inicio" className="inline-flex min-h-11 shrink-0 items-center rounded-lg">
            <Logo tone="light" size="sm" showTagline={false} className="sm:hidden" />
            <Logo tone="light" size="sm" className="hidden sm:inline-flex" />
          </Link>
          <nav className="flex shrink-0 items-center gap-1 sm:gap-3">
            <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'} className="hidden h-11 w-11 items-center justify-center rounded-xl text-white hover:bg-white/10 sm:inline-flex">
              {theme === 'dark' ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
            </button>
             {sessionLink ? (
               <Link to={sessionLink} className="inline-flex h-11 items-center whitespace-nowrap rounded-xl bg-accent-strong px-3 text-[13px] font-semibold text-white hover:brightness-95 sm:px-5 sm:text-base">
                 {session.data?.status === 'bootstrap' ? 'Continuar incorporación' : 'Entrar a Chactivo'}
               </Link>
             ) : (
               <>
                 <Link to="/entrar" className="inline-flex h-11 items-center whitespace-nowrap rounded-xl px-2.5 text-sm font-semibold text-white hover:bg-white/10 sm:px-4 sm:text-base">
                   Entrar
                 </Link>
                 <Link to="/crear-cuenta" className="inline-flex h-11 items-center whitespace-nowrap rounded-xl bg-accent-strong px-3 text-[13px] font-semibold text-white hover:brightness-95 sm:px-5 sm:text-base">
                   Crear cuenta
                 </Link>
               </>
             )}
          </nav>
        </header>

        <section className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 pb-12 pt-6 text-center sm:px-6 sm:pb-16 sm:pt-10">
          <h1 className="text-[30px] font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
             Chat gay en Chile y Santiago para <span className="text-accent">conversar en vivo.</span>
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] font-medium leading-relaxed text-white/90 sm:text-lg">
            Conecta desde tu navegador con personas reales en Santiago de Chile y todo el país, con foto difuminada y control real sobre tu privacidad.
          </p>
          <ul className="mt-4 w-full space-y-1.5 text-[13px] leading-snug text-white/80 sm:text-sm" aria-label="Cómo funciona Chactivo">
            {promises.map((p) => (
              <li key={p.title}><span className="font-semibold text-white">{p.title}</span> {p.detail}</li>
            ))}
          </ul>
          <ul className="mt-5 flex w-full flex-wrap justify-center gap-2 sm:gap-2.5" aria-label="Funciones de Chactivo">
            {shortcuts.map((c) => (
              <li key={c.label} className="shrink-0">
                <Link to="/crear-cuenta" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/10 py-1 pl-1 pr-3.5 text-[14px] font-semibold text-white backdrop-blur transition-colors hover:bg-white/20 sm:text-[15px]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand"><c.icon className="h-4 w-4" aria-hidden /></span>
                  {c.label}
                  <LockIcon className="h-3.5 w-3.5 text-white/70" aria-label="Requiere cuenta" />
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col items-center gap-1 text-[14px] text-white/85">
            <Link to="/crear-cuenta" className="inline-flex h-12 items-center rounded-xl bg-accent-strong px-6 text-base font-semibold text-white shadow-e2 hover:brightness-95">
              Crear cuenta es gratis
            </Link>
            <p className="mt-2 flex items-center gap-2 text-[13px] text-white/80">
              <LockIcon className="h-3.5 w-3.5 shrink-0" aria-hidden /> Sólo para mayores de 18 años.
            </p>
          </div>

          <div className="mt-5 w-full max-w-[540px] rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-[13px] leading-snug text-white/85 backdrop-blur">
            <p><span className="font-bold text-white">Chactivo es nuevo.</span> Si venías de la versión anterior, necesitas crear una cuenta nueva.</p>
          </div>
        </section>
      </div>

      {/* Contenido editorial y SEO útil (sin sobreoptimización ni promesas falsas) */}
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-12 px-4 py-10 sm:px-6 sm:py-14">
        <section aria-labelledby="seo-chile-santiago" className="grid gap-6 md:grid-cols-2">
          <article className="rounded-2xl border border-line bg-surface p-5 shadow-e1 sm:p-6">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <MapPinIcon className="h-5 w-5" aria-hidden />
            </div>
            <h2 id="seo-chile-santiago" className="text-xl font-extrabold tracking-tight text-fg">
              Chat gay en Santiago de Chile y regiones
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-fg-muted">
              Chactivo reúne conversaciones en vivo para mayores de 18 años en todo Chile, con foco natural en la Región Metropolitana. Al crear tu perfil puedes indicar tu comuna sin compartir coordenadas GPS.
            </p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-fg-muted">
              Comunas frecuentes de la comunidad en Santiago:{' '}
              <span className="font-medium text-fg">{santiagoComunas.join(', ')}</span> y otras comunas del país.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
              <Link to="/santiago" className="text-brand hover:underline">Explorar chat gay Santiago</Link>
              <Link to="/chat-gay-chile" className="text-brand hover:underline">Ver entrada Chile</Link>
            </div>
          </article>

          <article className="rounded-2xl border border-line bg-surface p-5 shadow-e1 sm:p-6">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <ShieldCheckIcon className="h-5 w-5" aria-hidden />
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-fg">
              Espacios disponibles hoy y próximas etapas
            </h2>
            <ul className="mt-2.5 space-y-2.5 text-[14.5px] leading-relaxed text-fg-muted">
              <li>
                <span className="font-semibold text-fg">Sala Principal y Personas (activos con cuenta):</span>{' '}
                conversación pública en vivo, perfil con fotografía original privada y vista difuminada para la comunidad.
              </li>
              <li>
                <span className="font-semibold text-fg">OPIN (en preparación):</span>{' '}
                muro comunitario de publicaciones breves que se habilitará progresivamente tras certificar su moderación en Chactivo V2.
              </li>
              <li>
                <span className="font-semibold text-fg">Esencias (próxima etapa):</span>{' '}
                espacio reservado para futuras dinámicas por afinidad; aún no se encuentra activo en esta fase inicial.
              </li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
              <Link to="/como-funciona" className="text-brand hover:underline">Cómo funciona</Link>
              <Link to="/sobre-chactivo" className="text-brand hover:underline">Sobre Chactivo</Link>
            </div>
          </article>
        </section>

        <section aria-labelledby="landing-faq-heading" className="rounded-2xl border border-line bg-surface p-5 shadow-e1 sm:p-7">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <SparklesIcon className="h-4 w-4" aria-hidden />
            </span>
            <h2 id="landing-faq-heading" className="text-xl font-extrabold tracking-tight text-fg">
              Preguntas frecuentes sobre Chactivo
            </h2>
          </div>
          <dl className="mt-5 grid gap-5 md:grid-cols-2">
            {landingFaq.map((item) => (
              <div key={item.q} className="space-y-1.5">
                <dt className="text-[15px] font-bold text-fg">{item.q}</dt>
                <dd className="text-[14px] leading-relaxed text-fg-muted">{item.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-sm font-semibold">
            <Link to="/faq" className="text-brand hover:underline">Ver todas las preguntas frecuentes</Link>
          </p>
        </section>
      </main>

      {/* Espacio inferior suficiente para que el footer y el último bloque sean
          legibles completos por encima de la barra flotante del asistente. */}
      <footer className="border-t border-line bg-surface/80 pb-28 pt-6 text-fg-muted sm:pb-32">
        <nav aria-label="Explora Chactivo" className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 text-[13.5px]">
          {exploreLinks.map((link) => (
            <Link key={link.to} to={link.to} className="inline-flex min-h-11 items-center px-1.5 hover:text-fg">
              {link.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Legal" className="mx-auto mt-1 flex max-w-5xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 text-[13px]">
          <span className="inline-flex min-h-11 items-center px-1">© 2026 Chactivo</span>
          {legalLinks.map((l) => (
            <Link key={l.slug} to="/legal/$slug" params={{ slug: l.slug }} className="inline-flex min-h-11 items-center px-1.5 hover:text-fg">{l.label}</Link>
          ))}
        </nav>
      </footer>

      {/* Barra flotante del asistente / vista blanca de conversación */}
      {children}
    </div>
  );
}
