import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env.js';
import { prisma } from '../../database/prisma.js';
import { BookingStatus, PaymentStatus } from '../../generated/prisma/client.js';
import { ApiError } from '../../utils/api-error.js';
import { isValidTransition } from '../bookings/bookings.service.js';
import { sendBookingConfirmation, sendPaymentReceipt } from '../notifications/notifications.service.js';

const PAYMONGO_API = 'https://api.paymongo.com/v1';

export function verifyPayMongoSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  webhookSecret: string,
  liveMode: boolean = false,
): boolean {
  if (!signatureHeader || !webhookSecret) return false;

  const parts = Object.fromEntries(
    signatureHeader.split(',').map((segment) => {
      const idx = segment.indexOf('=');
      return idx > 0 ? [segment.slice(0, idx).trim(), segment.slice(idx + 1).trim()] : ['', ''];
    }),
  );

  const timestamp = parts.t;
  const providedSig = liveMode ? parts.li : parts.te;
  if (!timestamp || !providedSig) return false;

  const expectedHex = createHmac('sha256', webhookSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(providedSig, 'hex');
  if (expectedBuf.length === 0 || expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, providedBuf);
}

export async function createCheckoutSession(bookingReference: string) {
  if (!env.PAYMONGO_SECRET_KEY) {
    throw new ApiError(
      503,
      'PAYMENT_GATEWAY_NOT_CONFIGURED',
      'PayMongo credentials are not configured on this server',
    );
  }

  const booking = await prisma.booking.findUnique({
    where: { reference: bookingReference },
    include: {
      customer: true,
      bookingRooms: {
        include: { room: { include: { roomType: true } } },
      },
    },
  });

  if (!booking) {
    throw new ApiError(404, 'NOT_FOUND', 'Booking not found');
  }

  if (booking.status !== BookingStatus.PENDING_PAYMENT) {
    throw new ApiError(
      409,
      'INVALID_BOOKING_STATUS',
      `Booking ${booking.reference} is already in ${booking.status} status`,
    );
  }

  if (booking.reservationExpiresAt && booking.reservationExpiresAt <= new Date()) {
    throw new ApiError(409, 'HOLD_EXPIRED', 'Temporary room hold has expired');
  }

  const amountPhp = Number(booking.totalAmount.toString());
  const amountCentavos = Math.round(amountPhp * 100);
  const roomName = booking.bookingRooms[0]?.room.roomType.name ?? 'StayEase Room';
  const authHeader = `Basic ${Buffer.from(`${env.PAYMONGO_SECRET_KEY}:`).toString('base64')}`;

  const response = await fetch(`${PAYMONGO_API}/checkout_sessions`, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      data: {
        attributes: {
          send_email_receipt: true,
          show_description: true,
          show_line_items: true,
          reference_number: booking.reference,
          description: `StayEase reservation ${booking.reference} — ${roomName}`,
          payment_method_types: ['gcash', 'paymaya', 'card', 'dob'],
          line_items: [
            {
              currency: 'PHP',
              amount: amountCentavos,
              name: `${roomName} (${booking.reference})`,
              quantity: 1,
            },
          ],
          billing: {
            name: booking.customer.fullName,
            email: booking.customer.email,
            phone: booking.customer.phone,
          },
          success_url: `${env.APP_BASE_URL}/?booking=${encodeURIComponent(booking.reference)}&payment=success`,
          cancel_url: `${env.APP_BASE_URL}/?booking=${encodeURIComponent(booking.reference)}&payment=cancelled`,
        },
      },
    }),
  });

  const payload = (await response.json().catch(() => null)) as {
    data?: { id?: string; attributes?: { checkout_url?: string } };
    errors?: { detail?: string }[];
  } | null;

  if (!response.ok || !payload?.data?.id || !payload.data.attributes?.checkout_url) {
    const detail = payload?.errors?.[0]?.detail ?? 'PayMongo checkout session creation failed';
    throw new ApiError(502, 'PAYMENT_GATEWAY_ERROR', detail);
  }

  const payment = await prisma.payment.create({
    data: {
      bookingId: booking.id,
      gatewayCheckoutSessionId: payload.data.id,
      amount: booking.totalAmount,
      status: PaymentStatus.PENDING,
    },
    select: { id: true, gatewayCheckoutSessionId: true, status: true },
  });

  return {
    paymentId: payment.id,
    checkoutSessionId: payload.data.id,
    checkoutUrl: payload.data.attributes.checkout_url,
    bookingReference: booking.reference,
    amount: amountPhp,
  };
}

export async function getPaymentById(id: string) {
  const payment = await prisma.payment.findUnique({
    where: { id },
    select: {
      id: true,
      bookingId: true,
      gatewayCheckoutSessionId: true,
      gatewayReference: true,
      amount: true,
      status: true,
      paymentMethod: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!payment) {
    throw new ApiError(404, 'NOT_FOUND', 'Payment not found');
  }

  return { ...payment, amount: Number(payment.amount.toString()) };
}

interface PayMongoWebhookPayload {
  data?: {
    id?: string;
    attributes?: {
      type?: string;
      livemode?: boolean;
      data?: {
        id?: string;
        attributes?: {
          payments?: { id?: string; attributes?: { source?: { type?: string } } }[];
        };
      };
    };
  };
}

export async function handlePayMongoWebhook(rawBody: string, signatureHeader: string | undefined) {
  if (!env.PAYMONGO_WEBHOOK_SECRET) {
    throw new ApiError(
      503,
      'WEBHOOK_NOT_CONFIGURED',
      'PayMongo webhook secret is not configured on this server',
    );
  }

  let parsed: PayMongoWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as PayMongoWebhookPayload;
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'Invalid webhook JSON payload');
  }

  const liveMode = Boolean(parsed.data?.attributes?.livemode);
  if (!verifyPayMongoSignature(rawBody, signatureHeader, env.PAYMONGO_WEBHOOK_SECRET, liveMode)) {
    throw new ApiError(401, 'INVALID_WEBHOOK_SIGNATURE', 'Webhook signature verification failed');
  }

  const eventId = parsed.data?.id;
  const eventType = parsed.data?.attributes?.type;
  const resource = parsed.data?.attributes?.data;
  if (!eventId || !eventType) {
    throw new ApiError(400, 'INVALID_WEBHOOK_PAYLOAD', 'Missing PayMongo event metadata');
  }

  return prisma.$transaction(async (tx) => {
    const existingEvent = await tx.webhookEvent.findUnique({ where: { eventId } });
    if (existingEvent) {
      return { duplicate: true, eventId, eventType };
    }

    await tx.webhookEvent.create({ data: { eventId, eventType } });

    const sessionId = resource?.id;
    if (!sessionId) {
      return { duplicate: false, eventId, eventType, updated: false };
    }

    const payment = await tx.payment.findUnique({
      where: { gatewayCheckoutSessionId: sessionId },
      include: {
        booking: {
          select: {
            id: true,
            reference: true,
            status: true,
            checkIn: true,
            checkOut: true,
            totalAmount: true,
            customer: { select: { fullName: true, email: true } },
            bookingRooms: {
              take: 1,
              include: { room: { include: { roomType: { select: { name: true } } } } },
            },
          },
        },
      },
    });

    if (!payment) {
      return { duplicate: false, eventId, eventType, updated: false };
    }

    if (eventType === 'checkout_session.payment.paid') {
      const firstPay = resource.attributes?.payments?.[0];
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.PAID,
          gatewayReference: firstPay?.id ?? payment.gatewayReference,
          paymentMethod: firstPay?.attributes?.source?.type ?? payment.paymentMethod,
        },
      });

      if (isValidTransition(payment.booking.status, BookingStatus.CONFIRMED)) {
        await tx.booking.update({
          where: { id: payment.booking.id },
          data: { status: BookingStatus.CONFIRMED },
        });
      }

      const method = firstPay?.attributes?.source?.type ?? payment.paymentMethod ?? 'PayMongo';
      const roomName = payment.booking.bookingRooms[0]?.room.roomType.name ?? 'StayEase Room';
      const paidAmt = Number(payment.amount.toString());
      void Promise.all([
        sendBookingConfirmation({
          to: payment.booking.customer.email,
          guestName: payment.booking.customer.fullName,
          reference: payment.booking.reference,
          roomName,
          checkIn: payment.booking.checkIn.toISOString().slice(0, 10),
          checkOut: payment.booking.checkOut.toISOString().slice(0, 10),
          totalAmount: Number(payment.booking.totalAmount.toString()),
        }),
        sendPaymentReceipt({
          to: payment.booking.customer.email,
          guestName: payment.booking.customer.fullName,
          reference: payment.booking.reference,
          amount: paidAmt,
          paymentMethod: method,
        }),
      ]).catch((err) => console.error('Notification dispatch failed:', err));

      return { duplicate: false, eventId, eventType, updated: true };
    }

    if (eventType === 'payment.failed') {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.FAILED },
      });
      return { duplicate: false, eventId, eventType, updated: true };
    }

    if (eventType === 'checkout_session.expired') {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.EXPIRED },
      });
      return { duplicate: false, eventId, eventType, updated: true };
    }

    return { duplicate: false, eventId, eventType, updated: false };
  });
}

export async function listPayments() {
  const rows = await prisma.payment.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      booking: {
        select: {
          reference: true,
          status: true,
          customer: { select: { fullName: true, email: true } },
        },
      },
      refunds: {
        orderBy: { createdAt: 'desc' },
        select: { id: true, amount: true, status: true, createdAt: true },
      },
    },
  });

  return rows.map((p) => ({
    id: p.id,
    bookingId: p.bookingId,
    bookingReference: p.booking.reference,
    bookingStatus: p.booking.status,
    guestName: p.booking.customer.fullName,
    amount: Number(p.amount.toString()),
    status: p.status,
    paymentMethod: p.paymentMethod,
    createdAt: p.createdAt.toISOString(),
    refunds: p.refunds.map((r) => ({
      ...r,
      amount: Number(r.amount.toString()),
      createdAt: r.createdAt.toISOString(),
    })),
  }));
}

export async function createRefund(paymentId: string, amount?: number) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { refunds: true },
  });

  if (!payment) {
    throw new ApiError(404, 'NOT_FOUND', 'Payment not found');
  }

  if (
    payment.status !== PaymentStatus.PAID &&
    payment.status !== PaymentStatus.PARTIALLY_REFUNDED
  ) {
    throw new ApiError(409, 'INVALID_PAYMENT_STATUS', `Cannot refund payment in ${payment.status} status`);
  }

  const paidAmount = Number(payment.amount.toString());
  const alreadyRefunded = payment.refunds.reduce((sum, r) => sum + Number(r.amount.toString()), 0);
  const remaining = Math.round((paidAmount - alreadyRefunded) * 100) / 100;
  const refundAmount = amount ?? remaining;

  if (refundAmount <= 0 || refundAmount > remaining) {
    throw new ApiError(400, 'INVALID_REFUND_AMOUNT', `Refund amount must be between 0.01 and ${remaining}`);
  }

  const nextPaymentStatus =
    refundAmount >= remaining ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED;

  return prisma.$transaction(async (tx) => {
    const refund = await tx.refund.create({
      data: {
        paymentId: payment.id,
        amount: refundAmount.toFixed(2),
        status: 'SUCCEEDED',
      },
      select: { id: true, amount: true, status: true, createdAt: true },
    });

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: nextPaymentStatus },
    });

    return {
      refund: { ...refund, amount: Number(refund.amount.toString()) },
      paymentStatus: nextPaymentStatus,
    };
  });
}
