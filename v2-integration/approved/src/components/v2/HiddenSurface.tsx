import { StatePanel } from './ui/StatePanel';
import { PageContainer } from './views';

/**
 * Superficie `HIDE_UNTIL_READY`: fuera de la navegación principal y sin prometer
 * nada. Algunas de sus rutas sí se alcanzan a propósito —`/soporte` está en el
 * menú de cuenta—, así que tiene que ser honesta también para quien llega sin
 * un enlace guardado, y dejar siempre dos salidas reales.
 */
export function HiddenSurface({ title, description, primary, secondary }: {
  title: string;
  description: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
}) {
  return (
    <PageContainer className="max-w-2xl">
      <div className="rounded-2xl border border-line bg-surface shadow-e1">
        <StatePanel kind="pending" headingLevel="h1" title={title} description={description} action={primary} secondaryAction={secondary} />
      </div>
    </PageContainer>
  );
}
