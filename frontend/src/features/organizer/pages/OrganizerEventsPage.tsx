import {
  Ban,
  Calendar,
  Eye,
  MoreHorizontal,
  Pencil,
  PlusCircle,
  Send,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { Dropdown, type DropdownItem } from '../../../components/ui/Dropdown';
import { RowAction } from '../../../components/ui/RowAction';
import { TableSkeleton } from '../../../components/ui/TableSkeleton';
import { Card, CardContent } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Pagination } from '../../../components/ui/Pagination';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import { usePageState } from '../../../hooks/usePageState';
import { useAuth } from '../../auth/hooks/useAuth';
import { EventStatusBadge } from '../../events/components/EventStatusBadge';
import type { EventStatus } from '../../events/types';
import {
  formatEventDate,
  formatTicketPrice,
} from '../../events/utils/formatters';
import { DoorStaffModal } from '../components/DoorStaffModal';
import { EventDetailsModal } from '../components/EventDetailsModal';
import {
  useCancelEvent,
  useDeleteEvent,
  useMyEvents,
  usePublishEvent,
} from '../hooks/useOrganizerEvents';
import type { OrganizerEvent } from '../types';

type StatusFilter = 'all' | EventStatus;

export function OrganizerEventsPage() {
  const { user } = useAuth();
  const isSystemAdmin = Boolean(user?.is_staff);
  const navigate = useNavigate();
  const publishEvent = usePublishEvent();
  const cancelEvent = useCancelEvent();
  const deleteEvent = useDeleteEvent();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [page, setPage] = usePageState(statusFilter);
  const { data, isLoading, isError, error, refetch } = useMyEvents({
    page,
    status: statusFilter === 'all' ? undefined : statusFilter,
  });
  const events = data?.results ?? [];

  const [viewTarget, setViewTarget] = useState<OrganizerEvent | null>(null);
  const [staffTarget, setStaffTarget] = useState<OrganizerEvent | null>(null);
  const [publishTarget, setPublishTarget] = useState<OrganizerEvent | null>(
    null,
  );
  const [cancelTarget, setCancelTarget] = useState<OrganizerEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OrganizerEvent | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function buildEventActions(event: OrganizerEvent): DropdownItem[] {
    const items: DropdownItem[] = [];

    if (event.status !== 'cancelled') {
      items.push({
        label: 'Edit Event',
        icon: <Pencil className="w-4 h-4" aria-hidden="true" />,
        onSelect: () => navigate(`/organizer/events/${event.slug}/edit`),
      });
    }

    if (event.status === 'draft') {
      items.push({
        label: 'Publish Event',
        icon: <Send className="w-4 h-4" aria-hidden="true" />,
        onSelect: () => setPublishTarget(event),
      });
    }

    if (event.status !== 'cancelled') {
      items.push({
        label: 'Manage Door Staff',
        icon: <Users className="w-4 h-4" aria-hidden="true" />,
        onSelect: () => setStaffTarget(event),
      });
    }

    items.push({
      label: 'View Tickets',
      icon: <Ticket className="w-4 h-4" aria-hidden="true" />,
      onSelect: () => navigate(`/organizer/events/${event.slug}/tickets`),
    });

    if (event.status !== 'cancelled') {
      items.push({
        label: 'Cancel Event',
        icon: <Ban className="w-4 h-4" aria-hidden="true" />,
        variant: 'danger',
        onSelect: () => setCancelTarget(event),
      });
    }

    items.push({
      label: 'Delete Event',
      icon: <Trash2 className="w-4 h-4" aria-hidden="true" />,
      variant: 'danger',
      onSelect: () => setDeleteTarget(event),
    });

    return items;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isSystemAdmin ? 'All Events' : 'My Events'}
        description={
          isSystemAdmin
            ? 'View, edit, publish, cancel, and delete events across the entire platform.'
            : 'View, edit, and publish events owned by your organizer account.'
        }
        actions={
          <Button
            onClick={() => navigate('/organizer/events/new')}
            leftIcon={<PlusCircle className="w-4 h-4" aria-hidden="true" />}
          >
            Create Event
          </Button>
        }
      />

      {feedback ? (
        <Toast
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <div
        role="tablist"
        aria-label="Filter events by status"
        className="flex flex-wrap items-center gap-2"
      >
        {(['all', 'published', 'draft', 'cancelled'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab}
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition-colors duration-120 cursor-pointer ${statusFilter === tab
              ? 'bg-navy text-white'
              : 'bg-surface-card border border-outline-variant text-ink-muted hover:text-ink'
              }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorState
          title="Unable to load your events"
          message={error.message}
          onRetry={() => void refetch()}
        />
      ) : events.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Calendar className="w-5 h-5" aria-hidden="true" />}
              title={
                statusFilter === 'all'
                  ? 'No events created yet'
                  : `No ${statusFilter} events`
              }
              description={
                statusFilter === 'all'
                  ? 'Create your first draft event to get started.'
                  : 'Try switching status filters or create a new event.'
              }
              action={
                <Button onClick={() => navigate('/organizer/events/new')}>
                  Create Event
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-outline-variant bg-surface-low text-xs font-medium text-ink-muted">
                <tr>
                  <th className="px-6 py-3">Event Title</th>
                  <th className="px-6 py-3">Venue &amp; Date</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Price</th>
                  <th className="px-6 py-3">Sold / Cap</th>
                  <th className="px-6 py-3">Checked In</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-surface-low/50">
                    <td className="px-6 py-4 font-medium text-ink">
                      <div>{event.title}</div>
                      <div className="font-mono text-xs text-ink-muted">
                        /{event.slug}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-ink-muted">
                      <div>{event.venue_name}</div>
                      <div className="text-xs tabular-nums">
                        {formatEventDate(event.starts_at)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <EventStatusBadge status={event.status} />
                    </td>
                    <td className="px-6 py-4 text-ink tabular-nums">
                      {formatTicketPrice(event.ticket_price, event.currency)}
                    </td>
                    <td className="px-6 py-4 text-ink-muted tabular-nums">
                      {event.tickets_sold} / {event.ticket_quantity}
                    </td>
                    <td className="px-6 py-4 text-ink-muted tabular-nums">
                      {event.checked_in_count}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <RowAction
                          icon={Eye}
                          label="View"
                          onClick={() => setViewTarget(event)}
                        />
                        <Dropdown
                          align="right"
                          trigger={
                            <button
                              type="button"
                              aria-label={`More actions for ${event.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant bg-surface-card text-ink-muted hover:bg-surface-low hover:text-ink transition-colors cursor-pointer"
                            >
                              <MoreHorizontal
                                className="w-4 h-4"
                                aria-hidden="true"
                              />
                            </button>
                          }
                          items={buildEventActions(event)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Pagination page={page} count={data?.count ?? 0} onChange={setPage} />

      {viewTarget ? (
        <EventDetailsModal
          event={viewTarget}
          onClose={() => setViewTarget(null)}
        />
      ) : null}

      {staffTarget ? (
        <DoorStaffModal
          event={staffTarget}
          onClose={() => setStaffTarget(null)}
          onSaved={(message) => {
            setStaffTarget(null);
            setFeedback({ variant: 'success', message });
          }}
        />
      ) : null}

      {publishTarget ? (
        <ConfirmDialog
          title="Publish event?"
          description={`Publishing "${publishTarget.title}" will make it visible on public discovery pages and open for ticket purchases.`}
          confirmLabel="Confirm Publish"
          confirmVariant="primary"
          successMessage={`"${publishTarget.title}" is now published and visible to attendees.`}
          onConfirm={() => publishEvent.mutateAsync(publishTarget.slug)}
          onClose={() => setPublishTarget(null)}
          onResult={setFeedback}
        />
      ) : null}

      {cancelTarget ? (
        <ConfirmDialog
          title="Cancel event?"
          description={`Cancelling "${cancelTarget.title}" removes it from public discovery and disables further editing or ticket purchases.`}
          confirmLabel="Confirm Cancel"
          cancelLabel="Keep Event"
          successMessage={`"${cancelTarget.title}" has been cancelled.`}
          onConfirm={() => cancelEvent.mutateAsync(cancelTarget.slug)}
          onClose={() => setCancelTarget(null)}
          onResult={setFeedback}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete event?"
          description={`Are you sure you want to permanently delete "${deleteTarget.title}"? Events with existing purchases or issued tickets cannot be deleted.`}
          confirmLabel="Delete Event"
          successMessage={`Deleted event "${deleteTarget.title}".`}
          onConfirm={() => deleteEvent.mutateAsync(deleteTarget.slug)}
          onClose={() => setDeleteTarget(null)}
          onResult={setFeedback}
        />
      ) : null}
    </div>
  );
}
