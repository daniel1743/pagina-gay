import { useEffect } from 'react';
import { Logo } from '@/components/v2/brand/Logo';
import { publicRoutes } from '@/v2/seo';
import type { PreservedLanding } from '@/v2/preserved-content';
import { cn } from '@/lib/utils';

/**
 * Superficie estática preservada de V1 renderizada con el sistema visual de V2.
 *
 * No es producto: no hay chat, ni sesión, ni datos. Los enlaces llevan a las
 * rutas reales de V2 (`/crear-cuenta`, `/entrar`, `/opin`, `/faq`), de modo que
 * la página nunca promete una equivalencia funcional que no exista.
 */
const primaryCta = 'inline-flex h-11 items-center justify-center rounded-xl bg-brand px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-brand-strong';
const secondaryCta = 'inline-flex h-11 items-center justify-center rounded-xl border border-line bg-surface px-5 text-sm font-bold text-fg transition-colors hover:bg-surface-muted';

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[24px] font-extrabold leading-tight tracking-tight text-fg sm:text-[28px]">{children}</h2>;
}

function DocumentLang({ path }: { path: string }) {
  useEffect(() => {
    const lang = publicRoutes.find((route) => route.path === path)?.lang ?? 'es';
    const previous = document.documentElement.lang;
    document.documentElement.lang = lang;
    return () => { document.documentElement.lang = previous; };
  }, [path]);
  return null;
}

/**
 * Superficies ocultas (HIDE_UNTIL_READY). El texto histórico preservado se queda
 * tal cual —no se reescribe—, pero una tarjeta hacia una función apagada no puede
 * seguir siendo un enlace vivo. Sólo se retira la navegación, no el contenido.
 */
const HIDDEN_SURFACES = new Set(['/opin', '/esencias']);

export function PreservedPage({ content }: { content: PreservedLanding }) {
  const isFaq = content.path === '/faq';
  return (
    <div className="min-h-screen bg-canvas">
      <DocumentLang path={content.path} />

      {isFaq && <a href="#preserved-faqs" className="sr-only z-toast rounded-lg bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Saltar a preguntas frecuentes</a>}

      <header className={cn('sticky top-0 z-30 backdrop-blur', isFaq ? 'bg-chrome' : 'border-b border-line bg-surface/95')}>
        <div className={cn('mx-auto flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6', isFaq ? 'max-w-6xl' : 'max-w-5xl')}>
          <a href="/" aria-label="Chactivo, inicio" className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            {isFaq ? <><Logo tone="light" size="md" className="hidden sm:inline-flex" /><Logo tone="light" size="sm" showTagline={false} className="sm:hidden" /></> : <Logo size="sm" />}
          </a>
          <nav aria-label="Navegación pública" className="flex items-center gap-1 sm:gap-2">
            <a href="/faq" aria-current={isFaq ? 'page' : undefined} className={cn('h-10 items-center rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand', isFaq ? 'inline-flex bg-white/10 text-white hover:bg-white/15' : 'hidden text-fg-muted hover:text-fg sm:inline-flex')}>FAQ</a>
            <a href="/legal/normas" className={cn('hidden h-10 items-center rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:inline-flex', isFaq ? 'text-white/75 hover:bg-white/10 hover:text-white' : 'text-fg-muted hover:text-fg')}>Normas</a>
            <a href="/entrar" className={cn('inline-flex h-10 items-center rounded-xl px-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-4', isFaq ? 'text-white hover:bg-white/10' : 'text-fg-muted hover:text-fg')}><span className="sm:hidden">Entrar</span><span className="hidden sm:inline">Iniciar sesión</span></a>
            <a href="/crear-cuenta" className={cn('inline-flex h-10 items-center rounded-xl px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-5', isFaq ? 'bg-accent text-white hover:bg-accent-strong' : 'bg-brand text-primary-foreground hover:bg-brand-strong')}>Crear cuenta</a>
          </nav>
        </div>
      </header>

      <main className={cn('mx-auto w-full px-4 pb-16 pt-8 sm:px-6 sm:pt-12', isFaq ? 'max-w-6xl' : 'max-w-5xl')}>
        <section className={cn('relative overflow-hidden rounded-3xl border border-line bg-surface shadow-e1', isFaq ? 'p-6 sm:p-10 lg:p-12' : 'p-6 sm:p-10')}>
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-brand-soft" />
          <div className={cn('relative', isFaq ? 'max-w-4xl' : 'max-w-3xl')}>
            <p className="inline-flex items-center rounded-full border border-line bg-brand-soft px-3 py-1 text-[13px] font-bold text-brand-strong">{content.badge}</p>
            <h1 className={cn('mt-4 font-extrabold leading-[1.08] tracking-tight text-fg', isFaq ? 'text-[36px] sm:text-[48px]' : 'text-[32px] sm:text-[44px]')}>{content.h1}</h1>
            <p className={cn('mt-4 leading-7 text-fg-muted', isFaq ? 'max-w-2xl text-[17px] sm:text-[19px]' : 'text-[16px] sm:text-[18px]')}>{content.intro}</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a href="/crear-cuenta" className={primaryCta}>Crear cuenta gratis</a>
              <a href="/entrar" className={secondaryCta}>Iniciar sesión</a>
              {isFaq ? <a href="/legal/normas" className={secondaryCta}>Ver normas</a> : <a href="/faq" className={secondaryCta}>Ver preguntas frecuentes</a>}
            </div>
            <p className="mt-5 text-[13px] text-fg-muted">
              Chactivo es sólo para personas mayores de 18 años. El chat requiere cuenta registrada: no hay acceso de invitado.
            </p>
          </div>
        </section>

        {content.cards && (
          <section aria-labelledby="preserved-cards" className="mt-12 sm:mt-16">
            <SectionHeading><span id="preserved-cards">{content.cards.heading}</span></SectionHeading>
            {content.cards.lead && <p className="mt-3 max-w-3xl text-[15px] leading-7 text-fg-muted">{content.cards.lead}</p>}
            {content.cards.items && (
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {content.cards.items.map((item) => (
                  <article key={item.title} className="rounded-2xl border border-line bg-surface p-5 shadow-e1">
                    <h3 className="text-[17px] font-bold text-fg">{item.title}</h3>
                    <p className="mt-2 text-[14px] leading-6 text-fg-muted">{item.text}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {content.steps && (
          <section aria-labelledby="preserved-steps" className="mt-12 rounded-3xl border border-line bg-surface p-6 sm:mt-16 sm:p-8">
            <SectionHeading><span id="preserved-steps">{content.steps.heading}</span></SectionHeading>
            {content.steps.lead && <p className="mt-3 max-w-3xl text-[15px] leading-7 text-fg-muted">{content.steps.lead}</p>}
            <ol className="mt-6 grid gap-5 md:grid-cols-3">
              {content.steps.items.map((step, index) => (
                <li key={step.title} className="border-l-2 border-brand/30 pl-4">
                  <span className="text-[13px] font-bold text-brand-strong">{String(index + 1).padStart(2, '0')}</span>
                  <h3 className="mt-1 text-[16px] font-bold text-fg">{step.title}</h3>
                  <p className="mt-1.5 text-[14px] leading-6 text-fg-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {content.faqs && (
          <section aria-labelledby="preserved-faqs" className={cn('mt-12 sm:mt-16', isFaq && 'mx-auto max-w-4xl')}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionHeading><span id="preserved-faqs">{content.faqs.heading}</span></SectionHeading>
              {isFaq && <p className="text-[13px] font-semibold text-fg-muted">{content.faqs.items.length} respuestas</p>}
            </div>
            <div className={cn('mt-5 space-y-3', isFaq && 'rounded-3xl border border-line bg-surface p-3 shadow-e1 sm:p-4')}>
              {content.faqs.items.map((faq) => (
                <details key={faq.q} className={cn('group rounded-2xl border border-line bg-surface px-5 py-4', isFaq && 'rounded-2xl border-0 border-b border-line bg-transparent px-2 py-4 last:border-b-0')}>
                  {/* A11Y-10: el padding vive en `details`, así que el área del
                      `summary` era sólo la línea de texto (23 px). El relleno
                      negativo devuelve el alto al layout y el positivo se lo
                      queda el objetivo táctil: mide ~55 px, la caja se ve igual. */}
                  <summary className={cn('-my-4 flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-bold text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand', isFaq && 'my-0 px-2')}>
                    {faq.q}
                    <span aria-hidden className="shrink-0 text-fg-subtle transition-transform group-open:rotate-90">›</span>
                  </summary>
                  <p className={cn('mt-3 max-w-3xl text-[14px] leading-6 text-fg-muted', isFaq && 'px-2 pb-1')}>{faq.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {content.policy && (
          <section aria-labelledby="preserved-policy" className="mt-10 space-y-4">
            <h2 id="preserved-policy" className="sr-only">Normas y políticas</h2>
            <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-fg-muted">Versión {content.policy.version}</p>
            <div className="rounded-2xl border border-line bg-brand-soft p-5">
              <p className="text-[15px] font-semibold leading-7 text-fg">{content.policy.summary}</p>
              <p className="mt-2 text-[14px] leading-7 text-fg-muted">{content.policy.privacyNotice}</p>
            </div>
            {content.policy.sections.map((section) => (
              <article key={section.heading} className="rounded-2xl border border-line bg-surface p-5">
                <h3 className="text-[18px] font-bold text-fg">{section.heading}</h3>
                <ul className="mt-3 space-y-2">
                  {section.points.map((point) => (
                    <li key={point} className="rounded-xl border border-line bg-surface-muted px-4 py-3 text-[14px] leading-6 text-fg-muted">{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </section>
        )}

        {content.note && (
          <p className="mt-8 rounded-2xl border border-warning/30 bg-warning-soft p-5 text-[14px] leading-6 text-fg">
            {content.note}
          </p>
        )}

        {content.links && (
          <section aria-labelledby="preserved-links" className="mt-12 sm:mt-16">
            <SectionHeading><span id="preserved-links">{content.links.heading}</span></SectionHeading>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {content.links.items.map((link) => {
                const inner = (
                  <>
                    <span className="text-[15px] font-bold text-fg">{link.label}</span>
                    {link.description && <span className="mt-1 block text-[14px] leading-6 text-fg-muted">{link.description}</span>}
                  </>
                );
                return (
                  <li key={link.href + link.label}>
                    {HIDDEN_SURFACES.has(link.href)
                      ? <div className="block rounded-2xl border border-dashed border-line bg-surface-muted p-4">{inner}</div>
                      : <a href={link.href} className="block rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-surface-muted">{inner}</a>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>

      <footer className="border-t border-line bg-surface">
        <nav aria-label="Legal" className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-6 text-[13px] text-fg-muted sm:px-6">
          <span className="font-semibold text-fg">© 2026 Chactivo</span>
          {/* El relleno vertical amplía el área pulsable a 28 px (WCAG 2.5.8) y
              el margen negativo lo devuelve: el pie no se mueve ni un píxel. */}
          <a href="/sobre-chactivo" className="-my-1 py-1 hover:text-fg">Sobre Chactivo</a>
          <a href="/como-funciona" className="-my-1 py-1 hover:text-fg">Cómo funciona</a>
          <a href="/faq" className="-my-1 py-1 hover:text-fg">Preguntas frecuentes</a>
          <a href="/contacto" className="-my-1 py-1 hover:text-fg">Contacto</a>
          <a href="/legal/normas" className="-my-1 py-1 hover:text-fg">Normas</a>
          <a href="/legal/terminos" className="-my-1 py-1 hover:text-fg">Términos</a>
          <a href="/legal/privacidad" className="-my-1 py-1 hover:text-fg">Privacidad</a>
          <a href="/legal/seguridad" className="-my-1 py-1 hover:text-fg">Seguridad</a>
        </nav>
      </footer>
    </div>
  );
}
