import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  Mail,
  Receipt,
  Ticket,
  Trash2,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { Badge, type BadgeVariant } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../../components/ui/Card';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { DetailItem, DetailList } from '../../../components/ui/DetailList';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Skeleton } from '../../../components/ui/Skeleton';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import {
  formatEventShortDateTime,
  formatTicketPrice,
} from '../../events/utils/formatters';
import { useAdminPurchase, useDeleteAdminPurchase } from '../hooks/useAdminRecords';
import type { AdminPurchase } from '../types';

const PURCHASE_BADGE: Record<AdminPurchase['status'], BadgeVariant> = {
  succeeded: 'success',
  pending: 'warning',
  failed: 'danger',
};

export function AdminPurchaseDetailPage() {
  const { purchaseId } = useParams<{ purchaseId: string }>();
  const parsedId = purchaseId ? Number(purchaseId) : NaN;
  const navigate = useNavigate();

  const {
    data: purchase,
    isLoading,
    isError,
    error,
    refetch,
  } = useAdminPurchase(
    Number.isInteger(parsedId) && parsedId > 0 ? parsedId : undefined,
  );
  const deletePurchase = useDeleteAdminPurchase();

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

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
              <Skeleton className="h-32 w-full" />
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

  if (isError || !purchase) {
    return (
      <div className="space-y-6">
        <Link
          to="/organizer/operations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Purchases &amp; Check-ins</span>
        </Link>
        <ErrorState
          title="Unable to load purchase"
          message={
            error?.message ??
            'The purchase record could not be found or you do not have permission to view it.'
          }
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const canDelete = purchase.status !== 'succeeded' && purchase.tickets_count === 0;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/organizer/operations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Purchases &amp; Check-ins</span>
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
              Purchase #{purchase.id}
            </h1>
            <Badge variant={PURCHASE_BADGE[purchase.status]} className="capitalize">
              {purchase.status}
            </Badge>
          </div>
          <p className="text-sm text-ink-muted">
            {purchase.event_title} · Created {formatEventShortDateTime(purchase.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/organizer/events/${purchase.event_slug}`)}
            leftIcon={<ExternalLink className="w-4 h-4" aria-hidden="true" />}
          >
            View Event
          </Button>
          {canDelete ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              leftIcon={<Trash2 className="w-4 h-4" aria-hidden="true" />}
            >
              Delete Purchase
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-brand" aria-hidden="true" />
              <h2 className="text-base font-semibold text-ink">
                Order &amp; Payment Summary
              </h2>
            </div>
          </CardHeader>
          <CardContent>
            <DetailList>
              <DetailItem label="Event" wide>
                <Link
                  to={`/organizer/events/${purchase.event_slug}`}
                  className="inline-flex items-center gap-1.5 text-brand hover:underline"
                >
                  <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{purchase.event_title}</span>
                </Link>
              </DetailItem>
              <DetailItem label="Quantity">{purchase.quantity}</DetailItem>
              <DetailItem label="Tickets Issued">
                <span className="inline-flex items-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                  <span>{purchase.tickets_count}</span>
                </span>
              </DetailItem>
              <DetailItem label="Unit Price">
                {formatTicketPrice(purchase.unit_price, purchase.event_currency)}
              </DetailItem>
              <DetailItem label="Total Amount">
                {formatTicketPrice(purchase.total_amount, purchase.event_currency)}
              </DetailItem>
              <DetailItem label="Created At">
                {formatEventShortDateTime(purchase.created_at)}
              </DetailItem>
              <DetailItem label="Last Updated">
                {formatEventShortDateTime(purchase.updated_at)}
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
                  @{purchase.attendee_username}
                </p>
                <p className="text-xs text-ink-muted">
                  Attendee #{purchase.attendee_id}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-outline-variant/70 text-xs space-y-1">
              <p className="text-ink-muted">Email address</p>
              <p className="inline-flex items-center gap-1.5 font-medium text-ink break-all">
                <Mail className="w-3.5 h-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                <span>{purchase.attendee_email}</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {deleteOpen ? (
        <ConfirmDialog
          title="Delete purchase record?"
          description={`Permanently delete ${purchase.status} purchase #${purchase.id} for @${purchase.attendee_username}?`}
          confirmLabel="Delete Purchase"
          successMessage={`Deleted purchase #${purchase.id}.`}
          onConfirm={async () => {
            await deletePurchase.mutateAsync(purchase.id);
            navigate('/organizer/operations', { replace: true });
          }}
          onClose={() => setDeleteOpen(false)}
          onResult={setFeedback}
        />
      ) : null}
    </div>
  );
}
