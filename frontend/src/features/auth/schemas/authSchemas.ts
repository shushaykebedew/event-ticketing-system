import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required.'),
  password: z.string().min(1, 'Password is required.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

const profileFields = {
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
};

const newAccountSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'Username is required.')
    .max(150, 'Username must be 150 characters or fewer.')
    .regex(
      /^[\w.@+-]+$/,
      'Username may contain only letters, digits, and @/./+/-/_.',
    ),
  ...profileFields,
  password: z.string().min(8, 'Password must be at least 8 characters long.'),
  password_confirm: z.string().min(1, 'Password confirmation is required.'),
});

function passwordsMatch(data: {
  password: string;
  password_confirm: string;
}): boolean {
  return data.password === data.password_confirm;
}

const PASSWORD_MISMATCH = {
  path: ['password_confirm'],
  message: 'Passwords do not match.',
};

export const registerSchema = newAccountSchema.refine(
  passwordsMatch,
  PASSWORD_MISMATCH,
);

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const profileUpdateSchema = z.object(profileFields);

export type ProfileUpdateFormValues = z.infer<typeof profileUpdateSchema>;

const permissionFields = {
  role: z.enum(['attendee', 'organizer', 'door_staff']),
  is_staff: z.boolean(),
};

export const createUserSchema = newAccountSchema
  .extend(permissionFields)
  .refine(passwordsMatch, PASSWORD_MISMATCH);

export type CreateUserFormValues = z.infer<typeof createUserSchema>;

export const editUserSchema = z.object({
  ...profileFields,
  ...permissionFields,
  is_active: z.boolean(),
});

export type EditUserFormValues = z.infer<typeof editUserSchema>;
