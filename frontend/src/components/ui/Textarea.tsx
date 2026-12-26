import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';
import { Label } from './Label';
import { fieldStyles } from './fieldStyles';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, id, className, 'aria-describedby': describedBy, ...props }, ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const messageId = error || hint ? `${fieldId}-message` : undefined;
  const description = [describedBy, messageId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      {label && <Label htmlFor={fieldId}>{label}</Label>}
      <textarea
        {...props}
        ref={ref}
        id={fieldId}
        data-slot="textarea"
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={description}
        className={cn(fieldStyles, 'min-h-24 resize-y py-3', className)}
      />
      {error ? <p id={messageId} className="text-[13px] text-red-700">{error}</p> : hint ? <p id={messageId} className="text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
});
