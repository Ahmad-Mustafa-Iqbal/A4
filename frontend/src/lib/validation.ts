import { z } from 'zod';

/**
 * Shared zod schemas. The same rules are used in the browser for immediate
 * field-level feedback and again on the server (route handlers / Server Action),
 * so client-side validation is never the only line of defence.
 */

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    companyName: z
      .string()
      .trim()
      .min(2, 'Company name must be at least 2 characters')
      .max(100, 'Company name is too long'),
    adminName: z
      .string()
      .trim()
      .min(2, 'Your full name must be at least 2 characters')
      .max(100, 'Name is too long'),
    email: z.string().trim().min(1, 'Work email is required').email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100, 'Password is too long')
      .regex(/[A-Za-z]/, 'Password must include a letter')
      .regex(/\d/, 'Password must include a number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const createTicketSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(200, 'Title must be 200 characters or fewer'),
  description: z
    .string()
    .trim()
    .min(10, 'Describe the issue in at least 10 characters')
    .max(5000, 'Description must be 5000 characters or fewer'),
  priority: z.enum(['low', 'medium', 'high'], { message: 'Choose a valid priority' }),
});

export const createCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Write a comment before posting')
    .max(3000, 'Comment must be 3000 characters or fewer'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type FieldErrors = Record<string, string>;

/** Flatten a ZodError into a simple { field: firstMessage } map for inline errors. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}
