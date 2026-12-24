import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';
import { ApiError } from '../utils/api-error.js';

type RequestSource = 'body' | 'query' | 'params';

// Parsed input goes in res.locals.validated[source] so handlers never read raw request data.
export function validate(schema: ZodTypeAny, source: RequestSource = 'body'): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      next(
        new ApiError(
          400,
          'VALIDATION_ERROR',
          'Request validation failed',
          result.error.flatten(),
        ),
      );
      return;
    }

    res.locals.validated = {
      ...(res.locals.validated as Record<string, unknown> | undefined),
      [source]: result.data,
    };
    next();
  };
}
