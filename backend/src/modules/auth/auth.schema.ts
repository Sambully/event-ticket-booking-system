import { z } from 'zod';

/**
 * Request schemas for the auth endpoints.
 *
 * Emails are lowercased at parse time so "Alice@x.com" and "alice@x.com" are
 * the same account everywhere downstream, including the uniqueness check.
 */

export const registerSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Email must be a valid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters'),
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(1, 'Name is required'),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Email must be a valid email address'),
  password: z.string({ required_error: 'Password is required' }).min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
