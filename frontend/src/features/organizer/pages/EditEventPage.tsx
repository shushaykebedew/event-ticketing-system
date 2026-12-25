import { ArrowLeft, Send, Users, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { Badge, type BadgeVariant } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent } from '../../../components/ui/Card';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Modal } from '../../../components/ui/Modal';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Skeleton } from '../../../components/ui/Skeleton';
import { Toast } from '../../../components/ui/Toast';
import type { EventStatus } from '../../events/types';
import { EventForm } from '../components/EventForm';
import {
  useCancelEvent,
  useOrganizerEvent,
  usePublishEvent,
  useUpdateEvent,
} from '../hooks/useOrganizerEvents';
import type { EventWritePayload } from '../types';

const STATUS_BADGE: Record<EventStatus, BadgeVariant> = {
  published: 'success',
  draft: 'warning',
  cancelled: 'danger',
};

interface EditLocationState {
  created?: boolean;
}

export function EditEventPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as EditLocationState | null;

  const { data: event, isLoading, isError, error, refetch } =
    useOrganizerEvent(slug);
  const updateEvent = useUpdateEvent();
  const publishEvent = usePublishEvent();
  const cancelEvent = useCancelEvent();

  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(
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

  async function handlePublish() {
    if (!event || publishEvent.isPending) {
      return;
    }

    setFeedback(null);
    try {
      const published = await publishEvent.mutateAsync(event.slug);
      setPublishModalOpen(false);
      setFeedback({
        variant: 'success',
        message: `"${published.title}" is now published and visible to attendees.`,
      });
    } catch (err) {
      setPublishModalOpen(false);
      setFeedback({
        variant: 'danger',
        message:
          err instanceof Error ? err.message : 'Unable to publish event.',
      });
    }
  }

  async function handleCancel() {
    if (!event || cancelEvent.isPending) {
      return;
    }

    setFeedback(null);
    try {
      const cancelled = await cancelEvent.mutateAsync(event.slug);
      setCancelModalOpen(false);
      setFeedback({
        variant: 'success',
        message: `"${cancelled.title}" has been cancelled.`,
      });
    } catch (err) {
      setCancelModalOpen(false);
      setFeedback({
        variant: 'danger',
        message:
          err instanceof Error ? err.message : 'Unable to cancel event.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/organizer/events"
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to My Events</span>
        </Link>
      </div>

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
            description={`Slug: /${event.slug}`}
            actions={
              <div className="flex items-center gap-3">
                <Badge variant={STATUS_BADGE[event.status]}>
                  <span className="capitalize">{event.status}</span>
                </Badge>
                {event.status === 'draft' ? (
                  <Button
                    size="sm"
                    onClick={() => setPublishModalOpen(true)}
                    leftIcon={<Send className="w-3.5 h-3.5" aria-hidden="true" />}
                  >
                    Publish Event
                  </Button>
                ) : null}
                {event.status === 'published' ? (
                  <Link
                    to={`/events/${event.slug}`}
                    className="text-xs font-medium text-brand hover:underline"
                  >
                    View Public Page
                  </Link>
                ) : null}
                <Link
                  to={`/organizer/events/${event.slug}/tickets`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink hover:underline"
                >
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Attendees</span>
                </Link>
                {event.status !== 'cancelled' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCancelModalOpen(true)}
                    leftIcon={
                      <XCircle
                        className="w-3.5 h-3.5 text-[#B91C1C]"
                        aria-hidden="true"
                      />
                    }
                    className="text-[#B91C1C] border-[#FCA5A5] hover:bg-rose-50"
                  >
                    Cancel Event
                  </Button>
                ) : null}
              </div>
            }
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

          <Modal
            isOpen={publishModalOpen}
            onClose={() => {
              if (!publishEvent.isPending) {
                setPublishModalOpen(false);
              }
            }}
            title="Publish event?"
            description={`Publishing "${event.title}" will make it visible on public discovery pages and open for ticket purchases.`}
          >
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={publishEvent.isPending}
                onClick={() => setPublishModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                isLoading={publishEvent.isPending}
                onClick={() => void handlePublish()}
              >
                Confirm Publish
              </Button>
            </div>
          </Modal>

          <Modal
            isOpen={cancelModalOpen}
            onClose={() => {
              if (!cancelEvent.isPending) {
                setCancelModalOpen(false);
              }
            }}
            title="Cancel this event?"
            description={`Cancelling "${event.title}" will remove it from public discovery and prevent any further edits or ticket purchases.`}
          >
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={cancelEvent.isPending}
                onClick={() => setCancelModalOpen(false)}
              >
                Keep Event
              </Button>
              <Button
                variant="danger"
                isLoading={cancelEvent.isPending}
                onClick={() => void handleCancel()}
              >
                Confirm Cancel
              </Button>
            </div>
          </Modal>
        </>
      ) : null}
    </div>
  );
}
