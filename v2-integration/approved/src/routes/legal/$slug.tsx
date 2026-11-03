import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { ArrowLeftIcon } from 'lucide-react';
import { Logo } from '@/components/v2/brand/Logo';
import { StatePanel } from '@/components/v2/ui/StatePanel';
import { publicHead } from '@/v2/seo';

/**
 * Autoridad única de los documentos legales públicos.
 *
 * Ninguno de estos textos está aprobado todavía: los borradores
 * (`V2_*_DRAFT_R1.md`) existen en el repo pero **no** se publican aquí. Cada
 * entrada dice exactamente qué falta, y ninguna usa la palabra «vigente» para un
 * documento que todavía no lo está, ni ofrece una salida que dé a entender que
 * el texto ya se puede aceptar.
 */
type LegalDoc = { label: string; pendingTitle: string; pendingBody: string };

const DOCS: Record<string, LegalDoc> = {
  terminos: {
    label: 'Términos de uso',
    pendingTitle: 'Texto en preparación',
    pendingBody:
      'Publicaremos aquí la versión aprobada de este documento, con los datos del responsable y la información de contacto. No mostramos borradores como si fueran el texto en vigor.',
  },
  privacidad: {
    label: 'Política de privacidad',
    pendingTitle: 'Texto en preparación',
    pendingBody:
      'Publicaremos aquí la versión aprobada de este documento, con los datos del responsable, los plazos de conservación y el canal para ejercer tus derechos. No mostramos borradores como si fueran el texto en vigor.',
  },
  normas: {
    label: 'Normas de la comunidad',
    pendingTitle: 'La versión definitiva está en preparación',
    pendingBody:
      'Antes de participar tendrás acceso a las normas vigentes y deberás aceptarlas. Mientras no exista esa versión no publicamos un borrador ni damos por aceptado un texto que nadie ha aprobado.',
  },
  seguridad: {
    label: 'Centro de seguridad',
    pendingTitle: 'Contenido en preparación',
    pendingBody:
      'Publicaremos aquí las medidas de seguridad y moderación de Chactivo. No mostramos textos provisionales.',
  },
};

export const Route = createFileRoute('/legal/$slug')({
  beforeLoad: ({ params }) => {
    if (!DOCS[params.slug]) throw notFound();
  },
  head: ({ params }) => {
    const doc = DOCS[params.slug];
    return publicHead(doc?.label ?? 'Legal', `${doc?.label ?? 'Documento legal'} de Chactivo.`, `/legal/${params.slug}`, false);
  },
  component: Legal,
});

function Legal() {
  const { slug } = Route.useParams();
  const doc = DOCS[slug]!;
  return (
    <div className="min-h-screen bg-canvas">
      <header className="flex h-16 items-center justify-between bg-chrome px-4 sm:px-6">
        <Link to="/" aria-label="Chactivo, inicio"><Logo tone="light" size="sm" /></Link>
        <Link to="/" className="inline-flex items-center gap-1 text-sm font-medium text-white/80 hover:text-white">
          <ArrowLeftIcon className="h-4 w-4" aria-hidden /> Inicio
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <nav aria-label="Documentos legales" className="no-scrollbar mb-6 flex gap-2 overflow-x-auto">
          {Object.entries(DOCS).map(([k, entry]) => (
            <Link key={k} to="/legal/$slug" params={{ slug: k }} aria-current={k === slug ? 'page' : undefined}
              className={k === slug ? 'whitespace-nowrap rounded-full bg-brand px-3.5 py-1.5 text-sm font-semibold text-white' : 'whitespace-nowrap rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-semibold text-fg-muted hover:text-fg'}>
              {entry.label}
            </Link>
          ))}
        </nav>
        <p className="mb-2 text-[12px] font-bold uppercase tracking-wide text-fg-muted">En preparación</p>
        <h1 className="text-[32px] font-extrabold tracking-tight text-fg">{doc.label}</h1>
        <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-line bg-surface shadow-e1">
          <StatePanel kind="pending" title={doc.pendingTitle} description={doc.pendingBody} />
        </div>
      </main>
    </div>
  );
}
