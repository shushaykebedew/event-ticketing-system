import { Eye, Search, Ticket, Trash2, Users, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Modal } from '../../../components/ui/Modal';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select, type SelectOption } from '../../../components/ui/Select';
import { Skeleton } from '../../../components/ui/Skeleton';
import { Toast } from '../../../components/ui/Toast';
import { useAuth } from '../../auth/hooks/useAuth';
import {
  formatEventShortDateTime,
  formatTicketPrice,
} from '../../events/utils/formatters';
import {
  useDeleteAdminTicket,
  useMyEvents,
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
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);

  const { data: myEvents } = useMyEvents();
  const {
    data: tickets,
    isLoading,
    isError,
    error,
    refetch,
  } = useOrganizerTickets(selectedEventSlug || undefined);
  const deleteTicket = useDeleteAdminTicket();

  const filteredTickets = useMemo(() => {
    if (!tickets) {
      return [];
    }

    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (checkInFilter === 'checked_in' && !ticket.is_checked_in) {
        return false;
      }
      if (checkInFilter === 'not_checked_in' && ticket.is_checked_in) {
        return false;
      }
      if (!q) {
        return true;
      }

      const fullName =
        `${ticket.attendee_first_name} ${ticket.attendee_last_name}`.toLowerCase();
      return (
        ticket.attendee_username.toLowerCase().includes(q) ||
        ticket.attendee_email.toLowerCase().includes(q) ||
        fullName.includes(q) ||
        ticket.code.toLowerCase().includes(q) ||
        ticket.event_title.toLowerCase().includes(q)
      );
    });
  }, [tickets, searchQuery, checkInFilter]);

  const checkedInTotal =
    tickets?.filter((t) => t.is_checked_in).length ?? 0;

  const eventOptions: SelectOption[] = useMemo(() => {
    const base: SelectOption[] = [{ value: '', label: 'All My Events' }];
    if (!myEvents) {
      return base;
    }
    return [
      ...base,
      ...myEvents.map((ev) => ({ value: ev.slug, label: ev.title })),
    ];
  }, [myEvents]);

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
          tickets ? (
            <div className="flex items-center gap-2">
              <Badge variant="brand">
                <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tickets.length} Issued</span>
              </Badge>
              <Badge variant="success">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{checkedInTotal} Checked In</span>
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
        <div className="flex-1 bg-surface-card border border-outline-variant rounded-lg px-3 py-1.5 flex items-center gap-2">
          <Search className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by attendee name, username, email, or ticket UUID..."
            aria-label="Search tickets and attendees"
            className="w-full py-1 bg-transparent text-sm text-ink placeholder:text-slate-400 focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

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
        <Card>
          <CardContent className="space-y-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <ErrorState
          title="Unable to load tickets and attendees"
          message={error.message}
          onRetry={() => void refetch()}
        />
      ) : filteredTickets.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Ticket className="w-5 h-5" aria-hidden="true" />}
              title="No matching tickets found"
              description={
                tickets && tickets.length > 0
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
                {filteredTickets.map((ticket) => {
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
                            <Badge variant="success">Checked In</Badge>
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
                          <Badge variant="neutral">Not Checked In</Badge>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setViewTarget(ticket)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink hover:underline cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>View</span>
                          </button>
                          {isSystemAdmin && !ticket.is_checked_in ? (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(ticket)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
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

      <Modal
        isOpen={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title="Ticket Details"
        description={viewTarget ? `Ticket UUID: ${viewTarget.code}` : undefined}
      >
        {viewTarget ? (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-surface-low p-4 border border-outline-variant">
              <div>
                <dt className="text-xs text-ink-muted">Ticket ID</dt>
                <dd className="font-mono font-medium text-ink">
                  #{viewTarget.id}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Purchase ID</dt>
                <dd className="font-mono font-medium text-ink">
                  #{viewTarget.purchase_id}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Attendee</dt>
                <dd className="font-medium text-ink">
                  @{viewTarget.attendee_username}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Email</dt>
                <dd className="font-medium text-ink break-all">
                  {viewTarget.attendee_email}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Event</dt>
                <dd className="font-medium text-ink">
                  {viewTarget.event_title}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Unit Price</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {formatTicketPrice(
                    viewTarget.unit_price,
                    viewTarget.currency,
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Issued At</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {formatEventShortDateTime(viewTarget.issued_at)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Check-In</dt>
                <dd className="mt-1">
                  {viewTarget.is_checked_in ? (
                    <Badge variant="success">Checked In</Badge>
                  ) : (
                    <Badge variant="neutral">Not Checked In</Badge>
                  )}
                </dd>
              </div>
            </dl>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setViewTarget(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteTicket.isPending) {
            setDeleteTarget(null);
          }
        }}
        title="Delete ticket?"
        description={
          deleteTarget
            ? `Permanently delete ticket ${deleteTarget.code} for @${deleteTarget.attendee_username}?`
            : undefined
        }
      >
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={deleteTicket.isPending}
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            isLoading={deleteTicket.isPending}
            onClick={async () => {
              if (!deleteTarget || deleteTicket.isPending) {
                return;
              }
              setFeedback(null);
              try {
                await deleteTicket.mutateAsync(deleteTarget.id);
                setFeedback({
                  variant: 'success',
                  message: `Deleted ticket ${deleteTarget.code}.`,
                });
                setDeleteTarget(null);
              } catch (err) {
                setDeleteTarget(null);
                setFeedback({
                  variant: 'danger',
                  message:
                    err instanceof Error
                      ? err.message
                      : 'Unable to delete ticket.',
                });
              }
            }}
          >
            Delete Ticket
          </Button>
        </div>
      </Modal>
    </div>
  );
}
