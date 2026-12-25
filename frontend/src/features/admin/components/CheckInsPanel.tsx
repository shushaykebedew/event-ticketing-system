import { Eye, QrCode, Trash2 } from 'lucide-react';
import { useState } from 'react';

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
import { formatEventShortDateTime } from '../../events/utils/formatters';
import { useAdminCheckIns, useDeleteAdminCheckIn } from '../hooks/useAdminRecords';
import type { AdminCheckIn } from '../types';

interface CheckInsPanelProps {
  search: string;
  onResult: (feedback: Feedback) => void;
}

export function CheckInsPanel({ search, onResult }: CheckInsPanelProps) {
  const [viewTarget, setViewTarget] = useState<AdminCheckIn | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCheckIn | null>(null);
  const [page, setPage] = usePageState(search);
  const { data, isLoading, isError, error, refetch } = useAdminCheckIns({
    page,
    search: search || undefined,
  });
  const records = data?.results ?? [];
  const deleteCheckIn = useDeleteAdminCheckIn();

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Unable to load check-ins"
        message={error.message}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <>
      {records.length === 0 ? (
        <EmptyState
          icon={<QrCode className="w-5 h-5" aria-hidden="true" />}
          title="No check-ins found"
          description="No gate check-in records match your current search."
        />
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
                {records.map((c) => (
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
                        <RowAction
                          icon={Eye}
                          label="View"
                          onClick={() => setViewTarget(c)}
                        />
                        <RowAction
                          icon={Trash2}
                          label="Revoke"
                          tone="danger"
                          onClick={() => setDeleteTarget(c)}
                        />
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
          title="Check-In Record"
          description={`Ticket UUID: ${viewTarget.ticket_code}`}
        >
          <div className="space-y-4">
            <DetailList>
              <DetailItem label="Record ID">
                #{viewTarget.id}
              </DetailItem>
              <DetailItem label="Event">
                {viewTarget.event_title}
              </DetailItem>
              <DetailItem label="Attendee">
                @{viewTarget.attendee_username}
              </DetailItem>
              <DetailItem label="Checked In By">
                @{viewTarget.checked_in_by_username}
              </DetailItem>
              <DetailItem label="Timestamp" wide>
                {formatEventShortDateTime(viewTarget.checked_in_at)}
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
          title="Revoke check-in record?"
          description={`Revoking check-in #${deleteTarget.id} will allow ticket ${deleteTarget.ticket_code} to be scanned again.`}
          confirmLabel="Revoke Check-In"
          successMessage={`Revoked check-in #${deleteTarget.id}.`}
          onConfirm={() => deleteCheckIn.mutateAsync(deleteTarget.id)}
          onClose={() => setDeleteTarget(null)}
          onResult={onResult}
        />
      ) : null}
    </>
  );
}
