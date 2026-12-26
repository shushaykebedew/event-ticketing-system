import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  variant?: 'default' | 'public';
}

export function PageHeader({ title, description, actions, variant = 'default' }: PageHeaderProps) {
  if (variant === 'public') {
    return (
      <header className="mb-5 flex flex-col gap-4 rounded-2xl bg-surface-low/75 px-5 py-5 sm:px-7 sm:py-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-[clamp(1.75rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.045em] text-ink">{title}</h1>
          {description && <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-muted sm:text-base">{description}</p>}
        </div>
        {actions && <div className="w-full min-w-0 lg:max-w-md">{actions}</div>}
      </header>
    );
  }
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-outline-variant">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          {title}
        </h1>
        {description ? (
          <p className="text-sm text-ink-muted">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
