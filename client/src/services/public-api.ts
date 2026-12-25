import type { Property, RoomType } from "../types/room";

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(body?.error?.message ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export async function fetchProperty(signal?: AbortSignal): Promise<Property | null> {
  const { properties } = await fetchJson<{ properties: Property[] }>("/api/v1/properties", signal);
  return properties[0] ?? null;
}

export interface AvailabilityResult {
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number | null;
  roomTypes: RoomType[];
}

export async function fetchAvailability(
  params: { checkIn: string; checkOut: string; guests?: number },
  signal?: AbortSignal,
): Promise<AvailabilityResult> {
  const qs = new URLSearchParams({
    checkIn: params.checkIn,
    checkOut: params.checkOut,
    ...(params.guests ? { guests: String(params.guests) } : {}),
  });
  return fetchJson<AvailabilityResult>(`/api/v1/availability?${qs.toString()}`, signal);
}

export interface CreatedBooking {
  id: string;
  reference: string;
  status: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  subtotal: number;
  taxes: number;
  totalAmount: number;
  reservationExpiresAt: string | null;
  roomNumber: string;
}

export async function createBooking(payload: {
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  customer: { fullName: string; email: string; phone: string };
}): Promise<CreatedBooking> {
  const res = await fetch("/api/v1/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const body = (await res.json().catch(() => null)) as
    | { booking?: CreatedBooking; error?: { message?: string } }
    | null;

  if (!res.ok || !body?.booking) {
    throw new Error(body?.error?.message ?? `Booking failed (${res.status})`);
  }

  return body.booking;
}

export interface PayMongoCheckout {
  paymentId: string;
  checkoutSessionId: string;
  checkoutUrl: string;
  bookingReference: string;
  amount: number;
}

export async function createPayMongoCheckout(bookingReference: string): Promise<PayMongoCheckout> {
  const res = await fetch("/api/v1/payments/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bookingReference }),
  });

  const body = (await res.json().catch(() => null)) as
    | { checkout?: PayMongoCheckout; error?: { message?: string } }
    | null;

  if (!res.ok || !body?.checkout) {
    throw new Error(body?.error?.message ?? `Payment checkout failed (${res.status})`);
  }

  return body.checkout;
}

export interface BookingLookup {
  id: string;
  reference: string;
  status: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalAmount: number;
  reservationExpiresAt: string | null;
  roomNumber: string | null;
  roomType: { id: string; name: string; basePrice: number } | null;
  customer: { id: string; fullName: string; email: string; phone: string };
}

export async function fetchBookingByReference(reference: string): Promise<BookingLookup> {
  const { booking } = await fetchJson<{ booking: BookingLookup }>(
    `/api/v1/bookings/${encodeURIComponent(reference.trim())}`,
  );
  return booking;
}

export async function cancelBookingByReference(reference: string): Promise<{ status: string }> {
  const res = await fetch(`/api/v1/bookings/${encodeURIComponent(reference.trim())}/cancel`, {
    method: "POST",
  });
  const body = (await res.json().catch(() => null)) as
    | { booking?: { status: string }; error?: { message?: string } }
    | null;
  if (!res.ok || !body?.booking) {
    throw new Error(body?.error?.message ?? `Cancellation failed (${res.status})`);
  }
  return body.booking;
}
