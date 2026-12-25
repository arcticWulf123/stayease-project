import type { RequestHandler } from 'express';
import {
  parseCookie,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '../modules/auth/auth.service.js';
import { ApiError } from '../utils/api-error.js';

export const requireAdmin: RequestHandler = (req, res, next) => {
  const token = parseCookie(req.headers.cookie, SESSION_COOKIE_NAME);
  const session = verifySessionToken(token);

  if (!session) {
    next(new ApiError(401, 'UNAUTHORIZED', 'Admin authentication required'));
    return;
  }

  res.locals.admin = session;
  next();
};
