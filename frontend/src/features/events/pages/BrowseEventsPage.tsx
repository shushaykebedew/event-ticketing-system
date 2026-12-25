import { AlertCircle, ArrowUpDown, CalendarX2, RefreshCw, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { Select, type SelectOption } from '../../../components/ui/Select';
import { EventCard } from '../components/EventCard';
import { EventCardSkeleton } from '../components/EventCardSkeleton';
import { usePublishedEvents } from '../hooks/usePublishedEvents';

type SortOption = 'soonest' | 'newest' | 'price_asc' | 'price_desc';

const SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'soonest', label: 'Sort: Upcoming soonest' },
  { value: 'newest', label: 'Sort: Recently added' },
  { value: 'price_asc', label: 'Sort: Price low to high' },
  { value: 'price_desc', label: 'Sort: Price high to low' },
];

export function BrowseEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const [sortBy, setSortBy] = useState<SortOption>('soonest');
  const { data: events, isLoading, isError, error, refetch } =
    usePublishedEvents();

  const filteredAndSortedEvents = useMemo(() => {
    if (!events) {
      return [];
    }

    const normalized = query.trim().toLowerCase();
    const filtered = normalized
      ? events.filter((event) => {
          return (
            event.title.toLowerCase().includes(normalized) ||
            event.venue_name.toLowerCase().includes(normalized) ||
            event.venue_address.toLowerCase().includes(normalized) ||
            event.description.toLowerCase().includes(normalized)
          );
        })
      : [...events];

    filtered.sort((a, b) => {
      if (sortBy === 'soonest') {
        return (
          new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
        );
      }
      if (sortBy === 'price_asc') {
        return (
          Number.parseFloat(a.ticket_price) -
          Number.parseFloat(b.ticket_price)
        );
      }
      if (sortBy === 'price_desc') {
        return (
          Number.parseFloat(b.ticket_price) -
          Number.parseFloat(a.ticket_price)
        );
      }
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });

    return filtered;
  }, [events, query, sortBy]);

  function handleQueryChange(nextValue: string) {
    if (nextValue.trim()) {
      setSearchParams({ q: nextValue }, { replace: true });
      return;
    }
    setSearchParams({}, { replace: true });
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col gap-2 mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          Browse Published Events
        </h1>
        <p className="text-sm text-ink-muted">
          Explore all currently published events and filter by title, venue, or
          description.
        </p>
      </div>

      <div className="mb-8 bg-surface-card border border-outline-variant rounded-lg p-2 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="flex-1 flex items-center gap-2">
          <Search
            className="w-4 h-4 text-ink-muted ml-2.5 shrink-0"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Filter events by title, venue, or address..."
            aria-label="Filter published events"
            className="w-full py-2 px-1 bg-transparent text-sm text-ink placeholder:text-slate-400 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              aria-label="Clear search"
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-low cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          ) : null}
        </div>

        <div className="sm:border-l border-outline-variant sm:pl-2 flex items-center">
          <Select
            id="events-sort"
            ariaLabel="Sort events"
            value={sortBy}
            options={SORT_OPTIONS}
            leftIcon={<ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />}
            onChange={(nextValue) => setSortBy(nextValue as SortOption)}
            className="w-full sm:w-56"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <EventCardSkeleton key={index} />
          ))}
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] p-6 text-[#7F1D1D] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="w-5 h-5 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-semibold">
                Failed to load published events
              </h2>
              <p className="text-sm mt-0.5">{error.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-medium text-[#7F1D1D] border border-[#FCA5A5] hover:bg-rose-50 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredAndSortedEvents.length === 0 ? (
        <div className="rounded-xl border border-outline-variant bg-surface-card p-12 text-center flex flex-col items-center gap-3">
          <CalendarX2 className="w-8 h-8 text-ink-muted" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-ink">
            {query.trim()
              ? 'No matching events found'
              : 'No published events available'}
          </h2>
          <p className="text-sm text-ink-muted max-w-md">
            {query.trim()
              ? 'Try a different keyword or clear your search filter to see all published events.'
              : 'There are no published events right now. Please check back later.'}
          </p>
          {query.trim() ? (
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              className="mt-2 rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white hover:bg-brand-hover cursor-pointer"
            >
              Show all events
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAndSortedEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </main>
  );
}
