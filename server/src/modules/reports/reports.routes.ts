import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../database/prisma.js';
import { BookingStatus, PaymentStatus, RoomStatus } from '../../generated/prisma/client.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

export const adminReportsRouter = Router();

adminReportsRouter.use(requireAdmin);

adminReportsRouter.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      totalRooms,
      availableRooms,
      totalBookings,
      pendingBookings,
      confirmedBookings,
      checkedInBookings,
      revenueAgg,
    ] = await Promise.all([
      prisma.room.count(),
      prisma.room.count({ where: { status: RoomStatus.AVAILABLE } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: BookingStatus.PENDING_PAYMENT } }),
      prisma.booking.count({ where: { status: BookingStatus.CONFIRMED } }),
      prisma.booking.count({ where: { status: BookingStatus.CHECKED_IN } }),
      prisma.payment.aggregate({
        where: { status: PaymentStatus.PAID },
        _sum: { amount: true },
      }),
    ]);

    res.json({
      stats: {
        totalRooms,
        availableRooms,
        totalBookings,
        pendingBookings,
        confirmedBookings,
        checkedInBookings,
        totalRevenue: Number(revenueAgg._sum.amount?.toString() ?? '0'),
      },
    });
  } catch (error) {
    next(error);
  }
});

const calendarQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Must be YYYY-MM').optional(),
});

adminReportsRouter.get(
  '/bookings/calendar',
  validate(calendarQuerySchema, 'query'),
  async (_req, res, next) => {
    try {
      const { month } = res.locals.validated.query as { month?: string };
      const now = new Date();
      const [year, mon] = (month ?? `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`)
        .split('-')
        .map(Number);

      const start = new Date(Date.UTC(year, mon - 1, 1));
      const end = new Date(Date.UTC(year, mon, 1));

      const bookings = await prisma.booking.findMany({
        where: {
          checkIn: { lt: end },
          checkOut: { gt: start },
          status: { in: [BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN] },
        },
        orderBy: { checkIn: 'asc' },
        include: {
          customer: { select: { fullName: true } },
          bookingRooms: {
            include: {
              room: {
                select: {
                  id: true,
                  roomNumber: true,
                  roomType: { select: { name: true } },
                },
              },
            },
          },
        },
      });

      res.json({
        month: `${year}-${String(mon).padStart(2, '0')}`,
        bookings: bookings.map((b) => ({
          id: b.id,
          reference: b.reference,
          status: b.status,
          checkIn: b.checkIn.toISOString().slice(0, 10),
          checkOut: b.checkOut.toISOString().slice(0, 10),
          guestName: b.customer.fullName,
          roomNumber: b.bookingRooms[0]?.room.roomNumber ?? '—',
          roomTypeName: b.bookingRooms[0]?.room.roomType.name ?? '—',
        })),
      });
    } catch (error) {
      next(error);
    }
  },
);

const revenueQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD').optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD').optional(),
});

adminReportsRouter.get(
  '/reports/revenue',
  validate(revenueQuerySchema, 'query'),
  async (_req, res, next) => {
    try {
      const { from, to } = res.locals.validated.query as { from?: string; to?: string };
      const now = new Date();
      const startDate = from
        ? new Date(`${from}T00:00:00.000Z`)
        : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const endDate = to
        ? new Date(`${to}T23:59:59.999Z`)
        : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));

      const [payments, refunds] = await Promise.all([
        prisma.payment.findMany({
          where: {
            status: { in: [PaymentStatus.PAID, PaymentStatus.PARTIALLY_REFUNDED, PaymentStatus.REFUNDED] },
            createdAt: { gte: startDate, lte: endDate },
          },
          select: { amount: true, paymentMethod: true },
        }),
        prisma.refund.findMany({
          where: { status: 'SUCCEEDED', createdAt: { gte: startDate, lte: endDate } },
          select: { amount: true },
        }),
      ]);

      let grossRevenue = 0;
      const byMethod: Record<string, number> = {};
      for (const p of payments) {
        const amt = Number(p.amount.toString());
        grossRevenue += amt;
        const method = p.paymentMethod ?? 'other';
        byMethod[method] = Math.round(((byMethod[method] ?? 0) + amt) * 100) / 100;
      }

      const refundedAmount = refunds.reduce((sum, r) => sum + Number(r.amount.toString()), 0);
      const netRevenue = Math.round((grossRevenue - refundedAmount) * 100) / 100;

      res.json({
        report: {
          from: startDate.toISOString().slice(0, 10),
          to: endDate.toISOString().slice(0, 10),
          grossRevenue: Math.round(grossRevenue * 100) / 100,
          refundedAmount: Math.round(refundedAmount * 100) / 100,
          netRevenue,
          paymentCount: payments.length,
          byMethod,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

adminReportsRouter.get(
  '/reports/occupancy',
  validate(calendarQuerySchema, 'query'),
  async (_req, res, next) => {
    try {
      const { month } = res.locals.validated.query as { month?: string };
      const now = new Date();
      const [year, mon] = (month ?? `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`)
        .split('-')
        .map(Number);

      const start = new Date(Date.UTC(year, mon - 1, 1));
      const end = new Date(Date.UTC(year, mon, 1));
      const daysInMonth = Math.round((end.getTime() - start.getTime()) / 86_400_000);

      const [activeRooms, bookings] = await Promise.all([
        prisma.room.count({ where: { status: RoomStatus.AVAILABLE } }),
        prisma.booking.findMany({
          where: {
            checkIn: { lt: end },
            checkOut: { gt: start },
            status: { in: [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN, BookingStatus.CHECKED_OUT] },
          },
          select: { checkIn: true, checkOut: true, _count: { select: { bookingRooms: true } } },
        }),
      ]);

      let bookedRoomNights = 0;
      for (const b of bookings) {
        const clampedStart = Math.max(b.checkIn.getTime(), start.getTime());
        const clampedEnd = Math.min(b.checkOut.getTime(), end.getTime());
        const nights = Math.max(0, Math.round((clampedEnd - clampedStart) / 86_400_000));
        bookedRoomNights += nights * Math.max(1, b._count.bookingRooms);
      }

      const availableRoomNights = activeRooms * daysInMonth;
      const occupancyRate =
        availableRoomNights > 0
          ? Math.round((bookedRoomNights / availableRoomNights) * 1000) / 10
          : 0;

      res.json({
        report: {
          month: `${year}-${String(mon).padStart(2, '0')}`,
          daysInMonth,
          activeRooms,
          availableRoomNights,
          bookedRoomNights,
          occupancyRate,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);
