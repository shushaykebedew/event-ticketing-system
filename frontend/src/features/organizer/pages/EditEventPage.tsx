import { CalendarX2, ExternalLink, Eye, MoreHorizontal, Send, Ticket } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { BackLink } from '../../../components/ui/BackLink';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent } from '../../../components/ui/Card';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { Dropdown, type DropdownItem } from '../../../components/ui/Dropdown';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Skeleton } from '../../../components/ui/Skeleton';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import { EventStatusBadge } from '../../events/components/EventStatusBadge';
import { useEventDetail } from '../../events/hooks/useEventDetail';
import { EventForm } from '../components/EventForm';
import {
  useCancelEvent,
  usePublishEvent,
  useUpdateEvent,
} from '../hooks/useOrganizerEvents';
import type { EventWritePayload } from '../types';

interface EditLocationState {
  created?: boolean;
}

export function EditEventPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as EditLocationState | null;

  const { data: event, isLoading, isError, error, refetch } =
    useEventDetail(slug);
  const updateEvent = useUpdateEvent();
  const publishEvent = usePublishEvent();
  const cancelEvent = useCancelEvent();

  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(
    state?.created
      ? {
          variant: 'success',
          message:
            'Draft event created. Review the details below and publish when ready.',
        }
      : null,
  );

  async function handleUpdate(payload: EventWritePayload) {
    if (!event) {
      return;
    }

    setFeedback(null);
    const updated = await updateEvent.mutateAsync({
      slug: event.slug,
      payload,
    });

    setFeedback({
      variant: 'success',
      message: 'Event changes saved.',
    });

    if (updated.slug !== event.slug) {
      navigate(`/organizer/events/${updated.slug}/edit`, { replace: true });
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <BackLink to="/organizer/events" label="Back to My Events" />

      {isLoading ? (
        <Card>
          <CardContent className="space-y-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-48 w-full" />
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
            actions={(() => {
              const moreItems: DropdownItem[] = [
                {
                  label: 'View Event Overview',
                  icon: <Eye className="w-4 h-4" aria-hidden="true" />,
                  onSelect: () => navigate(`/organizer/events/${event.slug}`),
                },
                {
                  label: 'View Tickets',
                  icon: <Ticket className="w-4 h-4" aria-hidden="true" />,
                  onSelect: () =>
                    navigate(`/organizer/events/${event.slug}/tickets`),
                },
              ];
              if (event.status === 'published') {
                moreItems.push({
                  label: 'View Public Page',
                  icon: <ExternalLink className="w-4 h-4" aria-hidden="true" />,
                  onSelect: () => navigate(`/events/${event.slug}`),
                });
              }
              if (event.status !== 'cancelled') {
                moreItems.push({
                  label: 'Cancel Event',
                  icon: <CalendarX2 className="w-4 h-4" aria-hidden="true" />,
                  variant: 'danger',
                  separator: true,
                  onSelect: () => setCancelModalOpen(true),
                });
              }
              return (
                <div className="flex items-center gap-2.5">
                  <EventStatusBadge status={event.status} />
                  {event.status === 'draft' ? (
                    <Button
                      size="sm"
                      onClick={() => setPublishModalOpen(true)}
                      leftIcon={<Send className="w-3.5 h-3.5" aria-hidden="true" />}
                    >
                      Publish
                    </Button>
                  ) : null}
                  <Dropdown
                    align="right"
                    items={moreItems}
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
              );
            })()}
          />

          {feedback ? (
            <Toast
              variant={feedback.variant}
              message={feedback.message}
              onDismiss={() => setFeedback(null)}
            />
          ) : null}

          {event.status === 'cancelled' ? (
            <Toast
              variant="warning"
              message="Cancelled events cannot be edited."
            />
          ) : null}

          <Card>
            <CardContent>
              <EventForm
                key={`${event.id}-${event.updated_at}`}
                initialEvent={event}
                submitLabel="Save Changes"
                isSubmitting={updateEvent.isPending}
                disabled={event.status === 'cancelled'}
                onSubmitPayload={handleUpdate}
              />
            </CardContent>
          </Card>

          {publishModalOpen ? (
            <ConfirmDialog
              title="Publish event?"
              description={`Publishing "${event.title}" will make it visible on public discovery pages and open for ticket purchases.`}
              confirmLabel="Confirm Publish"
              confirmVariant="primary"
              successMessage={`"${event.title}" is now published and visible to attendees.`}
              onConfirm={() => publishEvent.mutateAsync(event.slug)}
              onClose={() => setPublishModalOpen(false)}
              onResult={setFeedback}
            />
          ) : null}

          {cancelModalOpen ? (
            <ConfirmDialog
              title="Cancel this event?"
              description={`Cancelling "${event.title}" will remove it from public discovery and prevent any further edits or ticket purchases.`}
              confirmLabel="Confirm Cancel"
              cancelLabel="Keep Event"
              successMessage={`"${event.title}" has been cancelled.`}
              onConfirm={() => cancelEvent.mutateAsync(event.slug)}
              onClose={() => setCancelModalOpen(false)}
              onResult={setFeedback}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
