import { createFileRoute } from '@tanstack/react-router';
import { HiddenSurface } from '@/components/v2/HiddenSurface';
import { privateHead } from '@/v2/seo';
import { devReviewActive, ReviewOpinDetail } from 'virtual:chactivo-review';

const reviewFull = devReviewActive();

export const Route = createFileRoute('/_app/opin/$opinId')({
  head: () => privateHead('Detalle OPIN'),
  component: OpinDetailHidden,
});

/** Un enlace guardado a una OPIN concreta tampoco abre un post que no existe para el público. */
function OpinDetailHidden() {
  if (reviewFull && ReviewOpinDetail) return <ReviewOpinDetail opinId={Route.useParams().opinId} />;
  return (
    <HiddenSurface
      title="OPIN todavía no está abierto."
      description="Estamos terminando de prepararlo."
      primary={{ label: 'Ir a Salas', href: '/chat/salas' }}
      secondary={{ label: 'Volver al inicio', href: '/' }}
    />
  );
}
