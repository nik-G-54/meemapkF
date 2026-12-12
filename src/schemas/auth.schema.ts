import { z } from 'zod';

export const authSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

export const usernameSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, 'Username must be at least 2 characters')
    .max(30, 'Username cannot exceed 30 characters'),
});

export type AuthFormValues = z.infer<typeof authSchema>;
export type UsernameFormValues = z.infer<typeof usernameSchema>;