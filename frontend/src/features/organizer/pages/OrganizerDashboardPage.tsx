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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium">Total Events</span>
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="text-2xl font-bold text-ink tabular-nums">
                  {totalEvents}
                </div>
                <p className="text-xs text-ink-muted tabular-nums">
                  {publishedCount} published · {draftCount} {draftCount === 1 ? 'draft' : 'drafts'} ·{' '}
                  {cancelledCount} cancelled
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium">
                    Configured Capacity
                  </span>
                  <Users className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="text-2xl font-bold text-ink tabular-nums">
                  {totalCapacity.toLocaleString('en-US')}
                </div>
                <p className="text-xs text-ink-muted">
                  Across all owned events
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium">Tickets Sold</span>
                  <Ticket className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="text-2xl font-bold text-ink tabular-nums">
                  {totalTicketsSold.toLocaleString('en-US')}
                </div>
                <p className="text-xs text-ink-muted tabular-nums">
                  Issued across {totalEvents} owned{' '}
                  {totalEvents === 1 ? 'event' : 'events'}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium">
                    Checked-In Admissions
                  </span>
                  <QrCode className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="text-2xl font-bold text-ink tabular-nums">
                  {totalCheckedIn.toLocaleString('en-US')}
                  <span className="text-sm font-normal text-ink-muted">
                    {' '}
                    / {totalTicketsSold.toLocaleString('en-US')}
                  </span>
                </div>
                <p className="text-xs text-ink-muted">
                  Verified gate admissions
                </p>
              </CardContent>
            </Card>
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
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-outline-variant bg-surface-low text-xs font-medium text-ink-muted">
                    <tr>
                      <th className="px-6 py-3">Event</th>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Price</th>
                      <th className="px-6 py-3">Sold / Cap</th>
                      <th className="px-6 py-3">Checked In</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {recentEvents.map((event) => (
                      <tr key={event.id} className="hover:bg-surface-low/50">
                        <td className="px-6 py-3.5 font-medium text-ink">
                          {event.title}
                        </td>
                        <td className="px-6 py-3.5 text-ink-muted tabular-nums">
                          {formatEventDate(event.starts_at)}
                        </td>
                        <td className="px-6 py-3.5">
                          <EventStatusBadge status={event.status} />
                        </td>
                        <td className="px-6 py-3.5 text-ink tabular-nums">
                          {formatTicketPrice(
                            event.ticket_price,
                            event.currency,
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-ink-muted tabular-nums">
                          {event.tickets_sold} / {event.ticket_quantity}
                        </td>
                        <td className="px-6 py-3.5 text-ink-muted tabular-nums">
                          {event.checked_in_count}
                        </td>
                        <td className="px-6 py-3.5 text-right">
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
