import React from 'react';
import { AlertTriangleIcon, BanIcon, InfoIcon, WifiOffIcon, CheckCircle2Icon } from 'lucide-react';
import { cn } from '@/lib/utils';

type Tone = 'error' | 'blocked' | 'network' | 'info' | 'success';

const styles: Record<Tone, {icon: React.ElementType;cls: string;}> = {
  error: { icon: AlertTriangleIcon, cls: 'bg-danger-soft text-danger-strong' },
  blocked: { icon: BanIcon, cls: 'bg-danger-soft text-danger-strong' },
  network: { icon: WifiOffIcon, cls: 'bg-warning-soft text-warning' },
  info: { icon: InfoIcon, cls: 'bg-brand-soft text-brand-strong' },
  success: { icon: CheckCircle2Icon, cls: 'bg-success-soft text-success' }
};

export function FormAlert({ tone, title, children, action }: {tone: Tone;title: string;children?: React.ReactNode;action?: React.ReactNode;}) {
  const { icon: Icon, cls } = styles[tone];
  return (
    <div role={tone === 'info' || tone === 'success' ? 'status' : 'alert'} className={cn('flex items-start gap-3 rounded-xl px-4 py-3', cls)}>
      <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-0.5 opacity-90">{children}</div>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>);

}