import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { Button } from '../../../components/ui/Button';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { Toast } from '../../../components/ui/Toast';
import { applyServerErrors } from '../../../lib/formErrors';
import {
  editUserSchema,
  type EditUserFormValues,
} from '../../auth/schemas/authSchemas';
import type { UserRole } from '../../auth/types';
import { useUpdateUser } from '../hooks/useUsers';
import { ROLE_OPTIONS } from '../roles';
import type { ManagedUser } from '../types';

const FIELDS = [
  'email',
  'first_name',
  'last_name',
  'is_staff',
  'is_active',
] as const;

interface EditUserModalProps {
  user: ManagedUser;
  isSystemAdmin: boolean;
  onClose: () => void;
  onSaved: (user: ManagedUser) => void;
}

export function EditUserModal({
  user,
  isSystemAdmin,
  onClose,
  onSaved,
}: EditUserModalProps) {
  const updateUser = useUpdateUser();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      is_staff: user.is_staff,
      is_active: user.is_active,
    },
  });
  const role = useWatch({ control, name: 'role' });

  function handleClose() {
    if (!isSubmitting) {
      onClose();
    }
  }

  async function onSubmit(values: EditUserFormValues) {
    setFormError(null);
    try {
      onSaved(await updateUser.mutateAsync({ id: user.id, ...values }));
    } catch (error) {
      setFormError(
        applyServerErrors(error, FIELDS, setError, 'Unable to update user.'),
      );
    }
  }

  return (
    <Modal
      onClose={handleClose}
      title={`Manage @${user.username}`}
      description="Update profile details, role assignment, or account status."
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-4"
      >
        {formError ? <Toast variant="danger" message={formError} /> : null}

        <Input
          label="Email"
          type="email"
          disabled={isSubmitting}
          error={errors.email?.message}
          {...register('email')}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="First name"
            disabled={isSubmitting}
            error={errors.first_name?.message}
            {...register('first_name')}
          />
          <Input
            label="Last name"
            disabled={isSubmitting}
            error={errors.last_name?.message}
            {...register('last_name')}
          />
        </div>
        {isSystemAdmin ? (
          <>
            <Select
              label="Role"
              value={role}
              options={ROLE_OPTIONS}
              disabled={isSubmitting}
              onChange={(value) => setValue('role', value as UserRole)}
            />
            <Checkbox
              label="System Administrator (is_staff)"
              disabled={isSubmitting}
              error={errors.is_staff?.message}
              {...register('is_staff')}
            />
          </>
        ) : null}
        <Checkbox
          label="Account Active"
          disabled={isSubmitting}
          error={errors.is_active?.message}
          {...register('is_active')}
        />

        <div className="pt-2 flex justify-end gap-2">
          <Button variant="outline" disabled={isSubmitting} onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
