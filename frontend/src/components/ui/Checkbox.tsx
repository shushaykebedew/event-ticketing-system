import { forwardRef, type InputHTMLAttributes } from 'react';

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox({ label, error, id, className = '', ...props }, ref) {
    const checkboxId = id ?? props.name;

    return (
      <div className="flex flex-col gap-1">
        <label
          htmlFor={checkboxId}
          className="inline-flex items-start gap-2.5 cursor-pointer select-none"
        >
          <input
            ref={ref}
            id={checkboxId}
            type="checkbox"
            aria-invalid={Boolean(error)}
            className={`mt-0.5 size-4 shrink-0 accent-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
            {...props}
          />
          <span className="text-[13px] leading-[19px] text-ink-muted">
            {label}
          </span>
        </label>
        {error ? <p className="text-[13px] text-red-700">{error}</p> : null}
      </div>
    );
  },
);
