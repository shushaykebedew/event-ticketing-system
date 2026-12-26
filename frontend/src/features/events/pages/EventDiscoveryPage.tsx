import { ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { blurReveal } from '../../../components/motion/blurReveal';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { SearchInput } from '../../../components/ui/SearchInput';
import { EventCover } from '../components/EventCover';
import { EventGrid } from '../components/EventGrid';
import { FeaturedEventFrame } from '../components/FeaturedEventFrame';
import { FeaturedEventSkeleton } from '../components/FeaturedEventSkeleton';
import { usePublishedEvents } from '../hooks/usePublishedEvents';
import { formatEventShortDateTime, formatTicketPrice } from '../utils/formatters';

export function EventDiscoveryPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const { data, isLoading, isError, error, refetch } = usePublishedEvents({
    page_size: 8,
    sort: 'soonest',
  });
  const events = data?.results ?? [];
  const featured = events[0];
  const featuredRef = useRef<HTMLElement>(null);
  const featuredId = featured?.id;

  useLayoutEffect(() => {
    if (!featuredRef.current || !featuredId) return;
    return blurReveal([featuredRef.current], { duration: 0.9, blur: 8 });
  }, [featuredId]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchQuery.trim();
    navigate(query ? `/events?q=${encodeURIComponent(query)}` : '/events');
  }

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 pb-14 pt-5 sm:px-6">
      <div className="stage mx-auto max-w-5xl rounded-3xl p-4 sm:p-5">
        <header className="mx-auto mb-4 flex max-w-2xl flex-col items-center gap-2 text-center">
          <h1 className="text-balance text-2xl font-extrabold leading-tight tracking-[-0.03em] text-white sm:text-4xl">
            Your next night out <span className="text-[#b6a6ff]">starts here.</span>
          </h1>
          <p className="max-w-lg text-sm leading-relaxed text-white/70">
            Find upcoming events, book in minutes and walk in with a QR ticket on your phone.
          </p>
          <form onSubmit={handleSearch} className="mt-1.5 flex w-full max-w-lg items-stretch gap-2 rounded-2xl bg-surface-card p-1.5 text-left text-ink shadow-2xl">
            <SearchInput
              value={searchQuery}
              onValueChange={setSearchQuery}
              placeholder="Events or venues"
              ariaLabel="Search events"
              className="min-w-0 flex-1"
            />
            <Button type="submit" size="lg">Search</Button>
          </form>
        </header>

      {isLoading ? (
        <FeaturedEventSkeleton />
      ) : featured ? (
        <FeaturedEventFrame ref={featuredRef} media={<EventCover src={featured.cover_image} eager className="absolute inset-0" />}>
          <span className="eyebrow !text-[#c4b8ff]">Featured event</span>
          <h2 className="text-xl font-bold leading-tight tracking-tight md:text-2xl">{featured.title}</h2>
          <p className="line-clamp-1 max-w-lg text-sm text-slate-200 md:text-slate-300">
            {featured.description}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-100 md:text-sm md:text-slate-200">
            <p className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
              {formatEventShortDateTime(featured.starts_at)}
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              {featured.venue_name}
            </p>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button asChild>
              <Link to={`/events/${featured.slug}`}>
                View event <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <span className="text-base font-semibold">
              {formatTicketPrice(featured.ticket_price, featured.currency)}
            </span>
          </div>
        </FeaturedEventFrame>
      ) : null}
      </div>

      <section className="mt-7 sm:mt-9">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="eyebrow">Coming up</p>
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Upcoming events</h2>
          </div>
          <Link to="/events" className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">
            Browse all <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        {isError ? (
          <ErrorState title="Unable to load events" message={error.message} onRetry={() => void refetch()} />
        ) : !isLoading && events.length === 0 ? (
          <EmptyState title="No upcoming events" description="Check back later for new events." />
        ) : (
          <EventGrid events={events} isLoading={isLoading} />
        )}
      </section>
    </div>
  );
}
