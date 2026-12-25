import { randomBytes } from 'node:crypto';
import { prisma } from '../../database/prisma.js';
import { BookingStatus, Prisma, RoomStatus } from '../../generated/prisma/client.js';
import { ApiError } from '../../utils/api-error.js';
import {
  buildBlockingBookingWhere,
  calculateNights,
  parseIsoDate,
} from '../availability/availability.service.js';
import { sendCancellationNotice } from '../notifications/notifications.service.js';

export const HOLD_DURATION_MS = 15 * 60 * 1000;
const TAX_RATE = 0.1;
const MAX_TX_RETRIES = 3;

const ALLOWED_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  [BookingStatus.PENDING_PAYMENT]: [
    BookingStatus.CONFIRMED,
    BookingStatus.CANCELLED,
    BookingStatus.REJECTED,
  ],
  [BookingStatus.CONFIRMED]: [BookingStatus.CHECKED_IN, BookingStatus.CANCELLED],
  [BookingStatus.CHECKED_IN]: [BookingStatus.CHECKED_OUT],
  [BookingStatus.CHECKED_OUT]: [],
  [BookingStatus.CANCELLED]: [],
  [BookingStatus.REJECTED]: [],
};

export function isValidTransition(from: BookingStatus, to: BookingStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function generateBookingReference(now: Date = new Date()): string {
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = randomBytes(3).toString('hex').toUpperCase();
  return `SE-${datePart}-${randPart}`;
}

export function calculateBookingTotal(basePrice: number, nights: number) {
  const subtotal = Math.round(basePrice * nights * 100) / 100;
  const taxes = Math.round(subtotal * TAX_RATE * 100) / 100;
  const totalAmount = Math.round((subtotal + taxes) * 100) / 100;
  return { subtotal, taxes, totalAmount };
}

export interface CreateBookingInput {
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  customer: {
    fullName: string;
    email: string;
    phone: string;
  };
}

function isSerializationFailure(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2034'
  );
}

export async function createBooking(input: CreateBookingInput) {
  const checkInDate = parseIsoDate(input.checkIn)!;
  const checkOutDate = parseIsoDate(input.checkOut)!;
  const nights = calculateNights(checkInDate, checkOutDate);

  for (let attempt = 1; attempt <= MAX_TX_RETRIES; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const now = new Date();
          const roomType = await tx.roomType.findUnique({
            where: { id: input.roomTypeId },
            select: { id: true, name: true, basePrice: true, capacity: true },
          });

          if (!roomType) {
            throw new ApiError(404, 'NOT_FOUND', 'Room type not found');
          }

          if (input.guests > roomType.capacity) {
            throw new ApiError(
              400,
              'CAPACITY_EXCEEDED',
              `${roomType.name} supports up to ${roomType.capacity} guests`,
            );
          }

          const blockingWhere = buildBlockingBookingWhere(checkInDate, checkOutDate, now);
          const availableRoom = await tx.room.findFirst({
            where: {
              roomTypeId: roomType.id,
              status: RoomStatus.AVAILABLE,
              bookingRooms: { none: { booking: blockingWhere } },
            },
            orderBy: { roomNumber: 'asc' },
            select: { id: true, roomNumber: true },
          });

          if (!availableRoom) {
            throw new ApiError(
              409,
              'NO_ROOMS_AVAILABLE',
              'No rooms of this type are available for the selected dates',
            );
          }

          const basePrice = Number(roomType.basePrice.toString());
          const { subtotal, taxes, totalAmount } = calculateBookingTotal(basePrice, nights);
          const reservationExpiresAt = new Date(now.getTime() + HOLD_DURATION_MS);

          const customer = await tx.customer.create({
            data: {
              fullName: input.customer.fullName,
              email: input.customer.email,
              phone: input.customer.phone,
            },
            select: { id: true, fullName: true, email: true, phone: true },
          });

          const booking = await tx.booking.create({
            data: {
              customerId: customer.id,
              reference: generateBookingReference(now),
              checkIn: checkInDate,
              checkOut: checkOutDate,
              totalAmount: totalAmount.toFixed(2),
              status: BookingStatus.PENDING_PAYMENT,
              reservationExpiresAt,
              bookingRooms: {
                create: {
                  roomId: availableRoom.id,
                  pricePerNight: roomType.basePrice,
                },
              },
            },
            select: {
              id: true,
              reference: true,
              status: true,
              reservationExpiresAt: true,
              createdAt: true,
            },
          });

          return {
            id: booking.id,
            reference: booking.reference,
            status: booking.status,
            checkIn: input.checkIn,
            checkOut: input.checkOut,
            nights,
            subtotal,
            taxes,
            totalAmount,
            reservationExpiresAt: booking.reservationExpiresAt?.toISOString() ?? null,
            roomType: { id: roomType.id, name: roomType.name, basePrice },
            roomNumber: availableRoom.roomNumber,
            customer,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (isSerializationFailure(error) && attempt < MAX_TX_RETRIES) {
        continue;
      }
      throw error;
    }
  }

  throw new ApiError(409, 'BOOKING_CONFLICT', 'Could not complete booking due to concurrent requests');
}

export async function getBookingByReference(reference: string) {
  const booking = await prisma.booking.findUnique({
    where: { reference },
    include: {
      customer: { select: { id: true, fullName: true, email: true, phone: true } },
      bookingRooms: {
        include: {
          room: {
            select: {
              roomNumber: true,
              roomType: { select: { id: true, name: true, basePrice: true } },
            },
          },
        },
      },
    },
  });

  if (!booking) {
    throw new ApiError(404, 'NOT_FOUND', 'Booking not found');
  }

  const firstRoom = booking.bookingRooms[0]?.room;
  return {
    id: booking.id,
    reference: booking.reference,
    status: booking.status,
    checkIn: booking.checkIn.toISOString().slice(0, 10),
    checkOut: booking.checkOut.toISOString().slice(0, 10),
    nights: calculateNights(booking.checkIn, booking.checkOut),
    totalAmount: Number(booking.totalAmount.toString()),
    reservationExpiresAt: booking.reservationExpiresAt?.toISOString() ?? null,
    roomNumber: firstRoom?.roomNumber ?? null,
    roomType: firstRoom
      ? {
          id: firstRoom.roomType.id,
          name: firstRoom.roomType.name,
          basePrice: Number(firstRoom.roomType.basePrice.toString()),
        }
      : null,
    customer: booking.customer,
  };
}

export async function cancelBookingByReference(reference: string) {
  const existing = await prisma.booking.findUnique({
    where: { reference },
    select: {
      id: true,
      reference: true,
      status: true,
      customer: { select: { fullName: true, email: true } },
    },
  });

  if (!existing) {
    throw new ApiError(404, 'NOT_FOUND', 'Booking not found');
  }

  if (!isValidTransition(existing.status, BookingStatus.CANCELLED)) {
    throw new ApiError(
      409,
      'INVALID_STATUS_TRANSITION',
      `Cannot cancel booking in ${existing.status} status`,
    );
  }

  const updated = await prisma.booking.update({
    where: { id: existing.id },
    data: { status: BookingStatus.CANCELLED },
    select: { id: true, reference: true, status: true },
  });

  void sendCancellationNotice({
    to: existing.customer.email,
    guestName: existing.customer.fullName,
    reference: existing.reference,
  }).catch((err) => console.error('Cancellation email failed:', err));

  return updated;
}

export async function listBookings(status?: BookingStatus) {
  const rows = await prisma.booking.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: 'desc' },
    include: {
      customer: { select: { id: true, fullName: true, email: true, phone: true } },
      bookingRooms: {
        include: {
          room: {
            select: {
              roomNumber: true,
              roomType: { select: { id: true, name: true } },
            },
          },
        },
      },
      payments: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { id: true, status: true, paymentMethod: true, amount: true },
      },
    },
  });

  return rows.map((b) => ({
    id: b.id,
    reference: b.reference,
    status: b.status,
    checkIn: b.checkIn.toISOString().slice(0, 10),
    checkOut: b.checkOut.toISOString().slice(0, 10),
    nights: calculateNights(b.checkIn, b.checkOut),
    totalAmount: Number(b.totalAmount.toString()),
    reservationExpiresAt: b.reservationExpiresAt?.toISOString() ?? null,
    createdAt: b.createdAt.toISOString(),
    customer: b.customer,
    roomNumber: b.bookingRooms[0]?.room.roomNumber ?? null,
    roomTypeName: b.bookingRooms[0]?.room.roomType.name ?? null,
    latestPayment: b.payments[0]
      ? { ...b.payments[0], amount: Number(b.payments[0].amount.toString()) }
      : null,
  }));
}

export async function transitionBookingStatus(
  id: string,
  nextStatus: BookingStatus,
  adminId: string,
) {
  const existing = await prisma.booking.findUnique({
    where: { id },
    select: { id: true, reference: true, status: true },
  });

  if (!existing) {
    throw new ApiError(404, 'NOT_FOUND', 'Booking not found');
  }

  if (!isValidTransition(existing.status, nextStatus)) {
    throw new ApiError(
      409,
      'INVALID_STATUS_TRANSITION',
      `Cannot transition booking from ${existing.status} to ${nextStatus}`,
    );
  }

  return prisma.booking.update({
    where: { id },
    data: { status: nextStatus, managedById: adminId },
    select: { id: true, reference: true, status: true, managedById: true },
  });
}
