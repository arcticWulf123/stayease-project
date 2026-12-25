import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { prisma } from '../../database/prisma.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/api-error.js';
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifyPassword,
  type SessionPayload,
} from './auth.service.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

authRouter.post('/login', validate(loginSchema, 'body'), async (_req, res, next) => {
  try {
    const { email, password } = res.locals.validated.body as z.infer<typeof loginSchema>;
    const admin = await prisma.admin.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true, email: true, role: true, passwordHash: true },
    });

    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      next(new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password'));
      return;
    }

    const token = signSessionToken({ sub: admin.id, email: admin.email, role: admin.role });
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      maxAge: SESSION_TTL_SECONDS * 1000,
      path: '/',
    });

    res.json({ admin: { id: admin.id, email: admin.email, role: admin.role } });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

authRouter.get('/me', requireAdmin, (_req, res) => {
  const admin = res.locals.admin as SessionPayload;
  res.json({ admin: { id: admin.sub, email: admin.email, role: admin.role } });
});
