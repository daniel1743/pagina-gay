import { createFileRoute } from '@tanstack/react-router';
import { HiddenSurface } from '@/components/v2/HiddenSurface';
import { privateHead } from '@/v2/seo';
import { devReviewActive, ReviewOpinCreate } from 'virtual:chactivo-review';

const reviewFull = devReviewActive();

export const Route = createFileRoute('/_app/opin/new')({
  head: () => privateHead('Nueva OPIN'),
  component: NewOpinHidden,
});

/** Sin formulario: publicar no está habilitado, así que no hay nada que enviar. */
function NewOpinHidden() {
  if (reviewFull && ReviewOpinCreate) return <ReviewOpinCreate />;
  return (
    <HiddenSurface
      title="OPIN todavía no está abierto."
      description="Estamos terminando de prepararlo."
      primary={{ label: 'Ir a Salas', href: '/chat/salas' }}
      secondary={{ label: 'Volver al inicio', href: '/' }}
    />
  );
}
