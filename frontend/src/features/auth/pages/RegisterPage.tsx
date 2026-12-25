import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Toast } from '../../../components/ui/Toast';
import { applyServerErrors } from '../../../lib/formErrors';
import { AuthCard } from '../components/AuthCard';
import { PasswordToggle } from '../components/PasswordToggle';
import { useAuth } from '../hooks/useAuth';
import {
  registerSchema,
  type RegisterFormValues,
} from '../schemas/authSchemas';
import type { AuthLocationState } from '../types';

const REGISTER_FIELDS = [
  'username',
  'email',
  'first_name',
  'last_name',
  'password',
  'password_confirm',
] as const;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as AuthLocationState | null;
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: '',
      email: '',
      first_name: '',
      last_name: '',
      password: '',
      password_confirm: '',
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    setFormError(null);

    try {
      await registerUser(values);
      navigate('/login', {
        replace: true,
        state: { ...state, registered: true },
      });
    } catch (error) {
      setFormError(
        applyServerErrors(
          error,
          REGISTER_FIELDS,
          setError,
          'Unable to create account. Please try again.',
        ),
      );
    }
  }

  const passwordType = showPassword ? 'text' : 'password';

  return (
    <AuthCard
      title="Create your attendee account"
      description="Purchase tickets and access your digital passes."
      footnote="Public registration creates an Attendee account."
    >
      {formError ? <Toast variant="danger" message={formError} /> : null}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <Input
          label="Username"
          autoComplete="username"
          placeholder="Choose a username"
          disabled={isSubmitting}
          error={errors.username?.message}
          {...register('username')}
        />
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          disabled={isSubmitting}
          error={errors.email?.message}
          {...register('email')}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="First name"
            autoComplete="given-name"
            placeholder="First name"
            disabled={isSubmitting}
            error={errors.first_name?.message}
            {...register('first_name')}
          />
          <Input
            label="Last name"
            autoComplete="family-name"
            placeholder="Last name"
            disabled={isSubmitting}
            error={errors.last_name?.message}
            {...register('last_name')}
          />
        </div>
        <Input
          label="Password"
          type={passwordType}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          disabled={isSubmitting}
          error={errors.password?.message}
          trailing={
            <PasswordToggle
              visible={showPassword}
              onToggle={() => setShowPassword((previous) => !previous)}
            />
          }
          {...register('password')}
        />
        <Input
          label="Confirm password"
          type={passwordType}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          disabled={isSubmitting}
          error={errors.password_confirm?.message}
          {...register('password_confirm')}
        />
        <Button
          type="submit"
          size="lg"
          isLoading={isSubmitting}
          className="w-full mt-2"
        >
          {isSubmitting ? 'Creating account...' : 'Create Account'}
        </Button>
      </form>

      <p className="text-[13px] text-ink-muted text-center pt-3 border-t border-outline-variant">
        Already have an account?{' '}
        <Link
          to="/login"
          state={state}
          className="text-xs font-medium text-brand hover:underline"
        >
          Sign In
        </Link>
      </p>
    </AuthCard>
  );
}
