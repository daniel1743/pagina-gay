import { useState } from 'react';
import { UserXIcon } from 'lucide-react';
import type { Presence } from './types';
import { cn } from '@/lib/utils';

type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  src?: string;
  name: string;
  size?: Size;
  presence?: Presence;
  deleted?: boolean;
  className?: string;
}

const sizes: Record<Size, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-24 w-24 text-2xl'
};

const dot: Record<Size, string> = {
  xs: 'h-2 w-2',
  sm: 'h-2.5 w-2.5',
  md: 'h-3 w-3',
  lg: 'h-3.5 w-3.5',
  xl: 'h-5 w-5'
};

const presenceText: Record<Presence, string> = {
  online: 'En línea',
  recent: 'Activo recientemente',
  offline: 'Desconectado',
  hidden: ''
};

export function Avatar({ src, name, size = 'md', presence, deleted, className }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initials = name.
  split(' ').
  map((p) => p[0]).
  slice(0, 2).
  join('').
  toUpperCase();
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <span className={cn('inline-flex items-center justify-center overflow-hidden rounded-full bg-surface-muted font-semibold text-fg-muted', sizes[size])}>
        {deleted ?
        <UserXIcon className="h-1/2 w-1/2" aria-label="Cuenta eliminada" /> :
        showImage ?
        <img src={src} alt="" onError={() => setFailedSrc(src ?? null)} className="h-full w-full object-cover" /> :

        initials
        }
      </span>
      {presence && (presence === 'online' || presence === 'recent') && !deleted &&
      <span
        className={cn(
          'absolute bottom-0 right-0 rounded-full ring-2 ring-surface',
          dot[size],
          presence === 'online' ? 'bg-success' : 'border-2 border-success bg-surface'
        )}
        title={presenceText[presence]}>
        
          <span className="sr-only">{presenceText[presence]}</span>
        </span>
      }
    </span>);

}