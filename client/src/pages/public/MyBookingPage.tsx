import { useState, type FormEvent } from "react";
import { Button } from "../../components/common/Button";
import {
  cancelBookingByReference,
  fetchBookingByReference,
  type BookingLookup,
} from "../../services/public-api";

export function MyBookingPage() {
  const [reference, setReference] = useState("");
  const [booking, setBooking] = useState<BookingLookup | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!reference.trim()) return;
    setLoading(true);
    setError(null);
    try {
      setBooking(await fetchBookingByReference(reference));
    } catch (err: unknown) {
      setBooking(null);
      setError(err instanceof Error ? err.message : "Booking not found");
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel() {
    if (!booking) return;
    setLoading(true);
    setError(null);
    try {
      const updated = await cancelBookingByReference(booking.reference);
      setBooking({ ...booking, status: updated.status });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not cancel booking");
    } finally {
      setLoading(false);
    }
  }

  const canCancel =
    booking?.status === "PENDING_PAYMENT" || booking?.status === "CONFIRMED";

  return (
    <section className="container detail-section" style={{ maxWidth: 680 }}>
      <div>
        <p className="section-eyebrow">Guest Self-Service</p>
        <h1 className="section-title">Find My Booking</h1>
        <p className="checkout-sub" style={{ marginTop: 6 }}>
          Enter your StayEase booking reference (e.g. <code>SE-20261225-A1B2C3</code>) to check status or cancel.
        </p>
      </div>

      <form className="checkout-card" onSubmit={handleSearch}>
        <div className="form-field">
          <label htmlFor="booking-ref">Booking Reference</label>
          <div style={{ display: "flex", gap: 12 }}>
            <input
              id="booking-ref"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="SE-20261225-XXXXXX"
              required
            />
            <Button type="submit" disabled={loading}>
              {loading ? "Searching..." : "Look Up"}
            </Button>
          </div>
        </div>
        {error && (
          <div className="hold-banner" role="alert">
            <span>{error}</span>
          </div>
        )}
      </form>

      {booking && (
        <article className="checkout-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <h2>{booking.reference}</h2>
            <span className="badge">{booking.status}</span>
          </div>

          <div className="price-breakdown">
            <div className="price-row">
              <span>Guest</span>
              <strong>{booking.customer.fullName} ({booking.customer.email})</strong>
            </div>
            <div className="price-row">
              <span>Room</span>
              <strong>
                {booking.roomType?.name ?? "Room"} {booking.roomNumber ? `· Room ${booking.roomNumber}` : ""}
              </strong>
            </div>
            <div className="price-row">
              <span>Stay Dates</span>
              <strong>
                {booking.checkIn} → {booking.checkOut} ({booking.nights} {booking.nights === 1 ? "night" : "nights"})
              </strong>
            </div>
            <div className="price-row price-total">
              <span>Total Amount</span>
              <span className="total-brand">₱{booking.totalAmount.toLocaleString("en-PH")}</span>
            </div>
          </div>

          {canCancel && (
            <div>
              <Button variant="secondary" disabled={loading} onClick={handleCancel}>
                Cancel Reservation
              </Button>
            </div>
          )}
        </article>
      )}
    </section>
  );
}
