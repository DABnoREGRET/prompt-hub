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
    'Please provide a valid email or username',
  );

const usernameSchema = z
  .string()
  .trim()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username cannot exceed 30 characters')
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    'Username may only contain letters, numbers, underscores, and hyphens',
  );

const emailAddressSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Please provide a valid email address')
  .max(255, 'Email cannot exceed 255 characters');

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[a-zA-Z]/, 'Password must include at least one letter')
  .regex(/[0-9]/, 'Password must include at least one number');

export const registerSchema = z.object({
  username: usernameSchema,
  email: emailAddressSchema,
  password: strongPasswordSchema,
});

export const loginSchema = z.object({
  email: emailOrUsernameSchema,
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(true),
});

export const updateProfileSchema = z.object({
  username: usernameSchema,
  email: emailAddressSchema,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: strongPasswordSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different from your current password',
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
