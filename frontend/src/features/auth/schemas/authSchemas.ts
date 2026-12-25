import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required.'),
  password: z.string().min(1, 'Password is required.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(1, 'Username is required.')
      .max(150, 'Username must be 150 characters or fewer.')
      .regex(
        /^[\w.@+-]+$/,
        'Username may contain only letters, digits, and @/./+/-/_.',
      ),
    email: z
      .string()
      .trim()
      .min(1, 'Email is required.')
      .email('Enter a valid email address.'),
    first_name: z
      .string()
      .trim()
      .max(150, 'First name must be 150 characters or fewer.'),
    last_name: z
      .string()
      .trim()
      .max(150, 'Last name must be 150 characters or fewer.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long.'),
    password_confirm: z
      .string()
      .min(1, 'Password confirmation is required.'),
  })
  .refine((data) => data.password === data.password_confirm, {
    path: ['password_confirm'],
    message: 'Passwords do not match.',
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const profileUpdateSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Enter a valid email address.'),
  first_name: z
    .string()
    .trim()
    .max(150, 'First name must be 150 characters or fewer.'),
  last_name: z
    .string()
    .trim()
    .max(150, 'Last name must be 150 characters or fewer.'),
});

export type ProfileUpdateFormValues = z.infer<typeof profileUpdateSchema>;

export const adminCreateUserSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(1, 'Username is required.')
      .max(150, 'Username must be 150 characters or fewer.')
      .regex(
        /^[\w.@+-]+$/,
        'Username may contain only letters, digits, and @/./+/-/_.',
      ),
    email: z
      .string()
      .trim()
      .min(1, 'Email is required.')
      .email('Enter a valid email address.'),
    first_name: z
      .string()
      .trim()
      .max(150, 'First name must be 150 characters or fewer.'),
    last_name: z
      .string()
      .trim()
      .max(150, 'Last name must be 150 characters or fewer.'),
    role: z.enum(['attendee', 'organizer', 'door_staff']),
    is_staff: z.boolean(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long.'),
    password_confirm: z
      .string()
      .min(1, 'Password confirmation is required.'),
  })
  .refine((data) => data.password === data.password_confirm, {
    path: ['password_confirm'],
    message: 'Passwords do not match.',
  });

export type AdminCreateUserFormValues = z.infer<typeof adminCreateUserSchema>;
