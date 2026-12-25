import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

import type { PublicEvent } from '../types';
import {
  formatEventShortDateTime,
  formatTicketPrice,
} from '../utils/formatters';

interface EventCardProps {
  event: PublicEvent;
}

const ART_VARIANTS = ['event-art', 'event-art event-art--teal', 'event-art event-art--orange', 'event-art event-art--blue'];

export function EventCard({ event }: EventCardProps) {
  const artClass = ART_VARIANTS[Math.abs(Number(event.id) || 0) % ART_VARIANTS.length];

  return (
    <Link
      to={\`/events/\${event.slug}\`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-outline-variant/80 bg-white shadow-[0_5px_24px_rgba(25,23,42,0.045)] transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_18px_42px_rgba(45,35,100,0.12)]"
    >
      <div className={artClass}>
        <span className="event-art-label line-clamp-2">{event.title}</span>
        <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/30 bg-white/15 text-white backdrop-blur-md transition-transform duration-300 group-hover:rotate-45">
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-brand">
          <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formatEventShortDateTime(event.starts_at)}</span>
        </div>
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-lg font-bold leading-snug tracking-[-0.035em] text-ink transition-colors group-hover:text-brand">
            {event.title}
          </h3>
          <p className="mt-2 line-clamp-2 text-[13px] leading-6 text-ink-muted">
            {event.description}
          </p>
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-outline-variant pt-4">
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-ink-muted">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{event.venue_name}</span>
          </span>
          <span className="shrink-0 text-sm font-extrabold tracking-tight text-ink tabular-nums">
            {formatTicketPrice(event.ticket_price, event.currency)}
          </span>
        </div>
      </div>
    </Link>
  );
}
