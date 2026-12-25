import { forwardRef, type InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> { label?: string; error?: string; hint?: string; }

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, error, hint, id, className = '', ...props }, ref) {
  const inputId = id ?? props.name;
  return (
    <div className="flex flex-col gap-2">
      {label ? <label htmlFor={inputId} className="text-xs font-bold text-ink">{label}</label> : null}
      <input ref={ref} id={inputId} aria-invalid={Boolean(error)} className={\`min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-[#aaa8b8] transition-all focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:bg-surface-low \${error ? 'border-red-400 focus:border-red-400 focus:ring-red-100' : 'border-outline-variant focus:border-brand focus:ring-brand/10'} \${className}\`} {...props} />
      {error ? <p className="text-xs font-medium text-red-600">{error}</p> : hint ? <p className="text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
});
