import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  /** Control shown inside the right edge of the field. */
  trailing?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, trailing, id, className = '', ...props },
  ref,
) {
  const inputId = id ?? props.name;

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={inputId}
          className="text-xs font-medium tracking-wide text-ink"
        >
          {label}
        </label>
      ) : null}
      <div className="relative flex items-center">
      <input
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        className={`w-full px-3.5 py-2.5 rounded-lg border bg-surface-card text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-1 disabled:bg-surface-low disabled:cursor-not-allowed ${error
          ? 'border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]'
          : 'border-outline-variant focus:border-brand focus:ring-brand'
          } ${trailing ? 'pr-10' : ''} ${className}`}
        {...props}
      />
        {trailing ? <div className="absolute right-3">{trailing}</div> : null}
      </div>
      {error ? (
        <p className="text-[13px] text-[#B91C1C]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
});
