import {
  CalendarDays,
  Check,
  Copy,
  Download,
  MapPin,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { useRef, useState } from 'react';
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
  const [copied, setCopied] = useState(false);
  const { data: ticket, isLoading, error, refetch } = useMyTicket(code);
  const isError = error !== null && error.status !== 404;

  async function handleCopyCode() {
    if (!ticket || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(ticket.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard write may be blocked in non-HTTPS contexts.
    }
  }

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
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-4">
        <BackLink to="/attendee/tickets" label="Back to My Tickets" />
      </div>

      {isLoading ? (
        <Card className="rounded-3xl overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12">
            <div className="p-6 sm:p-8 space-y-4 md:col-span-7">
              <Skeleton className="h-6 w-36 rounded-full" />
              <Skeleton className="h-9 w-4/5" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
            <div className="border-t md:border-t-0 md:border-l border-outline-variant p-6 sm:p-8 flex flex-col items-center justify-center gap-4 md:col-span-5">
              <Skeleton className="size-48 rounded-2xl" />
              <Skeleton className="h-9 w-44 rounded-xl" />
            </div>
          </div>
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
        <div className="overflow-hidden rounded-3xl border border-outline-variant bg-surface-card shadow-xl shadow-slate-900/10">
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left pass stub: event & ticket metadata */}
            <div className="stage flex flex-col justify-between gap-6 p-6 sm:p-8 md:col-span-7">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="eyebrow !text-[#c4b8ff]">
                    Digital Admission Pass
                  </span>
                  <Badge variant={ticket.is_checked_in ? 'success' : 'brand'}>
                    {ticket.is_checked_in ? 'Checked In' : 'Issued'}
                  </Badge>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  {ticket.event_title}
                </h1>

                <div className="space-y-2.5 pt-1 text-xs sm:text-sm text-slate-200">
                  <div className="flex items-start gap-2.5">
                    <CalendarDays
                      className="w-4 h-4 shrink-0 mt-0.5 text-indigo-300"
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">
                      {formatEventDate(ticket.starts_at)} ·{' '}
                      {formatEventTimeRange(ticket.starts_at, ticket.ends_at)}
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin
                      className="w-4 h-4 shrink-0 mt-0.5 text-indigo-300"
                      aria-hidden="true"
                    />
                    <span>
                      {ticket.venue_name}, {ticket.venue_address}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-white/15">
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    Ticket Identifier
                  </span>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2">
                    <p className="font-mono text-xs font-medium text-white break-all select-all">
                      {ticket.code}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode()}
                      aria-label="Copy ticket UUID"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                          <span className="text-emerald-200">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="block text-slate-400">Issued At</span>
                    <span className="tabular-nums font-medium text-slate-100">
                      {formatEventDate(ticket.issued_at)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Admission</span>
                    <span className="font-medium text-slate-100">
                      {ticket.is_checked_in && ticket.checked_in_at
                        ? `Checked in (${formatEventDate(ticket.checked_in_at)})`
                        : 'Ready for entry'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right pass stub: QR code & download */}
            <div className="relative flex flex-col items-center justify-center gap-4 border-t border-dashed border-outline-variant bg-surface-card p-6 sm:p-8 md:col-span-5 md:border-t-0 md:border-l">
              <div className="rounded-2xl border border-outline-variant bg-white p-4 shadow-xs">
                <QRCodeSVG
                  value={ticket.code}
                  size={192}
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
                className="w-full max-w-[224px]"
              >
                Download QR Code
              </Button>

              <div className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted max-w-[224px]">
                <ShieldCheck className="w-4 h-4 shrink-0 text-brand" aria-hidden="true" />
                <span>Single-use entry verified at the gate.</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
