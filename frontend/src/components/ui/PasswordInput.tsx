import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useId, useState } from 'react';
import { Button } from './Button';
import { InputControl, type InputProps } from './Input';
import { Label } from './Label';
import { cn } from '../../lib/utils';

export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type'>>(
  function PasswordInput({ label, error, hint, id, disabled, className, ...props }, ref) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const messageId = error || hint ? fieldId + '-message' : undefined;
    const [visible, setVisible] = useState(false);

    return (
      <div className="flex flex-col gap-1.5">
        {label && <Label htmlFor={fieldId}>{label}</Label>}
        <div className="relative">
          <InputControl
            {...props}
            ref={ref}
            id={fieldId}
            type={visible ? 'text' : 'password'}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={messageId}
            className={cn('pr-11', className)}
          />
          <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 size-8 -translate-y-1/2" disabled={disabled} aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible((value) => !value)}>
            {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </Button>
        </div>
        {error ? <p id={messageId} className="text-[13px] text-red-700">{error}</p> : hint ? <p id={messageId} className="text-xs text-ink-muted">{hint}</p> : null}
      </div>
    );
  },
);
