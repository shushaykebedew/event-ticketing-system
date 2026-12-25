import {
  AlertCircle,
  CheckCircle2,
  Info,
  X,
  type LucideIcon,
} from 'lucide-react';

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

/** Outcome message a page shows after an action. */
export interface Feedback {
  variant: 'success' | 'danger';
  message: string;
}

interface ToastProps {
  variant?: ToastVariant;
  message: string;
  onDismiss?: () => void;
}

const TOAST_STYLES: Record<
  ToastVariant,
  { container: string; Icon: LucideIcon }
> = {
  info: {
    container: 'bg-brand-soft text-brand border-brand/20',
    Icon: Info,
  },
  success: {
    container: 'bg-[#DCFCE7] text-[#14532D] border-[#86EFAC]',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'bg-[#FEF3C7] text-[#78350F] border-[#FCD34D]',
    Icon: AlertCircle,
  },
  danger: {
    container: 'bg-[#FEE2E2] text-[#7F1D1D] border-[#FCA5A5]',
    Icon: AlertCircle,
  },
};

export function Toast({
  variant = 'info',
  message,
  onDismiss,
}: ToastProps) {
  const { container, Icon } = TOAST_STYLES[variant];

  return (
    <div
      role={variant === 'danger' ? 'alert' : 'status'}
      className={`rounded-lg border p-3.5 flex items-start justify-between gap-3 ${container}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
        <span className="text-[13px] leading-[19px]">{message}</span>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
