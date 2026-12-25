import { StatePanel } from './ui/StatePanel';
import { PageContainer } from './views';

/**
 * Estado honesto de las tres rutas de soporte mientras el canal no exista.
 *
 * Las dos salidas llevan a rutas canónicas y dicen lo que hay: `/faq` publica
 * texto real y `/legal/normas` es la autoridad única de las normas, que hoy
 * declara que la versión definitiva está en preparación. La etiqueta de esa
 * salida no promete leer un texto que todavía no existe.
 */
export function SupportUnavailable() {
  return (
    <PageContainer className="max-w-3xl">
      <div className="mx-auto max-w-xl rounded-2xl border border-line bg-surface shadow-e1">
        <StatePanel
          kind="pending"
          headingLevel="h1"
          title="El envío de mensajes de soporte todavía no está habilitado."
          description="Mientras tanto, puedes revisar las preguntas frecuentes y el estado de las normas de la comunidad."
          action={{ label: 'Preguntas frecuentes', href: '/faq' }}
          secondaryAction={{ label: 'Estado de las normas', href: '/legal/normas' }}
        />
      </div>
    </PageContainer>
  );
}
