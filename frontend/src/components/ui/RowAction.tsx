import type { LucideIcon } from 'lucide-react';

const TONE_CLASSES = {
  neutral: 'text-ink-muted hover:text-ink',
  brand: 'text-brand',
  success: 'text-[#15803D]',
  warning: 'text-[#B45309]',
  danger: 'text-[#B91C1C]',
};

interface RowActionProps {
  icon: LucideIcon;
  label: string;
  tone?: keyof typeof TONE_CLASSES;
  onClick: () => void;
}

/** Compact text button used in table action columns. */
export function RowAction({
  icon: Icon,
  label,
  tone = 'neutral',
  onClick,
}: RowActionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold hover:bg-surface-low cursor-pointer ${TONE_CLASSES[tone]}`}
    >
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
