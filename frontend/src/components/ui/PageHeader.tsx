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
      <header className="stage mb-6 flex flex-col gap-5 rounded-3xl px-5 py-7 sm:px-9 sm:py-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-[clamp(1.75rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-white">{title}</h1>
          {description && <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">{description}</p>}
        </div>
        {actions && <div className="w-full min-w-0 text-ink lg:max-w-md">{actions}</div>}
      </header>
    );
  }
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
      <div className="flex flex-col gap-1">
        <h1 className="text-balance text-2xl font-bold tracking-tight text-ink min-[400px]:text-3xl sm:text-[2.125rem]">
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
