import type { ReactNode } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

export type BadgeVariant = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const badgeVariants = cva('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium', { variants: { variant: {
  neutral: 'bg-surface-low text-ink-muted border border-outline-variant',
  brand: 'bg-brand-soft text-brand border border-transparent',
  success: 'bg-[#DCFCE7] text-[#14532D] border border-transparent',
  warning: 'bg-[#FEF3C7] text-[#78350F] border border-transparent',
  danger: 'bg-[#FEE2E2] text-[#7F1D1D] border border-transparent',
} }, defaultVariants: { variant: 'neutral' } });

export function Badge({
  variant = 'neutral',
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
    >
      {children}
    </span>
  );
}
