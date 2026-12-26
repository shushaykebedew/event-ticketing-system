import { Eye, Ticket, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

import { Badge } from '../../../components/ui/Badge';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { RowAction } from '../../../components/ui/RowAction';
import { SearchInput } from '../../../components/ui/SearchInput';
import { TableSkeleton } from '../../../components/ui/TableSkeleton';
import { Card, CardContent } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Pagination } from '../../../components/ui/Pagination';
import { Select, type SelectOption } from '../../../components/ui/Select';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { usePageState } from '../../../hooks/usePageState';
import { useAuth } from '../../auth/hooks/useAuth';
import { useDeleteAdminTicket } from '../../admin/hooks/useAdminRecords';
import {
  formatEventShortDateTime,
  formatTicketPrice,
} from '../../events/utils/formatters';
import { CheckInBadge } from '../components/CheckInBadge';
import { TicketDetailsModal } from '../components/TicketDetailsModal';
import {
  useMyEventOptions,
  useOrganizerTickets,
} from '../hooks/useOrganizerEvents';
import type { OrganizerTicket } from '../types';

type CheckInFilter = 'all' | 'checked_in' | 'not_checked_in';

const CHECKIN_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'checked_in', label: 'Checked In' },
  { value: 'not_checked_in', label: 'Not Checked In' },
];

export function OrganizerTicketsPage() {
  const { user } = useAuth();
  const isSystemAdmin = Boolean(user?.is_staff);
  const { slug: routeSlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedEventSlug = routeSlug ?? searchParams.get('event') ?? '';

  const [searchQuery, setSearchQuery] = useState('');
  const [checkInFilter, setCheckInFilter] = useState<CheckInFilter>('all');
  const [viewTarget, setViewTarget] = useState<OrganizerTicket | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OrganizerTicket | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const { data: myEvents } = useMyEventOptions();
  const eventSlug = selectedEventSlug || undefined;
  const search = useDebouncedValue(searchQuery.trim());
  const [page, setPage] = usePageState(
    `${eventSlug}|${search}|${checkInFilter}`,
  );
  const { data, isLoading, isError, error, refetch } = useOrganizerTickets({
    eventSlug,
    page,
    search: search || undefined,
    checked_in:
      checkInFilter === 'all'
        ? undefined
        : checkInFilter === 'checked_in'
          ? 'true'
          : 'false',
  });
  const tickets = data?.results ?? [];
  // Header totals ignore the search and status filters.
  const issued = useOrganizerTickets({ eventSlug, page_size: 1 }).data?.count;
  const checkedIn = useOrganizerTickets({
    eventSlug,
    checked_in: 'true',
    page_size: 1,
  }).data?.count;
  const deleteTicket = useDeleteAdminTicket();

  const eventOptions: SelectOption[] = [
    { value: '', label: 'All My Events' },
    ...(myEvents ?? []).map((ev) => ({ value: ev.slug, label: ev.title })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tickets & Attendees"
        description={
          isSystemAdmin
            ? 'System Admin: Inspect and manage issued tickets and gate check-ins across all events.'
            : 'Inspect issued tickets, attendee accounts, and gate check-in activity across your events.'
        }
        actions={
          issued !== undefined ? (
            <div className="flex items-center gap-2">
              <Badge variant="brand">
                <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{issued} Issued</span>
              </Badge>
              <Badge variant="success">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{checkedIn ?? 0} Checked In</span>
              </Badge>
            </div>
          ) : null
        }
      />

      {feedback ? (
        <Toast
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <SearchInput
          className="flex-1"
          value={searchQuery}
          onValueChange={setSearchQuery}
          ariaLabel="Search tickets and attendees"
          placeholder="Search by attendee name, username, email, or ticket UUID..."
        />

        {!routeSlug ? (
          <Select
            ariaLabel="Filter by event"
            value={selectedEventSlug}
            options={eventOptions}
            onChange={(nextSlug) => {
              if (nextSlug) {
                setSearchParams({ event: nextSlug }, { replace: true });
              } else {
                setSearchParams({}, { replace: true });
              }
            }}
            className="w-full md:w-56"
          />
        ) : null}

        <Select
          ariaLabel="Filter by check-in status"
          value={checkInFilter}
          options={CHECKIN_FILTER_OPTIONS}
          onChange={(nextStatus) =>
            setCheckInFilter(nextStatus as CheckInFilter)
          }
          className="w-full md:w-44"
        />
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorState
          title="Unable to load tickets and attendees"
          message={error.message}
          onRetry={() => void refetch()}
        />
      ) : tickets.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Ticket className="w-5 h-5" aria-hidden="true" />}
              title="No matching tickets found"
              description={
                issued
                  ? 'Adjust your search or status filter to view issued tickets.'
                  : 'No tickets have been issued for the selected event yet.'
              }
            />
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-outline-variant bg-surface-low text-xs font-medium text-ink-muted">
                <tr>
                  <th className="px-6 py-3">Attendee / User</th>
                  <th className="px-6 py-3">Event</th>
                  <th className="px-6 py-3">Ticket Code</th>
                  <th className="px-6 py-3">Price</th>
                  <th className="px-6 py-3">Check-In</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {tickets.map((ticket) => {
                  const fullName = [
                    ticket.attendee_first_name,
                    ticket.attendee_last_name,
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <tr key={ticket.id} className="hover:bg-surface-low/50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-ink">
                          {fullName || ticket.attendee_username}
                        </div>
                        <div className="text-xs text-ink-muted">
                          @{ticket.attendee_username} · {ticket.attendee_email}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-ink">
                        <div className="font-medium">{ticket.event_title}</div>
                        <div className="text-xs text-ink-muted tabular-nums">
                          Issued {formatEventShortDateTime(ticket.issued_at)}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-ink-muted">
                        {ticket.code}
                      </td>
                      <td className="px-6 py-4 text-ink tabular-nums">
                        {formatTicketPrice(ticket.unit_price, ticket.currency)}
                      </td>
                      <td className="px-6 py-4">
                        {ticket.is_checked_in ? (
                          <div className="space-y-1">
                            <CheckInBadge checkedIn />
                            {ticket.checked_in_at ? (
                              <div className="text-[11px] text-ink-muted tabular-nums">
                                {formatEventShortDateTime(ticket.checked_in_at)}
                                {ticket.checked_in_by_username
                                  ? ` by ${ticket.checked_in_by_username}`
                                  : ''}
                              </div>
                            ) : null}
                          </div>
                        ) : (
                          <CheckInBadge checkedIn={false} />
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-3">
                          <RowAction
                            icon={Eye}
                            label="View"
                            onClick={() => setViewTarget(ticket)}
                          />
                          {isSystemAdmin && !ticket.is_checked_in ? (
                            <RowAction
                              icon={Trash2}
                              label="Delete"
                              tone="danger"
                              onClick={() => setDeleteTarget(ticket)}
                            />
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Pagination page={page} count={data?.count ?? 0} onChange={setPage} />

      {viewTarget ? (
        <TicketDetailsModal
          ticket={viewTarget}
          onClose={() => setViewTarget(null)}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete ticket?"
          description={`Permanently delete ticket ${deleteTarget.code} for @${deleteTarget.attendee_username}?`}
          confirmLabel="Delete Ticket"
          successMessage={`Deleted ticket ${deleteTarget.code}.`}
          onConfirm={() => deleteTicket.mutateAsync(deleteTarget.id)}
          onClose={() => setDeleteTarget(null)}
          onResult={setFeedback}
        />
      ) : null}
    </div>
  );
}
