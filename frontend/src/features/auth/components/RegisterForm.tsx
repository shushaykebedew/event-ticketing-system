import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { Toast } from '../../../components/ui/Toast';
import { applyServerErrors } from '../../../lib/formErrors';
import { useAuth } from '../hooks/useAuth';
import { registerSchema, type RegisterFormValues } from '../schemas/authSchemas';

const REGISTER_FIELDS = [
  'username', 'email', 'first_name', 'last_name', 'password', 'password_confirm',
] as const;

interface RegisterFormProps {
  onSuccess: () => void;
  onSignIn: () => void;
}

export function RegisterForm({ onSuccess, onSignIn }: RegisterFormProps) {
  const { register: registerUser } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', email: '', first_name: '', last_name: '', password: '', password_confirm: '' },
  });

  async function onSubmit(values: RegisterFormValues) {
    setFormError(null);
    try {
      await registerUser(values);
      onSuccess();
    } catch (error) {
      setFormError(
        applyServerErrors(error, REGISTER_FIELDS, setError, 'Unable to create account. Please try again.'),
      );
    }
  }

  return (
    <div className="space-y-4">
      {formError && <Toast variant="danger" message={formError} />}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="First name" autoComplete="given-name" placeholder="First name" error={errors.first_name?.message} disabled={isSubmitting} {...register('first_name')} />
          <Input label="Last name" autoComplete="family-name" placeholder="Last name" error={errors.last_name?.message} disabled={isSubmitting} {...register('last_name')} />
        </div>
        <Input label="Username" autoComplete="username" placeholder="Choose a username" error={errors.username?.message} disabled={isSubmitting} {...register('username')} />
        <Input label="Email address" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} disabled={isSubmitting} {...register('email')} />
        <PasswordInput label="Password" autoComplete="new-password" placeholder="At least 8 characters" error={errors.password?.message} disabled={isSubmitting} {...register('password')} />
        <PasswordInput label="Confirm password" autoComplete="new-password" placeholder="Re-enter your password" error={errors.password_confirm?.message} disabled={isSubmitting} {...register('password_confirm')} />
        <Button type="submit" isLoading={isSubmitting} className="mt-1 w-full">{isSubmitting ? 'Creating account...' : 'Create account'}</Button>
      </form>
      <div className="flex flex-wrap items-center justify-center gap-x-1 text-sm text-ink-muted">
        <span>Already have an account?</span>
        <Button variant="link" size="sm" className="h-9 px-2 text-sm" onClick={onSignIn} disabled={isSubmitting}>Sign in</Button>
      </div>
    </div>
  );
}
