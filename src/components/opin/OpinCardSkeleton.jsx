import React from 'react';
import Skeleton from '@/components/ui/Skeleton';

/**
 * OpinCardSkeleton - tarjeta fantasma mientras carga el feed de OPIN.
 *
 * Espejo de `nuevo estilo magic patterns/src/components/opin/OpinCardSkeleton.tsx`.
 * Reproduce la MISMA estructura que OpinCard para que al llegar los datos no
 * haya salto de maquetación:
 *   - bloque 16/10 arriba (la foto), sin radio porque lo recorta la tarjeta;
 *   - cuerpo con `p-4` y `gap-3`: título, línea de meta, etiqueta de categoría
 *     y dos líneas de texto;
 *   - pie con las píldoras de reacción a la izquierda y los botones a la derecha.
 *
 * Dos diferencias conscientes con el prototipo, porque la tarjeta de Chactivo
 * tiene más piezas que la suya y el esqueleto debe reservar su espacio:
 *   - tres píldoras de reacción (Chactivo tiene 💎🔥⭐; el prototipo, un corazón);
 *   - una fila extra para las acciones propias (Buzón / Ver / Seguir / WhatsApp).
 */
const OpinCardSkeleton = () => (
  <div className="flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-surface">
    <Skeleton className="aspect-[16/10] rounded-none" />

    <div className="flex flex-1 flex-col gap-3 p-4">
      <Skeleton className="h-5 w-2/5" />
      <Skeleton className="h-3.5 w-3/5" />
      <Skeleton className="h-7 w-24 rounded-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />

      <div className="mt-auto flex items-center gap-2 pt-4">
        <Skeleton className="h-5 w-10" />
        <Skeleton className="h-5 w-10" />
        <Skeleton className="h-5 w-10" />
        <Skeleton className="ml-auto h-9 w-20" />
        <Skeleton className="h-9 w-24" />
      </div>

      <div className="flex items-center gap-1.5 border-t border-line pt-3">
        <Skeleton className="h-6 w-14 rounded-full" />
        <Skeleton className="h-6 w-12 rounded-full" />
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
    </div>
  </div>
);

export default OpinCardSkeleton;
