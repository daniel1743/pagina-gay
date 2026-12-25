import { createFileRoute } from '@tanstack/react-router';
import { SupportUnavailable } from '@/components/v2/SupportUnavailable';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/_app/soporte/')({
  head: () => privateHead('Ayuda y soporte'),
  component: SupportUnavailable,
});

/**
 * `VISIBLE_INFORMATIONAL_ONLY`: explica el canal sin prometer envío. La ruta se
 * alcanza desde el menú de cuenta; no es una pantalla de producto.
 */
