import { CalendarDays, Check, Copy, MapPin, QrCode, Ticket } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Pagination } from '../../../components/ui/Pagination';
import { Skeleton } from '../../../components/ui/Skeleton';
import { usePageState } from '../../../hooks/usePageState';
import { DateStub } from '../../events/components/DateStub';
import { formatEventShortDateTime } from '../../events/utils/formatters';
import { useMyTickets } from '../hooks/useMyTickets';

export function MyTicketsPage() {
  const navigate = useNavigate();
  const [page, setPage] = usePageState();
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const { data, isLoading, isError, error, refetch } = useMyTickets(page);
  const tickets = data?.results;
  const total = data?.count ?? 0;

  async function handleCopy(ticketId: number, code: string) {
    if (!navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(ticketId);
      setTimeout(() => setCopiedId((prev) => (prev === ticketId ? null : prev)), 2000);
    } catch {
      // Clipboard write may be blocked in non-HTTPS contexts.
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Tickets"
        description="Access your issued event passes and QR admission codes."
        actions={
          <div className="flex items-center gap-3">
            {total > 0 ? (
              <Badge variant="brand">
                {total} {total === 1 ? 'Ticket' : 'Tickets'}
              </Badge>
            ) : null}
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/attendee/events')}
            >
              Browse Events
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="rounded-2xl">
              <CardContent className="space-y-4 p-5">
                <div className="flex gap-4">
                  <Skeleton className="size-14 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                </div>
                <Skeleton className="h-9 w-full rounded-xl" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Unable to load your tickets"
          message={error.message}
          onRetry={() => void refetch()}
        />
      ) : !tickets || tickets.length === 0 ? (
        <Card className="rounded-2xl">
          <CardContent>
            <EmptyState
              icon={<Ticket className="w-5 h-5" aria-hidden="true" />}
              title="No tickets issued yet"
              description="Browse published events and complete a purchase to receive your digital QR passes."
              action={
                <Button onClick={() => navigate('/attendee/events')}>
                  Browse Events
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tickets.map((ticket) => (
            <Card
              key={ticket.id}
              className={`group flex flex-col overflow-hidden rounded-2xl border-l-4 transition-all duration-200 hover:shadow-lg hover:shadow-slate-900/5 ${
                ticket.is_checked_in
                  ? 'border-l-emerald-500'
                  : 'border-l-primary hover:border-primary'
              }`}
            >
              <div className="flex gap-4 p-5">
                <DateStub
                  date={ticket.starts_at}
                  className="ring-1 ring-outline-variant shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="min-w-[10rem] flex-1 text-base font-bold leading-snug text-ink sm:text-lg">
                      {ticket.event_title}
                    </h2>
                    <Badge
                      variant={ticket.is_checked_in ? 'success' : 'brand'}
                      className="shrink-0"
                    >
                      {ticket.is_checked_in ? 'Checked In' : 'Issued'}
                    </Badge>
                  </div>
                  <div className="space-y-1 text-xs">
                    <p className="flex items-center gap-1.5 font-medium text-brand tabular-nums">
                      <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{formatEventShortDateTime(ticket.starts_at)}</span>
                    </p>
                    <p className="flex items-center gap-1.5 text-ink-muted">
                      <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {ticket.venue_name} — {ticket.venue_address}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="ticket-tear mt-auto" />

              <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-low/45 px-5 py-3.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="truncate font-mono text-xs text-ink-muted max-w-[150px]">
                    {ticket.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy(ticket.id, ticket.code)}
                    aria-label="Copy ticket UUID"
                    className="inline-flex shrink-0 items-center justify-center rounded-md border border-outline-variant bg-surface-card p-1 text-ink-muted hover:text-ink hover:bg-surface-low transition-colors cursor-pointer"
                  >
                    {copiedId === ticket.id ? (
                      <Check
                        className="size-3.5 text-emerald-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="size-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <Link
                  to={`/attendee/tickets/${ticket.code}`}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    ticket.is_checked_in
                      ? 'bg-brand-soft text-brand hover:bg-primary hover:text-primary-foreground'
                      : 'bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover'
                  }`}
                >
                  <QrCode className="size-3.5" aria-hidden="true" />
                  <span>Show QR Pass</span>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination page={page} count={total} onChange={setPage} />
    </div>
  );
}
