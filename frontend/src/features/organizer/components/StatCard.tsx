import type { LucideIcon } from 'lucide-react';

import { Card, CardContent } from '../../../components/ui/Card';

interface StatCardProps {
  label: string;
  value: number;
  note: string;
  icon: LucideIcon;
  progress?: { part: number; whole: number; label: string };
}

export function StatCard({ label, value, note, icon: Icon, progress }: StatCardProps) {
  const percent = progress && progress.whole > 0 ? Math.round((progress.part / progress.whole) * 100) : 0;

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{label}</span>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Icon className="size-5" aria-hidden="true" />
          </span>
        </div>
        <p className="font-display text-4xl font-bold tracking-tight text-ink tabular-nums">{value.toLocaleString('en-US')}</p>
        <p className="text-xs text-ink-muted tabular-nums">{note}</p>
        {progress && (
          <div className="space-y-1.5">
            <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-surface-low">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(percent, 100)}%` }} />
            </div>
            <p className="text-[11px] font-medium text-ink-muted tabular-nums">{percent}% {progress.label}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
