import { z } from 'zod';

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(150),
  email: emailSchema,
  password: z.string().min(12).max(128),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const emailSchemaBody = z.object({ email: emailSchema });
export const verificationSchema = z.object({ token: z.string().min(32).max(512) });
export const exchangeSchema = z.object({ code: z.string().min(32).max(512) });
