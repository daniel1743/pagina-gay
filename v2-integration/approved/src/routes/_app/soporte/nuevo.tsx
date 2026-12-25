import { createFileRoute } from '@tanstack/react-router';
import { SupportUnavailable } from '@/components/v2/SupportUnavailable';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/_app/soporte/nuevo')({
  /** Sólo viaja la referencia opaca de la denuncia; nunca su texto ni su motivo. */
  validateSearch: (search: Record<string, unknown>): { relacion?: string } => ({
    relacion: typeof search.relacion === 'string' ? search.relacion : undefined,
  }),
  head: () => privateHead('Nueva solicitud de soporte'),
  /** Ningún formulario de soporte queda enviable mientras el canal no exista. */
  component: SupportUnavailable,
});
