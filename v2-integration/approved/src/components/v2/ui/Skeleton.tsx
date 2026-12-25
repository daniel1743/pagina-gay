import { cn } from '@/lib/utils';

export function Skeleton({ className }: {className?: string;}) {
  return <div className={cn('animate-pulse rounded-lg bg-surface-muted', className)} aria-hidden />;
}

export function SkeletonText({ lines = 3, className }: {lines?: number;className?: string;}) {
  return (
    <div className={cn('space-y-2', className)} aria-hidden>
      {Array.from({ length: lines }).map((_, i) =>
      <Skeleton key={i} className={cn('h-3', i === lines - 1 ? 'w-2/3' : 'w-full')} />
      )}
    </div>);

}

export function SkeletonCard({ media = false }: {media?: boolean;}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface" role="status" aria-label="Cargando">
      {media && <Skeleton className="h-40 rounded-none" />}
      <div className="space-y-4 p-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-3 w-1/4" />
          </div>
        </div>
        <SkeletonText />
      </div>
    </div>);

}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 py-2.5" role="status" aria-label="Cargando">
      <Skeleton className="h-11 w-11 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3 w-2/5" />
        <Skeleton className="h-3 w-3/5" />
      </div>
    </div>);

}