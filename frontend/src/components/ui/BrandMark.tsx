import { Ticket } from 'lucide-react';
import { cn } from '../../lib/utils';

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-2.5', className)}>
      <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Ticket className="size-5" aria-hidden="true" />
      </span>
      <span className="text-xl font-bold tracking-tight" title="Event Ticketing System">ETS</span>
    </span>
  );
}
