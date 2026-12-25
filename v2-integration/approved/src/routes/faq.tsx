import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRightIcon } from 'lucide-react';
import { EditorialShell } from '@/components/v2/EditorialShell';
import { FAQ_CATEGORIES } from '@/v2/editorial-content';
import { publicLandingHead } from '@/v2/seo';

/** Superficie pública de Preguntas frecuentes (preserva ruta y SEO de `/faq`). */
export const Route = createFileRoute('/faq')({
  head: () => {
    const head = publicLandingHead('/faq');
    const questions = FAQ_CATEGORIES.flatMap((category) => category.items).map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    }));
    return {
      ...head,
      scripts: [{
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: questions,
        }),
      }],
    };
  },
  component: FaqPage,
});

function FaqPage() {
  const totalQuestions = FAQ_CATEGORIES.reduce((acc, category) => acc + category.items.length, 0);

  return (
    <EditorialShell
      currentPath="/faq"
      badge="Ayuda y respuestas"
      title="Preguntas frecuentes"
      lead="Respuestas claras y verificadas sobre registro, fotografías y avatares, privacidad, funcionamiento del chat, cuentas anteriores y disponibilidad real de OPIN en Chactivo V2."
      metaNote={`${totalQuestions} respuestas organizadas por tema · Basadas en el funcionamiento real de Chactivo V2`}
      skipTargetId="faq-list"
      skipLabel="Saltar a preguntas frecuentes"
    >
      <nav aria-label="Categorías de preguntas" className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {FAQ_CATEGORIES.map((category) => (
          <a
            key={category.id}
            href={`#faq-${category.id}`}
            className="whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-fg-muted transition-colors hover:border-brand/40 hover:text-brand-strong"
          >
            {category.title}
          </a>
        ))}
      </nav>

      <div id="faq-list" className="space-y-8">
        {FAQ_CATEGORIES.map((category) => (
          <section
            key={category.id}
            id={`faq-${category.id}`}
            aria-labelledby={`heading-${category.id}`}
            className="scroll-mt-24 rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-8"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id={`heading-${category.id}`} className="text-[20px] font-extrabold tracking-tight text-fg sm:text-[24px]">
                {category.title}
              </h2>
              <span className="text-[12px] font-bold uppercase tracking-wider text-fg-subtle">
                {category.items.length} respuestas
              </span>
            </div>
            <p className="mt-1.5 text-[14px] leading-6 text-fg-muted">{category.description}</p>

            <div className="mt-5 divide-y divide-line">
              {category.items.map((item) => (
                <details key={item.q} className="group py-4 first:pt-2 last:pb-1">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-bold text-fg transition-colors hover:text-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                    <span>{item.q}</span>
                    <span
                      aria-hidden
                      className="shrink-0 text-lg font-bold text-fg-subtle transition-transform group-open:rotate-90"
                    >
                      ›
                    </span>
                  </summary>
                  <p className="mt-2.5 max-w-3xl text-[14px] leading-7 text-fg-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section aria-labelledby="faq-enlaces" className="rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-8">
        <h2 id="faq-enlaces" className="text-[20px] font-extrabold tracking-tight text-fg">
          Sigue leyendo
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { to: '/como-funciona', label: 'Cómo funciona', desc: 'Recorrido completo y funciones disponibles hoy.' },
            { to: '/sobre-chactivo', label: 'Sobre Chactivo', desc: 'Propósito de la comunidad en Chile.' },
            { to: '/legal/seguridad', label: 'Centro de seguridad', desc: 'Privacidad, fotos y consejos prácticos.' },
            { to: '/legal/normas', label: 'Normas de la comunidad', desc: 'Reglas de convivencia (en preparación).' },
            { to: '/legal/privacidad', label: 'Política de privacidad', desc: 'Datos, fotos y comuna sin GPS (en preparación).' },
            { to: '/contacto', label: 'Contacto', desc: 'Atención, privacidad y reportes de seguridad.' },
          ].map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="group flex flex-col justify-between rounded-2xl border border-line bg-surface-muted/50 p-4 transition-colors hover:border-brand/40 hover:bg-brand-soft/40"
            >
              <div>
                <span className="text-[15px] font-bold text-fg group-hover:text-brand-strong">{link.label}</span>
                <p className="mt-1 text-[13px] leading-5 text-fg-muted">{link.desc}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-brand-strong">
                Abrir <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </EditorialShell>
  );
}
