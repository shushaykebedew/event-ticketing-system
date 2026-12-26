import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { Toast } from '../../../components/ui/Toast';
import { applyServerErrors } from '../../../lib/formErrors';
import { useAuth } from '../hooks/useAuth';
import { loginSchema, type LoginFormValues } from '../schemas/authSchemas';

interface LoginFormProps {
  registered?: boolean;
  onRegister: () => void;
}

export function LoginForm({ registered, onRegister }: LoginFormProps) {
  const { login } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  async function onSubmit(values: LoginFormValues) {
    setFormError(null);
    try {
      // PublicOnlyRoute redirects once the user is set.
      await login(values);
    } catch (error) {
      setFormError(
        applyServerErrors(error, ['username', 'password'], setError, 'Unable to sign in. Please try again.'),
      );
    }
  }

  return (
    <div className="space-y-4">
      {registered && <Toast variant="success" message="Account created successfully. Sign in to continue." />}
      {formError && <Toast variant="danger" message={formError} />}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <Input label="Username" autoComplete="username" placeholder="Enter your username" error={errors.username?.message} disabled={isSubmitting} {...register('username')} />
        <PasswordInput label="Password" autoComplete="current-password" placeholder="Enter your password" error={errors.password?.message} disabled={isSubmitting} {...register('password')} />
        <Button type="submit" isLoading={isSubmitting} className="mt-1 w-full">{isSubmitting ? 'Signing in...' : 'Sign in'}</Button>
      </form>
      <div className="flex flex-wrap items-center justify-center gap-x-1 text-sm text-ink-muted">
        <span>New to ETS?</span>
        <Button variant="link" size="sm" className="h-auto px-1 py-1 text-sm" onClick={onRegister} disabled={isSubmitting}>Create an account</Button>
      </div>
    </div>
  );
}
