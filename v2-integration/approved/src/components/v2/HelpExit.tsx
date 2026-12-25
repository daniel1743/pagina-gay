import { Link } from '@tanstack/react-router';
import { cn } from '@/lib/utils';

/**
 * Salida de ayuda común para los estados que bloquean a una persona antes de ser
 * elegible (D-SUP-01): el gate de las rutas protegidas y las dos pantallas de la
 * incorporación —pasos y foto—, que es donde de verdad aterriza quien queda
 * atrapado, porque el gate redirige ahí.
 *
 * Lleva a `/faq`, que es pública y publica contenido real. No promete un ticket
 * ni un canal de contacto: el canal de soporte no existe y el de quien no puede
 * iniciar sesión (S-01) sigue pendiente de decisión del owner.
 */
export function HelpExit({ className }: { className?: string }) {
  return (
    <p className={cn('mt-4 text-center', className)}>
      <Link
        to="/faq"
        className="inline-flex items-center rounded-lg px-2 py-1 text-[13px] font-semibold text-fg-muted underline decoration-line underline-offset-4 hover:text-fg"
      >
        ¿Necesitas ayuda? Preguntas frecuentes
      </Link>
    </p>
  );
}
