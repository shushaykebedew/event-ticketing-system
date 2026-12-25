import { Calendar, MapPin, QrCode, Ticket } from 'lucide-react';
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
import { formatEventShortDateTime } from '../../events/utils/formatters';
import { useMyTickets } from '../hooks/useMyTickets';

export function MyTicketsPage() {
  const navigate = useNavigate();
  const [page, setPage] = usePageState();
  const { data, isLoading, isError, error, refetch } = useMyTickets(page);
  const tickets = data?.results;
  const total = data?.count ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Tickets"
        description="Access your issued event passes and QR admission codes."
        actions={
          total > 0 ? (
            <Badge variant="brand">
              {total} {total === 1 ? 'Ticket' : 'Tickets'}
            </Badge>
          ) : null
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="space-y-4">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-8 w-full" />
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
        <Card>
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
              className="hover:border-brand transition-colors duration-120"
            >
              <CardContent className="flex flex-col justify-between gap-4 h-full">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand tabular-nums">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{formatEventShortDateTime(ticket.starts_at)}</span>
                    </span>
                    <Badge variant={ticket.is_checked_in ? 'success' : 'brand'}>
                      {ticket.is_checked_in ? 'Checked In' : 'Issued'}
                    </Badge>
                  </div>

                  <h2 className="text-base font-semibold text-ink">
                    {ticket.event_title}
                  </h2>

                  <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {ticket.venue_name} — {ticket.venue_address}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-ink-muted truncate">
                    {ticket.code}
                  </span>
                  <Link
                    to={`/attendee/tickets/${ticket.code}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline shrink-0"
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Show QR Pass</span>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Pagination page={page} count={total} onChange={setPage} />
    </div>
  );
}
