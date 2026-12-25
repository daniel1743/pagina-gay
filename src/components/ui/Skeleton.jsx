/**
 * Skeleton - bloque de carga.
 *
 * Espejo de `nuevo estilo magic patterns/src/components/ui/Skeleton.tsx`:
 * `animate-pulse rounded-lg bg-line`.
 *
 * Nota: `src/components/ui/SkeletonLoader.jsx` es de la era oscura
 * (`bg-white/10`, `glassmorphism-card`) y sobre el lienzo claro es casi
 * invisible. Esta primitiva es la que usa la paleta canónica.
 */
const Skeleton = ({ className = '' }) => (
  <div className={`animate-pulse rounded-lg bg-line ${className}`} aria-hidden />
);

export default Skeleton;
