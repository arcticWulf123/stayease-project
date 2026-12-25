import { prisma } from '../../database/prisma.js';
import { BookingStatus, RoomStatus, type Prisma } from '../../generated/prisma/client.js';

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseIsoDate(value: string): Date | null {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

export function calculateNights(checkIn: Date, checkOut: Date): number {
  return Math.round((checkOut.getTime() - checkIn.getTime()) / MS_PER_DAY);
}

// Half-open [checkIn, checkOut) overlap for confirmed/checked-in bookings or unexpired holds.
export function buildBlockingBookingWhere(
  checkIn: Date,
  checkOut: Date,
  now: Date = new Date(),
): Prisma.BookingWhereInput {
  return {
    checkIn: { lt: checkOut },
    checkOut: { gt: checkIn },
    OR: [
      { status: { in: [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN] } },
      {
        status: BookingStatus.PENDING_PAYMENT,
        reservationExpiresAt: { gt: now },
      },
    ],
  };
}

export interface AvailabilityParams {
  checkIn: string;
  checkOut: string;
  guests?: number;
  roomTypeId?: string;
}

export async function checkAvailability(params: AvailabilityParams) {
  const checkInDate = parseIsoDate(params.checkIn)!;
  const checkOutDate = parseIsoDate(params.checkOut)!;
  const nights = calculateNights(checkInDate, checkOutDate);
  const blockingWhere = buildBlockingBookingWhere(checkInDate, checkOutDate);

  const rows = await prisma.roomType.findMany({
    where: {
      ...(params.roomTypeId ? { id: params.roomTypeId } : {}),
      ...(params.guests ? { capacity: { gte: params.guests } } : {}),
    },
    orderBy: { basePrice: 'asc' },
    select: {
      id: true,
      propertyId: true,
      name: true,
      description: true,
      basePrice: true,
      capacity: true,
      amenities: true,
      images: {
        orderBy: { sortOrder: 'asc' },
        select: { id: true, url: true, altText: true, sortOrder: true },
      },
      _count: {
        select: {
          rooms: {
            where: {
              status: RoomStatus.AVAILABLE,
              bookingRooms: { none: { booking: blockingWhere } },
            },
          },
        },
      },
    },
  });

  const roomTypes = rows
    .filter((rt) => rt._count.rooms > 0)
    .map((rt) => ({
      id: rt.id,
      propertyId: rt.propertyId,
      name: rt.name,
      description: rt.description ?? '',
      basePrice: Number(rt.basePrice.toString()),
      capacity: rt.capacity,
      amenities: rt.amenities,
      availableRooms: rt._count.rooms,
      images: rt.images.map((img) => ({
        id: img.id,
        url: img.url,
        altText: img.altText ?? rt.name,
        sortOrder: img.sortOrder,
      })),
    }));

  return {
    checkIn: params.checkIn,
    checkOut: params.checkOut,
    nights,
    guests: params.guests ?? null,
    roomTypes,
  };
}
