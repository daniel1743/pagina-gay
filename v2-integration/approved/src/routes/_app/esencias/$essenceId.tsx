import { createFileRoute } from '@tanstack/react-router';
import { HiddenSurface } from '@/components/v2/HiddenSurface';
import { privateHead } from '@/v2/seo';
import { devReviewActive, ReviewEssenceDetail } from 'virtual:chactivo-review';

const reviewFull = devReviewActive();

export const Route = createFileRoute('/_app/esencias/$essenceId')({
  head: () => privateHead('Esencia'),
  component: EssenceHidden,
});

function EssenceHidden() {
  if (reviewFull && ReviewEssenceDetail) return <ReviewEssenceDetail essenceId={Route.useParams().essenceId} />;
  return (
    <HiddenSurface
      title="Esencias todavía no está abierta."
      description="Estamos terminando de prepararla."
      primary={{ label: 'Ir a Personas', href: '/personas' }}
      secondary={{ label: 'Volver al inicio', href: '/' }}
    />
  );
}
