import { CalendarDays, MapPin, User as UserIcon } from 'lucide-react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { blurReveal } from '../../../components/motion/blurReveal';
import { Badge } from '../../../components/ui/Badge';
import type { PublicEvent } from '../types';
import { formatEventDate, formatEventTimeRange } from '../utils/formatters';
import { EventCover } from './EventCover';

interface EventDetailContentProps {
  event: PublicEvent;
  booking: ReactNode;
}

export function EventDetailContent({
  event,
  booking,
}: EventDetailContentProps) {
  const scope = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!scope.current) return;
    return blurReveal(
      Array.from(
        scope.current.querySelectorAll<HTMLElement>('[data-detail-reveal]'),
      ),
      { duration: 0.85, stagger: 0.06, blur: 6 },
    );
  }, [event.id]);

  return (
    <article ref={scope} data-motion-region className="space-y-6">
      <header
        data-detail-reveal
        className="stage relative isolate overflow-hidden rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-xl shadow-slate-900/10"
      >
        {event.cover_image ? (
          <img
            src={event.cover_image}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 -z-10 h-full w-full scale-110 object-cover opacity-25 blur-2xl"
          />
        ) : null}

        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div
            className={`space-y-4 ${
              event.cover_image ? 'lg:col-span-7' : 'lg:col-span-12'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge
                variant={
                  event.status === 'published'
                    ? 'success'
                    : event.status === 'cancelled'
                      ? 'danger'
                      : 'warning'
                }
                className="border-0 px-3 py-1 capitalize"
              >
                {event.status}
              </Badge>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/90">
                <UserIcon className="size-3.5 text-indigo-300" aria-hidden="true" />
                <span>Hosted by {event.organizer_username}</span>
              </span>
            </div>

            <h1 className="text-balance text-2xl font-bold leading-[1.12] tracking-[-0.025em] text-white sm:text-4xl">
              {event.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs sm:text-sm text-slate-200">
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="size-4 text-indigo-300 shrink-0" aria-hidden="true" />
                <span>{formatEventDate(event.starts_at)}</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="size-4 text-indigo-300 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-xs">{event.venue_name}</span>
              </span>
            </div>
          </div>

          {event.cover_image ? (
            <div className="lg:col-span-5">
              <EventCover
                src={event.cover_image}
                eager
                className="aspect-[16/10] w-full rounded-xl sm:rounded-2xl shadow-lg ring-1 ring-white/15"
              />
            </div>
          ) : null}
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-7">
        <div data-detail-reveal className="min-w-0 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3.5 rounded-2xl border border-outline-variant bg-surface-card p-4 sm:p-5 shadow-2xs">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <CalendarDays className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Date &amp; Time
                </p>
                <p className="text-sm font-semibold text-ink">
                  {formatEventDate(event.starts_at)}
                </p>
                <p className="text-xs leading-relaxed text-ink-muted">
                  {formatEventTimeRange(event.starts_at, event.ends_at)}
                </p>
                {formatEventDate(event.starts_at) !==
                formatEventDate(event.ends_at) ? (
                  <p className="text-xs text-ink-muted">
                    Ends {formatEventDate(event.ends_at)}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-start gap-3.5 rounded-2xl border border-outline-variant bg-surface-card p-4 sm:p-5 shadow-2xs">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <MapPin className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Venue &amp; Location
                </p>
                <p className="break-words text-sm font-semibold text-ink">
                  {event.venue_name}
                </p>
                <p className="break-words text-xs leading-relaxed text-ink-muted">
                  {event.venue_address}
                </p>
              </div>
            </div>
          </div>

          <section className="rounded-2xl border border-outline-variant bg-surface-card p-5 sm:p-6 shadow-2xs space-y-3">
            <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
              About this event
            </h2>
            <p className="whitespace-pre-line break-words text-sm leading-relaxed text-ink-muted sm:text-[15px] sm:leading-7">
              {event.description}
            </p>
          </section>
        </div>

        <aside
          data-detail-reveal
          aria-label="Ticket booking"
          className="min-w-0 self-start lg:sticky lg:top-20"
        >
          {booking}
        </aside>
      </div>
    </article>
  );
}
