import { useEffect, useState, type FormEvent } from "react";
import { BrandLogo } from "../../components/common/BrandLogo";
import { Button } from "../../components/common/Button";
import {
  adminApi,
  type AdminBooking,
  type AdminPayment,
  type AdminRoom,
  type AdminUser,
  type CalendarBooking,
  type DashboardStats,
  type OccupancyReport,
  type RevenueReport,
} from "../../services/admin-api";

interface AdminDashboardPageProps {
  onExit: () => void;
}

type Tab = "overview" | "bookings" | "rooms" | "payments" | "reports";

export function AdminDashboardPage({ onExit }: AdminDashboardPageProps) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tab, setTab] = useState<Tab>("overview");
  const [error, setError] = useState<string | null>(null);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [rooms, setRooms] = useState<AdminRoom[]>([]);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [calendar, setCalendar] = useState<CalendarBooking[]>([]);
  const [revenue, setRevenue] = useState<RevenueReport | null>(null);
  const [occupancy, setOccupancy] = useState<OccupancyReport | null>(null);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  async function loadAll(targetMonth = month) {
    try {
      const [d, b, r, p, c, rev, occ] = await Promise.all([
        adminApi.dashboard(),
        adminApi.bookings(),
        adminApi.rooms(),
        adminApi.payments(),
        adminApi.calendar(targetMonth),
        adminApi.revenueReport(),
        adminApi.occupancyReport(targetMonth),
      ]);
      setStats(d.stats);
      setBookings(b.bookings);
      setRooms(r.rooms);
      setPayments(p.payments);
      setCalendar(c.bookings);
      setRevenue(rev.report);
      setOccupancy(occ.report);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load admin data");
    }
  }

  useEffect(() => {
    adminApi
      .me()
      .then((res) => {
        setAdmin(res.admin);
        return loadAll();
      })
      .catch(() => setAdmin(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    try {
      const res = await adminApi.login(
        String(form.get("email") ?? ""),
        String(form.get("password") ?? ""),
      );
      setAdmin(res.admin);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  }

  async function runAction(fn: () => Promise<unknown>) {
    setError(null);
    try {
      await fn();
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  }

  if (checkingAuth) {
    return <div className="container" style={{ padding: "64px 24px" }}>Loading admin portal...</div>;
  }

  if (!admin) {
    return (
      <div className="checkout-page" style={{ display: "grid", placeItems: "center", padding: 24 }}>
        <form className="checkout-card" style={{ width: "100%", maxWidth: 420 }} onSubmit={handleLogin}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2>StayEase Admin</h2>
            <Button variant="secondary" onClick={onExit}>← Back</Button>
          </div>
          <p className="checkout-sub">Sign in with your administrator credentials.</p>
          {error && <div className="hold-banner" role="alert"><span>{error}</span></div>}
          <div className="form-field">
            <label htmlFor="admin-email">Email</label>
            <input id="admin-email" name="email" type="email" required defaultValue="admin@stayease.ph" />
          </div>
          <div className="form-field">
            <label htmlFor="admin-password">Password</label>
            <input id="admin-password" name="password" type="password" required placeholder="••••••••••••" />
          </div>
          <Button type="submit" style={{ width: "100%" }}>Sign In</Button>
        </form>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <header className="navbar">
        <div className="container navbar-inner">
          <div className="brand-logo">
            <BrandLogo label="StayEase Admin" />
            <span className="badge">{admin.role}</span>
          </div>

          <div className="admin-tabs">
            {(["overview", "bookings", "rooms", "payments", "reports"] as Tab[]).map((t) => (
              <button
                key={t}
                type="button"
                className={`btn ${tab === t ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setTab(t)}
              >
                {t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <Button variant="secondary" onClick={onExit}>Public Site</Button>
            <Button
              variant="secondary"
              onClick={async () => {
                await adminApi.logout();
                setAdmin(null);
              }}
            >
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="container checkout-main">
        {error && <div className="hold-banner" role="alert"><span>{error}</span></div>}

        {tab === "overview" && stats && (
          <>
            <section className="admin-stats-grid">
              <div className="checkout-card stat-card">
                <span className="room-card-meta">Paid Revenue</span>
                <strong>₱{stats.totalRevenue.toLocaleString("en-PH")}</strong>
              </div>
              <div className="checkout-card stat-card">
                <span className="room-card-meta">Confirmed / Checked-In</span>
                <strong>{stats.confirmedBookings} / {stats.checkedInBookings}</strong>
              </div>
              <div className="checkout-card stat-card">
                <span className="room-card-meta">Pending Holds</span>
                <strong>{stats.pendingBookings}</strong>
              </div>
              <div className="checkout-card stat-card">
                <span className="room-card-meta">Available Rooms</span>
                <strong>{stats.availableRooms} / {stats.totalRooms}</strong>
              </div>
            </section>

            <section className="checkout-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <h2>Booking Calendar</h2>
                <input
                  type="month"
                  value={month}
                  onChange={(e) => {
                    setMonth(e.target.value);
                    void loadAll(e.target.value);
                  }}
                />
              </div>
              {calendar.length === 0 ? (
                <p className="checkout-sub">No active bookings for {month}.</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Room</th>
                        <th>Reference</th>
                        <th>Guest</th>
                        <th>Dates</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {calendar.map((c) => (
                        <tr key={c.id}>
                          <td><strong>Room {c.roomNumber}</strong> ({c.roomTypeName})</td>
                          <td>{c.reference}</td>
                          <td>{c.guestName}</td>
                          <td>{c.checkIn} → {c.checkOut}</td>
                          <td><span className="badge">{c.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {tab === "bookings" && (
          <section className="checkout-card">
            <h2>Reservations ({bookings.length})</h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Guest</th>
                    <th>Room</th>
                    <th>Dates</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td><strong>{b.reference}</strong></td>
                      <td>{b.customer.fullName}<br /><small>{b.customer.email}</small></td>
                      <td>{b.roomNumber ? `Room ${b.roomNumber}` : "—"}<br /><small>{b.roomTypeName}</small></td>
                      <td>{b.checkIn} → {b.checkOut} ({b.nights}n)</td>
                      <td>₱{b.totalAmount.toLocaleString("en-PH")}</td>
                      <td><span className="badge">{b.status}</span></td>
                      <td className="admin-actions">
                        {b.status === "PENDING_PAYMENT" && (
                          <>
                            <Button onClick={() => runAction(() => adminApi.updateBookingStatus(b.id, "CONFIRMED"))}>Approve</Button>
                            <Button variant="secondary" onClick={() => runAction(() => adminApi.updateBookingStatus(b.id, "REJECTED"))}>Reject</Button>
                          </>
                        )}
                        {b.status === "CONFIRMED" && (
                          <>
                            <Button onClick={() => runAction(() => adminApi.checkIn(b.id))}>Check In</Button>
                            <Button variant="secondary" onClick={() => runAction(() => adminApi.updateBookingStatus(b.id, "CANCELLED"))}>Cancel</Button>
                          </>
                        )}
                        {b.status === "CHECKED_IN" && (
                          <Button onClick={() => runAction(() => adminApi.checkOut(b.id))}>Check Out</Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "rooms" && (
          <section className="checkout-card">
            <h2>Rooms ({rooms.length})</h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Room #</th>
                    <th>Type</th>
                    <th>Rate</th>
                    <th>Capacity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((r) => (
                    <tr key={r.id}>
                      <td><strong>Room {r.roomNumber}</strong></td>
                      <td>{r.roomTypeName}</td>
                      <td>₱{r.basePrice.toLocaleString("en-PH")}</td>
                      <td>{r.capacity} guests</td>
                      <td>
                        <select
                          aria-label={`Status for Room ${r.roomNumber}`}
                          value={r.status}
                          onChange={(e) =>
                            void runAction(() =>
                              adminApi.updateRoomStatus(r.id, e.target.value as AdminRoom["status"]),
                            )
                          }
                        >
                          <option value="AVAILABLE">AVAILABLE</option>
                          <option value="MAINTENANCE">MAINTENANCE</option>
                          <option value="INACTIVE">INACTIVE</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "payments" && (
          <section className="checkout-card">
            <h2>Payments &amp; Refunds ({payments.length})</h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Booking</th>
                    <th>Guest</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.bookingReference}</strong></td>
                      <td>{p.guestName}</td>
                      <td>{p.paymentMethod ?? "PayMongo"}</td>
                      <td>₱{p.amount.toLocaleString("en-PH")}</td>
                      <td><span className="badge">{p.status}</span></td>
                      <td>
                        {p.status === "PAID" && (
                          <Button variant="secondary" onClick={() => runAction(() => adminApi.refundPayment(p.id))}>
                            Refund
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {tab === "reports" && revenue && occupancy && (
          <section className="checkout-grid">
            <div className="checkout-card">
              <h2>Revenue Report ({revenue.from} → {revenue.to})</h2>
              <div className="price-breakdown">
                <div className="price-row">
                  <span>Gross Revenue ({revenue.paymentCount} payments)</span>
                  <strong>₱{revenue.grossRevenue.toLocaleString("en-PH")}</strong>
                </div>
                <div className="price-row">
                  <span>Refunds</span>
                  <strong>−₱{revenue.refundedAmount.toLocaleString("en-PH")}</strong>
                </div>
                <div className="price-row price-total">
                  <span>Net Revenue</span>
                  <span className="total-brand">₱{revenue.netRevenue.toLocaleString("en-PH")}</span>
                </div>
              </div>
            </div>

            <div className="checkout-card">
              <h2>Occupancy Report ({occupancy.month})</h2>
              <div className="price-breakdown">
                <div className="price-row">
                  <span>Active Rooms</span>
                  <strong>{occupancy.activeRooms}</strong>
                </div>
                <div className="price-row">
                  <span>Booked Room-Nights</span>
                  <strong>{occupancy.bookedRoomNights} / {occupancy.availableRoomNights}</strong>
                </div>
                <div className="price-row price-total">
                  <span>Occupancy Rate</span>
                  <span className="total-brand">{occupancy.occupancyRate}%</span>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
