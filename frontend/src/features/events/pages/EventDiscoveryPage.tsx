import {
  ArrowRight,
  Calendar,
  Search,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { useAuth } from '../../auth/hooks/useAuth';
import { getRoleHomeRoute } from '../../auth/utils/roles';
import { EventCard } from '../components/EventCard';
import { EventCardSkeleton } from '../components/EventCardSkeleton';
import { usePublishedEvents } from '../hooks/usePublishedEvents';
import {
  formatEventShortDateTime,
  formatTicketPrice,
} from '../utils/formatters';

export function EventDiscoveryPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  // The featured event plus six more.
  const { data, isLoading, isError, error, refetch } = usePublishedEvents({
    page_size: 7,
  });
  const events = data?.results;

  const featuredEvent = events && events.length > 0 ? events[0] : null;
  const upcomingEvents = events ? events.slice(1) : [];

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/events?q=${encodeURIComponent(trimmed)}`);
      return;
    }
    navigate('/events');
  }

  return (
    <>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-10 sm:pt-14 sm:pb-12">
        <div className="max-w-3xl flex flex-col gap-5">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-ink text-balance leading-[1.12]">
            Curated live experiences, from intimate halls to global forums.
          </h1>
          <p className="text-base sm:text-lg text-ink-muted max-w-2xl">
            Discover concerts, conferences, cultural gatherings, and live
            screenings with instant digital admission.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/events"
              className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-hover transition-colors duration-120"
            >
              <span>Browse Events</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            {isAuthenticated && user ? (
              <Link
                to={getRoleHomeRoute(user.role)}
                className="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-card px-5 py-2.5 text-sm font-medium text-ink hover:bg-surface-low transition-colors duration-120"
              >
                <span>Open Workspace</span>
              </Link>
            ) : (
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-card px-5 py-2.5 text-sm font-medium text-ink hover:bg-surface-low transition-colors duration-120"
              >
                <span>Create Attendee Account</span>
              </Link>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="mt-8 bg-surface-card border border-outline-variant rounded-lg p-2 shadow-xs flex flex-col sm:flex-row gap-2 items-stretch sm:items-center"
        >
          <div className="relative flex-1 flex items-center">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search published events by title or venue"
              aria-label="Search published events"
              className="w-full pl-10 pr-4 py-2.5 border-0 bg-transparent text-ink placeholder:text-slate-400 text-sm focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-brand text-white hover:bg-brand-hover text-sm font-medium transition-colors duration-120 cursor-pointer shrink-0"
          >
            Search Events
          </button>
        </form>
      </section>

      {isLoading ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 space-y-12">
          <div className="h-64 rounded-xl bg-slate-200 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <EventCardSkeleton key={index} />
            ))}
          </div>
        </section>
      ) : isError ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <ErrorState
            title="Unable to load events"
            message={error.message}
            onRetry={() => void refetch()}
          />
        </section>
      ) : !featuredEvent ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <EmptyState
            icon={<Calendar className="w-5 h-5" aria-hidden="true" />}
            title="No published events yet"
            description="Check back soon for upcoming concerts, conferences, and live gatherings."
          />
        </section>
      ) : (
        <>
          <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
            <div className="bg-navy text-white rounded-xl overflow-hidden border border-navy-soft shadow-xs p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 flex flex-col gap-4">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded bg-brand-hover text-white text-xs font-semibold uppercase tracking-wider">
                    Featured
                  </span>
                  <span className="text-xs font-medium text-slate-300">
                    Presented by {featuredEvent.organizer_username}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                  {featuredEvent.title}
                </h2>
                <p className="text-sm sm:text-base text-slate-300 line-clamp-3 max-w-2xl">
                  {featuredEvent.description}
                </p>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-5 lg:border-l lg:border-navy-soft lg:pl-8">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Date &amp; Time
                    </span>
                    <span className="text-sm text-white tabular-nums">
                      {formatEventShortDateTime(featuredEvent.starts_at)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Venue
                    </span>
                    <span className="text-sm text-white">
                      {featuredEvent.venue_name}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 pt-4 border-t border-navy-soft">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Ticket price
                    </span>
                    <span className="text-2xl font-semibold text-white tabular-nums">
                      {formatTicketPrice(
                        featuredEvent.ticket_price,
                        featuredEvent.currency,
                      )}
                    </span>
                  </div>
                  <Link
                    to={`/events/${featuredEvent.slug}`}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-brand-hover text-white hover:bg-brand text-sm font-medium transition-colors duration-120"
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>

          <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-ink">
                  Upcoming Events
                </h2>
                <p className="text-sm text-ink-muted mt-1">
                  Published events currently open for discovery.
                </p>
              </div>
              <Link
                to="/events"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
              >
                <span>Browse all events ({data?.count ?? 0})</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            {upcomingEvents.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {upcomingEvents.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-outline-variant bg-surface-card p-6 text-sm text-ink-muted">
                All currently published events are highlighted above.{' '}
                <Link to="/events" className="text-brand font-medium hover:underline">
                  View directory
                </Link>
                .
              </div>
            )}
          </section>
        </>
      )}

      <section className="border-t border-outline-variant bg-surface-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl font-semibold tracking-tight text-ink">
              Built for every stage of live admission
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              From event discovery to digital ticket issuance and single-use
              gate verification.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-outline-variant bg-surface p-6 flex flex-col gap-3">
              <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center">
                <Search className="w-4 h-4" aria-hidden="true" />
              </span>
              <h3 className="text-base font-semibold text-ink">
                Discover Published Events
              </h3>
              <p className="text-sm text-ink-muted">
                Browse verified schedules, venues, and transparent ticket
                pricing before committing.
              </p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface p-6 flex flex-col gap-3">
              <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center">
                <Ticket className="w-4 h-4" aria-hidden="true" />
              </span>
              <h3 className="text-base font-semibold text-ink">
                Atomic Ticket Issuance
              </h3>
              <p className="text-sm text-ink-muted">
                Purchases enforce server-authoritative pricing and capacity
                locks so events never oversell.
              </p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface p-6 flex flex-col gap-3">
              <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </span>
              <h3 className="text-base font-semibold text-ink">
                Single-Use Gate Check-in
              </h3>
              <p className="text-sm text-ink-muted">
                Door staff validate unique ticket codes with atomic one-time
                admission enforcement.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
