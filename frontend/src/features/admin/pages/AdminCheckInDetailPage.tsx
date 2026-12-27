import {
  ArrowLeft,
  CalendarDays,
  Check,
  Copy,
  ExternalLink,
  Mail,
  RotateCcw,
  TicketCheck,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../../components/ui/Card';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { DetailItem, DetailList } from '../../../components/ui/DetailList';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Skeleton } from '../../../components/ui/Skeleton';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import { formatEventShortDateTime } from '../../events/utils/formatters';
import { useAdminCheckIn, useDeleteAdminCheckIn } from '../hooks/useAdminRecords';

export function AdminCheckInDetailPage() {
  const { checkInId } = useParams<{ checkInId: string }>();
  const parsedId = checkInId ? Number(checkInId) : NaN;
  const navigate = useNavigate();

  const {
    data: record,
    isLoading,
    isError,
    error,
    refetch,
  } = useAdminCheckIn(
    Number.isInteger(parsedId) && parsedId > 0 ? parsedId : undefined,
  );
  const deleteCheckIn = useDeleteAdminCheckIn();

  const [copied, setCopied] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function handleCopyCode() {
    if (!record || !navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(record.ticket_code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-48" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardContent className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3">
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isError || !record) {
    return (
      <div className="space-y-6">
        <Link
          to="/organizer/operations?tab=checkins"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Check-ins</span>
        </Link>
        <ErrorState
          title="Unable to load check-in record"
          message={
            error?.message ??
            'The check-in record could not be found or you do not have permission to view it.'
          }
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/organizer/operations?tab=checkins"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Check-ins</span>
        </Link>
      </div>

      {feedback ? (
        <Toast
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Check-In #{record.id}
            </h1>
            <Badge variant="success">Admitted</Badge>
          </div>
          <p className="text-sm text-ink-muted">
            {record.event_title} · {formatEventShortDateTime(record.checked_in_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/organizer/tickets/${record.ticket_id}`)}
            leftIcon={<ExternalLink className="w-4 h-4" aria-hidden="true" />}
          >
            View Ticket
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setRevokeOpen(true)}
            leftIcon={<RotateCcw className="w-4 h-4" aria-hidden="true" />}
          >
            Revoke Check-In
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TicketCheck className="w-4 h-4 text-brand" aria-hidden="true" />
              <h2 className="text-base font-semibold text-ink">
                Admission &amp; Ticket Reference
              </h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-outline-variant bg-surface-low/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                  Ticket UUID
                </p>
                <p className="mt-0.5 font-mono text-sm text-ink break-all">
                  {record.ticket_code}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyCode}
                leftIcon={
                  copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )
                }
              >
                {copied ? 'Copied' : 'Copy UUID'}
              </Button>
            </div>

            <DetailList>
              <DetailItem label="Event" wide>
                <Link
                  to={`/organizer/events/${record.event_slug}`}
                  className="inline-flex items-center gap-1.5 text-brand hover:underline"
                >
                  <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{record.event_title}</span>
                </Link>
              </DetailItem>
              <DetailItem label="Record ID">#{record.id}</DetailItem>
              <DetailItem label="Ticket ID">
                <Link
                  to={`/organizer/tickets/${record.ticket_id}`}
                  className="text-brand hover:underline"
                >
                  #{record.ticket_id}
                </Link>
              </DetailItem>
              <DetailItem label="Checked In By">
                @{record.checked_in_by_username}
              </DetailItem>
              <DetailItem label="Timestamp">
                {formatEventShortDateTime(record.checked_in_at)}
              </DetailItem>
            </DetailList>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-brand" aria-hidden="true" />
              <h2 className="text-base font-semibold text-ink">Attendee</h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand/10 text-brand flex items-center justify-center shrink-0">
                <User className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink truncate">
                  @{record.attendee_username}
                </p>
                <p className="text-xs text-ink-muted">Ticket Holder</p>
              </div>
            </div>

            <div className="pt-3 border-t border-outline-variant/70 text-xs space-y-1">
              <p className="text-ink-muted">Email address</p>
              <p className="inline-flex items-center gap-1.5 font-medium text-ink break-all">
                <Mail className="w-3.5 h-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                <span>{record.attendee_email}</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {revokeOpen ? (
        <ConfirmDialog
          title="Revoke check-in record?"
          description={`Revoking check-in #${record.id} will allow ticket ${record.ticket_code} to be scanned again.`}
          confirmLabel="Revoke Check-In"
          successMessage={`Revoked check-in #${record.id}.`}
          onConfirm={async () => {
            await deleteCheckIn.mutateAsync(record.id);
            navigate('/organizer/operations?tab=checkins', { replace: true });
          }}
          onClose={() => setRevokeOpen(false)}
          onResult={setFeedback}
        />
      ) : null}
    </div>
  );
}
