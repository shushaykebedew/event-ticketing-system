interface CapacityBarProps {
  sold: number;
  capacity: number;
}

export function CapacityBar({ sold, capacity }: CapacityBarProps) {
  const pct = capacity > 0 ? Math.min(100, Math.round((sold / capacity) * 100)) : 0;
  const barColor =
    pct >= 90 ? 'bg-amber-500' : pct >= 100 ? 'bg-red-600' : 'bg-brand';

  return (
    <div className="min-w-[88px] space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
        <span className="font-medium text-ink">{sold}</span>
        <span className="text-ink-muted">/ {capacity}</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${pct}% sold`}
        className="h-1.5 w-full overflow-hidden rounded-full bg-surface-low"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
