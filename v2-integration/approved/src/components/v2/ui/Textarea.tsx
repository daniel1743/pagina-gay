import React, { forwardRef, useId } from 'react';
import { AlertCircleIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  showCount?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
{ label, hint, error, showCount, maxLength, value, className, id, 'aria-describedby': describedBy, ...rest },
ref)
{
  const autoId = useId();
  const fieldId = id ?? autoId;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  // The message that is actually rendered is the one the field points at; a
  // caller-provided aria-describedby is preserved instead of overwritten.
  const describedByIds = [describedBy, error ? errorId : hint ? hintId : undefined].filter(Boolean).join(' ');
  const length = typeof value === 'string' ? value.length : 0;
  const nearLimit = maxLength ? length > maxLength * 0.9 : false;

  return (
    <div className="flex flex-col gap-1.5">
      {label &&
      <label htmlFor={fieldId} className="text-sm font-medium text-fg">
          {label}
        </label>
      }
      <textarea
        ref={ref}
        id={fieldId}
        value={value}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByIds || undefined}
        className={cn(
          'min-h-[104px] w-full resize-none rounded-xl border bg-surface px-3.5 py-3 text-[15px] leading-relaxed text-fg placeholder:text-fg-muted',
          'transition-[border-color,box-shadow] duration-150 ease-out focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15',
          error ? 'border-danger' : 'border-line',
          className
        )}
        {...rest} />
      
      <div className="flex items-start justify-between gap-3">
        {error ?
        <p id={errorId} role="alert" className="flex items-center gap-1.5 text-[13px] text-danger">
            <AlertCircleIcon className="h-3.5 w-3.5" aria-hidden />
            {error}
          </p> :

        <p id={hint ? hintId : undefined} className="text-[13px] text-fg-muted">{hint}</p>
        }
        {showCount && maxLength &&
        <span className={cn('shrink-0 text-[13px] tabular-nums', nearLimit ? 'text-warning' : 'text-fg-muted')} aria-live={nearLimit ? 'polite' : 'off'}>
            {length}/{maxLength}
          </span>
        }
      </div>
    </div>);

});