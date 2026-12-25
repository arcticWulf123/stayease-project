import express, { type Request } from 'express';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { availabilityRouter } from './modules/availability/availability.routes.js';
import { bookingsRouter } from './modules/bookings/bookings.routes.js';
import { paymentsRouter, webhooksRouter } from './modules/payments/payments.routes.js';
import { propertiesRouter } from './modules/properties/properties.routes.js';
import { adminReportsRouter } from './modules/reports/reports.routes.js';
import { roomsRouter, roomTypesRouter } from './modules/rooms/rooms.routes.js';

export const app = express();

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(
  express.json({
    limit: '100kb',
    verify: (req, _res, buf) => {
      (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  }),
);

app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/properties', propertiesRouter);
app.use('/api/v1/room-types', roomTypesRouter);
app.use('/api/v1/rooms', roomsRouter);
app.use('/api/v1/availability', availabilityRouter);
app.use('/api/v1/bookings', bookingsRouter);
app.use('/api/v1/payments', paymentsRouter);
app.use('/api/v1/webhooks', webhooksRouter);
app.use('/api/v1/admin', adminReportsRouter);

app.use(notFoundHandler);
app.use(errorHandler);
