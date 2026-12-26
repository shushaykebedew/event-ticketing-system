import {
  Calendar,
  CheckCircle2,
  CreditCard,
  MapPin,
  ShieldAlert,
  Ticket,
} from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { BackLink } from '../../../components/ui/BackLink';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Toast } from '../../../components/ui/Toast';
import { getErrorMessage } from '../../../lib/api/errors';
import {
  formatEventDate,
  formatEventTimeRange,
  formatTicketPrice,
} from '../../events/utils/formatters';
import { CheckoutSteps } from '../components/CheckoutSteps';
import { useProcessSimulatedPayment } from '../hooks/usePurchases';
import type { PaymentAttempt, PaymentOutcome, Purchase } from '../types';

interface CheckoutLocationState {
  purchase?: Purchase;
}

export function CheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as CheckoutLocationState | null;
  const purchase = state?.purchase ?? null;

  const [outcome, setOutcome] = useState<PaymentOutcome>('succeeded');
  const [paymentResult, setPaymentResult] = useState<PaymentAttempt | null>(
    null,
  );
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const processPayment = useProcessSimulatedPayment();

  if (!purchase) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Checkout"
          description="Review your pending ticket purchase and complete simulated payment."
        />
        <Card>
          <CardContent>
            <EmptyState
              icon={<CreditCard className="w-5 h-5" aria-hidden="true" />}
              title="No active purchase selected"
              description="Select an event and ticket quantity first to start a purchase."
              action={
                <Button onClick={() => navigate('/attendee/events')}>
                  Browse Events
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  async function handleConfirmPayment() {
    if (!purchase || processPayment.isPending || paymentResult) {
      return;
    }

    setPaymentError(null);
    try {
      const attempt = await processPayment.mutateAsync({
        purchaseId: purchase.id,
        outcome,
      });
      setPaymentResult(attempt);
    } catch (error) {
      setPaymentError(
        getErrorMessage(
          error,
          'Unable to process simulated payment. Please try again.',
        ),
      );
    }
  }

  if (paymentResult?.purchase_status === 'succeeded') {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <CheckoutSteps current={3} />
        <Card className="border-t-4 border-t-primary">
          <CardContent className="text-center flex flex-col items-center gap-4 py-10">
            <div className="size-16 rounded-full bg-[#DCFCE7] text-[#14532D] flex items-center justify-center ring-8 ring-[#DCFCE7]/50">
              <CheckCircle2 className="size-8" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <Badge variant="success">Payment Succeeded</Badge>
              <h1 className="text-2xl font-semibold text-ink">
                Your tickets have been issued
              </h1>
              <p className="text-sm text-ink-muted max-w-md">
                {purchase.quantity}{' '}
                {purchase.quantity === 1 ? 'ticket has' : 'tickets have'} been
                issued for {purchase.event.title}.
              </p>
            </div>

            <div className="w-full rounded-lg border border-outline-variant bg-surface p-4 text-left space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted">Purchase ID</span>
                <span className="font-mono font-medium text-ink">
                  #{purchase.id}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted">Transaction Ref</span>
                <span className="min-w-0 break-all text-right font-mono text-xs text-ink">
                  {paymentResult.transaction_reference}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted">Tickets Issued</span>
                <span className="font-medium text-ink tabular-nums">
                  {purchase.quantity}
                </span>
              </div>
              <div className="flex justify-between gap-4 pt-2 border-t border-outline-variant">
                <span className="font-medium text-ink">Total Paid</span>
                <span className="font-semibold text-ink tabular-nums">
                  {formatTicketPrice(
                    purchase.total_amount,
                    purchase.event.currency,
                  )}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button
                onClick={() => navigate('/attendee/tickets')}
                leftIcon={<Ticket className="w-4 h-4" aria-hidden="true" />}
              >
                View My Tickets
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/attendee/events')}
              >
                Browse More Events
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (paymentResult?.purchase_status === 'failed') {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardContent className="text-center flex flex-col items-center gap-4 py-10">
            <div className="w-12 h-12 rounded-full bg-[#FEE2E2] text-[#7F1D1D] flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <Badge variant="danger">Payment Failed</Badge>
              <h1 className="text-2xl font-semibold text-ink">
                No tickets were issued
              </h1>
              <p className="text-sm text-ink-muted max-w-md">
                The simulated payment failed for purchase #{purchase.id}. No
                tickets were issued. Return to the event page to start a new
                purchase.
              </p>
            </div>

            <div className="w-full rounded-lg border border-outline-variant bg-surface p-4 text-left space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted">Purchase Status</span>
                <span className="font-medium text-[#B91C1C] capitalize">
                  {paymentResult.purchase_status}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted">Transaction Ref</span>
                <span className="min-w-0 break-all text-right font-mono text-xs text-ink">
                  {paymentResult.transaction_reference}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button
                onClick={() =>
                  navigate(`/events/${purchase.event.slug}`)
                }
              >
                Return to Event
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/attendee/events')}
              >
                Browse Events
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <BackLink
          to={`/events/${purchase.event.slug}`}
          label="Back to Event"
        />
      </div>

      <CheckoutSteps current={2} />

      <PageHeader
        title="Complete Simulated Payment"
        description="Review your server-calculated purchase summary and choose a simulated payment outcome."
        actions={<Badge variant="warning">Pending #{purchase.id}</Badge>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <Card className="lg:col-span-7">
          <CardHeader>
            <h2 className="text-base font-semibold text-ink">
              Simulated Payment Outcome
            </h2>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="text-sm text-ink-muted">
              Payments are simulated in this environment. Select the outcome to
              submit to the backend payment service.
            </p>

            <div className="space-y-3" role="radiogroup" aria-label="Payment outcome">
              <label
                className={`flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition-colors duration-120 ${
                  outcome === 'succeeded'
                    ? 'border-brand bg-brand-soft/40'
                    : 'border-outline-variant bg-surface-card hover:bg-surface-low'
                }`}
              >
                <input
                  type="radio"
                  name="payment-outcome"
                  value="succeeded"
                  checked={outcome === 'succeeded'}
                  onChange={() => setOutcome('succeeded')}
                  disabled={processPayment.isPending}
                  className="mt-1 text-brand focus:ring-brand"
                />
                <div>
                  <div className="text-sm font-semibold text-ink">
                    Simulate Successful Payment
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    Verifies remaining capacity under lock and issues{' '}
                    {purchase.quantity}{' '}
                    {purchase.quantity === 1 ? 'ticket' : 'tickets'}.
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition-colors duration-120 ${
                  outcome === 'failed'
                    ? 'border-[#B91C1C] bg-[#FEE2E2]/40'
                    : 'border-outline-variant bg-surface-card hover:bg-surface-low'
                }`}
              >
                <input
                  type="radio"
                  name="payment-outcome"
                  value="failed"
                  checked={outcome === 'failed'}
                  onChange={() => setOutcome('failed')}
                  disabled={processPayment.isPending}
                  className="mt-1 text-[#B91C1C] focus:ring-[#B91C1C]"
                />
                <div>
                  <div className="text-sm font-semibold text-ink">
                    Simulate Failed Payment
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    Records a failed payment attempt and marks the purchase as
                    failed with zero tickets issued.
                  </div>
                </div>
              </label>
            </div>

            {paymentError ? (
              <Toast variant="danger" message={paymentError} />
            ) : null}

            <Button
              size="lg"
              isLoading={processPayment.isPending}
              onClick={() => void handleConfirmPayment()}
              leftIcon={<CreditCard className="w-4 h-4" aria-hidden="true" />}
              className="w-full"
            >
              Submit Simulated Payment (
              {formatTicketPrice(
                purchase.total_amount,
                purchase.event.currency,
              )}
              )
            </Button>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-primary lg:col-span-5">
          <CardHeader>
            <h2 className="text-base font-semibold text-ink">
              Purchase Summary
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-ink">
                {purchase.event.title}
              </h3>
              <div className="mt-2 space-y-1.5 text-xs text-ink-muted">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">
                    {formatEventDate(purchase.event.starts_at)} ·{' '}
                    {formatEventTimeRange(
                      purchase.event.starts_at,
                      purchase.event.ends_at,
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{purchase.event.venue_name}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-outline-variant space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-muted">Unit Price</span>
                <span className="text-ink tabular-nums">
                  {formatTicketPrice(
                    purchase.unit_price,
                    purchase.event.currency,
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Quantity</span>
                <span className="text-ink tabular-nums">
                  × {purchase.quantity}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-outline-variant text-base font-semibold">
                <span className="text-ink">Total Amount</span>
                <span className="text-ink tabular-nums">
                  {formatTicketPrice(
                    purchase.total_amount,
                    purchase.event.currency,
                  )}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
