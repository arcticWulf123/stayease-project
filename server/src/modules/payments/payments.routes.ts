import { Router, type Request } from 'express';
import { z } from 'zod';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  createCheckoutSession,
  createRefund,
  getPaymentById,
  handlePayMongoWebhook,
  listPayments,
} from './payments.service.js';

export const paymentsRouter = Router();
export const webhooksRouter = Router();

const checkoutBodySchema = z.object({
  bookingReference: z.string().trim().min(4).max(40),
});

const idParamSchema = z.object({
  id: z.string().uuid(),
});

const refundBodySchema = z.object({
  amount: z.coerce.number().positive().optional(),
});

paymentsRouter.get('/', requireAdmin, async (_req, res, next) => {
  try {
    const payments = await listPayments();
    res.json({ payments });
  } catch (error) {
    next(error);
  }
});

paymentsRouter.post('/checkout', validate(checkoutBodySchema, 'body'), async (_req, res, next) => {
  try {
    const { bookingReference } = res.locals.validated.body as { bookingReference: string };
    const checkout = await createCheckoutSession(bookingReference);
    res.status(201).json({ checkout });
  } catch (error) {
    next(error);
  }
});

paymentsRouter.post(
  '/:id/refund',
  requireAdmin,
  validate(idParamSchema, 'params'),
  validate(refundBodySchema, 'body'),
  async (_req, res, next) => {
    try {
      const { id } = res.locals.validated.params as { id: string };
      const { amount } = res.locals.validated.body as { amount?: number };
      const result = await createRefund(id, amount);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  },
);

paymentsRouter.get('/:id', validate(idParamSchema, 'params'), async (_req, res, next) => {
  try {
    const { id } = res.locals.validated.params as { id: string };
    const payment = await getPaymentById(id);
    res.json({ payment });
  } catch (error) {
    next(error);
  }
});

webhooksRouter.post('/paymongo', async (req: Request & { rawBody?: string }, res, next) => {
  try {
    const rawBody = req.rawBody ?? JSON.stringify(req.body ?? {});
    const signature = req.header('paymongo-signature');
    const result = await handlePayMongoWebhook(rawBody, signature);
    res.json({ received: true, ...result });
  } catch (error) {
    next(error);
  }
});
