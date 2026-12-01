import { z } from 'zod';

const emailOrUsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine(
    (val) =>
      val.includes('@')
        ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) && val.length <= 255
        : /^[a-z0-9_-]{3,30}$/.test(val),
    'Enter a valid email or username',
  );

const usernameSchema = z
  .string()
  .trim()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username cannot exceed 30 characters')
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    'Use only letters, numbers, underscores, or hyphens',
  );

const emailAddressSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .max(255, 'Email cannot exceed 255 characters');

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[a-zA-Z]/, 'Include at least one letter')
  .regex(/[0-9]/, 'Include at least one number');

export const loginFormSchema = z.object({
  email: emailOrUsernameSchema,
  password: z.string().min(1, 'Password is required'),
});

export const registerFormSchema = z
  .object({
    username: usernameSchema,
    email: emailAddressSchema,
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const updateProfileFormSchema = z.object({
  username: usernameSchema,
  email: emailAddressSchema,
});

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: strongPasswordSchema,
    confirmNewPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'Passwords do not match',
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different from your current password',
  });

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type RegisterFormValues = z.infer<typeof registerFormSchema>;
export type UpdateProfileFormValues = z.infer<typeof updateProfileFormSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>;
