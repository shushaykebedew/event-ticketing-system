import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import type { AdmissionResult, RefusalKind } from '../types';

interface AdmissionResultBannerProps {
  result: AdmissionResult;
  isRetrying: boolean;
  onReset: () => void;
  onRetry: (ticketCode: string) => void;
}

const REFUSALS: Record<
  RefusalKind,
  { title: string; Icon: LucideIcon; background: string; buttonText: string }
> = {
  already_checked_in: {
    title: 'REFUSED — ALREADY CHECKED IN',
    Icon: AlertTriangle,
    background: 'bg-[#B45309]',
    buttonText: 'text-[#78350F] hover:bg-amber-50',
  },
  not_found: {
    title: 'REFUSED — INVALID TICKET',
    Icon: ShieldAlert,
    background: 'bg-[#B91C1C]',
    buttonText: 'text-[#7F1D1D] hover:bg-rose-50',
  },
  not_valid: {
    title: 'REFUSED — NOT VALID FOR ENTRY',
    Icon: ShieldAlert,
    background: 'bg-[#B91C1C]',
    buttonText: 'text-[#7F1D1D] hover:bg-rose-50',
  },
};

function formatCheckInTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

export function AdmissionResultBanner({
  result,
  isRetrying,
  onReset,
  onRetry,
}: AdmissionResultBannerProps) {
  if (result.kind === 'admitted') {
    return (
      <section
        role="status"
        aria-live="polite"
        className="rounded-xl bg-[#15803D] text-white p-6 shadow-xs flex flex-col gap-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <CheckCircle2
              className="w-8 h-8 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <div className="text-xl sm:text-2xl font-bold tracking-tight">
                ADMITTED
              </div>
              <p className="text-sm text-emerald-50">{result.message}</p>
            </div>
          </div>

          <Button
            variant="outline"
            size="md"
            onClick={onReset}
            leftIcon={<RotateCcw className="w-4 h-4" aria-hidden="true" />}
            className="bg-white text-[#14532D] border-white hover:bg-emerald-50 shrink-0"
          >
            Scan Next Ticket
          </Button>
        </div>

        <div className="rounded-lg bg-navy/85 text-white p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
          <div>
            <span className="block text-slate-300 text-xs">Event</span>
            <span className="font-semibold">{result.event.title}</span>
          </div>
          <div>
            <span className="block text-slate-300 text-xs">Ticket Code</span>
            <span className="font-mono break-all">{result.ticketCode}</span>
          </div>
          <div>
            <span className="block text-slate-300 text-xs">Admitted At</span>
            <span className="font-mono tabular-nums">
              {formatCheckInTime(result.checkedInAt)}
            </span>
          </div>
        </div>
      </section>
    );
  }

  if (result.kind !== 'verification_error') {
    const { title, Icon, background, buttonText } = REFUSALS[result.kind];
    return (
      <section
        role="alert"
        aria-live="assertive"
        className={`rounded-xl text-white p-6 shadow-xs flex flex-col gap-4 ${background}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <Icon className="w-8 h-8 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="text-xl sm:text-2xl font-bold tracking-tight">
                {title}
              </div>
              <p className="text-sm">{result.reason}</p>
            </div>
          </div>

          <Button
            variant="outline"
            size="md"
            onClick={onReset}
            leftIcon={<RotateCcw className="w-4 h-4" aria-hidden="true" />}
            className={`bg-white border-white shrink-0 ${buttonText}`}
          >
            Next Attendee
          </Button>
        </div>

        <div className="rounded-lg bg-navy/85 text-white px-4 py-3 text-xs">
          <span className="text-slate-300 mr-2">Ticket Code:</span>
          <span className="font-mono break-all">{result.ticketCode}</span>
        </div>
      </section>
    );
  }

  return (
    <section
      role="alert"
      aria-live="assertive"
      className="rounded-xl border-2 border-[#FCA5A5] bg-[#FEE2E2] text-[#7F1D1D] p-6 shadow-xs flex flex-col gap-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <WifiOff className="w-7 h-7 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <div className="text-lg sm:text-xl font-bold tracking-tight">
              VERIFICATION ERROR
            </div>
            <p className="text-sm">
              Verification could not be completed. No admission decision has
              been recorded.
            </p>
            <p className="text-xs font-medium">{result.message}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {result.canRetry ? (
            <Button
              variant="danger"
              size="md"
              isLoading={isRetrying}
              onClick={() => onRetry(result.ticketCode)}
              leftIcon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
            >
              Retry
            </Button>
          ) : null}
          <Button variant="outline" size="md" onClick={onReset}>
            Clear
          </Button>
        </div>
      </div>
    </section>
  );
}
