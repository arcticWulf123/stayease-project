import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';
import { checkAvailability, parseIsoDate } from './availability.service.js';

export const availabilityRouter = Router();

const isoDateString = z.string().refine((v) => parseIsoDate(v) !== null, {
  message: 'Must be a valid YYYY-MM-DD date',
});

const availabilityQuerySchema = z
  .object({
    checkIn: isoDateString,
    checkOut: isoDateString,
    guests: z.coerce.number().int().min(1).max(20).optional(),
    roomTypeId: z.string().uuid().optional(),
  })
  .refine(
    (data) => {
      const start = parseIsoDate(data.checkIn);
      const end = parseIsoDate(data.checkOut);
      return start !== null && end !== null && end.getTime() > start.getTime();
    },
    {
      message: 'checkOut must be after checkIn',
      path: ['checkOut'],
    },
  );

availabilityRouter.get('/', validate(availabilityQuerySchema, 'query'), async (_req, res, next) => {
  try {
    const query = res.locals.validated.query as z.infer<typeof availabilityQuerySchema>;
    const result = await checkAvailability(query);
    res.json(result);
  } catch (error) {
    next(error);
  }
});
