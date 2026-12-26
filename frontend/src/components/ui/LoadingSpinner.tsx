import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  label?: string;
  fullPage?: boolean;
  className?: string;
}

export function LoadingSpinner({
  label = 'Loading...',
  fullPage = false,
  className = '',
}: LoadingSpinnerProps) {
  return (
    <div
      role="status"
      className={`flex items-center justify-center gap-2.5 text-sm text-ink-muted ${
        fullPage ? 'min-h-[70vh] w-full flex-col' : ''
      } ${className}`}
    >
      <Loader2
        className={`${fullPage ? 'w-6 h-6 text-brand' : 'w-4 h-4'} animate-spin`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}
