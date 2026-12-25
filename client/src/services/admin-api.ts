export interface AdminUser {
  id: string;
  email: string;
  role: "OWNER" | "STAFF";
}

export interface DashboardStats {
  totalRooms: number;
  availableRooms: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  checkedInBookings: number;
  totalRevenue: number;
}

export interface AdminBooking {
  id: string;
  reference: string;
  status: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalAmount: number;
  roomNumber: string | null;
  roomTypeName: string | null;
  customer: { fullName: string; email: string; phone: string };
}

export interface AdminRoom {
  id: string;
  roomNumber: string;
  status: "AVAILABLE" | "MAINTENANCE" | "INACTIVE";
  roomTypeName: string;
  basePrice: number;
  capacity: number;
}

export interface AdminPayment {
  id: string;
  bookingReference: string;
  guestName: string;
  amount: number;
  status: string;
  paymentMethod: string | null;
  createdAt: string;
}

export interface CalendarBooking {
  id: string;
  reference: string;
  status: string;
  checkIn: string;
  checkOut: string;
  guestName: string;
  roomNumber: string;
  roomTypeName: string;
}

export interface RevenueReport {
  from: string;
  to: string;
  grossRevenue: number;
  refundedAmount: number;
  netRevenue: number;
  paymentCount: number;
  byMethod: Record<string, number>;
}

export interface OccupancyReport {
  month: string;
  daysInMonth: number;
  activeRooms: number;
  availableRoomNights: number;
  bookedRoomNights: number;
  occupancyRate: number;
}

async function adminFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  const body = (await res.json().catch(() => null)) as
    | (T & { error?: { message?: string } })
    | null;
  if (!res.ok || !body) {
    throw new Error(body?.error?.message ?? `Request failed (${res.status})`);
  }
  return body;
}

export const adminApi = {
  me: () => adminFetch<{ admin: AdminUser }>("/api/v1/auth/me"),
  login: (email: string, password: string) =>
    adminFetch<{ admin: AdminUser }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => adminFetch<{ ok: boolean }>("/api/v1/auth/logout", { method: "POST" }),
  dashboard: () => adminFetch<{ stats: DashboardStats }>("/api/v1/admin/dashboard"),
  calendar: (month?: string) =>
    adminFetch<{ month: string; bookings: CalendarBooking[] }>(
      `/api/v1/admin/bookings/calendar${month ? `?month=${month}` : ""}`,
    ),
  bookings: () => adminFetch<{ bookings: AdminBooking[] }>("/api/v1/bookings"),
  updateBookingStatus: (id: string, status: string) =>
    adminFetch(`/api/v1/bookings/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  checkIn: (id: string) => adminFetch(`/api/v1/bookings/${id}/check-in`, { method: "POST" }),
  checkOut: (id: string) => adminFetch(`/api/v1/bookings/${id}/check-out`, { method: "POST" }),
  rooms: () => adminFetch<{ rooms: AdminRoom[] }>("/api/v1/rooms"),
  updateRoomStatus: (id: string, status: AdminRoom["status"]) =>
    adminFetch(`/api/v1/rooms/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  payments: () => adminFetch<{ payments: AdminPayment[] }>("/api/v1/payments"),
  refundPayment: (id: string) =>
    adminFetch(`/api/v1/payments/${id}/refund`, { method: "POST", body: "{}" }),
  revenueReport: () => adminFetch<{ report: RevenueReport }>("/api/v1/admin/reports/revenue"),
  occupancyReport: (month?: string) =>
    adminFetch<{ report: OccupancyReport }>(
      `/api/v1/admin/reports/occupancy${month ? `?month=${month}` : ""}`,
    ),
};
