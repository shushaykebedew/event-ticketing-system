import { ArrowUpRight, Clock, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Card } from '../../../components/ui/Card';
import type { PublicEvent } from '../types';
import { formatEventShortDateTime, formatTicketPrice } from '../utils/formatters';
import { DateStub } from './DateStub';
import { EventCover } from './EventCover';

export function EventCard({ event }: { event: PublicEvent }) {
  const soldOut = event.tickets_available < 1;
  // Only flagged when it is true: a tenth of the tickets or fewer remain.
  const fewLeft = !soldOut && event.tickets_available <= event.ticket_quantity / 10;

  return (
    <Card className="group h-full min-w-0 overflow-hidden transition-[border-color,box-shadow] duration-300 hover:border-primary hover:shadow-[0_24px_48px_-24px_rgb(91_67_214/0.45)] focus-within:ring-2 focus-within:ring-ring/60">
      <Link to={`/events/${event.slug}`} className="flex h-full flex-col focus-visible:outline-none">
        <div className="relative overflow-hidden">
          <EventCover src={event.cover_image} className="aspect-[4/3] transition-[scale] duration-700 group-hover:scale-105" />
          <DateStub date={event.starts_at} className="absolute left-2 top-2 w-11 sm:left-3 sm:top-3 sm:w-14" />
          {(soldOut || fewLeft) && (
            <span className="absolute right-2 top-2 rounded-full bg-[#161231]/85 px-2.5 py-1 text-[11px] font-semibold text-white sm:right-3 sm:top-3">
              {soldOut ? 'Sold out' : `Only ${event.tickets_available} left`}
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2 p-3 sm:p-4">
          <h3 className="font-display line-clamp-2 text-base font-bold leading-snug tracking-tight text-ink group-hover:text-brand sm:text-lg" title={event.title}>
            {event.title}
          </h3>
          <div className="space-y-1 text-[11px] text-ink-muted sm:text-xs">
            <p className="flex min-w-0 items-center gap-1.5">
              <Clock className="size-3 shrink-0 sm:size-3.5" aria-hidden="true" />
              <span className="truncate tabular-nums">{formatEventShortDateTime(event.starts_at)}</span>
            </p>
            <p className="flex min-w-0 items-center gap-1.5">
              <MapPin className="size-3 shrink-0 sm:size-3.5" aria-hidden="true" />
              <span className="truncate" title={event.venue_name}>{event.venue_name}</span>
            </p>
          </div>
        </div>
        <div className="ticket-tear" />
        <div className="flex min-w-0 items-center justify-between gap-2 px-3 py-3 sm:px-4">
          <span className="font-display min-w-0 text-sm font-bold text-ink tabular-nums wrap-break-word sm:text-base">
            {soldOut ? 'Sold out' : formatTicketPrice(event.ticket_price, event.currency)}
          </span>
          <span className="hidden size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground min-[360px]:flex">
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </Card>
  );
}
