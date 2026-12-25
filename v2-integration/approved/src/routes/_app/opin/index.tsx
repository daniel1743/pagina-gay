import { createFileRoute } from '@tanstack/react-router';
import { HiddenSurface } from '@/components/v2/HiddenSurface';
import { privateHead } from '@/v2/seo';
import { devReviewActive, ReviewOpinFeed } from 'virtual:chactivo-review';

const reviewFull = devReviewActive();

export const Route = createFileRoute('/_app/opin/')({
  head: () => privateHead('OPIN'),
  component: OpinHidden,
});

/** `OPIN = HIDE_UNTIL_READY`: la ruta responde con su estado real, sin feed ni composer. */
function OpinHidden() {
  if (reviewFull && ReviewOpinFeed) return <ReviewOpinFeed />;
  return (
    <HiddenSurface
      title="OPIN todavía no está abierto."
      description="Estamos terminando de prepararlo."
      primary={{ label: 'Ir a Salas', href: '/chat/salas' }}
      secondary={{ label: 'Volver al inicio', href: '/' }}
    />
  );
}
