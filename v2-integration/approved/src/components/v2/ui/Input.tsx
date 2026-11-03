import React, { forwardRef, useId } from 'react';
import { AlertCircleIcon, CheckCircle2Icon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  valid?: boolean;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
{ label, hint, error, valid, leftIcon, rightSlot, className, containerClassName, id, ...rest },
ref)
{
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label &&
      <label htmlFor={inputId} className="text-sm font-medium text-fg">
          {label}
        </label>
      }
      <div
        className={cn(
          'flex h-12 items-center gap-2.5 rounded-xl border bg-surface px-3.5 transition-[border-color,box-shadow] duration-150 ease-out',
          'focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15',
          error ? 'border-danger' : valid ? 'border-success' : 'border-line',
          rest.disabled && 'opacity-60'
        )}>
        
        {leftIcon && <span className="text-fg-subtle [&>svg]:h-[18px] [&>svg]:w-[18px]">{leftIcon}</span>}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={!!error || undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-full w-full min-w-0 bg-transparent text-[15px] text-fg placeholder:text-fg-muted focus:outline-none',
            className
          )}
          {...rest} />
        
        {valid && !error && <CheckCircle2Icon className="h-[18px] w-[18px] shrink-0 text-success" aria-label="Válido" />}
        {rightSlot}
      </div>
      {error ?
      <p id={`${inputId}-error`} role="alert" className="flex items-center gap-1.5 text-[13px] text-danger">
          <AlertCircleIcon className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {error}
        </p> :
      hint ?
      <p id={`${inputId}-hint`} className="text-[13px] text-fg-muted">
          {hint}
        </p> :
      null}
    </div>);

});