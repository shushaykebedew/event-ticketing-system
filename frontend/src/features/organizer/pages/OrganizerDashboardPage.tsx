import {
  Calendar,
  CheckCircle2,
  PlusCircle,
  QrCode,
  Ticket,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Skeleton } from '../../../components/ui/Skeleton';
import { CapacityBar } from '../components/CapacityBar';
import { StatCard } from '../components/StatCard';
import { useAuth } from '../../auth/hooks/useAuth';
import { EventStatusBadge } from '../../events/components/EventStatusBadge';
import {
  formatEventDate,
  formatTicketPrice,
} from '../../events/utils/formatters';
import {
  useMyEvents,
  useMyEventSummary,
} from '../hooks/useOrganizerEvents';

export function OrganizerDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const events = useMyEvents({ page_size: 5 });
  const summary = useMyEventSummary();
  const isLoading = events.isLoading || summary.isLoading;
  const error = events.error ?? summary.error;

  const totalEvents = summary.data?.total_events ?? 0;
  const publishedCount = summary.data?.published ?? 0;
  const draftCount = summary.data?.draft ?? 0;
  const cancelledCount = summary.data?.cancelled ?? 0;
  const totalCapacity = summary.data?.capacity ?? 0;
  const totalTicketsSold = summary.data?.tickets_sold ?? 0;
  const totalCheckedIn = summary.data?.checked_in ?? 0;
  const recentEvents = events.data?.results ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back${user?.first_name ? `, ${user.first_name}` : ''}`}
        description="Manage your event catalog and monitor configured capacity."
        actions={
          <Button
            onClick={() => navigate('/organizer/events/new')}
            leftIcon={<PlusCircle className="w-4 h-4" aria-hidden="true" />}
          >
            Create Event
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3.5 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Unable to load organizer dashboard"
          message={error.message}
          onRetry={() => {
            void events.refetch();
            void summary.refetch();
          }}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Events"
              icon={Calendar}
              value={totalEvents}
              note={`${publishedCount} published · ${draftCount} ${draftCount === 1 ? 'draft' : 'drafts'} · ${cancelledCount} cancelled`}
            />
            <StatCard label="Configured Capacity" icon={Users} value={totalCapacity} note="Across all owned events" />
            <StatCard
              label="Tickets Sold"
              icon={Ticket}
              value={totalTicketsSold}
              note={`Issued across ${totalEvents} owned ${totalEvents === 1 ? 'event' : 'events'}`}
              progress={{ part: totalTicketsSold, whole: totalCapacity, label: 'of capacity sold' }}
            />
            <StatCard
              label="Checked-In Admissions"
              icon={QrCode}
              value={totalCheckedIn}
              note="Verified gate admissions"
              progress={{ part: totalCheckedIn, whole: totalTicketsSold, label: 'of sold tickets admitted' }}
            />
          </div>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className="w-4 h-4 text-brand"
                  aria-hidden="true"
                />
                <h2 className="text-base font-semibold text-ink">
                  Recent Events
                </h2>
              </div>
              <Link
                to="/organizer/events"
                className="text-xs font-medium text-brand hover:underline"
              >
                View all events
              </Link>
            </CardHeader>

            {recentEvents.length === 0 ? (
              <CardContent>
                <EmptyState
                  icon={<Ticket className="w-5 h-5" aria-hidden="true" />}
                  title="No events created yet"
                  description="Create your first draft event to configure venue, pricing, and capacity."
                  action={
                    <Button onClick={() => navigate('/organizer/events/new')}>
                      Create Event
                    </Button>
                  }
                />
              </CardContent>
            ) : (
              <div className="table-shell">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Price</th>
                      <th>Sold / Cap</th>
                      <th>Checked In</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentEvents.map((event) => (
                      <tr key={event.id}>
                        <td data-label="Event" className="font-medium text-ink">
                          {event.title}
                        </td>
                        <td data-label="Date" className="text-ink-muted tabular-nums">
                          {formatEventDate(event.starts_at)}
                        </td>
                        <td data-label="Status">
                          <EventStatusBadge status={event.status} />
                        </td>
                        <td data-label="Price" className="text-ink tabular-nums">
                          {formatTicketPrice(
                            event.ticket_price,
                            event.currency,
                          )}
                        </td>
                        <td data-label="Sold / Cap">
                          <CapacityBar
                            sold={event.tickets_sold}
                            capacity={event.ticket_quantity}
                          />
                        </td>
                        <td data-label="Checked In" className="text-ink-muted tabular-nums">
                          {event.checked_in_count}
                        </td>
                        <td data-label="Actions">
                          <Link
                            to={`/organizer/events/${event.slug}/edit`}
                            className="text-xs font-medium text-brand hover:underline"
                          >
                            {event.status === 'cancelled' ? 'View' : 'Manage'}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
