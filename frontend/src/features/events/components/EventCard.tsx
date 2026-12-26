import { ArrowUpRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Card, CardContent } from '../../../components/ui/Card';
import type { PublicEvent } from '../types';
import { formatEventShortDateTime, formatTicketPrice } from '../utils/formatters';
import { EventCover } from './EventCover';

export function EventCard({ event }: { event: PublicEvent }) {
  return (
    <Card className="group h-full min-w-0 overflow-hidden transition-[border-color,box-shadow] duration-300 hover:border-brand/35 hover:shadow-md focus-within:ring-2 focus-within:ring-ring/60">
      <Link to={`/events/${event.slug}`} className="flex h-full flex-col focus-visible:outline-none">
        <EventCover src={event.cover_image} className="aspect-[4/3] sm:aspect-video" />
        <CardContent className="flex min-w-0 flex-1 flex-col gap-1.5 p-2.5 sm:gap-2.5 sm:p-3.5">
          <span className="text-[11px] font-semibold leading-4 text-brand tabular-nums">
            {formatEventShortDateTime(event.starts_at)}
          </span>
          <div className="min-w-0 space-y-1">
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug tracking-tight text-ink group-hover:text-brand sm:text-base" title={event.title}>
              {event.title}
            </h3>
            <div className="flex min-w-0 items-center gap-1 text-[11px] text-ink-muted sm:gap-1.5 sm:text-xs">
              <MapPin className="size-3 shrink-0 sm:size-3.5" aria-hidden="true" />
              <span className="truncate" title={event.venue_name}>{event.venue_name}</span>
            </div>
          </div>
          <div className="mt-auto flex min-w-0 items-center justify-between gap-1 border-t border-outline-variant/70 pt-2 sm:gap-2 sm:pt-2.5">
            <span className="min-w-0 text-xs font-semibold text-ink tabular-nums wrap-break-word sm:text-sm">
              {event.tickets_available > 0
                ? formatTicketPrice(event.ticket_price, event.currency)
                : 'Sold out'}
            </span>
            <span className="hidden size-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground min-[360px]:flex sm:size-7">
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </span>
          </div>
        </CardContent>
      </Link>
    </Card>
  );
}
