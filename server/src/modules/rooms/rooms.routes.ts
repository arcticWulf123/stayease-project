import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../database/prisma.js';
import { RoomStatus } from '../../generated/prisma/client.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/api-error.js';

export const roomTypesRouter = Router();

const roomTypeSelect = {
  id: true,
  propertyId: true,
  name: true,
  description: true,
  basePrice: true,
  capacity: true,
  amenities: true,
  images: {
    orderBy: { sortOrder: 'asc' as const },
    select: { id: true, url: true, altText: true, sortOrder: true },
  },
  _count: {
    select: {
      rooms: { where: { status: RoomStatus.AVAILABLE } },
    },
  },
};

function serializeRoomType(rt: {
  id: string;
  propertyId: string;
  name: string;
  description: string | null;
  basePrice: { toString(): string };
  capacity: number;
  amenities: string[];
  images: { id: string; url: string; altText: string | null; sortOrder: number }[];
  _count: { rooms: number };
}) {
  return {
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
  };
}

roomTypesRouter.get('/', async (_req, res, next) => {
  try {
    const rows = await prisma.roomType.findMany({
      orderBy: { basePrice: 'asc' },
      select: roomTypeSelect,
    });

    res.json({ roomTypes: rows.map(serializeRoomType) });
  } catch (error) {
    next(error);
  }
});

const idParamSchema = z.object({ id: z.string().uuid() });

roomTypesRouter.get('/:id', validate(idParamSchema, 'params'), async (_req, res, next) => {
  try {
    const { id } = res.locals.validated.params as { id: string };
    const row = await prisma.roomType.findUnique({
      where: { id },
      select: roomTypeSelect,
    });

    if (!row) {
      next(new ApiError(404, 'NOT_FOUND', 'Room type not found'));
      return;
    }

    res.json({ roomType: serializeRoomType(row) });
  } catch (error) {
    next(error);
  }
});

const roomTypeMutationSchema = z.object({
  propertyId: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional(),
  basePrice: z.coerce.number().positive(),
  capacity: z.coerce.number().int().min(1).max(20),
  amenities: z.array(z.string().trim().min(1)).default([]),
});

roomTypesRouter.post('/', requireAdmin, validate(roomTypeMutationSchema, 'body'), async (_req, res, next) => {
  try {
    const body = res.locals.validated.body as z.infer<typeof roomTypeMutationSchema>;
    const property = body.propertyId
      ? { id: body.propertyId }
      : await prisma.property.findFirst({ select: { id: true } });
    if (!property) {
      next(new ApiError(404, 'NOT_FOUND', 'No property found'));
      return;
    }

    const created = await prisma.roomType.create({
      data: {
        propertyId: property.id,
        name: body.name,
        description: body.description,
        basePrice: body.basePrice.toFixed(2),
        capacity: body.capacity,
        amenities: body.amenities,
      },
      select: roomTypeSelect,
    });
    res.status(201).json({ roomType: serializeRoomType(created) });
  } catch (error) {
    next(error);
  }
});

roomTypesRouter.patch(
  '/:id',
  requireAdmin,
  validate(idParamSchema, 'params'),
  validate(roomTypeMutationSchema.partial(), 'body'),
  async (_req, res, next) => {
    try {
      const { id } = res.locals.validated.params as { id: string };
      const body = res.locals.validated.body as Partial<z.infer<typeof roomTypeMutationSchema>>;
      const updated = await prisma.roomType.update({
        where: { id },
        data: {
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.basePrice !== undefined ? { basePrice: body.basePrice.toFixed(2) } : {}),
          ...(body.capacity !== undefined ? { capacity: body.capacity } : {}),
          ...(body.amenities !== undefined ? { amenities: body.amenities } : {}),
        },
        select: roomTypeSelect,
      });
      res.json({ roomType: serializeRoomType(updated) });
    } catch (error) {
      next(error);
    }
  },
);

export const roomsRouter = Router();
roomsRouter.use(requireAdmin);

roomsRouter.get('/', async (_req, res, next) => {
  try {
    const rooms = await prisma.room.findMany({
      orderBy: { roomNumber: 'asc' },
      select: {
        id: true,
        roomNumber: true,
        status: true,
        roomTypeId: true,
        roomType: { select: { name: true, basePrice: true, capacity: true } },
      },
    });
    res.json({
      rooms: rooms.map((r) => ({
        id: r.id,
        roomNumber: r.roomNumber,
        status: r.status,
        roomTypeId: r.roomTypeId,
        roomTypeName: r.roomType.name,
        basePrice: Number(r.roomType.basePrice.toString()),
        capacity: r.roomType.capacity,
      })),
    });
  } catch (error) {
    next(error);
  }
});

const createRoomSchema = z.object({
  roomTypeId: z.string().uuid(),
  roomNumber: z.string().trim().min(1).max(20),
  status: z.nativeEnum(RoomStatus).default(RoomStatus.AVAILABLE),
});

roomsRouter.post('/', validate(createRoomSchema, 'body'), async (_req, res, next) => {
  try {
    const body = res.locals.validated.body as z.infer<typeof createRoomSchema>;
    const rt = await prisma.roomType.findUnique({
      where: { id: body.roomTypeId },
      select: { id: true, propertyId: true },
    });
    if (!rt) {
      next(new ApiError(404, 'NOT_FOUND', 'Room type not found'));
      return;
    }

    const room = await prisma.room.create({
      data: {
        roomTypeId: rt.id,
        propertyId: rt.propertyId,
        roomNumber: body.roomNumber,
        status: body.status,
      },
      select: { id: true, roomNumber: true, status: true, roomTypeId: true },
    });
    res.status(201).json({ room });
  } catch (error) {
    next(error);
  }
});

const roomStatusSchema = z.object({ status: z.nativeEnum(RoomStatus) });

roomsRouter.patch(
  '/:id/status',
  validate(idParamSchema, 'params'),
  validate(roomStatusSchema, 'body'),
  async (_req, res, next) => {
    try {
      const { id } = res.locals.validated.params as { id: string };
      const { status } = res.locals.validated.body as { status: RoomStatus };
      const room = await prisma.room.update({
        where: { id },
        data: { status },
        select: { id: true, roomNumber: true, status: true, roomTypeId: true },
      });
      res.json({ room });
    } catch (error) {
      next(error);
    }
  },
);
