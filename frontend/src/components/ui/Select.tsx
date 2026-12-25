import { forwardRef, type SelectHTMLAttributes } from 'react';

export interface SelectOption { value: string; label: string; }
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> { label?: string; error?: string; options: readonly SelectOption[]; }

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ label, error, options, id, className = '', ...props }, ref) {
  const selectId = id ?? props.name;
  return (
    <div className="flex flex-col gap-2">
      {label ? <label htmlFor={selectId} className="text-xs font-bold text-ink">{label}</label> : null}
      <select ref={ref} id={selectId} aria-invalid={Boolean(error)} className={\`min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink transition-all focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:bg-surface-low \${error ? 'border-red-400 focus:border-red-400 focus:ring-red-100' : 'border-outline-variant focus:border-brand focus:ring-brand/10'} \${className}\`} {...props}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {error ? <p className="text-xs font-medium text-red-600">{error}</p> : null}
    </div>
  );
});
