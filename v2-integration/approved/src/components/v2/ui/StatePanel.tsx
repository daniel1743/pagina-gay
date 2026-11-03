import React from 'react';
import {
  AlertTriangleIcon,
  BanIcon,
  CheckCircle2Icon,
  LockIcon,
  SearchXIcon,
  ShieldAlertIcon,
  UserXIcon,
  WifiOffIcon,
  ClockIcon,
  HourglassIcon } from
'lucide-react';
import { cn } from '@/lib/utils';
import { BrandFire } from '../brand/BrandFire';
import { Button } from './Button';

export type StateKind = 'empty' | 'error' | 'blocked' | 'permission' | 'notfound' | 'offline' | 'deleted' | 'moderated' | 'success' | 'expired' | 'pending';

interface Action {
  label: string;
  onClick?: () => void;
  /** Salida real por navegación. Una acción sin `onClick` ni `href` no se renderiza como si hiciera algo. */
  href?: string;
  icon?: React.ReactNode;
}

interface StatePanelProps {
  kind: StateKind;
  title: string;
  description?: string;
  action?: Action;
  secondaryAction?: Action;
  compact?: boolean;
  className?: string;
  /** Nivel del encabezado. `h3` por defecto; `h1` cuando el panel es el contenido principal de la página. */
  headingLevel?: 'h1' | 'h2' | 'h3';
}

const iconFor: Record<Exclude<StateKind, 'empty'>, {icon: React.ElementType;tone: string;}> = {
  error: { icon: AlertTriangleIcon, tone: 'bg-danger-soft text-danger' },
  blocked: { icon: BanIcon, tone: 'bg-surface-muted text-fg-muted' },
  permission: { icon: LockIcon, tone: 'bg-brand-soft text-brand' },
  notfound: { icon: SearchXIcon, tone: 'bg-surface-muted text-fg-muted' },
  offline: { icon: WifiOffIcon, tone: 'bg-warning-soft text-warning' },
  deleted: { icon: UserXIcon, tone: 'bg-surface-muted text-fg-muted' },
  moderated: { icon: ShieldAlertIcon, tone: 'bg-warning-soft text-warning' },
  success: { icon: CheckCircle2Icon, tone: 'bg-success-soft text-success' },
  expired: { icon: ClockIcon, tone: 'bg-surface-muted text-fg-muted' },
  pending: { icon: HourglassIcon, tone: 'bg-info-soft text-info' }
};

export function StatePanel({ kind, title, description, action, secondaryAction, compact, className, headingLevel }: StatePanelProps) {
  const Heading = headingLevel ?? 'h3';
  const visual =
  kind === 'empty' ?
  <BrandFire size={compact ? 28 : 40} className="opacity-90" /> :

  (() => {
    const { icon: Icon, tone } = iconFor[kind];
    return (
      <span className={cn('flex items-center justify-center rounded-2xl', tone, compact ? 'h-11 w-11' : 'h-14 w-14')}>
            <Icon className={compact ? 'h-5 w-5' : 'h-6 w-6'} aria-hidden />
          </span>);

  })();


  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={cn('flex flex-col items-center text-center', compact ? 'gap-2.5 px-4 py-6' : 'gap-4 px-6 py-12', className)}>
      
      {visual}
      <div className="max-w-sm">
        <Heading className={cn('font-bold tracking-tight text-fg', compact ? 'text-[15px]' : 'text-lg')}>{title}</Heading>
        {description && <p className={cn('mt-1 leading-relaxed text-fg-muted', compact ? 'text-[13px]' : 'text-sm')}>{description}</p>}
      </div>
      {(action || secondaryAction) &&
      <div className="flex flex-wrap items-center justify-center gap-2">
          {action &&
        <Button size={compact ? 'sm' : 'md'} onClick={action.onClick} href={action.href} leftIcon={action.icon}>
              {action.label}
            </Button>
        }
          {secondaryAction &&
        <Button size={compact ? 'sm' : 'md'} variant="secondary" onClick={secondaryAction.onClick} href={secondaryAction.href} leftIcon={secondaryAction.icon}>
              {secondaryAction.label}
            </Button>
        }
        </div>
      }
    </div>);

}