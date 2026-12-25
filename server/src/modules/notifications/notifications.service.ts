import { env } from '../../config/env.js';

interface EmailPayload {
  to: string;
  subject: string;
  text: string;
}

export interface NotificationResult {
  delivered: boolean;
  preview: boolean;
}

async function sendEmail(payload: EmailPayload): Promise<NotificationResult> {
  if (!env.RESEND_API_KEY) {
    if (env.NODE_ENV !== 'test') {
      console.info(`[email:preview] to=${payload.to} subject="${payload.subject}"`);
    }
    return { delivered: false, preview: true };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [payload.to],
      subject: payload.subject,
      text: payload.text,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Email delivery failed (${res.status}): ${detail}`);
  }

  return { delivered: true, preview: false };
}

export function sendBookingConfirmation(params: {
  to: string;
  guestName: string;
  reference: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  totalAmount: number;
}) {
  return sendEmail({
    to: params.to,
    subject: `StayEase Booking Confirmed — ${params.reference}`,
    text: [
      `Hi ${params.guestName},`,
      '',
      `Your reservation (${params.reference}) at StayEase is confirmed!`,
      `Room: ${params.roomName}`,
      `Dates: ${params.checkIn} to ${params.checkOut}`,
      `Total Paid: PHP ${params.totalAmount.toLocaleString('en-PH')}`,
      '',
      'We look forward to hosting you!',
    ].join('\n'),
  });
}

export function sendPaymentReceipt(params: {
  to: string;
  guestName: string;
  reference: string;
  amount: number;
  paymentMethod: string;
}) {
  return sendEmail({
    to: params.to,
    subject: `StayEase Payment Receipt — ${params.reference}`,
    text: [
      `Hi ${params.guestName},`,
      '',
      `We received your payment for reservation ${params.reference}.`,
      `Amount: PHP ${params.amount.toLocaleString('en-PH')}`,
      `Method: ${params.paymentMethod}`,
      '',
      'Thank you for booking with StayEase.',
    ].join('\n'),
  });
}

export function sendCancellationNotice(params: {
  to: string;
  guestName: string;
  reference: string;
}) {
  return sendEmail({
    to: params.to,
    subject: `StayEase Booking Cancelled — ${params.reference}`,
    text: [
      `Hi ${params.guestName},`,
      '',
      `Your reservation (${params.reference}) has been cancelled.`,
      'If you have questions regarding a refund, please contact our front desk.',
    ].join('\n'),
  });
}
