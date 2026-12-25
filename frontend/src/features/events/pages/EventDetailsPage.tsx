import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { Toast } from '../../../components/ui/Toast';
import { useAuth } from '../../auth/hooks/useAuth';
import { useCreatePurchase } from '../../purchases/hooks/usePurchases';
import { useEventDetail } from '../hooks/useEventDetail';
import {
  formatEventDate,
  formatEventTimeRange,
  formatTicketPrice,
} from '../utils/formatters';

export function EventDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { data: event, isLoading, isError, error, refetch } = useEventDetail(slug);
  const createPurchase = useCreatePurchase();
  const [quantity, setQuantity] = useState<number>(1);
  const [quantityError, setQuantityError] = useState<string | null>(null);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);

  function updateQuantity(nextValue: number, maxCapacity: number) {
    setPurchaseError(null);
    if (!Number.isInteger(nextValue) || nextValue < 1) {
      setQuantity(1);
      setQuantityError('Quantity must be at least 1.');
      return;
    }
    if (nextValue > maxCapacity) {
      setQuantity(maxCapacity);
      setQuantityError(\`Quantity cannot exceed event capacity (\${maxCapacity}).\`);
      return;
    }
    setQuantityError(null);
    setQuantity(nextValue);
  }

  async function handleStartPurchase() {
    if (!event) return;
    setPurchaseError(null);
    if (!isAuthenticated || !user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (user.role !== 'attendee') {
      setPurchaseError('Only attendee accounts can purchase tickets. Sign in with an attendee account to continue.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > event.ticket_quantity) {
      setQuantityError(\`Enter a whole number between 1 and \${event.ticket_quantity}.\`);
      return;
    }
    try {
      const purchase = await createPurchase.mutateAsync({ event_id: event.id, quantity });
      navigate('/attendee/checkout', { state: { purchase } });
    } catch (err) {
      setPurchaseError(err instanceof Error ? err.message : 'Unable to create purchase. Please try again.');
    }
  }

  const isPublished = event?.status === 'published';
  const artVariant = ['event-art', 'event-art event-art--teal', 'event-art event-art--orange', 'event-art event-art--blue'][(event?.id ?? 0) % 4];

  return (
    <main className="mx-auto w-full max-w-[1320px] flex-1 px-5 py-8 sm:px-8 sm:py-10">
      <Link to="/events" className="mb-7 inline-flex items-center gap-2 text-xs font-bold text-ink-muted transition-colors hover:text-brand">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to events
      </Link>

      {isLoading ? (
        <div className="grid animate-pulse grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7"><div className="h-72 rounded-[24px] bg-slate-200" /><div className="h-8 w-3/4 rounded-lg bg-slate-200" /><div className="h-28 rounded-2xl bg-slate-100" /></div>
          <div className="h-[420px] rounded-[24px] bg-slate-200 lg:col-span-5" />
        </div>
      ) : isError && error.status === 404 ? (
        <div className="rounded-[24px] border border-outline-variant bg-white px-6 py-16 text-center shadow-sm">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand"><Ticket className="h-6 w-6" aria-hidden="true" /></span>
          <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink">Event not found</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">This event may have been unpublished, removed, or the link may be incorrect.</p>
          <Link to="/events" className="mt-6 inline-flex h-11 items-center rounded-xl bg-brand px-5 text-xs font-extrabold text-white hover:bg-brand-hover">Browse published events</Link>
        </div>
      ) : isError ? (
        <div role="alert" className="flex flex-col justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /><div><h1 className="text-sm font-bold">Unable to load event details</h1><p className="mt-1 text-sm">{error.message}</p></div></div>
          <button type="button" onClick={() => void refetch()} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-xs font-bold"><RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again</button>
        </div>
      ) : event ? (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col gap-7 lg:col-span-7">
            <div className={\`\${artVariant} min-h-[280px] rounded-[24px] p-7 sm:min-h-[340px] sm:p-10\`}>
              <span className="rounded-full border border-white/30 bg-white/15 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.15em] text-white backdrop-blur">Event experience</span>
              <div className="mt-auto max-w-xl"><p className="mb-2 text-xs font-bold uppercase tracking-[.15em] text-white/70">Presented by {event.organizer_username}</p><h1 className="event-art-label text-3xl leading-tight sm:text-5xl">{event.title}</h1></div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className={\`rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.08em] \${isPublished ? 'bg-[#e8f7f1] text-[#167b5c]' : 'bg-[#fff5e4] text-[#a66a16]'}\`}>{event.status}</span>
              <span className="text-xs font-semibold text-ink-muted">Organized by {event.organizer_username}</span>
            </div>
            <div className="grid grid-cols-1 gap-3 rounded-[20px] border border-outline-variant bg-white p-5 shadow-sm sm:grid-cols-2">
              <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-brand-soft text-brand"><CalendarDays className="h-4 w-4" aria-hidden="true" /></span><div><p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Date & time</p><p className="mt-1.5 text-sm font-bold text-ink">{formatEventDate(event.starts_at)}</p><p className="mt-1 text-xs text-ink-muted">{formatEventTimeRange(event.starts_at, event.ends_at)}</p><p className="mt-1 text-xs text-ink-muted">Ends {formatEventDate(event.ends_at)}</p></div></div>
              <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-[#e8f7f3] text-[#16866e]"><MapPin className="h-4 w-4" aria-hidden="true" /></span><div><p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Location</p><p className="mt-1.5 text-sm font-bold text-ink">{event.venue_name}</p><p className="mt-1 text-xs leading-5 text-ink-muted">{event.venue_address}</p></div></div>
            </div>
            <section className="rounded-[20px] border border-outline-variant bg-white p-6 shadow-sm sm:p-7">
              <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-brand">The experience</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-.045em] text-ink">About this event</h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-ink-muted">{event.description}</p>
            </section>
          </div>

          <aside className="sticky top-24 flex flex-col gap-5 rounded-[24px] border border-outline-variant bg-white p-6 shadow-[0_14px_45px_rgba(25,23,42,.07)] sm:p-7 lg:col-span-5">
            <div className="flex items-start justify-between gap-4 border-b border-outline-variant pb-5">
              <div><p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-ink-muted">Ticket price</p><p className="mt-1 font-display text-3xl font-extrabold tracking-[-.055em] text-ink tabular-nums">{formatTicketPrice(event.ticket_price, event.currency)}</p><p className="mt-1 text-xs text-ink-muted">Per admission</p></div>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-surface px-3 py-2 text-[10px] font-bold text-ink-muted"><Users className="h-3.5 w-3.5" aria-hidden="true" /> Capacity {event.ticket_quantity}</span>
            </div>

            {!isPublished ? <Toast variant="warning" message="This event is not currently published for ticket purchases." /> : null}

            <div className="rounded-2xl bg-surface p-4">
              <div className="flex items-center justify-between gap-3"><div><label htmlFor="ticket-quantity-input" className="text-sm font-extrabold text-ink">Tickets</label><p className="mt-1 text-[11px] text-ink-muted">Choose your quantity</p></div><div className="flex items-center gap-2">
                <button type="button" aria-label="Decrease quantity" disabled={!isPublished || createPurchase.isPending || quantity <= 1} onClick={() => updateQuantity(quantity - 1, event.ticket_quantity)} className="grid h-9 w-9 place-items-center rounded-xl border border-outline-variant bg-white text-ink transition-colors hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"><Minus className="h-4 w-4" aria-hidden="true" /></button>
                <input id="ticket-quantity-input" type="number" min={1} max={event.ticket_quantity} disabled={!isPublished || createPurchase.isPending} value={quantity} onChange={(e) => { const parsed = Number.parseInt(e.target.value, 10); updateQuantity(Number.isNaN(parsed) ? 0 : parsed, event.ticket_quantity); }} className="h-9 w-12 rounded-xl border border-outline-variant bg-white text-center text-sm font-extrabold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10" />
                <button type="button" aria-label="Increase quantity" disabled={!isPublished || createPurchase.isPending || quantity >= event.ticket_quantity} onClick={() => updateQuantity(quantity + 1, event.ticket_quantity)} className="grid h-9 w-9 place-items-center rounded-xl border border-outline-variant bg-white text-ink transition-colors hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"><Plus className="h-4 w-4" aria-hidden="true" /></button>
              </div></div>
              {quantityError ? <p className="mt-3 text-xs font-semibold text-red-600">{quantityError}</p> : null}
            </div>

            {purchaseError ? <Toast variant="danger" message={purchaseError} /> : null}
            <Button size="lg" disabled={!isPublished || Boolean(quantityError)} isLoading={createPurchase.isPending} onClick={() => void handleStartPurchase()} leftIcon={<Ticket className="h-4 w-4" aria-hidden="true" />} className="w-full">
              {isAuthenticated ? 'Continue to checkout' : 'Sign in to purchase'}
            </Button>
            <div className="flex items-start gap-2.5 rounded-xl bg-[#f5f3ff] p-3.5 text-[11px] leading-5 text-[#6551b5]"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />Live inventory and final pricing are verified securely by the server during purchase.</div>
          </aside>
        </div>
      ) : null}
    </main>
  );
}
