import type { ReactNode } from 'react';

export function DetailList({ children }: { children: ReactNode }) {
  return (
    <dl className="grid grid-cols-2 gap-3 rounded-lg bg-surface-low p-4 border border-outline-variant text-sm">
      {children}
    </dl>
  );
}

interface DetailItemProps {
  label: string;
  wide?: boolean;
  children: ReactNode;
}

export function DetailItem({ label, wide = false, children }: DetailItemProps) {
  return (
    <div className={wide ? 'col-span-2' : 'min-w-0'}>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="mt-0.5 font-medium text-ink tabular-nums break-words whitespace-pre-line">
        {children}
      </dd>
    </div>
  );
}
