import { ArrowRight, Minus, Plus, Ticket, Users } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent } from '../../../components/ui/Card';
import { InputControl } from '../../../components/ui/Input';
import { Label } from '../../../components/ui/Label';
import { Toast } from '../../../components/ui/Toast';
import type { PublicEvent } from '../types';
import { formatTicketPrice } from '../utils/formatters';

interface EventTicketPanelProps {
  event: PublicEvent;
  quantity: number;
  quantityError: string | null;
  purchaseError: string | null;
  unavailableReason: string | null;
  isAuthenticated: boolean;
  isPending: boolean;
  onQuantityChange: (quantity: number) => void;
  onPurchase: () => void;
}

export function EventTicketPanel({
  event, quantity, quantityError, purchaseError, unavailableReason, isAuthenticated, isPending, onQuantityChange, onPurchase,
}: EventTicketPanelProps) {
  const canPurchase = unavailableReason === null;
  const unitPrice = Number(event.ticket_price);
  const estimatedTotal = Number.isFinite(unitPrice) ? formatTicketPrice(unitPrice * quantity, event.currency) : '—';

  return (
    <Card className="overflow-hidden border-t-4 border-t-primary">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-ink-muted">Tickets</h2>
            <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
              <span className="font-display text-3xl font-bold tracking-tight text-ink tabular-nums sm:text-4xl">{formatTicketPrice(event.ticket_price, event.currency)}</span>
              <span className="text-xs text-ink-muted">/ person</span>
            </div>
          </div>
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"><Ticket className="size-5" aria-hidden="true" /></span>
        </div>
        <p className="flex items-center gap-2 text-xs text-ink-muted"><Users className="size-4" aria-hidden="true" /> {event.tickets_available.toLocaleString()} left</p>

        <div className="ticket-tear -mx-5 sm:-mx-6" />

        {unavailableReason && <Toast variant="warning" message={unavailableReason} />}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface px-3.5 py-3">
          <Label htmlFor="ticket-quantity-input" className="text-sm font-medium tracking-normal text-ink">Quantity</Label>
          <div className="flex items-center gap-1.5">
            <Button variant="subtle" size="icon" className="size-9" aria-label="Decrease quantity" disabled={!canPurchase || isPending || quantity <= 1} onClick={() => onQuantityChange(quantity - 1)}><Minus className="size-4" aria-hidden="true" /></Button>
            <InputControl
              id="ticket-quantity-input"
              type="number"
              min={1}
              max={event.tickets_available}
              disabled={!canPurchase || isPending}
              value={quantity}
              aria-invalid={Boolean(quantityError)}
              aria-describedby={quantityError ? 'ticket-quantity-error' : undefined}
              onChange={(e) => onQuantityChange(Number.parseInt(e.target.value, 10))}
              className="h-9 w-12 appearance-none bg-transparent px-1 text-center font-semibold tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <Button variant="subtle" size="icon" className="size-9" aria-label="Increase quantity" disabled={!canPurchase || isPending || quantity >= event.tickets_available} onClick={() => onQuantityChange(quantity + 1)}><Plus className="size-4" aria-hidden="true" /></Button>
          </div>
        </div>
        {quantityError && <p id="ticket-quantity-error" className="text-xs text-red-700">{quantityError}</p>}
        {purchaseError && <Toast variant="danger" message={purchaseError} />}

        <div className="flex items-baseline justify-between gap-3 pt-1">
          <span className="text-sm font-medium text-ink-muted">Estimated total</span>
          <span className="text-xl font-semibold tracking-tight text-ink tabular-nums">{estimatedTotal}</span>
        </div>
        <div className="space-y-2.5">
          <Button
            size="lg"
            disabled={!canPurchase || Boolean(quantityError)}
            isLoading={isPending}
            onClick={onPurchase}
            rightIcon={<ArrowRight className="size-4" aria-hidden="true" />}
            className="h-12 w-full"
          >
            {!canPurchase ? 'Unavailable' : isAuthenticated ? 'Continue to checkout' : 'Sign in to purchase'}
          </Button>
          {canPurchase && <p className="text-center text-xs leading-relaxed text-ink-muted">Final price and availability are confirmed at checkout.</p>}
        </div>
      </CardContent>
    </Card>
  );
}
