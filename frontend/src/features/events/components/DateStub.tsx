import { cn } from '../../../lib/utils';
import { getDateParts } from '../utils/formatters';

/** A tear-off calendar block. Decorative: the full date is written nearby. */
export function DateStub({ date, className }: { date: string; className?: string }) {
  const { month, day } = getDateParts(date);
  return (
    <span aria-hidden="true" className={cn('flex w-14 shrink-0 flex-col items-center overflow-hidden rounded-xl bg-white text-center text-[#17152b] shadow-lg', className)}>
      <span className="w-full bg-primary py-0.5 text-primary-foreground text-[10px] font-bold uppercase tracking-widest">{month}</span>
      <span className="font-display py-1 text-2xl font-bold leading-none tabular-nums">{day}</span>
    </span>
  );
}
