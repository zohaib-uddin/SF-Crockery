import { z } from 'zod';

/**
 * Schema for User Login (POST /api/auth/login)
 */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Please provide a valid email address (e.g. user@example.com).')
    .toLowerCase(),
  password: z
    .string()
    .min(1, 'Password is required.')
    .min(6, 'Password must be at least 6 characters in length.'),
});

export type LoginInput = z.infer<typeof loginSchema>;

/**
 * Schema for User Registration (POST /api/auth/register)
 */
export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Full name is required.')
    .min(2, 'Full name must contain at least 2 characters.')
    .max(100, 'Full name cannot exceed 100 characters.'),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Please provide a valid email address.')
    .toLowerCase(),
  phone: z
    .string()
    .trim()
    .optional()
    .nullable(),
  password: z
    .string()
    .min(1, 'Password is required.')
    .min(6, 'Password must contain at least 6 characters.')
    .max(128, 'Password cannot exceed 128 characters.'),
});

export type RegisterInput = z.infer<typeof registerSchema>;

/**
 * Schema for Forgot Password Request (POST /api/auth/forgot-password)
 */
export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Please provide a valid registered email address.')
    .toLowerCase(),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

/**
 * Schema for Password Reset (POST /api/auth/reset-password)
 */
export const resetPasswordSchema = z.object({
  token: z
    .string()
    .trim()
    .min(1, 'Password reset token is required.')
    .min(10, 'Invalid or malformed reset token.'),
  newPassword: z
    .string()
    .min(1, 'New password is required.')
    .min(6, 'New password must contain at least 6 characters.')
    .max(128, 'Password cannot exceed 128 characters.'),
});

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
