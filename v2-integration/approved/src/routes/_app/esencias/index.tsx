import { createFileRoute } from '@tanstack/react-router';
import { HiddenSurface } from '@/components/v2/HiddenSurface';
import { privateHead } from '@/v2/seo';
import { devReviewActive, ReviewEssencesFeed } from 'virtual:chactivo-review';

const reviewFull = devReviewActive();

export const Route = createFileRoute('/_app/esencias/')({
  head: () => privateHead('Esencias'),
  component: EssencesHidden,
});

/** `ESENCIAS = HIDE_UNTIL_READY`: no hay composer ni feed, sólo la salida. */
function EssencesHidden() {
  if (reviewFull && ReviewEssencesFeed) return <ReviewEssencesFeed />;
  return (
    <HiddenSurface
      title="Esencias todavía no está abierta."
      description="Estamos terminando de prepararla."
      primary={{ label: 'Ir a Personas', href: '/personas' }}
      secondary={{ label: 'Volver al inicio', href: '/' }}
    />
  );
}
