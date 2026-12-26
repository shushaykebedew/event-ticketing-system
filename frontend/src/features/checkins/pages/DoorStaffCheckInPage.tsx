import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import {
  CalendarDays,
  Keyboard,
  MapPin,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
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
    <div className="max-w-5xl mx-auto space-y-6">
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
        <Card className="rounded-2xl shadow-2xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex-1">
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
              </div>

              {selectedEvent ? (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-outline-variant bg-surface-low/60 px-3.5 py-2.5 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <MapPin className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
                    <span>{selectedEvent.venue_name}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
                    <span>{formatEventShortDateTime(selectedEvent.starts_at)}</span>
                  </span>
                </div>
              ) : null}
            </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <QrScannerPanel
            isVerifying={checkInMutation.isPending}
            disabled={!selectedEvent}
            onDetectedTicketCode={submitTicketCode}
            resetSignal={resetSignal}
          />
        </div>

        <div className="lg:col-span-5 space-y-5">
          <Card className="rounded-2xl shadow-2xs">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Keyboard className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-ink">
                    Manual Ticket Code Entry
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Paste or type a 36-character ticket UUID.
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSubmit((values) =>
                  submitTicketCode(values.ticket_code),
                )}
                noValidate
                className="space-y-4"
              >
                <Input
                  aria-label="Ticket UUID"
                  placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                  disabled={checkInMutation.isPending || !selectedEvent}
                  error={errors.ticket_code?.message}
                  className="font-mono text-xs sm:text-sm"
                  {...register('ticket_code')}
                />

                <Button
                  type="submit"
                  size="lg"
                  isLoading={checkInMutation.isPending}
                  disabled={!selectedEvent}
                  className="w-full"
                >
                  Validate Ticket
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="rounded-2xl border border-outline-variant bg-surface-card p-5 space-y-3 text-xs text-ink-muted">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <QrCode className="w-4 h-4 text-brand" aria-hidden="true" />
              <span>Gate Verification Rules</span>
            </div>
            <ul className="space-y-2 leading-relaxed">
              <li>• Each ticket UUID can only be admitted once.</li>
              <li>• Tickets for other, cancelled, or ended events are refused.</li>
              <li>• Use camera scan, QR image upload, or manual UUID entry.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
