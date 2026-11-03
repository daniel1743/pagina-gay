import { createFileRoute } from '@tanstack/react-router';
import { SupportUnavailable } from '@/components/v2/SupportUnavailable';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/_app/soporte/$ticketId')({
  head: () => privateHead('Solicitud de soporte'),
  /** Un enlace guardado a una solicitud no abre un hilo que el servidor no sirve. */
  component: SupportUnavailable,
});
