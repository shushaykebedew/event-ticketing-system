import { Calendar, Download, MapPin, ShieldCheck, Ticket } from 'lucide-react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { BackLink } from '../../../components/ui/BackLink';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Skeleton } from '../../../components/ui/Skeleton';
import {
  formatEventDate,
  formatEventTimeRange,
} from '../../events/utils/formatters';
import { useMyTicket } from '../hooks/useMyTickets';

export function TicketDetailPage() {
  const { code = '' } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const { data: ticket, isLoading, error, refetch } = useMyTicket(code);
  const isError = error !== null && error.status !== 404;

  function handleDownloadQr() {
    const canvas = qrCanvasRef.current;
    if (!canvas || !ticket) {
      return;
    }
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `ticket-${ticket.code}.png`;
    link.click();
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <BackLink to="/attendee/tickets" label="Back to My Tickets" />
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-52 w-52 mx-auto" />
            <Skeleton className="h-4 w-3/4 mx-auto" />
          </CardContent>
        </Card>
      ) : isError && !ticket ? (
        <ErrorState
          title="Unable to load ticket"
          message={error.message}
          onRetry={() => void refetch()}
        />
      ) : !ticket ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Ticket className="w-5 h-5" aria-hidden="true" />}
              title="Ticket not found"
              description="This ticket does not belong to your account or could not be found."
              action={
                <Button onClick={() => navigate('/attendee/tickets')}>
                  Return to My Tickets
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-outline-variant bg-surface-card shadow-2xl shadow-primary/15">
          <div className="stage space-y-4 p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <span className="eyebrow !text-[#c4b8ff]">Digital Admission Pass</span>
              <Badge variant={ticket.is_checked_in ? 'success' : 'brand'}>
                {ticket.is_checked_in ? 'Checked In' : 'Issued'}
              </Badge>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {ticket.event_title}
            </h1>

            <div className="space-y-1.5 text-xs sm:text-sm text-slate-200">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  {formatEventDate(ticket.starts_at)} ·{' '}
                  {formatEventTimeRange(ticket.starts_at, ticket.ends_at)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {ticket.venue_name}, {ticket.venue_address}
                </span>
              </div>
            </div>
          </div>

          <div className="ticket-tear" />

          <div className="p-6 sm:p-8 flex flex-col items-center gap-5">
            <div className="rounded-2xl border-2 border-primary bg-white p-4">
              <QRCodeSVG
                value={ticket.code}
                size={208}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#0F172A"
                title={`QR code for ticket ${ticket.code}`}
              />
              <QRCodeCanvas
                ref={qrCanvasRef}
                value={ticket.code}
                size={256}
                level="M"
                marginSize={2}
                bgColor="#FFFFFF"
                fgColor="#0F172A"
                className="hidden"
                aria-hidden="true"
              />
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadQr}
              leftIcon={<Download className="w-4 h-4" aria-hidden="true" />}
            >
              Download QR Code
            </Button>

            <div className="text-center space-y-1.5 w-full">
              <span className="block text-xs font-medium text-ink-muted">
                Ticket Identifier
              </span>
              <p className="font-mono text-xs sm:text-sm font-medium text-ink break-all select-all bg-surface-low rounded-lg px-3 py-2 border border-outline-variant">
                {ticket.code}
              </p>
            </div>

            <div className="w-full pt-4 border-t border-outline-variant space-y-2 text-xs text-ink-muted">
              <div className="flex justify-between gap-4">
                <span>Issued At</span>
                <span className="tabular-nums text-ink">
                  {formatEventDate(ticket.issued_at)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Check-in Status</span>
                <span className="text-ink font-medium">
                  {ticket.is_checked_in && ticket.checked_in_at
                    ? `Checked in (${formatEventDate(ticket.checked_in_at)})`
                    : 'Not yet checked in'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-ink-muted pt-1">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Gate admission validity is verified by door staff on the server.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
