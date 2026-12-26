import { CalendarDays, MapPin } from 'lucide-react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { blurReveal } from '../../../components/motion/blurReveal';
import { Badge } from '../../../components/ui/Badge';
import type { PublicEvent } from '../types';
import { EventCover } from './EventCover';
import { formatEventDate, formatEventTimeRange } from '../utils/formatters';

interface EventDetailContentProps {
  event: PublicEvent;
  booking: ReactNode;
}

export function EventDetailContent({ event, booking }: EventDetailContentProps) {
  const scope = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!scope.current) return;
    return blurReveal(Array.from(scope.current.querySelectorAll<HTMLElement>('[data-detail-reveal]')), { duration: 0.9, stagger: 0.065, blur: 7 });
  }, [event.id]);

  return (
    <article ref={scope} data-motion-region className="space-y-6 sm:space-y-7">
      <header data-detail-reveal className="stage relative isolate space-y-4 overflow-hidden rounded-3xl px-5 py-8 sm:px-10 sm:py-14">
        {event.cover_image && (
          <img src={event.cover_image} alt="" aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full scale-110 object-cover opacity-35 blur-2xl" />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={event.status === 'published' ? 'success' : event.status === 'cancelled' ? 'danger' : 'warning'}
            className="border-0 px-3 py-1 capitalize"
          >
            {event.status}
          </Badge>
        </div>
        <h1 className="max-w-4xl text-balance text-3xl font-bold leading-[1.05] tracking-[-0.03em] text-white sm:text-5xl lg:text-6xl">{event.title}</h1>
        <p className="text-sm text-white/70">Organized by <span className="font-semibold text-white">{event.organizer_username}</span></p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,350px)] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:gap-y-7">
        <div data-detail-reveal className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-1">
          {event.cover_image && (
            <EventCover src={event.cover_image} eager className="aspect-video rounded-xl sm:rounded-2xl" />
          )}
          <div className="grid gap-5 rounded-2xl border border-outline-variant bg-surface-card p-4 sm:grid-cols-2 sm:p-6">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"><CalendarDays className="size-4.5" aria-hidden="true" /></span>
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-ink-muted">Date &amp; time</p>
                <p className="text-sm font-semibold text-ink">{formatEventDate(event.starts_at)}</p>
                <p className="text-xs leading-relaxed text-ink-muted">{formatEventTimeRange(event.starts_at, event.ends_at)}</p>
                {formatEventDate(event.starts_at) !== formatEventDate(event.ends_at) && <p className="text-xs text-ink-muted">Ends {formatEventDate(event.ends_at)}</p>}
              </div>
            </div>
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"><MapPin className="size-4.5" aria-hidden="true" /></span>
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-ink-muted">Location</p>
                <p className="break-words text-sm font-semibold text-ink">{event.venue_name}</p>
                <p className="break-words text-xs leading-relaxed text-ink-muted">{event.venue_address}</p>
              </div>
            </div>
          </div>
        </div>

        <aside data-detail-reveal aria-label="Ticket booking" className="min-w-0 self-start lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          {booking}
        </aside>

        <section data-detail-reveal className="min-w-0 space-y-3 pb-4 lg:col-start-1 lg:row-start-2">
          <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">About this event</h2>
          <p className="max-w-2xl whitespace-pre-line break-words text-sm leading-relaxed text-ink-muted sm:text-base sm:leading-7">{event.description}</p>
        </section>
      </div>
    </article>
  );
}
