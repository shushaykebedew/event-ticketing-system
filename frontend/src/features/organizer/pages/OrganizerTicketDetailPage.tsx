import {
  ArrowLeft,
  CalendarDays,
  Check,
  Copy,
  ExternalLink,
  Mail,
  Receipt,
  Ticket,
  Trash2,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../../components/ui/Card';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { DetailItem, DetailList } from '../../../components/ui/DetailList';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Skeleton } from '../../../components/ui/Skeleton';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import { useDeleteAdminTicket } from '../../admin/hooks/useAdminRecords';
import { useAuth } from '../../auth/hooks/useAuth';
import {
  formatEventShortDateTime,
  formatTicketPrice,
} from '../../events/utils/formatters';
import { CheckInBadge } from '../components/CheckInBadge';
import { useOrganizerTicket } from '../hooks/useOrganizerEvents';

export function OrganizerTicketDetailPage() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const parsedId = ticketId ? Number(ticketId) : NaN;
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const isSystemAdmin = Boolean(user?.is_staff);
  const backTo =
    (location.state as { backTo?: string } | null)?.backTo ?? '/organizer/tickets';

  const { data: ticket, isLoading, isError, error, refetch } =
    useOrganizerTicket(Number.isInteger(parsedId) && parsedId > 0 ? parsedId : undefined);
  const deleteTicket = useDeleteAdminTicket();

  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function handleCopyCode() {
    if (!ticket || !navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(ticket.code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-44" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardContent className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isError || !ticket) {
    return (
      <div className="space-y-6">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Tickets &amp; Attendees</span>
        </Link>
        <ErrorState
          title="Unable to load ticket"
          message={
            error?.message ??
            'The ticket could not be found or you do not have permission to view it.'
          }
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const fullName = [ticket.attendee_first_name, ticket.attendee_last_name]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Tickets &amp; Attendees</span>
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
              Ticket #{ticket.id}
            </h1>
            <CheckInBadge checkedIn={ticket.is_checked_in} />
          </div>
          <p className="text-sm text-ink-muted">
            {ticket.event_title} · Issued {formatEventShortDateTime(ticket.issued_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/organizer/events/${ticket.event_slug}`)}
            leftIcon={<ExternalLink className="w-4 h-4" aria-hidden="true" />}
          >
            View Event
          </Button>
          {isSystemAdmin && !ticket.is_checked_in ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              leftIcon={<Trash2 className="w-4 h-4" aria-hidden="true" />}
            >
              Delete Ticket
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-brand" aria-hidden="true" />
                <h2 className="text-base font-semibold text-ink">
                  Pass &amp; Purchase Reference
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
                    {ticket.code}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyCode}
                  leftIcon={
                    copied ? (
                      <Check
                        className="w-3.5 h-3.5 text-emerald-600"
                        aria-hidden="true"
                      />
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
                    to={`/organizer/events/${ticket.event_slug}`}
                    className="inline-flex items-center gap-1.5 text-brand hover:underline"
                  >
                    <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{ticket.event_title}</span>
                  </Link>
                </DetailItem>
                <DetailItem label="Ticket ID">#{ticket.id}</DetailItem>
                <DetailItem label="Purchase Reference">
                  <span className="inline-flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                    <span>#{ticket.purchase_id}</span>
                  </span>
                </DetailItem>
                <DetailItem label="Unit Price">
                  {formatTicketPrice(ticket.unit_price, ticket.currency)}
                </DetailItem>
                <DetailItem label="Issued At">
                  {formatEventShortDateTime(ticket.issued_at)}
                </DetailItem>
              </DetailList>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-ink">
                Gate Admission
              </h2>
            </CardHeader>
            <CardContent>
              <DetailList>
                <DetailItem label="Status">
                  <CheckInBadge checkedIn={ticket.is_checked_in} />
                </DetailItem>
                <DetailItem label="Admission">
                  {ticket.is_checked_in
                    ? 'Admitted at gate'
                    : 'Not yet checked in'}
                </DetailItem>
                {ticket.is_checked_in && ticket.checked_in_at ? (
                  <DetailItem label="Checked In At">
                    {formatEventShortDateTime(ticket.checked_in_at)}
                  </DetailItem>
                ) : null}
                {ticket.is_checked_in && ticket.checked_in_by_username ? (
                  <DetailItem label="Checked In By">
                    @{ticket.checked_in_by_username}
                  </DetailItem>
                ) : null}
              </DetailList>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-brand" aria-hidden="true" />
                <h2 className="text-base font-semibold text-ink">Attendee</h2>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-brand/10 text-brand flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-semibold text-ink break-words">
                    {fullName || `@${ticket.attendee_username}`}
                  </p>
                  <p className="text-xs text-ink-muted">
                    @{ticket.attendee_username}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-outline-variant/70 text-xs space-y-1">
                <p className="text-ink-muted">Email address</p>
                <p className="inline-flex items-center gap-1.5 font-medium text-ink break-all">
                  <Mail className="w-3.5 h-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                  <span>{ticket.attendee_email}</span>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {deleteOpen ? (
        <ConfirmDialog
          title="Delete ticket?"
          description={`Permanently delete ticket ${ticket.code} for @${ticket.attendee_username}?`}
          confirmLabel="Delete Ticket"
          successMessage={`Deleted ticket ${ticket.code}.`}
          onConfirm={async () => {
            await deleteTicket.mutateAsync(ticket.id);
            navigate(backTo, { replace: true });
          }}
          onClose={() => setDeleteOpen(false)}
          onResult={setFeedback}
        />
      ) : null}
    </div>
  );
}
