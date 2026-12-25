import { Router } from 'express';
import { z } from 'zod';
import { BookingStatus } from '../../generated/prisma/client.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import type { SessionPayload } from '../auth/auth.service.js';
import { parseIsoDate } from '../availability/availability.service.js';
import {
  cancelBookingByReference,
  createBooking,
  getBookingByReference,
  listBookings,
  transitionBookingStatus,
} from './bookings.service.js';

export const bookingsRouter = Router();

const isoDateString = z.string().refine((v) => parseIsoDate(v) !== null, {
  message: 'Must be a valid YYYY-MM-DD date',
});

const createBookingSchema = z
  .object({
    roomTypeId: z.string().uuid(),
    checkIn: isoDateString,
    checkOut: isoDateString,
    guests: z.coerce.number().int().min(1).max(20),
    customer: z.object({
      fullName: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(160),
      phone: z.string().trim().min(7).max(30),
    }),
  })
  .refine(
    (data) => {
      const start = parseIsoDate(data.checkIn);
      const end = parseIsoDate(data.checkOut);
      return start !== null && end !== null && end.getTime() > start.getTime();
    },
    { message: 'checkOut must be after checkIn', path: ['checkOut'] },
  );

const referenceParamSchema = z.object({ reference: z.string().trim().min(4).max(40) });
const idParamSchema = z.object({ id: z.string().uuid() });
const listQuerySchema = z.object({ status: z.nativeEnum(BookingStatus).optional() });
const updateStatusSchema = z.object({ status: z.nativeEnum(BookingStatus) });

bookingsRouter.get('/', requireAdmin, validate(listQuerySchema, 'query'), async (_req, res, next) => {
  try {
    const { status } = res.locals.validated.query as { status?: BookingStatus };
    const bookings = await listBookings(status);
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
});

bookingsRouter.post('/', validate(createBookingSchema, 'body'), async (_req, res, next) => {
  try {
    const body = res.locals.validated.body as z.infer<typeof createBookingSchema>;
    const booking = await createBooking(body);
    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
});

bookingsRouter.patch(
  '/:id/status',
  requireAdmin,
  validate(idParamSchema, 'params'),
  validate(updateStatusSchema, 'body'),
  async (_req, res, next) => {
    try {
      const { id } = res.locals.validated.params as { id: string };
      const { status } = res.locals.validated.body as { status: BookingStatus };
      const admin = res.locals.admin as SessionPayload;
      const booking = await transitionBookingStatus(id, status, admin.sub);
      res.json({ booking });
    } catch (error) {
      next(error);
    }
  },
);

bookingsRouter.post(
  '/:id/check-in',
  requireAdmin,
  validate(idParamSchema, 'params'),
  async (_req, res, next) => {
    try {
      const { id } = res.locals.validated.params as { id: string };
      const admin = res.locals.admin as SessionPayload;
      const booking = await transitionBookingStatus(id, BookingStatus.CHECKED_IN, admin.sub);
      res.json({ booking });
    } catch (error) {
      next(error);
    }
  },
);

bookingsRouter.post(
  '/:id/check-out',
  requireAdmin,
  validate(idParamSchema, 'params'),
  async (_req, res, next) => {
    try {
      const { id } = res.locals.validated.params as { id: string };
      const admin = res.locals.admin as SessionPayload;
      const booking = await transitionBookingStatus(id, BookingStatus.CHECKED_OUT, admin.sub);
      res.json({ booking });
    } catch (error) {
      next(error);
    }
  },
);

bookingsRouter.get('/:reference', validate(referenceParamSchema, 'params'), async (_req, res, next) => {
  try {
    const { reference } = res.locals.validated.params as { reference: string };
    const booking = await getBookingByReference(reference);
    res.json({ booking });
  } catch (error) {
    next(error);
  }
});

bookingsRouter.post(
  '/:reference/cancel',
  validate(referenceParamSchema, 'params'),
  async (_req, res, next) => {
    try {
      const { reference } = res.locals.validated.params as { reference: string };
      const booking = await cancelBookingByReference(reference);
      res.json({ booking });
    } catch (error) {
      next(error);
    }
  },
);
