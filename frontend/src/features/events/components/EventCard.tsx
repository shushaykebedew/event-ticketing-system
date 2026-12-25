import { Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

import type { PublicEvent } from '../types';
import {
  formatEventShortDateTime,
  formatTicketPrice,
} from '../utils/formatters';

interface EventCardProps {
  event: PublicEvent;
}

export function EventCard({ event }: EventCardProps) {
  return (
    <Link
      to={`/events/${event.slug}`}
      className="group flex flex-col bg-surface-card border border-outline-variant rounded-lg overflow-hidden shadow-xs hover:border-brand transition-colors duration-120"
    >
      <div className="h-2 bg-navy group-hover:bg-brand transition-colors duration-120" />
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-brand tabular-nums">
            <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{formatEventShortDateTime(event.starts_at)}</span>
          </div>
          <h3 className="text-base font-semibold text-ink group-hover:text-brand transition-colors duration-120 line-clamp-2">
            {event.title}
          </h3>
          <p className="text-[13px] leading-[19px] text-ink-muted line-clamp-2">
            {event.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-outline-variant">
          <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{event.venue_name}</span>
          </span>
          <span className="text-sm font-semibold text-ink tabular-nums shrink-0">
            {event.tickets_available > 0
              ? formatTicketPrice(event.ticket_price, event.currency)
              : 'Sold out'}
          </span>
        </div>
      </div>
    </Link>
  );
}
