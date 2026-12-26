import { cn } from '../../lib/utils';

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-2.5', className)}>
      {/* The same file as the browser tab icon, so the two cannot drift apart. */}
      <img src="/favicon.svg" alt="" className="size-9" />
      <span className="text-xl font-bold tracking-tight" title="Event Ticketing System">ETS</span>
    </span>
  );
}
