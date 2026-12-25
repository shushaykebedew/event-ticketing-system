import type { ReactNode } from 'react';

export type BadgeVariant = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';
interface BadgeProps { variant?: BadgeVariant; children: ReactNode; className?: string; }

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[#f1f0f6] text-[#686579] ring-1 ring-inset ring-[#e7e5ef]',
  brand: 'bg-[#f0edff] text-[#6242ed] ring-1 ring-inset ring-[#e5dfff]',
  success: 'bg-[#e8f7f1] text-[#167b5c] ring-1 ring-inset ring-[#d5f0e5]',
  warning: 'bg-[#fff5e4] text-[#a66a16] ring-1 ring-inset ring-[#f7e8c8]',
  danger: 'bg-[#fff0f1] text-[#b8324b] ring-1 ring-inset ring-[#f8dfe3]',
};

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return <span className={\`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold tracking-[.025em] \${BADGE_CLASSES[variant]} \${className}\`}>{children}</span>;
}
