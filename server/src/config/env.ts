import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  APP_BASE_URL: z.string().url().default('http://localhost:5173'),
  SESSION_SECRET: z.string().min(16).default('stayease-dev-session-secret-change-me'),
  PAYMONGO_SECRET_KEY: z.string().min(1).optional(),
  PAYMONGO_WEBHOOK_SECRET: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).default('StayEase <no-reply@stayease.ph>'),
});

export const env = envSchema.parse(process.env);
