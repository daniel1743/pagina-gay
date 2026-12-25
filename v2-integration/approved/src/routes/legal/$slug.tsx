import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { AlertTriangleIcon, FileTextIcon, InfoIcon } from 'lucide-react';
import { EditorialShell, LEGAL_DOCS_NAV } from '@/components/v2/EditorialShell';
import { LEGAL_DOCUMENTS, type LegalSlug } from '@/v2/editorial-content';
import { publicHead } from '@/v2/seo';
import { cn } from '@/lib/utils';

/**
 * Autoridad única de los documentos legales y de seguridad públicos.
 *
 * Ninguno de estos textos legales está aprobado todavía: se presentan como
 * borradores estructurados en preparación para revisión jurídica y aprobación
 * final de Daniel Falcón. Nunca se declara un borrador como texto vigente ni
 * se inventan datos no autorizados del responsable o plazos sin purga.
 */
function isLegalSlug(slug: string): slug is LegalSlug {
  return slug === 'terminos' || slug === 'privacidad' || slug === 'normas' || slug === 'seguridad';
}

export const Route = createFileRoute('/legal/$slug')({
  beforeLoad: ({ params }) => {
    if (!isLegalSlug(params.slug)) throw notFound();
  },
  head: ({ params }) => {
    const doc = isLegalSlug(params.slug) ? LEGAL_DOCUMENTS[params.slug] : null;
    return publicHead(
      doc?.seoTitle ?? 'Legal',
      doc?.seoDescription ?? 'Documentación legal y de confianza de Chactivo.',
      `/legal/${params.slug}`,
      false,
    );
  },
  component: LegalPage,
});

function LegalPage() {
  const { slug } = Route.useParams();
  const doc = isLegalSlug(slug) ? LEGAL_DOCUMENTS[slug] : LEGAL_DOCUMENTS.terminos;

  const docSwitcher = (
    <div className="relative">
      <nav aria-label="Documentos legales" className="no-scrollbar flex gap-2 overflow-x-auto pb-1 pr-8 sm:flex-wrap sm:overflow-visible sm:pr-0">
        {LEGAL_DOCS_NAV.map((entry) => {
          const active = entry.slug === doc.slug;
          return (
            <Link
              key={entry.slug}
              to="/legal/$slug"
              params={{ slug: entry.slug }}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors',
                active
                  ? 'bg-brand text-white shadow-e1'
                  : 'border border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg',
              )}
            >
              {entry.label}
            </Link>
          );
        })}
      </nav>
      <div
        aria-hidden
        data-scroll-hint="legal-docs-nav"
        className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-canvas via-canvas/85 to-transparent sm:hidden"
      />
    </div>
  );

  return (
    <EditorialShell
      currentPath={`/legal/${doc.slug}`}
      badge={doc.statusBadge}
      badgeTone="warning"
      title={doc.title}
      lead={doc.pendingBody}
      metaNote={doc.metaNote}
      subnav={docSwitcher}
    >
      {/* Aviso explícito de estado: diferencia borrador en preparación de documento aprobado */}
      <section
        aria-labelledby="estado-documento"
        className="rounded-2xl border border-warning/30 bg-warning-soft p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-warning-strong" aria-hidden />
          <div className="space-y-1.5">
            <h2 id="estado-documento" className="text-[16px] font-extrabold text-warning-strong">
              {doc.pendingTitle}
            </h2>
            <p className="text-[14px] leading-6 text-fg">
              {doc.isContract
                ? 'Este contenido es un borrador editorial preparado para revisión jurídica y aprobación del titular. No sustituye a un documento aprobado ni genera aceptación contractual mientras no exista versión definitiva publicada.'
                : 'Esta guía de seguridad tiene carácter informativo y está en revisión final. No es un contrato legal ni limita las obligaciones legales de Chactivo.'}
            </p>
          </div>
        </div>
      </section>

      {/* Índice de secciones para lectura rápida */}
      <nav aria-label="Índice del documento" className="rounded-2xl border border-line bg-surface p-5 shadow-e1">
        <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-fg-subtle">
          <FileTextIcon className="h-4 w-4 text-brand" aria-hidden />
          Contenido de este borrador
        </p>
        <ul className="mt-3 grid gap-1.5 sm:grid-cols-2 sm:gap-2">
          {doc.sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="inline-flex min-h-11 w-full items-center rounded-xl px-2.5 text-[14px] font-semibold text-fg-muted transition-colors hover:bg-surface-muted hover:text-brand-strong sm:min-h-0 sm:py-1.5"
              >
                {section.heading}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* Secciones del documento */}
      <div className="space-y-5">
        {doc.sections.map((section) => (
          <article
            key={section.id}
            id={section.id}
            className="scroll-mt-24 rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-8"
          >
            <h2 className="text-[20px] font-extrabold tracking-tight text-fg sm:text-[22px]">{section.heading}</h2>
            {section.paragraphs && (
              <div className="mt-3 space-y-3 text-[15px] leading-7 text-fg-muted">
                {section.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            )}
            {section.bullets && (
              <ul className="mt-4 space-y-2.5">
                {section.bullets.map((bullet) => (
                  <li
                    key={bullet}
                    className="rounded-2xl border border-line bg-surface-muted/50 px-4 py-3 text-[14px] leading-6 text-fg"
                  >
                    {bullet}
                  </li>
                ))}
              </ul>
            )}
            {section.callout && (
              <div
                className={cn(
                  'mt-4 flex items-start gap-3 rounded-2xl border p-4',
                  section.callout.tone === 'warning'
                    ? 'border-warning/30 bg-warning-soft'
                    : 'border-info/25 bg-info-soft',
                )}
              >
                <InfoIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-strong" aria-hidden />
                <div>
                  <p className="text-[14px] font-bold text-fg">{section.callout.title}</p>
                  <p className="mt-1 text-[13px] leading-6 text-fg-muted">{section.callout.body}</p>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Datos pendientes de confirmación para revisión jurídica y de Daniel */}
      <section
        aria-labelledby="pendientes-revision"
        className="rounded-3xl border border-dashed border-line-strong bg-surface p-6 sm:p-8"
      >
        <h2 id="pendientes-revision" className="text-[18px] font-extrabold tracking-tight text-fg">
          Elementos pendientes de confirmación antes de aprobar este texto
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-[14px] leading-6 text-fg-muted">
          {doc.pendingItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to="/contacto"
            className="inline-flex h-11 items-center rounded-xl border border-line bg-surface-muted px-4 text-sm font-bold text-fg hover:bg-brand-soft hover:text-brand-strong"
          >
            Ver estado de contacto
          </Link>
          <Link
            to="/como-funciona"
            className="inline-flex h-11 items-center rounded-xl border border-line bg-surface-muted px-4 text-sm font-bold text-fg hover:bg-brand-soft hover:text-brand-strong"
          >
            Cómo funciona Chactivo V2
          </Link>
        </div>
      </section>
    </EditorialShell>
  );
}
