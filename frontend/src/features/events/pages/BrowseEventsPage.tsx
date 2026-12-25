import { ArrowUpDown, CalendarX2, Search, X } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Pagination } from '../../../components/ui/Pagination';
import { Select, type SelectOption } from '../../../components/ui/Select';
import { EventCard } from '../components/EventCard';
import { EventCardSkeleton } from '../components/EventCardSkeleton';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { usePageState } from '../../../hooks/usePageState';
import { usePublishedEvents } from '../hooks/usePublishedEvents';
import type { EventSort } from '../types';

const SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'soonest', label: 'Sort: Upcoming soonest' },
  { value: 'newest', label: 'Sort: Recently added' },
  { value: 'price_asc', label: 'Sort: Price low to high' },
  { value: 'price_desc', label: 'Sort: Price high to low' },
];

export function BrowseEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const [sortBy, setSortBy] = useState<EventSort>('soonest');
  const search = useDebouncedValue(query.trim());
  const [page, setPage] = usePageState(`${search}|${sortBy}`);
  const { data, isLoading, isError, error, refetch } = usePublishedEvents({
    page,
    search: search || undefined,
    sort: sortBy,
  });
  const events = data?.results ?? [];

  function handleQueryChange(nextValue: string) {
    if (nextValue.trim()) {
      setSearchParams({ q: nextValue }, { replace: true });
      return;
    }
    setSearchParams({}, { replace: true });
  }

  return (
    <>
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
            onChange={(nextValue) => setSortBy(nextValue as EventSort)}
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
        <ErrorState
          title="Failed to load published events"
          message={error.message}
          onRetry={() => void refetch()}
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<CalendarX2 className="w-5 h-5" aria-hidden="true" />}
          title={
            query.trim()
              ? 'No matching events found'
              : 'No published events available'
          }
          description={
            query.trim()
              ? 'Try a different keyword or clear your search filter to see all published events.'
              : 'There are no published events right now. Please check back later.'
          }
          action={
            query.trim() ? (
              <Button size="sm" onClick={() => handleQueryChange('')}>
                Show all events
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}

      {data ? (
        <div className="mt-6">
          <Pagination page={page} count={data.count} onChange={setPage} />
        </div>
      ) : null}
    </>
  );
}
