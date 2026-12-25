import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { QrCode, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../../components/ui/Card';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { formatEventShortDateTime } from '../../events/utils/formatters';
import { checkInTicketRequest } from '../api/checkinsApi';
import { AdmissionResultBanner } from '../components/AdmissionResultBanner';
import { QrScannerPanel } from '../components/QrScannerPanel';
import { useAssignedEvents } from '../hooks/useAssignedEvents';
import {
  manualCheckInSchema,
  type ManualCheckInFormValues,
} from '../schemas/checkinSchemas';
import type { AdmissionResult } from '../types';

export function DoorStaffCheckInPage() {
  const [latestResult, setLatestResult] = useState<AdmissionResult | null>(
    null,
  );
  const [resetSignal, setResetSignal] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();
  // Held in state, with the URL only remembering it across reloads: router
  // updates are deferred, so the camera could otherwise be re-armed while the
  // previous event was still selected.
  const [eventId, setEventId] = useState(searchParams.get('event'));
  const eventsQuery = useAssignedEvents();

  const events = eventsQuery.data ?? [];
  // With a single event on there is nothing to choose.
  const selectedEvent =
    events.find((event) => String(event.id) === eventId) ??
    (events.length === 1 ? events[0] : undefined);

  const checkInMutation = useMutation({
    mutationFn: checkInTicketRequest,
    onSuccess: setLatestResult,
  });

  const {
    register,
    handleSubmit,
    reset: resetForm,
    formState: { errors },
  } = useForm<ManualCheckInFormValues>({
    resolver: zodResolver(manualCheckInSchema),
    defaultValues: {
      ticket_code: '',
    },
  });

  function submitTicketCode(ticketCode: string) {
    if (checkInMutation.isPending || !selectedEvent) {
      return;
    }
    checkInMutation.mutate({ ticketCode, eventId: selectedEvent.id });
  }

  function handleResetForNext() {
    setLatestResult(null);
    resetForm({ ticket_code: '' });
    setResetSignal((prev) => prev + 1);
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader
        title="Gate Check-In Console"
        description="Scan attendee QR passes or enter a ticket UUID manually for single-use admission."
        actions={
          <Badge variant="brand">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Single-Use Enforcement</span>
          </Badge>
        }
      />

      {eventsQuery.isError ? (
        <ErrorState
          title="Unable to load events"
          message={eventsQuery.error.message}
          onRetry={() => void eventsQuery.refetch()}
        />
      ) : (
        <Card>
          <CardContent className="space-y-2">
            <Select
              label="Event at this door"
              value={selectedEvent ? String(selectedEvent.id) : ''}
              options={events.map((event) => ({
                value: String(event.id),
                label: `${event.title} · ${formatEventShortDateTime(event.starts_at)}`,
              }))}
              placeholder={
                eventsQuery.isLoading
                  ? 'Loading events...'
                  : 'Select an event to start checking in'
              }
              disabled={
                eventsQuery.isLoading ||
                checkInMutation.isPending ||
                events.length === 0
              }
              onChange={(nextId) => {
                setEventId(nextId);
                setSearchParams({ event: nextId }, { replace: true });
                handleResetForNext();
              }}
            />
            {eventsQuery.isSuccess && events.length === 0 ? (
              <p role="status" className="text-sm text-ink-muted">
                You are not assigned to any upcoming event. Ask an organizer to
                assign you.
              </p>
            ) : null}
          </CardContent>
        </Card>
      )}

      {latestResult ? (
        <AdmissionResultBanner
          result={latestResult}
          isRetrying={checkInMutation.isPending}
          onReset={handleResetForNext}
          onRetry={submitTicketCode}
        />
      ) : null}

      <QrScannerPanel
        isVerifying={checkInMutation.isPending}
        disabled={!selectedEvent}
        onDetectedTicketCode={submitTicketCode}
        resetSignal={resetSignal}
      />

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-brand" aria-hidden="true" />
            <h2 className="text-base font-semibold text-ink">
              Manual Ticket Code Entry
            </h2>
          </div>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit((values) =>
              submitTicketCode(values.ticket_code),
            )}
            noValidate
            className="flex flex-col sm:flex-row sm:items-start gap-3"
          >
            <div className="flex-1">
              <Input
                aria-label="Ticket UUID"
                placeholder="Paste or type ticket UUID..."
                disabled={checkInMutation.isPending || !selectedEvent}
                error={errors.ticket_code?.message}
                className="font-mono"
                {...register('ticket_code')}
              />
            </div>

            <Button
              type="submit"
              size="lg"
              isLoading={checkInMutation.isPending}
              disabled={!selectedEvent}
              className="sm:w-44 shrink-0"
            >
              Validate Ticket
            </Button>
          </form>
        </CardContent>
      </Card>

    </div>
  );
}
