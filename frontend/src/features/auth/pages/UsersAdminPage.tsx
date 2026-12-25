import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Eye,
  Search,
  Shield,
  Trash2,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { Badge, type BadgeVariant } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent } from '../../../components/ui/Card';
import { Checkbox } from '../../../components/ui/Checkbox';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select, type SelectOption } from '../../../components/ui/Select';
import { Skeleton } from '../../../components/ui/Skeleton';
import { Toast } from '../../../components/ui/Toast';
import { ApiClientError } from '../../../lib/api/errors';
import { formatEventDate } from '../../events/utils/formatters';
import {
  createManagedUserRequest,
  deleteManagedUserRequest,
  fetchManagedUsersRequest,
  updateManagedUserRequest,
} from '../api/authApi';
import { useAuth } from '../hooks/useAuth';
import {
  adminCreateUserSchema,
  type AdminCreateUserFormValues,
} from '../schemas/authSchemas';
import type { ManagedUser, UserRole } from '../types';

const USERS_QUERY_KEY = ['auth', 'users'] as const;

const ROLE_OPTIONS: readonly SelectOption[] = [
  { value: 'attendee', label: 'Attendee' },
  { value: 'organizer', label: 'Organizer' },
  { value: 'door_staff', label: 'Door Staff' },
];

const ROLE_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Roles' },
  ...ROLE_OPTIONS,
];

const ROLE_BADGE: Record<UserRole, BadgeVariant> = {
  attendee: 'neutral',
  organizer: 'brand',
  door_staff: 'warning',
};

const ROLE_LABELS: Record<UserRole, string> = {
  attendee: 'Attendee',
  organizer: 'Organizer',
  door_staff: 'Door Staff',
};

export function UsersAdminPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const isSystemAdmin = Boolean(currentUser?.is_staff);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [viewTarget, setViewTarget] = useState<ManagedUser | null>(null);
  const [editTarget, setEditTarget] = useState<ManagedUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('attendee');
  const [editIsStaff, setEditIsStaff] = useState(false);
  const [editIsActive, setEditIsActive] = useState(true);
  const [editEmail, setEditEmail] = useState('');
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);

  const {
    data: users,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<ManagedUser[], ApiClientError>({
    queryKey: USERS_QUERY_KEY,
    queryFn: fetchManagedUsersRequest,
  });

  const createUserMutation = useMutation({
    mutationFn: createManagedUserRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: updateManagedUserRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: deleteManagedUserRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    control,
    setError,
    reset: resetCreateForm,
    formState: { errors },
  } = useForm<AdminCreateUserFormValues>({
    resolver: zodResolver(adminCreateUserSchema),
    defaultValues: {
      username: '',
      email: '',
      first_name: '',
      last_name: '',
      role: isSystemAdmin ? 'attendee' : 'door_staff',
      is_staff: false,
      password: '',
      password_confirm: '',
    },
  });

  const watchedRole = useWatch({ control, name: 'role' });

  const filteredUsers = useMemo(() => {
    if (!users) {
      return [];
    }
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      const fullName = `${u.first_name} ${u.last_name}`.toLowerCase();
      return (
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        fullName.includes(q)
      );
    });
  }, [users, searchQuery, roleFilter]);

  async function onCreateSubmit(values: AdminCreateUserFormValues) {
    setFeedback(null);
    try {
      const created = await createUserMutation.mutateAsync({
        ...values,
        role: isSystemAdmin ? values.role : 'door_staff',
        is_staff: isSystemAdmin ? values.is_staff : false,
      });
      setCreateOpen(false);
      resetCreateForm();
      setFeedback({
        variant: 'success',
        message: `User "${created.username}" (${ROLE_LABELS[created.role]}) created.`,
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.fieldErrors) {
        for (const [field, messages] of Object.entries(err.fieldErrors)) {
          if (
            field === 'username' ||
            field === 'email' ||
            field === 'first_name' ||
            field === 'last_name' ||
            field === 'password' ||
            field === 'password_confirm'
          ) {
            setError(field, { message: messages.join(' ') });
          }
        }
      }
      setFeedback({
        variant: 'danger',
        message:
          err instanceof Error ? err.message : 'Unable to create user.',
      });
    }
  }

  function openEditModal(target: ManagedUser) {
    setEditTarget(target);
    setEditEmail(target.email);
    setEditFirstName(target.first_name);
    setEditLastName(target.last_name);
    setEditRole(target.role);
    setEditIsStaff(target.is_staff);
    setEditIsActive(target.is_active);
  }

  async function handleSaveEdit() {
    if (!editTarget || updateUserMutation.isPending) {
      return;
    }

    setFeedback(null);
    try {
      const updated = await updateUserMutation.mutateAsync({
        id: editTarget.id,
        email: editEmail,
        first_name: editFirstName,
        last_name: editLastName,
        role: editRole,
        is_staff: editIsStaff,
        is_active: editIsActive,
      });
      setEditTarget(null);
      setFeedback({
        variant: 'success',
        message: `Updated user "@${updated.username}".`,
      });
    } catch (err) {
      setFeedback({
        variant: 'danger',
        message:
          err instanceof Error ? err.message : 'Unable to update user.',
      });
    }
  }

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
            onClick={() => {
              resetCreateForm({
                username: '',
                email: '',
                first_name: '',
                last_name: '',
                role: isSystemAdmin ? 'attendee' : 'door_staff',
                is_staff: false,
                password: '',
                password_confirm: '',
              });
              setCreateOpen(true);
            }}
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
        <div className="flex-1 bg-surface-card border border-outline-variant rounded-lg px-3 py-1.5 flex items-center gap-2">
          <Search
            className="w-4 h-4 text-ink-muted shrink-0"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search users by name, username, or email..."
            aria-label="Search users"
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
        <Card>
          <CardContent className="space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <ErrorState
          title="Unable to load users"
          message={error.message}
          onRetry={() => void refetch()}
        />
      ) : filteredUsers.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Users className="w-5 h-5" aria-hidden="true" />}
              title="No users found"
              description="Try adjusting your search or add a new account."
            />
          </CardContent>
        </Card>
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
                {filteredUsers.map((u) => {
                  const fullName = [u.first_name, u.last_name]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <tr key={u.id} className="hover:bg-surface-low/50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-ink">
                          {fullName || u.username}
                        </div>
                        <div className="text-xs text-ink-muted">
                          @{u.username} · {u.email}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={ROLE_BADGE[u.role]}>
                            {ROLE_LABELS[u.role]}
                          </Badge>
                          {u.is_staff ? (
                            <Badge variant="success">
                              <Shield className="w-3 h-3" aria-hidden="true" />
                              <span>Admin</span>
                            </Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={u.is_active ? 'success' : 'danger'}>
                          {u.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-ink-muted tabular-nums">
                        {formatEventDate(u.date_joined)}
                      </td>
                      {isSystemAdmin ? (
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setViewTarget(u)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink hover:underline cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(u)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline cursor-pointer"
                            >
                              <UserCog className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            {u.id !== currentUser?.id ? (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(u)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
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

      <Modal
        isOpen={createOpen}
        onClose={() => {
          if (!createUserMutation.isPending) {
            setCreateOpen(false);
          }
        }}
        title={isSystemAdmin ? 'Create User Account' : 'Add Door Staff Account'}
        description={
          isSystemAdmin
            ? 'Create a new Attendee, Organizer, Door Staff, or System Admin user.'
            : 'Create a new Door Staff account for ticket check-in.'
        }
      >
        <form
          onSubmit={handleSubmit(onCreateSubmit)}
          noValidate
          className="space-y-4"
        >
          <Input
            label="Username"
            disabled={createUserMutation.isPending}
            error={errors.username?.message}
            {...register('username')}
          />

          <Input
            label="Email"
            type="email"
            disabled={createUserMutation.isPending}
            error={errors.email?.message}
            {...register('email')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="First name"
              disabled={createUserMutation.isPending}
              error={errors.first_name?.message}
              {...register('first_name')}
            />
            <Input
              label="Last name"
              disabled={createUserMutation.isPending}
              error={errors.last_name?.message}
              {...register('last_name')}
            />
          </div>

          {isSystemAdmin ? (
            <>
              <Select
                label="Role"
                value={watchedRole}
                options={ROLE_OPTIONS}
                disabled={createUserMutation.isPending}
                onChange={(nextRole) =>
                  setValue('role', nextRole as UserRole)
                }
              />
              <Checkbox
                label="Grant System Administrator access (is_staff)"
                disabled={createUserMutation.isPending}
                {...register('is_staff')}
              />
            </>
          ) : null}

          <Input
            label="Password"
            type="password"
            disabled={createUserMutation.isPending}
            error={errors.password?.message}
            {...register('password')}
          />

          <Input
            label="Confirm password"
            type="password"
            disabled={createUserMutation.isPending}
            error={errors.password_confirm?.message}
            {...register('password_confirm')}
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={createUserMutation.isPending}
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={createUserMutation.isPending}>
              Create User
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => {
          if (!updateUserMutation.isPending) {
            setEditTarget(null);
          }
        }}
        title={editTarget ? `Manage @${editTarget.username}` : 'Manage User'}
        description="Update profile details, role assignment, or account status."
      >
        <div className="space-y-4">
          <Input
            label="Email"
            type="email"
            value={editEmail}
            onChange={(e) => setEditEmail(e.target.value)}
            disabled={updateUserMutation.isPending}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="First name"
              value={editFirstName}
              onChange={(e) => setEditFirstName(e.target.value)}
              disabled={updateUserMutation.isPending}
            />
            <Input
              label="Last name"
              value={editLastName}
              onChange={(e) => setEditLastName(e.target.value)}
              disabled={updateUserMutation.isPending}
            />
          </div>

          <Select
            label="Role"
            value={editRole}
            options={ROLE_OPTIONS}
            disabled={updateUserMutation.isPending}
            onChange={(val) => setEditRole(val as UserRole)}
          />

          <Checkbox
            label="System Administrator (is_staff)"
            checked={editIsStaff}
            onChange={(e) => setEditIsStaff(e.target.checked)}
            disabled={updateUserMutation.isPending}
          />

          <Checkbox
            label="Account Active"
            checked={editIsActive}
            onChange={(e) => setEditIsActive(e.target.checked)}
            disabled={updateUserMutation.isPending}
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={updateUserMutation.isPending}
              onClick={() => setEditTarget(null)}
            >
              Cancel
            </Button>
            <Button
              isLoading={updateUserMutation.isPending}
              onClick={() => void handleSaveEdit()}
            >
              Save Changes
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget ? `User: @${viewTarget.username}` : 'User Details'}
        description="Complete user profile and role permissions."
      >
        {viewTarget ? (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-surface-low p-4 border border-outline-variant">
              <div>
                <dt className="text-xs text-ink-muted">User ID</dt>
                <dd className="font-mono font-medium text-ink">#{viewTarget.id}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Username</dt>
                <dd className="font-medium text-ink">@{viewTarget.username}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Full Name</dt>
                <dd className="font-medium text-ink">
                  {[viewTarget.first_name, viewTarget.last_name]
                    .filter(Boolean)
                    .join(' ') || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Email</dt>
                <dd className="font-medium text-ink break-all">
                  {viewTarget.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Role</dt>
                <dd className="mt-1">
                  <Badge variant={ROLE_BADGE[viewTarget.role]}>
                    {ROLE_LABELS[viewTarget.role]}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Status</dt>
                <dd className="mt-1 flex items-center gap-1.5">
                  <Badge variant={viewTarget.is_active ? 'success' : 'danger'}>
                    {viewTarget.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                  {viewTarget.is_staff ? (
                    <Badge variant="success">Admin</Badge>
                  ) : null}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-ink-muted">Date Joined</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {formatEventDate(viewTarget.date_joined)}
                </dd>
              </div>
            </dl>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setViewTarget(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const target = viewTarget;
                  setViewTarget(null);
                  openEditModal(target);
                }}
              >
                Edit User
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteUserMutation.isPending) {
            setDeleteTarget(null);
          }
        }}
        title="Delete user account?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete @${deleteTarget.username} (${deleteTarget.email})?`
            : undefined
        }
      >
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={deleteUserMutation.isPending}
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            isLoading={deleteUserMutation.isPending}
            onClick={async () => {
              if (!deleteTarget || deleteUserMutation.isPending) {
                return;
              }
              setFeedback(null);
              try {
                await deleteUserMutation.mutateAsync(deleteTarget.id);
                setFeedback({
                  variant: 'success',
                  message: `Deleted user @${deleteTarget.username}.`,
                });
                setDeleteTarget(null);
              } catch (err) {
                setDeleteTarget(null);
                setFeedback({
                  variant: 'danger',
                  message:
                    err instanceof ApiClientError
                      ? err.message
                      : 'Unable to delete user.',
                });
              }
            }}
          >
            Delete User
          </Button>
        </div>
      </Modal>
    </div>
  );
}
