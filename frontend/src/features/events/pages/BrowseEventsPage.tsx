import { ArrowUpDown, CalendarX2 } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Pagination } from '../../../components/ui/Pagination';
import { SearchInput } from '../../../components/ui/SearchInput';
import { Select, type SelectOption } from '../../../components/ui/Select';
import { EventGrid } from '../components/EventGrid';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { usePageState } from '../../../hooks/usePageState';
import { usePublishedEvents } from '../hooks/usePublishedEvents';
import type { EventSort } from '../types';

const SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'soonest', label: 'Upcoming first' },
  { value: 'newest', label: 'Recently added' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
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
      <PageHeader
        variant="public"
        title="Browse events"
        description="Explore upcoming events by title, venue, or description."
        actions={
          <SearchInput
            value={query}
            onValueChange={handleQueryChange}
            placeholder="Search events or venues"
            ariaLabel="Search events"
          />
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm font-medium text-ink-muted">
          {isLoading
            ? 'Loading events…'
            : `${data?.count ?? 0} ${data?.count === 1 ? 'event' : 'events'} found`}
        </p>
        <Select
          id="events-sort"
          ariaLabel="Sort events"
          value={sortBy}
          options={SORT_OPTIONS}
          leftIcon={<ArrowUpDown className="size-4" aria-hidden="true" />}
          onChange={(nextValue) => setSortBy(nextValue as EventSort)}
          className="w-48"
        />
      </div>

      {isLoading ? (
        <EventGrid isLoading />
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
        <EventGrid events={events} />
      )}

      {data ? (
        <div className="mt-6">
          <Pagination page={page} count={data.count} onChange={setPage} />
        </div>
      ) : null}
    </>
  );
}
