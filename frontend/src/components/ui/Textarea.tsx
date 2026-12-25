import { forwardRef, type TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> { label?: string; error?: string; hint?: string; }

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, error, hint, id, className = '', ...props }, ref) {
  const textareaId = id ?? props.name;
  return (
    <div className="flex flex-col gap-2">
      {label ? <label htmlFor={textareaId} className="text-xs font-bold text-ink">{label}</label> : null}
      <textarea ref={ref} id={textareaId} aria-invalid={Boolean(error)} className={\`w-full rounded-xl border bg-white px-3.5 py-3 text-sm text-ink placeholder:text-[#aaa8b8] transition-all focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:bg-surface-low \${error ? 'border-red-400 focus:border-red-400 focus:ring-red-100' : 'border-outline-variant focus:border-brand focus:ring-brand/10'} \${className}\`} {...props} />
      {error ? <p className="text-xs font-medium text-red-600">{error}</p> : hint ? <p className="text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
});
