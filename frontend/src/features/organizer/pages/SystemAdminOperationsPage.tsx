import { Eye, QrCode, Receipt, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Badge, type BadgeVariant } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Modal } from '../../../components/ui/Modal';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Skeleton } from '../../../components/ui/Skeleton';
import { Toast } from '../../../components/ui/Toast';
import { ApiClientError } from '../../../lib/api/errors';
import {
  formatEventShortDateTime,
  formatTicketPrice,
} from '../../events/utils/formatters';
import {
  useAdminCheckIns,
  useAdminPurchases,
  useDeleteAdminCheckIn,
  useDeleteAdminPurchase,
} from '../hooks/useOrganizerEvents';
import type { AdminCheckIn, AdminPurchase } from '../types';

type OperationsTab = 'purchases' | 'checkins';

const PURCHASE_BADGE: Record<AdminPurchase['status'], BadgeVariant> = {
  succeeded: 'success',
  pending: 'warning',
  failed: 'danger',
};

export function SystemAdminOperationsPage() {
  const [activeTab, setActiveTab] = useState<OperationsTab>('purchases');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewPurchase, setViewPurchase] = useState<AdminPurchase | null>(null);
  const [deletePurchaseTarget, setDeletePurchaseTarget] =
    useState<AdminPurchase | null>(null);
  const [viewCheckIn, setViewCheckIn] = useState<AdminCheckIn | null>(null);
  const [deleteCheckInTarget, setDeleteCheckInTarget] =
    useState<AdminCheckIn | null>(null);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);

  const purchasesQuery = useAdminPurchases();
  const checkInsQuery = useAdminCheckIns();
  const deletePurchase = useDeleteAdminPurchase();
  const deleteCheckIn = useDeleteAdminCheckIn();

  const filteredPurchases = useMemo(() => {
    const items = purchasesQuery.data ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return items;
    }
    return items.filter(
      (p) =>
        p.attendee_username.toLowerCase().includes(q) ||
        p.attendee_email.toLowerCase().includes(q) ||
        p.event_title.toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q) ||
        String(p.id).includes(q),
    );
  }, [purchasesQuery.data, searchQuery]);

  const filteredCheckIns = useMemo(() => {
    const items = checkInsQuery.data ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return items;
    }
    return items.filter(
      (c) =>
        c.ticket_code.toLowerCase().includes(q) ||
        c.attendee_username.toLowerCase().includes(q) ||
        c.event_title.toLowerCase().includes(q) ||
        c.checked_in_by_username.toLowerCase().includes(q),
    );
  }, [checkInsQuery.data, searchQuery]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchases & Check-ins"
        description="System Admin: Inspect all ticket purchases and gate check-in records across the platform."
      />

      {feedback ? (
        <Toast
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div
          role="tablist"
          aria-label="System operations sections"
          className="flex items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'purchases'}
            onClick={() => setActiveTab('purchases')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'purchases'
                ? 'bg-navy text-white'
                : 'bg-surface-card border border-outline-variant text-ink-muted hover:text-ink'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Purchases ({purchasesQuery.data?.length ?? 0})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'checkins'}
            onClick={() => setActiveTab('checkins')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'checkins'
                ? 'bg-navy text-white'
                : 'bg-surface-card border border-outline-variant text-ink-muted hover:text-ink'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Check-ins ({checkInsQuery.data?.length ?? 0})</span>
          </button>
        </div>

        <div className="flex-1 max-w-md bg-surface-card border border-outline-variant rounded-lg px-3 py-1.5 flex items-center gap-2">
          <Search className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === 'purchases'
                ? 'Search purchases by attendee, event, or ID...'
                : 'Search check-ins by ticket UUID, attendee, or staff...'
            }
            aria-label="Search system operations"
            className="w-full py-1 bg-transparent text-sm text-ink placeholder:text-slate-400 focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {activeTab === 'purchases' ? (
        purchasesQuery.isLoading ? (
          <Card>
            <CardContent className="space-y-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </CardContent>
          </Card>
        ) : purchasesQuery.isError ? (
          <ErrorState
            title="Unable to load purchases"
            message={purchasesQuery.error.message}
            onRetry={() => void purchasesQuery.refetch()}
          />
        ) : filteredPurchases.length === 0 ? (
          <Card>
            <CardContent>
              <EmptyState
                icon={<Receipt className="w-5 h-5" aria-hidden="true" />}
                title="No purchases found"
                description="No purchase records match your current search."
              />
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-outline-variant bg-surface-low text-xs font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3">Purchase</th>
                    <th className="px-6 py-3">Attendee</th>
                    <th className="px-6 py-3">Event</th>
                    <th className="px-6 py-3">Total</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filteredPurchases.map((p) => (
                    <tr key={p.id} className="hover:bg-surface-low/50">
                      <td className="px-6 py-4 font-mono text-xs text-ink">
                        <div>#{p.id}</div>
                        <div className="text-ink-muted tabular-nums">
                          {p.quantity} ×{' '}
                          {formatTicketPrice(p.unit_price, p.event_currency)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-ink">
                          @{p.attendee_username}
                        </div>
                        <div className="text-xs text-ink-muted">
                          {p.attendee_email}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-ink">
                        <div className="font-medium">{p.event_title}</div>
                        <div className="text-xs text-ink-muted tabular-nums">
                          {formatEventShortDateTime(p.created_at)}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-ink tabular-nums">
                        {formatTicketPrice(p.total_amount, p.event_currency)}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={PURCHASE_BADGE[p.status]}>
                          <span className="capitalize">{p.status}</span>
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setViewPurchase(p)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink hover:underline cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>View</span>
                          </button>
                          {p.status !== 'succeeded' && p.tickets_count === 0 ? (
                            <button
                              type="button"
                              onClick={() => setDeletePurchaseTarget(p)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : checkInsQuery.isLoading ? (
        <Card>
          <CardContent className="space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : checkInsQuery.isError ? (
        <ErrorState
          title="Unable to load check-ins"
          message={checkInsQuery.error.message}
          onRetry={() => void checkInsQuery.refetch()}
        />
      ) : filteredCheckIns.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<QrCode className="w-5 h-5" aria-hidden="true" />}
              title="No check-ins found"
              description="No gate check-in records match your current search."
            />
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-outline-variant bg-surface-low text-xs font-medium text-ink-muted">
                <tr>
                  <th className="px-6 py-3">Ticket Code</th>
                  <th className="px-6 py-3">Attendee</th>
                  <th className="px-6 py-3">Event</th>
                  <th className="px-6 py-3">Checked In By</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredCheckIns.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-low/50">
                    <td className="px-6 py-4 font-mono text-xs text-ink">
                      {c.ticket_code}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-ink">
                        @{c.attendee_username}
                      </div>
                      <div className="text-xs text-ink-muted">
                        {c.attendee_email}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-ink">
                      <div className="font-medium">{c.event_title}</div>
                      <div className="text-xs text-ink-muted tabular-nums">
                        {formatEventShortDateTime(c.checked_in_at)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-ink-muted">
                      @{c.checked_in_by_username}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setViewCheckIn(c)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink hover:underline cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteCheckInTarget(c)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Revoke</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        isOpen={Boolean(viewPurchase)}
        onClose={() => setViewPurchase(null)}
        title={viewPurchase ? `Purchase #${viewPurchase.id}` : 'Purchase Details'}
      >
        {viewPurchase ? (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-surface-low p-4 border border-outline-variant">
              <div>
                <dt className="text-xs text-ink-muted">Attendee</dt>
                <dd className="font-medium text-ink">
                  @{viewPurchase.attendee_username}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Email</dt>
                <dd className="font-medium text-ink break-all">
                  {viewPurchase.attendee_email}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Event</dt>
                <dd className="font-medium text-ink">
                  {viewPurchase.event_title}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Quantity</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {viewPurchase.quantity} ({viewPurchase.tickets_count} tickets issued)
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Total Amount</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {formatTicketPrice(
                    viewPurchase.total_amount,
                    viewPurchase.event_currency,
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Status</dt>
                <dd className="mt-1">
                  <Badge variant={PURCHASE_BADGE[viewPurchase.status]}>
                    <span className="capitalize">{viewPurchase.status}</span>
                  </Badge>
                </dd>
              </div>
            </dl>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setViewPurchase(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        isOpen={Boolean(deletePurchaseTarget)}
        onClose={() => {
          if (!deletePurchase.isPending) {
            setDeletePurchaseTarget(null);
          }
        }}
        title="Delete purchase record?"
        description={
          deletePurchaseTarget
            ? `Permanently delete ${deletePurchaseTarget.status} purchase #${deletePurchaseTarget.id} for @${deletePurchaseTarget.attendee_username}?`
            : undefined
        }
      >
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={deletePurchase.isPending}
            onClick={() => setDeletePurchaseTarget(null)}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            isLoading={deletePurchase.isPending}
            onClick={async () => {
              if (!deletePurchaseTarget || deletePurchase.isPending) {
                return;
              }
              setFeedback(null);
              try {
                await deletePurchase.mutateAsync(deletePurchaseTarget.id);
                setFeedback({
                  variant: 'success',
                  message: `Deleted purchase #${deletePurchaseTarget.id}.`,
                });
                setDeletePurchaseTarget(null);
              } catch (err) {
                setDeletePurchaseTarget(null);
                setFeedback({
                  variant: 'danger',
                  message:
                    err instanceof ApiClientError
                      ? err.message
                      : 'Unable to delete purchase.',
                });
              }
            }}
          >
            Delete Purchase
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(viewCheckIn)}
        onClose={() => setViewCheckIn(null)}
        title="Check-In Record"
        description={
          viewCheckIn ? `Ticket UUID: ${viewCheckIn.ticket_code}` : undefined
        }
      >
        {viewCheckIn ? (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-surface-low p-4 border border-outline-variant">
              <div>
                <dt className="text-xs text-ink-muted">Record ID</dt>
                <dd className="font-mono font-medium text-ink">
                  #{viewCheckIn.id}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Event</dt>
                <dd className="font-medium text-ink">
                  {viewCheckIn.event_title}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Attendee</dt>
                <dd className="font-medium text-ink">
                  @{viewCheckIn.attendee_username}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Checked In By</dt>
                <dd className="font-medium text-ink">
                  @{viewCheckIn.checked_in_by_username}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-ink-muted">Timestamp</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {formatEventShortDateTime(viewCheckIn.checked_in_at)}
                </dd>
              </div>
            </dl>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setViewCheckIn(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        isOpen={Boolean(deleteCheckInTarget)}
        onClose={() => {
          if (!deleteCheckIn.isPending) {
            setDeleteCheckInTarget(null);
          }
        }}
        title="Revoke check-in record?"
        description={
          deleteCheckInTarget
            ? `Revoking check-in #${deleteCheckInTarget.id} will allow ticket ${deleteCheckInTarget.ticket_code} to be scanned again.`
            : undefined
        }
      >
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={deleteCheckIn.isPending}
            onClick={() => setDeleteCheckInTarget(null)}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            isLoading={deleteCheckIn.isPending}
            onClick={async () => {
              if (!deleteCheckInTarget || deleteCheckIn.isPending) {
                return;
              }
              setFeedback(null);
              try {
                await deleteCheckIn.mutateAsync(deleteCheckInTarget.id);
                setFeedback({
                  variant: 'success',
                  message: `Revoked check-in #${deleteCheckInTarget.id}.`,
                });
                setDeleteCheckInTarget(null);
              } catch (err) {
                setDeleteCheckInTarget(null);
                setFeedback({
                  variant: 'danger',
                  message:
                    err instanceof ApiClientError
                      ? err.message
                      : 'Unable to revoke check-in.',
                });
              }
            }}
          >
            Revoke Check-In
          </Button>
        </div>
      </Modal>
    </div>
  );
}
