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
  createUserSchema,
  type CreateUserFormValues,
} from '../../auth/schemas/authSchemas';
import type { UserRole } from '../../auth/types';
import { useCreateUser } from '../hooks/useUsers';
import { ROLE_OPTIONS } from '../roles';
import type { ManagedUser } from '../types';

const FIELDS = [
  'username',
  'email',
  'first_name',
  'last_name',
  'password',
  'password_confirm',
] as const;

interface CreateUserModalProps {
  isSystemAdmin: boolean;
  onClose: () => void;
  onCreated: (user: ManagedUser) => void;
}

export function CreateUserModal({
  isSystemAdmin,
  onClose,
  onCreated,
}: CreateUserModalProps) {
  const createUser = useCreateUser();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      username: '',
      email: '',
      first_name: '',
      last_name: '',
      // Organizers may only create door staff; the server enforces this too.
      role: isSystemAdmin ? 'attendee' : 'door_staff',
      is_staff: false,
      password: '',
      password_confirm: '',
    },
  });
  const role = useWatch({ control, name: 'role' });

  function handleClose() {
    if (!isSubmitting) {
      onClose();
    }
  }

  async function onSubmit(values: CreateUserFormValues) {
    setFormError(null);
    try {
      onCreated(await createUser.mutateAsync(values));
    } catch (error) {
      setFormError(
        applyServerErrors(error, FIELDS, setError, 'Unable to create user.'),
      );
    }
  }

  return (
    <Modal
      onClose={handleClose}
      title={isSystemAdmin ? 'Create User Account' : 'Add Door Staff Account'}
      description={
        isSystemAdmin
          ? 'Create a new Attendee, Organizer, Door Staff, or System Admin user.'
          : 'Create a new Door Staff account for ticket check-in.'
      }
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-4"
      >
        {formError ? <Toast variant="danger" message={formError} /> : null}

        <Input
          label="Username"
          disabled={isSubmitting}
          error={errors.username?.message}
          {...register('username')}
        />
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
              label="Grant System Administrator access (is_staff)"
              disabled={isSubmitting}
              {...register('is_staff')}
            />
          </>
        ) : null}

        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          disabled={isSubmitting}
          error={errors.password?.message}
          {...register('password')}
        />
        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          disabled={isSubmitting}
          error={errors.password_confirm?.message}
          {...register('password_confirm')}
        />

        <div className="pt-2 flex justify-end gap-2">
          <Button variant="outline" disabled={isSubmitting} onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Create User
          </Button>
        </div>
      </form>
    </Modal>
  );
}
