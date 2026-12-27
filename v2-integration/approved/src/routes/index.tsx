import { useState, type ReactNode } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  ChevronDownIcon,
  LockIcon,
  MapPinIcon,
  MessageSquareHeartIcon,
  MessagesSquareIcon,
  MoonIcon,
  RadioIcon,
  ShieldCheckIcon,
  SparklesIcon,
  SunIcon,
  UsersIcon,
} from 'lucide-react';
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

// Sólo funciones activas hoy: OPIN y Esencias se presentan en su propia sección con estado real.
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

const previewBlurredAvatars = [
  '/temporary-avatars/avatar-temporal-001.webp',
  '/temporary-avatars/avatar-temporal-002.webp',
  '/temporary-avatars/avatar-temporal-003.webp',
];

const landingFaq = [
  {
    id: 'faq-chile-santiago',
    q: '¿Cómo funciona el chat gay en Chile y Santiago dentro de Chactivo?',
    a: 'Creas una cuenta gratuita para mayores de 18 años desde el navegador, eliges tu alias y tu comuna sin compartir ubicación GPS, y entras a la Sala Principal en vivo para conversar con personas reales.',
  },
  {
    id: 'faq-privacidad-fotos',
    q: '¿Cómo se protege mi fotografía y mi privacidad?',
    a: 'Tu fotografía original se guarda en almacenamiento privado y nunca tiene enlace público. La comunidad ve únicamente una versión difuminada irreversible.',
  },
  {
    id: 'faq-opin-esencias',
    q: '¿Qué son OPIN y Esencias en Chactivo V2?',
    a: 'OPIN es el espacio comunitario de publicaciones breves que estamos preparando para habilitar progresivamente una vez certificada su moderación. Esencias es un espacio reservado para una próxima etapa de Chactivo V2.',
  },
  {
    id: 'faq-cuenta-anterior',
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
  { to: '/legal/normas', label: 'Normas' },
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
 * Superficie del landing. Alterna superficies de marca (navy, azul, fucsia y
 * fondos claros) para invitar a conversar y explorar sin parecer documentación,
 * reservando espacio inferior seguro para la barra flotante del asistente.
 */
export function LandingShell({ conversation, children }: { conversation: boolean; children: ReactNode }) {
  const { theme, toggleTheme, session } = useApp();
  const activeSession = session.data?.status === 'bootstrap'
    || session.data?.status === 'eligible'
    || session.data?.status === 'read_only';
  const sessionLink = activeSession ? sessionDestination(session.data!.status) : null;
  const [openFaqId, setOpenFaqId] = useState<string | null>(landingFaq[0]?.id ?? null);

  return (
    <div
      className="relative flex min-h-dvh w-full flex-col bg-canvas text-fg transition-colors duration-300"
      data-landing-mode={conversation ? 'conversation' : 'landing'}
    >
      {/* 1. Hero principal (conservado) */}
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
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
              className="hidden h-11 w-11 items-center justify-center rounded-xl text-white hover:bg-white/10 sm:inline-flex"
            >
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

      <main className="flex-1">
        {/* 2. Experiencia en vivo: Sala Principal, Personas y privacidad */}
        <section aria-labelledby="experience-heading" className="bg-canvas py-12 sm:py-16">
          <div className="mx-auto grid w-full max-w-5xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
            {/* Composición visual de producto (sin cifras ni perfiles ficticios) */}
            <div className="relative overflow-hidden rounded-3xl bg-chrome p-5 text-white shadow-e3 sm:p-6">
              <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-brand/35 blur-2xl" aria-hidden />
              <div className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-accent-strong/25 blur-2xl" aria-hidden />

              <div className="relative space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white">
                      <RadioIcon className="h-4 w-4" aria-hidden />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">Sala Principal</p>
                      <p className="text-xs text-white/70">Conversación abierta en vivo</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-accent">
                    Activo con cuenta
                  </span>
                </div>

                {/* Vista ilustrativa de privacidad fotográfica */}
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-white/75">
                      Directorio Personas · Fotos difuminadas
                    </p>
                    <LockIcon className="h-3.5 w-3.5 text-accent" aria-hidden />
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex -space-x-2">
                      {previewBlurredAvatars.map((src, idx) => (
                        <img
                          key={src}
                          src={src}
                          alt=""
                          aria-hidden="true"
                          className="h-11 w-11 rounded-full border-2 border-chrome object-cover"
                          loading={idx === 0 ? 'eager' : 'lazy'}
                        />
                      ))}
                    </div>
                    <p className="text-xs leading-snug text-white/80">
                      La comunidad ve una versión difuminada irreversible. Tu foto original nunca tiene enlace público.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-left">
                  <div className="rounded-2xl bg-brand/25 p-3 ring-1 ring-brand/40">
                    <p className="text-xs font-bold text-white">Original privada</p>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-white/80">Almacenamiento protegido bajo tu cuenta.</p>
                  </div>
                  <div className="rounded-2xl bg-accent-strong/20 p-3 ring-1 ring-accent-strong/40">
                    <p className="text-xs font-bold text-white">Sin GPS ni rastreo</p>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-white/80">Eliges solo tu comuna de referencia.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Jerarquía clara que invita a entrar */}
            <div className="space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-strong">
                <ShieldCheckIcon className="h-3.5 w-3.5" aria-hidden />
                Disponible hoy en Chactivo V2
              </span>
              <h2 id="experience-heading" className="text-2xl font-extrabold leading-tight tracking-tight text-fg sm:text-3xl">
                Un espacio pensado para conversar sin perfiles inventados.
              </h2>
              <p className="text-[15px] leading-relaxed text-fg-muted">
                Entra desde cualquier celular o computador, conversa en la Sala Principal y descubre personas reales con reglas claras de respeto y privacidad.
              </p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                    <MessagesSquareIcon className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-fg">Sala Principal en tiempo real</p>
                    <p className="text-[13.5px] leading-snug text-fg-muted">Conversación pública moderada para romper el hielo al instante.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-strong text-white">
                    <UsersIcon className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-fg">Personas con foto protegida</p>
                    <p className="text-[13.5px] leading-snug text-fg-muted">Cada cuenta participa con alias, comuna y retrato difuminado.</p>
                  </div>
                </li>
              </ul>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/crear-cuenta"
                  className="inline-flex h-11 items-center rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-strong"
                >
                  Crear cuenta gratis
                </Link>
                <Link
                  to="/como-funciona"
                  className="inline-flex h-11 items-center rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-fg hover:bg-surface-muted"
                >
                  Cómo funciona
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Franja Navy de marca: Cobertura en Santiago de Chile y regiones */}
        <section
          aria-labelledby="seo-chile-santiago"
          className="relative isolate overflow-hidden bg-chrome py-12 text-white sm:py-16"
        >
          <div className="pointer-events-none absolute -right-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-brand/25 blur-3xl" aria-hidden />
          <div className="mx-auto grid w-full max-w-5xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-3.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-accent">
                <MapPinIcon className="h-3.5 w-3.5" aria-hidden />
                Chile · Región Metropolitana
              </span>
              <h2 id="seo-chile-santiago" className="text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
                Chat gay en Santiago de Chile y en todo el país.
              </h2>
              <p className="text-[15px] leading-relaxed text-white/80">
                Chactivo nace para la comunidad mayor de 18 años en Chile. Puedes indicar tu comuna al crear tu perfil para ubicar afinidad territorial sin exponer jamás tu ubicación GPS.
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-sm font-semibold">
                <Link to="/santiago" className="inline-flex h-11 items-center rounded-xl bg-white/10 px-4 text-white hover:bg-white/20">
                  Explorar chat gay Santiago
                </Link>
                <Link to="/chat-gay-chile" className="inline-flex h-11 items-center rounded-xl border border-white/20 px-4 text-white/90 hover:bg-white/10">
                  Ver entrada Chile
                </Link>
              </div>
            </div>

            <div className="rounded-3xl border border-white/12 bg-white/5 p-5 backdrop-blur sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-white/70">
                Comunas de Santiago y cobertura nacional
              </p>
              <ul className="mt-3.5 flex flex-wrap gap-2" aria-label="Comunas de Santiago de referencia">
                {santiagoComunas.map((comuna) => (
                  <li
                    key={comuna}
                    className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[13px] font-semibold text-white"
                  >
                    {comuna}
                  </li>
                ))}
                <li className="rounded-full border border-accent/40 bg-accent-strong/20 px-3.5 py-1.5 text-[13px] font-semibold text-white">
                  y regiones de Chile
                </li>
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-white/70">
                Misma comunidad en vivo desde el navegador, sin descargas obligatorias ni perfiles duplicados.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Próximos espacios: OPIN y Esencias con contraste de marca y estado explícito */}
        <section aria-labelledby="roadmap-heading" className="bg-brand-soft/45 py-12 dark:bg-surface/40 sm:py-16">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-strong">Evolución transparente</p>
              <h2 id="roadmap-heading" className="mt-1 text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
                Lo que estamos preparando para Chactivo V2
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">
                Solo habilitamos cada espacio cuando cumple nuestros estándares de moderación y privacidad.
              </p>
            </div>

            <div className="mt-7 grid gap-5 md:grid-cols-2">
              <article className="relative overflow-hidden rounded-3xl bg-brand p-6 text-white shadow-e2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15">
                    <MessageSquareHeartIcon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-white">
                    En preparación
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-white">OPIN (en preparación)</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-white/90">
                  Muro comunitario de publicaciones breves para compartir ideas y conversaciones abiertas. Se habilitará progresivamente una vez certificada su moderación en Chactivo V2.
                </p>
              </article>

              <article className="relative overflow-hidden rounded-3xl bg-chrome p-6 text-white shadow-e2 ring-1 ring-accent/30">
                <div className="pointer-events-none absolute -bottom-10 -right-10 h-36 w-36 rounded-full bg-accent-strong/30 blur-2xl" aria-hidden />
                <div className="relative">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-accent-strong/25 text-accent">
                      <SparklesIcon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="rounded-full border border-accent/40 bg-accent-strong/25 px-3 py-1 text-xs font-bold text-white">
                      Próxima etapa
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-extrabold text-white">Esencias (próxima etapa)</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-white/85">
                    Espacio reservado para futuras dinámicas por afinidad e intereses dentro de la comunidad. Aún no se encuentra activo en esta fase inicial.
                  </p>
                </div>
              </article>
            </div>

            <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
              <Link to="/sobre-chactivo" className="text-brand hover:underline">Sobre Chactivo</Link>
              <Link to="/legal/$slug" params={{ slug: 'normas' }} className="text-brand hover:underline">Normas de la comunidad</Link>
            </div>
          </div>
        </section>

        {/* 5. Preguntas frecuentes en acordeones accesibles debajo del contenido principal */}
        <section aria-labelledby="landing-faq-heading" className="bg-canvas py-12 sm:py-16">
          <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
            <h2 id="landing-faq-heading" className="text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
              Preguntas frecuentes sobre Chactivo
            </h2>
            <div className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-e1">
              {landingFaq.map((item) => {
                const isOpen = openFaqId === item.id;
                const buttonId = `${item.id}-btn`;
                const panelId = `${item.id}-panel`;
                return (
                  <div key={item.id}>
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                        className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-bold text-fg transition-colors hover:bg-surface-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
                      >
                        <span>{item.q}</span>
                        <ChevronDownIcon
                          className={`h-5 w-5 shrink-0 text-brand transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                          aria-hidden
                        />
                      </button>
                    </h3>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      hidden={!isOpen}
                      className="px-5 pb-4 text-[14.5px] leading-relaxed text-fg-muted"
                    >
                      {item.a}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-5 text-sm font-semibold">
              <Link to="/faq" className="text-brand hover:underline">Ver todas las preguntas frecuentes</Link>
            </p>
          </div>
        </section>
      </main>

      {/* Footer de marca con espacio inferior suficiente para la barra flotante */}
      <footer className="bg-chrome pb-32 pt-8 text-white/75 sm:pb-36">
        <nav aria-label="Explora Chactivo" className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 text-[13.5px]">
          {exploreLinks.map((link) => (
            <Link key={link.to} to={link.to} className="inline-flex min-h-11 items-center px-1.5 hover:text-white">
              {link.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Legal" className="mx-auto mt-1 flex max-w-5xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 text-[13px] text-white/65">
          <span className="inline-flex min-h-11 items-center px-1">© 2026 Chactivo</span>
          {legalLinks.map((l) => (
            <Link key={l.slug} to="/legal/$slug" params={{ slug: l.slug }} className="inline-flex min-h-11 items-center px-1.5 hover:text-white">{l.label}</Link>
          ))}
        </nav>
      </footer>

      {/* Barra flotante del asistente / vista blanca de conversación */}
      {children}
    </div>
  );
}
