import { forwardRef, type TextareaHTMLAttributes } from 'react';

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ label, error, hint, id, className = '', ...props }, ref) {
    const textareaId = id ?? props.name;

    return (
      <div className="flex flex-col gap-1.5">
        {label ? (
          <label
            htmlFor={textareaId}
            className="text-xs font-medium tracking-wide text-ink"
          >
            {label}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={textareaId}
          aria-invalid={Boolean(error)}
          className={`w-full px-3.5 py-2.5 rounded-lg border bg-surface-card text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-1 disabled:bg-surface-low disabled:cursor-not-allowed ${error
            ? 'border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]'
            : 'border-outline-variant focus:border-brand focus:ring-brand'
            } ${className}`}
          {...props}
        />
        {error ? (
          <p className="text-[13px] text-[#B91C1C]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-ink-muted">{hint}</p>
        ) : null}
      </div>
    );
  },
);
