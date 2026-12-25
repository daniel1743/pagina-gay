import React, { useId } from 'react';
import { AlertCircleIcon, CheckIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  trailing?: React.ReactNode;
  /** Id del texto que explica por qué el control está apagado; se anuncia con el control. */
  describedBy?: string;
}

export function Switch({ checked, onChange, label, description, disabled, trailing, describedBy }: SwitchProps) {
  const id = useId();
  return (
    <div className={cn('flex items-start justify-between gap-4 py-3.5', disabled && 'opacity-60')}>
      <div className="min-w-0">
        <label htmlFor={id} className="flex items-center gap-2 text-[15px] font-medium text-fg">
          {label}
          {trailing}
        </label>
        {description && <p className="mt-0.5 text-[13px] leading-relaxed text-fg-muted">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-180 ease-out',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
          checked ? 'bg-brand' : 'bg-line-strong'
        )}>
        
        <span
          className={cn(
            'inline-block h-5 w-5 rounded-full bg-white shadow-e1 transition-transform duration-180 ease-out',
            checked ? 'translate-x-6' : 'translate-x-1'
          )} />
        
        <span className="sr-only">{checked ? 'Activado' : 'Desactivado'}</span>
      </button>
    </div>);

}

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
  error?: boolean;
  /** Text announced when `error` is set; the visual border colour is never the only signal. */
  errorMessage?: string;
  /** An acceptance that no certified operation can record is off, not merely unchecked. */
  disabled?: boolean;
}

export function Checkbox({ checked, onChange, children, error, errorMessage, disabled }: CheckboxProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={cn('flex items-start gap-3 text-sm leading-relaxed', disabled ? 'cursor-not-allowed text-fg-muted opacity-60' : 'cursor-pointer text-fg-muted')}>
        <span className="relative mt-0.5 flex shrink-0">
          <input id={id} type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" aria-invalid={error || undefined} aria-describedby={error ? errorId : undefined} />
          <span
            className={cn(
              'flex h-5 w-5 items-center justify-center rounded-md border-2 transition-colors duration-150',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas',
              checked ? 'border-brand bg-brand' : error ? 'border-danger bg-surface' : 'border-line-strong bg-surface'
            )}>

            {checked && <CheckIcon className="h-3.5 w-3.5 text-white" strokeWidth={3} aria-hidden />}
          </span>
        </span>
        <span>{children}</span>
      </label>
      {error &&
        <p id={errorId} role="alert" className="flex items-center gap-1.5 pl-8 text-[13px] text-danger">
          <AlertCircleIcon className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {errorMessage ?? 'Marca esta casilla para continuar.'}
        </p>
      }
    </div>);

}

interface RadioCardProps {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  label: string;
  description?: string;
  /** Un contrato sin operación certificada se muestra, pero no se puede cambiar. */
  disabled?: boolean;
}

export function RadioCard({ name, value, checked, onChange, label, description, disabled }: RadioCardProps) {
  return (
    <label
      className={cn(
        'flex items-start gap-3 rounded-xl border px-4 py-3 transition-colors duration-150',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        checked ? 'border-brand bg-brand-soft/60' : 'border-line hover:border-line-strong'
      )}>

      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={() => onChange(value)} className="peer sr-only" />
      <span
        className={cn(
          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-brand',
          checked ? 'border-brand' : 'border-line-strong'
        )}>
        
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}
      </span>
      <span>
        <span className="block text-[15px] font-medium text-fg">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] text-fg-muted">{description}</span>}
      </span>
    </label>);

}

interface ProgressBarProps {
  value?: number;
  label?: string;
  tone?: 'brand' | 'success' | 'danger';
}

export function ProgressBar({ value, label, tone = 'brand' }: ProgressBarProps) {
  const indeterminate = value === undefined;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : Math.round(value)}
      className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
      
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-200 ease-out',
          tone === 'brand' ? 'bg-brand' : tone === 'success' ? 'bg-success' : 'bg-danger',
          indeterminate && 'w-1/3 animate-pulse'
        )}
        style={indeterminate ? undefined : { width: `${value}%` }} />
      
    </div>);

}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hint?: string;
  options: Array<{value: string;label: string;}>;
}

export function Select({ label, hint, options, id, className, ...rest }: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-sm font-medium text-fg">
        {label}
      </label>
      <select
        id={selectId}
        className={cn(
          'h-12 rounded-xl border border-line bg-surface px-3.5 text-[15px] text-fg focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15',
          className
        )}
        {...rest}>
        
        {options.map((o) =>
        <option key={o.value} value={o.value}>
            {o.label}
          </option>
        )}
      </select>
      {hint && <p className="text-[13px] text-fg-muted">{hint}</p>}
    </div>);

}