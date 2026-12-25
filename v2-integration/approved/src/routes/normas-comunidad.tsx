import { createFileRoute, redirect } from '@tanstack/react-router';

/**
 * `/normas-comunidad` fue la URL de las normas de V1 («Blindaje de comunidad
 * Chactivo», 2026-04-12). Ese texto **no está en vigor** en V2: se conserva como
 * material forense en `src/forensics/v1-norms-2026-04-12.ts` y no se renderiza.
 *
 * D-02 = A fija la autoridad única en `/legal/normas`, así que esta URL hace un
 * 301 permanente. El mismo 301 se emite en `src/v2/legacy-routes.json` desde el
 * entry SSR, antes de renderizar; este `beforeLoad` cubre además la navegación
 * de cliente, que nunca pasa por el servidor.
 */
export const Route = createFileRoute('/normas-comunidad')({
  beforeLoad: () => {
    throw redirect({ to: '/legal/$slug', params: { slug: 'normas' }, statusCode: 301, replace: true });
  },
});
