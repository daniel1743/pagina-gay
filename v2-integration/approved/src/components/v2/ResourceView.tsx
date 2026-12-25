import type { ReactNode } from 'react';
import { RotateCwIcon } from 'lucide-react';
import type { Failure, Resource } from '@/contracts/models';
import { StatePanel, type StateKind } from './ui/StatePanel';
import { SkeletonRow } from './ui/Skeleton';
import { FormAlert } from './layout/FormAlert';

/** Salida real: navegación, nunca un botón que no hace nada. */
type Exit = { label: string; href: string };

export function failureView(f: Failure): { kind: StateKind; title: string; description: string; exit?: Exit } {
  switch (f.code) {
    case 'BACKEND_NOT_READY':
      return {
        kind: 'pending',
        title: 'Esto todavía no está listo.',
        description: 'Estamos terminando de habilitarlo. Preferimos no mostrarte algo a medias.',
        exit: { label: 'Volver al inicio', href: '/' },
      };
    case 'UNSUPPORTED':
      return {
        kind: 'blocked',
        title: 'Esto no está disponible por ahora.',
        description: 'Puedes seguir usando el resto de Chactivo.',
        exit: { label: 'Volver al inicio', href: '/' },
      };
    case 'AUTH_REQUIRED':
    case 'AUTH_PENDING':
    case 'ANONYMOUS_NOT_ALLOWED':
      return {
        kind: 'permission',
        title: 'Necesitas una cuenta para entrar.',
        description: 'Es gratis y toma un minuto. Así cada persona es quien dice ser.',
        exit: { label: 'Crear cuenta', href: '/crear-cuenta' },
      };
    case 'ONBOARDING_REQUIRED':
      return {
        kind: 'permission',
        title: 'Completa tu incorporación',
        description: f.message,
        exit: { label: 'Continuar', href: '/incorporacion' },
      };
    case 'FORBIDDEN':
    case 'NOT_FOUND':
      return { kind: 'notfound', title: 'Contenido no disponible', description: 'No existe o no tienes acceso.' };
    case 'BLOCKED':
      return { kind: 'blocked', title: 'Acción no disponible', description: f.message };
    case 'SESSION_CHANGED':
      return {
        kind: 'expired',
        title: 'Tu sesión cambió en otro lugar.',
        description: 'Entra de nuevo para seguir donde estabas.',
        exit: { label: 'Entrar', href: '/entrar' },
      };
    default:
      return { kind: 'error', title: 'No se pudo cargar', description: f.message };
  }
}

export function ResourceView<T>({
  resource,
  empty,
  children,
  compact,
  headingLevel,
}: {
  resource: Resource<T> & { retry?: () => void; streamError?: Failure | null };
  empty: { title: string; description?: string };
  children: (data: T) => ReactNode;
  compact?: boolean;
  headingLevel?: 'h1' | 'h2' | 'h3';
}) {
  if ((resource.status === 'loading' || resource.status === 'idle') && resource.data === null) {
    return (
      <div aria-busy="true" aria-label="Cargando" className="space-y-2">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </div>
    );
  }
  if (resource.status === 'error' && resource.error) {
    if (resource.data !== null) {
      return <><FormAlert tone="error" title={resource.error.message} />{children(resource.data)}</>;
    }
    const v = failureView(resource.error);
    // Reintentar sólo cuando la operación lo admite; la salida real va primero.
    const retry = resource.error.retryable && resource.retry ? { label: 'Reintentar', onClick: resource.retry, icon: <RotateCwIcon className="h-4 w-4" /> } : undefined;
    const exit = v.exit ?? { label: 'Volver al inicio', href: '/' };
    return (
      <StatePanel
        compact={compact}
        headingLevel={headingLevel}
        kind={v.kind}
        title={v.title}
        description={v.description}
        action={exit}
        secondaryAction={retry}
      />
    );
  }
  if (resource.status === 'empty') return <StatePanel compact={compact} headingLevel={headingLevel} kind="empty" {...empty} />;
  return <>{resource.streamError && <FormAlert tone="info" title="Actualización en vivo no disponible" />}{children(resource.data as T)}</>;
}
