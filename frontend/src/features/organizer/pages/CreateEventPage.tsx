import { useNavigate } from 'react-router-dom';

import { BackLink } from '../../../components/ui/BackLink';
import { Card, CardContent } from '../../../components/ui/Card';
import { PageHeader } from '../../../components/ui/PageHeader';
import { EventForm } from '../components/EventForm';
import { useCreateEvent } from '../hooks/useOrganizerEvents';
import type { EventWritePayload } from '../types';

export function CreateEventPage() {
  const navigate = useNavigate();
  const createEvent = useCreateEvent();

  async function handleCreate(payload: EventWritePayload) {
    const created = await createEvent.mutateAsync(payload);
    navigate(`/organizer/events/${created.slug}/edit`, {
      replace: true,
      state: { created: true },
    });
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <BackLink to="/organizer/events" label="Back to My Events" />

      <PageHeader
        title="Create Event"
        description="New events are created as drafts. You can review and publish once details are finalized."
      />

      <Card className="rounded-2xl shadow-2xs">
        <CardContent className="p-6 sm:p-8">
          <EventForm
            submitLabel="Create Draft Event"
            isSubmitting={createEvent.isPending}
            onSubmitPayload={handleCreate}
          />
        </CardContent>
      </Card>
    </div>
  );
}
