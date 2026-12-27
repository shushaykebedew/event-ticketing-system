import {
  CalendarDays,
  CalendarX2,
  ExternalLink,
  MapPin,
  MoreHorizontal,
  Pencil,
  Send,
  Ticket,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { BackLink } from '../../../components/ui/BackLink';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent } from '../../../components/ui/Card';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { DetailItem, DetailList } from '../../../components/ui/DetailList';
import { Dropdown, type DropdownItem } from '../../../components/ui/Dropdown';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Skeleton } from '../../../components/ui/Skeleton';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import { useAuth } from '../../auth/hooks/useAuth';
import { EventCover } from '../../events/components/EventCover';
import { EventStatusBadge } from '../../events/components/EventStatusBadge';
import { useEventDetail } from '../../events/hooks/useEventDetail';
import {
  formatEventDate,
  formatEventTimeRange,
  formatTicketPrice,
} from '../../events/utils/formatters';
import { CapacityBar } from '../components/CapacityBar';
import { DoorStaffModal } from '../components/DoorStaffModal';
import {
  useCancelEvent,
  useDeleteEvent,
  usePublishEvent,
} from '../hooks/useOrganizerEvents';

export function OrganizerEventDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSystemAdmin = Boolean(user?.is_staff);

  const { data: event, isLoading, isError, error, refetch } =
    useEventDetail(slug);
  const publishEvent = usePublishEvent();
  const cancelEvent = useCancelEvent();
  const deleteEvent = useDeleteEvent();

  const [staffOpen, setStaffOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const soldCount = event
    ? Math.max(0, event.ticket_quantity - event.tickets_available)
    : 0;

  function buildMoreActions(): DropdownItem[] {
    if (!event) {
      return [];
    }
    const items: DropdownItem[] = [];
    if (event.status !== 'cancelled') {
      items.push({
        label: 'Edit Event',
        icon: <Pencil className="w-4 h-4" aria-hidden="true" />,
        onSelect: () => navigate(`/organizer/events/${event.slug}/edit`),
      });
      items.push({
        label: 'Manage Door Staff',
        icon: <UserCheck className="w-4 h-4" aria-hidden="true" />,
        onSelect: () => setStaffOpen(true),
      });
    }
    items.push({
      label: 'View Tickets',
      icon: <Ticket className="w-4 h-4" aria-hidden="true" />,
      onSelect: () => navigate(`/organizer/events/${event.slug}/tickets`),
    });
    if (event.status === 'published') {
      items.push({
        label: 'View Public Page',
        icon: <ExternalLink className="w-4 h-4" aria-hidden="true" />,
        onSelect: () => navigate(`/events/${event.slug}`),
      });
    }
    if (event.status !== 'cancelled') {
      items.push({
        label: 'Cancel Event',
        icon: <CalendarX2 className="w-4 h-4" aria-hidden="true" />,
        variant: 'danger',
        separator: true,
        onSelect: () => setCancelOpen(true),
      });
    }
    items.push({
      label: 'Delete Event',
      icon: <Trash2 className="w-4 h-4" aria-hidden="true" />,
      variant: 'danger',
      separator: event.status === 'cancelled',
      onSelect: () => setDeleteOpen(true),
    });
    return items;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <BackLink
        to="/organizer/events"
        label={isSystemAdmin ? 'Back to All Events' : 'Back to My Events'}
      />

      {feedback ? (
        <Toast
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      {isLoading ? (
        <Card className="rounded-2xl">
          <CardContent className="p-6 sm:p-8 space-y-5">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="aspect-video max-h-[300px] w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </CardContent>
        </Card>
      ) : isError ? (
        <ErrorState
          title="Unable to load event"
          message={error.message}
          onRetry={error.status === 404 ? undefined : () => void refetch()}
        />
      ) : event ? (
        <>
          <PageHeader
            title={event.title}
            description={`/${event.slug}`}
            actions={
              <div className="flex items-center gap-2.5">
                <EventStatusBadge status={event.status} />
                {event.status === 'draft' ? (
                  <Button
                    size="sm"
                    onClick={() => setPublishOpen(true)}
                    leftIcon={<Send className="w-3.5 h-3.5" aria-hidden="true" />}
                  >
                    Publish
                  </Button>
                ) : event.status === 'published' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      navigate(`/organizer/events/${event.slug}/edit`)
                    }
                    leftIcon={<Pencil className="w-3.5 h-3.5" aria-hidden="true" />}
                  >
                    Edit Event
                  </Button>
                ) : null}
                <Dropdown
                  align="right"
                  items={buildMoreActions()}
                  trigger={
                    <button
                      type="button"
                      aria-label="More event actions"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-outline-variant bg-surface-card text-ink-muted hover:bg-surface-low hover:text-ink transition-colors cursor-pointer"
                    >
                      <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                    </button>
                  }
                />
              </div>
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <Card className="overflow-hidden rounded-2xl shadow-2xs lg:col-span-8">
              {event.cover_image ? (
                <div className="border-b border-outline-variant bg-surface-low/40 p-5">
                  <EventCover
                    src={event.cover_image}
                    eager
                    className="aspect-video max-h-[300px] w-full rounded-xl"
                  />
                </div>
              ) : null}

              <CardContent className="p-6 space-y-6">
                <DetailList>
                  <DetailItem label="Organizer">
                    @{event.organizer_username}
                  </DetailItem>
                  <DetailItem label="Published At">
                    {event.published_at
                      ? formatEventDate(event.published_at)
                      : 'Not published yet'}
                  </DetailItem>
                  <DetailItem label="Date & Time">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays
                        className="w-3.5 h-3.5 text-brand shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {formatEventDate(event.starts_at)} ·{' '}
                        {formatEventTimeRange(event.starts_at, event.ends_at)}
                      </span>
                    </span>
                  </DetailItem>
                  <DetailItem label="Venue">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin
                        className="w-3.5 h-3.5 text-brand shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {event.venue_name} — {event.venue_address}
                      </span>
                    </span>
                  </DetailItem>
                  <DetailItem label="Description" wide>
                    <p className="whitespace-pre-line leading-relaxed text-ink-muted">
                      {event.description}
                    </p>
                  </DetailItem>
                </DetailList>
              </CardContent>
            </Card>

            <div className="space-y-5 lg:col-span-4">
              <Card className="rounded-2xl shadow-2xs">
                <CardContent className="p-5 space-y-4">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Ticket Price
                    </span>
                    <p className="mt-1 text-2xl font-bold text-ink tabular-nums">
                      {formatTicketPrice(event.ticket_price, event.currency)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-outline-variant/60 space-y-2">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Sold / Capacity
                    </span>
                    <CapacityBar
                      sold={soldCount}
                      capacity={event.ticket_quantity}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl shadow-2xs">
                <CardContent className="p-5 space-y-2.5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
                    Quick Actions
                  </span>
                  {event.status !== 'cancelled' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => setStaffOpen(true)}
                      leftIcon={<UserCheck className="w-4 h-4" aria-hidden="true" />}
                    >
                      Manage Door Staff
                    </Button>
                  ) : null}
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() =>
                      navigate(`/organizer/events/${event.slug}/tickets`)
                    }
                    leftIcon={<Ticket className="w-4 h-4" aria-hidden="true" />}
                  >
                    View Tickets &amp; Attendees
                  </Button>
                  {event.status === 'published' ? (
                    <Link
                      to={`/events/${event.slug}`}
                      className="inline-flex h-8 w-full items-center gap-2 rounded-xl border border-outline-variant bg-surface-card px-3 text-xs font-semibold text-brand hover:bg-surface-low"
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      <span>Open Public Page</span>
                    </Link>
                  ) : null}
                </CardContent>
              </Card>
            </div>
          </div>

          {staffOpen ? (
            <DoorStaffModal
              event={event}
              onClose={() => setStaffOpen(false)}
              onSaved={(message) => {
                setStaffOpen(false);
                setFeedback({ variant: 'success', message });
              }}
            />
          ) : null}

          {publishOpen ? (
            <ConfirmDialog
              title="Publish event?"
              description={`Publishing "${event.title}" will make it visible on public discovery pages and open for ticket purchases.`}
              confirmLabel="Confirm Publish"
              confirmVariant="primary"
              successMessage={`"${event.title}" is now published and visible to attendees.`}
              onConfirm={async () => {
                await publishEvent.mutateAsync(event.slug);
                void refetch();
              }}
              onClose={() => setPublishOpen(false)}
              onResult={setFeedback}
            />
          ) : null}

          {cancelOpen ? (
            <ConfirmDialog
              title="Cancel event?"
              description={`Cancelling "${event.title}" removes it from public discovery and disables further editing or ticket purchases.`}
              confirmLabel="Confirm Cancel"
              cancelLabel="Keep Event"
              successMessage={`"${event.title}" has been cancelled.`}
              onConfirm={async () => {
                await cancelEvent.mutateAsync(event.slug);
                void refetch();
              }}
              onClose={() => setCancelOpen(false)}
              onResult={setFeedback}
            />
          ) : null}

          {deleteOpen ? (
            <ConfirmDialog
              title="Delete event?"
              description={`Are you sure you want to permanently delete "${event.title}"? Events with existing purchases or issued tickets cannot be deleted.`}
              confirmLabel="Delete Event"
              successMessage={`Deleted event "${event.title}".`}
              onConfirm={async () => {
                await deleteEvent.mutateAsync(event.slug);
                navigate('/organizer/events', { replace: true });
              }}
              onClose={() => setDeleteOpen(false)}
              onResult={setFeedback}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
