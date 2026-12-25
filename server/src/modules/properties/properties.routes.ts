import { Router } from 'express';
import { prisma } from '../../database/prisma.js';

export const propertiesRouter = Router();

propertiesRouter.get('/', async (_req, res, next) => {
  try {
    const properties = await prisma.property.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        address: true,
        contactNumber: true,
        email: true,
      },
    });

    res.json({ properties });
  } catch (error) {
    next(error);
  }
});
