import {
  Calendar,
  MapPin,
  Minus,
  Plus,
  Ticket,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { BackLink } from '../../../components/ui/BackLink';
import { Button } from '../../../components/ui/Button';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Toast } from '../../../components/ui/Toast';
import { getErrorMessage } from '../../../lib/api/errors';
import { useAuth } from '../../auth/hooks/useAuth';
import { useCreatePurchase } from '../../purchases/hooks/usePurchases';
import { useEventDetail } from '../hooks/useEventDetail';
import {
  formatEventDate,
  formatEventTimeRange,
  formatTicketPrice,
  hasEventEnded,
} from '../utils/formatters';

export function EventDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { data: event, isLoading, isError, error, refetch } =
    useEventDetail(slug);
  const createPurchase = useCreatePurchase();

  const [quantity, setQuantity] = useState<number>(1);
  const [quantityError, setQuantityError] = useState<string | null>(null);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);

  function updateQuantity(nextValue: number, available: number) {
    setPurchaseError(null);
    if (!Number.isInteger(nextValue) || nextValue < 1) {
      setQuantity(1);
      setQuantityError('Quantity must be at least 1.');
      return;
    }
    if (nextValue > available) {
      setQuantity(available);
      setQuantityError(`Only ${available} left for this event.`);
      return;
    }
    setQuantityError(null);
    setQuantity(nextValue);
  }

  async function handleStartPurchase() {
    if (!event) {
      return;
    }

    setPurchaseError(null);

    if (!isAuthenticated || !user) {
      navigate('/login', { state: { from: location } });
      return;
    }

    if (user.role !== 'attendee') {
      setPurchaseError(
        'Only attendee accounts can purchase tickets. Sign in with an attendee account to continue.',
      );
      return;
    }

    try {
      const purchase = await createPurchase.mutateAsync({
        event_id: event.id,
        quantity,
      });
      navigate('/attendee/checkout', { state: { purchase } });
    } catch (error) {
      setPurchaseError(
        getErrorMessage(error, 'Unable to create purchase. Please try again.'),
      );
    }
  }

  const unavailableReason = !event
    ? null
    : event.status !== 'published'
      ? 'This event is not currently published for ticket purchases.'
      : hasEventEnded(event.ends_at)
        ? 'This event has already ended.'
        : event.tickets_available < 1
          ? 'Sold out. No tickets are left for this event.'
          : null;
  const isOnSale = unavailableReason === null;

  return (
    <>
      <div className="mb-6">
        <BackLink to="/events" label="Back to Events" />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 space-y-6">
            <div className="h-8 w-3/4 rounded bg-slate-200" />
            <div className="h-28 rounded-lg bg-slate-200" />
            <div className="h-40 rounded-lg bg-slate-100" />
          </div>
          <div className="lg:col-span-5 h-64 rounded-xl bg-slate-200" />
        </div>
      ) : isError && error.status === 404 ? (
        <div className="rounded-xl border border-outline-variant bg-surface-card p-12 text-center flex flex-col items-center gap-3">
          <Ticket className="w-8 h-8 text-ink-muted" aria-hidden="true" />
          <h1 className="text-xl font-semibold text-ink">Event not found</h1>
          <p className="text-sm text-ink-muted max-w-md">
            This event may have been unpublished, removed, or the link may be
            incorrect.
          </p>
          <Link
            to="/events"
            className="mt-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover"
          >
            Browse published events
          </Link>
        </div>
      ) : isError ? (
        <ErrorState
          title="Unable to load event details"
          message={error.message}
          onRetry={() => void refetch()}
        />
      ) : event ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 flex flex-col gap-8">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center rounded-full bg-[#DCFCE7] text-[#14532D] px-2.5 py-0.5 text-xs font-medium capitalize">
                  {event.status}
                </span>
                <span className="text-xs font-medium text-ink-muted">
                  Organized by {event.organizer_username}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink text-balance">
                {event.title}
              </h1>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 rounded-lg bg-surface-card border border-outline-variant">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium text-ink-muted">
                    Date &amp; Time
                  </span>
                  <span className="text-sm font-semibold text-ink tabular-nums">
                    {formatEventDate(event.starts_at)}
                  </span>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {formatEventTimeRange(event.starts_at, event.ends_at)}
                  </span>
                  <span className="text-xs text-ink-muted tabular-nums">
                    Ends {formatEventDate(event.ends_at)}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium text-ink-muted">
                    Venue &amp; Location
                  </span>
                  <span className="text-sm font-semibold text-ink">
                    {event.venue_name}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {event.venue_address}
                  </span>
                </div>
              </div>
            </div>

            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold text-ink">
                About this event
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-ink-muted whitespace-pre-line">
                {event.description}
              </p>
            </section>
          </div>

          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-surface-card border border-outline-variant rounded-xl p-6 shadow-xs flex flex-col gap-5">
            <div className="flex items-center justify-between pb-4 border-b border-outline-variant">
              <div className="flex flex-col">
                <span className="text-xs font-medium text-ink-muted">
                  Ticket Price
                </span>
                <span className="text-2xl font-bold text-ink tabular-nums">
                  {formatTicketPrice(event.ticket_price, event.currency)}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-low border border-outline-variant px-3 py-1 text-xs font-medium text-ink-muted tabular-nums">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{event.tickets_available} left</span>
              </span>
            </div>

            {unavailableReason ? (
              <Toast variant="warning" message={unavailableReason} />
            ) : null}

            <div className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface p-3.5">
              <div className="flex flex-col">
                <label
                  htmlFor="ticket-quantity-input"
                  className="text-sm font-medium text-ink"
                >
                  Quantity
                </label>
                <span className="text-xs text-ink-muted">
                  Final total is confirmed by the server
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={
                    !isOnSale ||
                    createPurchase.isPending ||
                    quantity <= 1
                  }
                  onClick={() =>
                    updateQuantity(quantity - 1, event.tickets_available)
                  }
                  className="w-8 h-8 rounded-lg border border-outline-variant bg-surface-card flex items-center justify-center text-ink hover:bg-surface-low disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <input
                  id="ticket-quantity-input"
                  type="number"
                  min={1}
                  max={event.tickets_available}
                  disabled={!isOnSale || createPurchase.isPending}
                  value={quantity}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    updateQuantity(
                      Number.isNaN(parsed) ? 0 : parsed,
                      event.tickets_available,
                    );
                  }}
                  className="w-16 text-center rounded-lg border border-outline-variant bg-surface-card py-1.5 text-sm font-medium text-ink tabular-nums focus:border-brand focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={
                    !isOnSale ||
                    createPurchase.isPending ||
                    quantity >= event.tickets_available
                  }
                  onClick={() =>
                    updateQuantity(quantity + 1, event.tickets_available)
                  }
                  className="w-8 h-8 rounded-lg border border-outline-variant bg-surface-card flex items-center justify-center text-ink hover:bg-surface-low disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {quantityError ? (
              <p className="text-[13px] text-[#B91C1C]">{quantityError}</p>
            ) : null}

            {purchaseError ? (
              <Toast variant="danger" message={purchaseError} />
            ) : null}

            <Button
              size="lg"
              disabled={!isOnSale || Boolean(quantityError)}
              isLoading={createPurchase.isPending}
              onClick={() => void handleStartPurchase()}
              leftIcon={<Ticket className="w-4 h-4" aria-hidden="true" />}
              className="w-full"
            >
              {isAuthenticated
                ? 'Continue to Checkout'
                : 'Sign In to Purchase'}
            </Button>

            <p className="text-xs text-ink-muted text-center">
              Live inventory is verified atomically on the server during
              purchase and payment.
            </p>
          </aside>
        </div>
      ) : null}
    </>
  );
}
