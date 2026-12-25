import { Eye, Receipt, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Badge, type BadgeVariant } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { DetailItem, DetailList } from '../../../components/ui/DetailList';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Modal } from '../../../components/ui/Modal';
import { Pagination } from '../../../components/ui/Pagination';
import { RowAction } from '../../../components/ui/RowAction';
import { TableSkeleton } from '../../../components/ui/TableSkeleton';
import type { Feedback } from '../../../components/ui/Toast';
import { usePageState } from '../../../hooks/usePageState';
import { formatEventShortDateTime, formatTicketPrice } from '../../events/utils/formatters';
import { useAdminPurchases, useDeleteAdminPurchase } from '../hooks/useAdminRecords';
import type { AdminPurchase } from '../types';

const PURCHASE_BADGE: Record<AdminPurchase['status'], BadgeVariant> = {
  succeeded: 'success',
  pending: 'warning',
  failed: 'danger',
};

function PurchaseStatusBadge({ status }: { status: AdminPurchase['status'] }) {
  return (
    <Badge variant={PURCHASE_BADGE[status]} className="capitalize">
      {status}
    </Badge>
  );
}

interface PurchasesPanelProps {
  search: string;
  onResult: (feedback: Feedback) => void;
}

export function PurchasesPanel({ search, onResult }: PurchasesPanelProps) {
  const [viewTarget, setViewTarget] = useState<AdminPurchase | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminPurchase | null>(null);
  const [page, setPage] = usePageState(search);
  const { data, isLoading, isError, error, refetch } = useAdminPurchases({
    page,
    search: search || undefined,
  });
  const records = data?.results ?? [];
  const deletePurchase = useDeleteAdminPurchase();

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Unable to load purchases"
        message={error.message}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <>
      {records.length === 0 ? (
        <EmptyState
          icon={<Receipt className="w-5 h-5" aria-hidden="true" />}
          title="No purchases found"
          description="No purchase records match your current search."
        />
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
                {records.map((p) => (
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
                      <PurchaseStatusBadge status={p.status} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        <RowAction
                          icon={Eye}
                          label="View"
                          onClick={() => setViewTarget(p)}
                        />
                        {p.status !== 'succeeded' && p.tickets_count === 0 ? (
                          <RowAction
                            icon={Trash2}
                            label="Delete"
                            tone="danger"
                            onClick={() => setDeleteTarget(p)}
                          />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Pagination page={page} count={data?.count ?? 0} onChange={setPage} />

      {viewTarget ? (
        <Modal
          onClose={() => setViewTarget(null)}
          title={`Purchase #${viewTarget.id}`}
        >
          <div className="space-y-4">
            <DetailList>
              <DetailItem label="Attendee">
                @{viewTarget.attendee_username}
              </DetailItem>
              <DetailItem label="Email">
                {viewTarget.attendee_email}
              </DetailItem>
              <DetailItem label="Event">
                {viewTarget.event_title}
              </DetailItem>
              <DetailItem label="Quantity">
                {viewTarget.quantity} ({viewTarget.tickets_count} tickets issued)
              </DetailItem>
              <DetailItem label="Total Amount">
                {formatTicketPrice(
                  viewTarget.total_amount,
                  viewTarget.event_currency,
                )}
              </DetailItem>
              <DetailItem label="Status">
                <PurchaseStatusBadge status={viewTarget.status} />
              </DetailItem>
            </DetailList>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setViewTarget(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete purchase record?"
          description={`Permanently delete ${deleteTarget.status} purchase #${deleteTarget.id} for @${deleteTarget.attendee_username}?`}
          confirmLabel="Delete Purchase"
          successMessage={`Deleted purchase #${deleteTarget.id}.`}
          onConfirm={() => deletePurchase.mutateAsync(deleteTarget.id)}
          onClose={() => setDeleteTarget(null)}
          onResult={onResult}
        />
      ) : null}
    </>
  );
}
