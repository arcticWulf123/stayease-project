import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import express from 'express';
import { z } from 'zod';
import { app } from '../src/app.js';
import { BookingStatus } from '../src/generated/prisma/client.js';
import { errorHandler, notFoundHandler } from '../src/middleware/error-handler.js';
import { validate } from '../src/middleware/validate.js';
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from '../src/modules/auth/auth.service.js';
import { calculateNights, parseIsoDate } from '../src/modules/availability/availability.service.js';
import {
  calculateBookingTotal,
  generateBookingReference,
  isValidTransition,
} from '../src/modules/bookings/bookings.service.js';
import {
  sendBookingConfirmation,
  sendCancellationNotice,
  sendPaymentReceipt,
} from '../src/modules/notifications/notifications.service.js';
import { verifyPayMongoSignature } from '../src/modules/payments/payments.service.js';

interface TestResponse {
  status: number;
  body: Record<string, any>;
}

async function requestJson(
  serverApp: express.Express,
  path: string,
  init?: RequestInit,
): Promise<TestResponse> {
  const server = serverApp.listen(0);
  await once(server, 'listening');
  const address = server.address() as AddressInfo;

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}${path}`, init);
    return {
      status: response.status,
      body: (await response.json()) as Record<string, any>,
    };
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

const testApp = express();
testApp.use(express.json());
testApp.post(
  '/validate',
  validate(z.object({ name: z.string().trim().min(1) })),
  (_req, res) => {
    res.json({ validated: res.locals.validated.body });
  },
);
testApp.get(
  '/search',
  validate(z.object({ page: z.coerce.number().int().positive() }), 'query'),
  (_req, res) => {
    res.json({ validated: res.locals.validated.query });
  },
);
testApp.get('/fail', () => {
  throw new Error('database password leaked');
});
testApp.use(notFoundHandler);
testApp.use(errorHandler);

test('GET /api/v1/health returns ok', async () => {
  const response = await requestJson(app, '/api/v1/health');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
});

test('unknown routes return a 404 error envelope', async () => {
  const response = await requestJson(app, '/api/v1/missing');

  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, 'NOT_FOUND');
  assert.match(response.body.error.message, /GET \/api\/v1\/missing/);
});

test('malformed JSON returns INVALID_JSON', async () => {
  const response = await requestJson(app, '/api/v1/unknown', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"name":',
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_JSON');
});

test('validation rejects invalid input with field details', async () => {
  const response = await requestJson(testApp, '/validate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: '   ' }),
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  assert.ok(response.body.error.details.fieldErrors.name.length > 0);
});

test('validation passes parsed body data to the handler', async () => {
  const response = await requestJson(testApp, '/validate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: '  Room 101  ', ignored: true }),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { validated: { name: 'Room 101' } });
});

test('validation supports query input', async () => {
  const response = await requestJson(testApp, '/search?page=2');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { validated: { page: 2 } });
});

test('GET /api/v1/room-types/:id rejects invalid UUIDs', async () => {
  const response = await requestJson(app, '/api/v1/room-types/not-a-uuid');

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  assert.ok(response.body.error.details.fieldErrors.id.length > 0);
});

test('availability date helpers validate calendar dates and calculate nights', () => {
  const checkIn = parseIsoDate('2026-12-28');
  const checkOut = parseIsoDate('2026-12-31');
  assert.ok(checkIn && checkOut);
  assert.equal(calculateNights(checkIn, checkOut), 3);
  assert.equal(parseIsoDate('2026-02-30'), null);
});

test('GET /api/v1/availability rejects checkOut on or before checkIn', async () => {
  const response = await requestJson(app, '/api/v1/availability?checkIn=2026-12-31&checkOut=2026-12-31');

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  assert.ok(response.body.error.details.fieldErrors.checkOut.length > 0);
});

test('GET /api/v1/availability rejects invalid guests count', async () => {
  const response = await requestJson(app, '/api/v1/availability?checkIn=2026-12-28&checkOut=2026-12-31&guests=0');

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  assert.ok(response.body.error.details.fieldErrors.guests.length > 0);
});

test('booking helpers compute totals, references, and valid status transitions', () => {
  assert.deepEqual(calculateBookingTotal(2400, 3), {
    subtotal: 7200,
    taxes: 720,
    totalAmount: 7920,
  });
  assert.match(generateBookingReference(new Date('2026-12-25T00:00:00Z')), /^SE-20261225-[0-9A-F]{6}$/);
  assert.equal(isValidTransition(BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED), true);
  assert.equal(isValidTransition(BookingStatus.CHECKED_OUT, BookingStatus.CANCELLED), false);
});

test('POST /api/v1/bookings rejects invalid booking payloads', async () => {
  const response = await requestJson(app, '/api/v1/bookings', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      roomTypeId: 'not-a-uuid',
      checkIn: '2026-12-31',
      checkOut: '2026-12-28',
      guests: 2,
      customer: { fullName: 'M', email: 'bad-email', phone: '123' },
    }),
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
});

test('verifyPayMongoSignature accepts valid HMAC-SHA256 and rejects tampered payloads', () => {
  const secret = 'whsk_test_secret_123';
  const rawBody = '{"data":{"id":"evt_1","attributes":{"type":"checkout_session.payment.paid"}}}';
  const timestamp = '1735100000';
  const sig = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  const header = `t=${timestamp},te=${sig},li=`;

  assert.equal(verifyPayMongoSignature(rawBody, header, secret, false), true);
  assert.equal(verifyPayMongoSignature(`${rawBody} `, header, secret, false), false);
  assert.equal(verifyPayMongoSignature(rawBody, header, 'wrong_secret', false), false);
  assert.equal(verifyPayMongoSignature(rawBody, undefined, secret, false), false);
});

test('POST /api/v1/payments/checkout rejects invalid bookingReference', async () => {
  const response = await requestJson(app, '/api/v1/payments/checkout', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ bookingReference: '' }),
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
});

test('auth helpers hash passwords and sign/verify session tokens', () => {
  const hash = hashPassword('StayEaseAdmin123!');
  assert.equal(verifyPassword('StayEaseAdmin123!', hash), true);
  assert.equal(verifyPassword('wrong-password', hash), false);

  const token = signSessionToken({ sub: 'admin-1', email: 'admin@stayease.ph', role: 'OWNER' });
  const payload = verifySessionToken(token);
  assert.equal(payload?.email, 'admin@stayease.ph');
  assert.equal(verifySessionToken(`${token}tampered`), null);
});

test('admin routes reject unauthenticated requests with 401', async () => {
  const [dash, rooms, rev, occ] = await Promise.all([
    requestJson(app, '/api/v1/admin/dashboard'),
    requestJson(app, '/api/v1/rooms'),
    requestJson(app, '/api/v1/admin/reports/revenue'),
    requestJson(app, '/api/v1/admin/reports/occupancy'),
  ]);

  for (const res of [dash, rooms, rev, occ]) {
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  }
});

test('security headers are set and x-powered-by is hidden', async () => {
  const server = app.listen(0);
  await once(server, 'listening');
  const address = server.address() as AddressInfo;

  try {
    const res = await fetch(`http://127.0.0.1:${address.port}/api/v1/health`);
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('notification helpers return preview results when RESEND_API_KEY is unset', async () => {
  const [conf, receipt, cancel] = await Promise.all([
    sendBookingConfirmation({
      to: 'guest@example.com',
      guestName: 'Maria',
      reference: 'SE-20261225-ABC123',
      roomName: 'Deluxe Room',
      checkIn: '2026-12-28',
      checkOut: '2026-12-31',
      totalAmount: 7920,
    }),
    sendPaymentReceipt({
      to: 'guest@example.com',
      guestName: 'Maria',
      reference: 'SE-20261225-ABC123',
      amount: 7920,
      paymentMethod: 'gcash',
    }),
    sendCancellationNotice({
      to: 'guest@example.com',
      guestName: 'Maria',
      reference: 'SE-20261225-ABC123',
    }),
  ]);

  for (const res of [conf, receipt, cancel]) {
    assert.deepEqual(res, { delivered: false, preview: true });
  }
});

test('unexpected errors return 500 without leaking details', async () => {
  const originalError = console.error;
  console.error = () => {};

  try {
    const response = await requestJson(testApp, '/fail');

    assert.equal(response.status, 500);
    assert.deepEqual(response.body, {
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
    });
  } finally {
    console.error = originalError;
  }
});
