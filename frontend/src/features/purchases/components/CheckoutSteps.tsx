import { Check } from 'lucide-react';

import { cn } from '../../../lib/utils';

const STEPS = ['Choose tickets', 'Payment', 'Your passes'];

/** Where the buyer is; `current` counts from 1. */
export function CheckoutSteps({ current }: { current: number }) {
  return (
    <ol aria-label="Checkout progress" className="flex items-center gap-2 text-xs font-semibold sm:gap-3">
      {STEPS.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        return (
          <li key={label} aria-current={step === current ? 'step' : undefined} className="flex flex-1 items-center gap-2 last:flex-none sm:gap-3">
            <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-full tabular-nums', done || step === current ? 'bg-primary text-primary-foreground' : 'bg-surface-low text-ink-muted')}>
              {done ? <Check className="size-4" aria-hidden="true" /> : step}
            </span>
            <span className={cn('whitespace-nowrap', step === current ? 'text-ink' : 'text-ink-muted', step !== current && 'max-sm:sr-only')}>{label}</span>
            {step < STEPS.length && <span aria-hidden="true" className={cn('h-0.5 flex-1 rounded-full', done ? 'bg-primary' : 'bg-outline-variant')} />}
          </li>
        );
      })}
    </ol>
  );
}
