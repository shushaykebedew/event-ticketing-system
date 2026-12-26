import { CalendarDays } from 'lucide-react';
import { useState } from 'react';

import { Skeleton } from '../../../components/ui/Skeleton';
import { cn } from '../../../lib/utils';

interface EventCoverProps {
  src?: string | null;
  className?: string;
  eager?: boolean;
}

function CoverPhoto({ src, eager }: { src: string; eager: boolean }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');

  if (status === 'failed') return null;

  return (
    <>
      {status === 'loading' && <Skeleton className="absolute inset-0 rounded-none" />}
      <img
        src={src}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('failed')}
        className={cn(
          'absolute inset-0 h-full w-full object-cover transition-[opacity,filter,scale] duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
          status === 'loaded' ? 'scale-100 opacity-100 blur-none' : 'scale-105 opacity-0 blur-lg',
        )}
      />
    </>
  );
}

/** An event's photo, over a placeholder for events without one. */
export function EventCover({ src, className, eager = false }: EventCoverProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative flex items-center justify-center overflow-hidden bg-linear-to-br from-accent to-muted text-accent-foreground/40',
        className,
      )}
    >
      <CalendarDays className="size-9" />
      {src && <CoverPhoto key={src} src={src} eager={eager} />}
    </div>
  );
}
