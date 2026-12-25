import { Eye, Shield, Trash2, UserCog, UserPlus, Users } from 'lucide-react';
import { useState } from 'react';

import { Badge, type BadgeVariant } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { DetailItem, DetailList } from '../../../components/ui/DetailList';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Modal } from '../../../components/ui/Modal';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Pagination } from '../../../components/ui/Pagination';
import { RowAction } from '../../../components/ui/RowAction';
import { SearchInput } from '../../../components/ui/SearchInput';
import { Select, type SelectOption } from '../../../components/ui/Select';
import { TableSkeleton } from '../../../components/ui/TableSkeleton';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { usePageState } from '../../../hooks/usePageState';
import { useAuth } from '../../auth/hooks/useAuth';
import type { UserRole } from '../../auth/types';
import { ROLE_LABELS } from '../../auth/utils/roles';
import { formatEventDate } from '../../events/utils/formatters';
import { CreateUserModal } from '../components/CreateUserModal';
import { EditUserModal } from '../components/EditUserModal';
import { useDeleteUser, useUsers } from '../hooks/useUsers';
import { ROLE_OPTIONS } from '../roles';
import type { ManagedUser } from '../types';

const ROLE_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Roles' },
  ...ROLE_OPTIONS,
];

const ROLE_BADGE: Record<UserRole, BadgeVariant> = {
  attendee: 'neutral',
  organizer: 'brand',
  door_staff: 'warning',
};

function fullName(user: ManagedUser): string {
  return [user.first_name, user.last_name].filter(Boolean).join(' ');
}

function RoleBadges({ user }: { user: ManagedUser }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge variant={ROLE_BADGE[user.role]}>{ROLE_LABELS[user.role]}</Badge>
      {user.is_staff ? (
        <Badge variant="success">
          <Shield className="w-3 h-3" aria-hidden="true" />
          <span>Admin</span>
        </Badge>
      ) : null}
    </div>
  );
}

function ActiveBadge({ active }: { active: boolean }) {
  return (
    <Badge variant={active ? 'success' : 'danger'}>
      {active ? 'Active' : 'Inactive'}
    </Badge>
  );
}

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const isSystemAdmin = Boolean(currentUser?.is_staff);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [viewTarget, setViewTarget] = useState<ManagedUser | null>(null);
  const [editTarget, setEditTarget] = useState<ManagedUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const deleteUser = useDeleteUser();
  const search = useDebouncedValue(searchQuery.trim());
  const [page, setPage] = usePageState(`${search}|${roleFilter}`);
  const { data, isLoading, isError, error, refetch } = useUsers({
    page,
    search: search || undefined,
    role: roleFilter === 'all' ? undefined : roleFilter,
  });
  const users = data?.results ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={isSystemAdmin ? 'Users & System Administration' : 'Door Staff'}
        description={
          isSystemAdmin
            ? 'Create and manage Attendee, Organizer, Door Staff, and System Admin accounts.'
            : 'Create and view Door Staff accounts for gate check-in operations.'
        }
        actions={
          <Button
            onClick={() => setCreateOpen(true)}
            leftIcon={<UserPlus className="w-4 h-4" aria-hidden="true" />}
          >
            {isSystemAdmin ? 'Add User' : 'Add Door Staff'}
          </Button>
        }
      />

      {feedback ? (
        <Toast
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          label="Search users"
          placeholder="Search users by name, username, or email..."
        />
        {isSystemAdmin ? (
          <Select
            ariaLabel="Filter by role"
            value={roleFilter}
            options={ROLE_FILTER_OPTIONS}
            onChange={setRoleFilter}
            className="w-full sm:w-48"
          />
        ) : null}
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorState
          title="Unable to load users"
          message={error.message}
          onRetry={() => void refetch()}
        />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" aria-hidden="true" />}
          title="No users found"
          description="Try adjusting your search or add a new account."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-outline-variant bg-surface-low text-xs font-medium text-ink-muted">
                <tr>
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Joined</th>
                  {isSystemAdmin ? (
                    <th className="px-6 py-3 text-right">Actions</th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {users.map((u) => {
                  return (
                    <tr key={u.id} className="hover:bg-surface-low/50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-ink">
                          {fullName(u) || u.username}
                        </div>
                        <div className="text-xs text-ink-muted">
                          @{u.username} · {u.email}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <RoleBadges user={u} />
                      </td>
                      <td className="px-6 py-4">
                        <ActiveBadge active={u.is_active} />
                      </td>
                      <td className="px-6 py-4 text-xs text-ink-muted tabular-nums">
                        {formatEventDate(u.date_joined)}
                      </td>
                      {isSystemAdmin ? (
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-3">
                            <RowAction
                              icon={Eye}
                              label="View"
                              onClick={() => setViewTarget(u)}
                            />
                            <RowAction
                              icon={UserCog}
                              label="Edit"
                              tone="brand"
                              onClick={() => setEditTarget(u)}
                            />
                            {u.id !== currentUser?.id ? (
                              <RowAction
                                icon={Trash2}
                                label="Delete"
                                tone="danger"
                                onClick={() => setDeleteTarget(u)}
                              />
                            ) : null}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Pagination page={page} count={data?.count ?? 0} onChange={setPage} />

      {createOpen ? (
        <CreateUserModal
          isSystemAdmin={isSystemAdmin}
          onClose={() => setCreateOpen(false)}
          onCreated={(created) => {
            setCreateOpen(false);
            setFeedback({
              variant: 'success',
              message: `User "${created.username}" (${ROLE_LABELS[created.role]}) created.`,
            });
          }}
        />
      ) : null}

      {editTarget ? (
        <EditUserModal
          user={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={(updated) => {
            setEditTarget(null);
            setFeedback({
              variant: 'success',
              message: `Updated user "@${updated.username}".`,
            });
          }}
        />
      ) : null}

      {viewTarget ? (
        <Modal
          onClose={() => setViewTarget(null)}
          title={`User: @${viewTarget.username}`}
          description="Complete user profile and role permissions."
        >
          <div className="space-y-4">
            <DetailList>
              <DetailItem label="User ID">
                #{viewTarget.id}
              </DetailItem>
              <DetailItem label="Username">
                @{viewTarget.username}
              </DetailItem>
              <DetailItem label="Full Name">
                {fullName(viewTarget) || '—'}
              </DetailItem>
              <DetailItem label="Email">
                {viewTarget.email}
              </DetailItem>
              <DetailItem label="Role">
                <RoleBadges user={viewTarget} />
              </DetailItem>
              <DetailItem label="Status">
                <ActiveBadge active={viewTarget.is_active} />
              </DetailItem>
              <DetailItem label="Date Joined" wide>
                {formatEventDate(viewTarget.date_joined)}
              </DetailItem>
            </DetailList>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setViewTarget(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  setViewTarget(null);
                  setEditTarget(viewTarget);
                }}
              >
                Edit User
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete user account?"
          description={`Are you sure you want to permanently delete @${deleteTarget.username} (${deleteTarget.email})?`}
          confirmLabel="Delete User"
          successMessage={`Deleted user @${deleteTarget.username}.`}
          onConfirm={() => deleteUser.mutateAsync(deleteTarget.id)}
          onClose={() => setDeleteTarget(null)}
          onResult={setFeedback}
        />
      ) : null}
    </div>
  );
}
