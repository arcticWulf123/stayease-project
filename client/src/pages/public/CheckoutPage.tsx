import { useState, type FormEvent } from "react";
import { HoldCountdownBanner } from "../../components/booking/HoldCountdownBanner";
import { Button } from "../../components/common/Button";
import {
  createBooking,
  createPayMongoCheckout,
  type CreatedBooking,
} from "../../services/public-api";
import type { RoomType } from "../../types/room";

const PAYMENT_METHODS = ["GCash", "Maya", "Visa / Mastercard", "BPI / UnionBank"];

interface CheckoutPageProps {
  room: RoomType;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  onBack: () => void;
  onLogoClick: () => void;
}

export function CheckoutPage({
  room,
  checkIn,
  checkOut,
  guests,
  nights,
  onBack,
  onLogoClick,
}: CheckoutPageProps) {
  const [booking, setBooking] = useState<CreatedBooking | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subtotal = room.basePrice * nights;
  const taxes = Math.round(subtotal * 0.1);
  const total = subtotal + taxes;
  const cover = room.images[0];

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const fullName = `${String(form.get("firstName") ?? "").trim()} ${String(form.get("lastName") ?? "").trim()}`.trim();
    const email = String(form.get("email") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();

    setSubmitting(true);
    setError(null);
    try {
      const created = await createBooking({
        roomTypeId: room.id,
        checkIn,
        checkOut,
        guests,
        customer: { fullName, email, phone },
      });
      setBooking(created);

      const checkout = await createPayMongoCheckout(created.reference);
      window.location.assign(checkout.checkoutUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not create reservation");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="checkout-page">
      <header className="navbar">
        <div className="container navbar-inner">
          <a
            href="#top"
            className="brand-logo"
            onClick={(e) => {
              e.preventDefault();
              onLogoClick();
            }}
          >
            <span className="brand-mark" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 10.5 12 3l9 7.5" />
                <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
                <path d="M9 21v-6h6v6" />
              </svg>
            </span>
            <span>StayEase</span>
          </a>

          <ol className="stepper" aria-label="Checkout progress">
            <li className={!booking ? "step-active" : ""}>
              <span>1</span> Guest Details
            </li>
            <li className={booking ? "step-active" : ""}>
              <span>2</span> PayMongo Payment
            </li>
            <li>
              <span>3</span> Confirmation
            </li>
          </ol>

          <button type="button" className="btn btn-secondary" onClick={onBack}>
            ← Back to Room
          </button>
        </div>
      </header>

      <main className="container checkout-main">
        <HoldCountdownBanner roomName={room.name} />

        <div className="checkout-grid">
          <form className="checkout-left" onSubmit={handleSubmit}>
            <section className="checkout-card">
              <h2>Guest Information</h2>
              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="first-name">First Name *</label>
                  <input id="first-name" name="firstName" required disabled={Boolean(booking)} placeholder="e.g. Maria" />
                </div>
                <div className="form-field">
                  <label htmlFor="last-name">Last Name *</label>
                  <input id="last-name" name="lastName" required disabled={Boolean(booking)} placeholder="e.g. Santos" />
                </div>
                <div className="form-field">
                  <label htmlFor="email">Email Address (for booking confirmation) *</label>
                  <input id="email" name="email" type="email" required disabled={Boolean(booking)} placeholder="maria.santos@email.com" />
                </div>
                <div className="form-field">
                  <label htmlFor="phone">Mobile Number *</label>
                  <input id="phone" name="phone" type="tel" required disabled={Boolean(booking)} placeholder="+63 917 123 4567" />
                </div>
                <div className="form-field form-field-full">
                  <label htmlFor="requests">Special Requests (Optional)</label>
                  <textarea id="requests" name="requests" rows={3} disabled={Boolean(booking)} placeholder="Early check-in, extra pillows, airport transfer..." />
                </div>
              </div>
            </section>

            <section className="checkout-card">
              <h2>Secure Payment via PayMongo</h2>
              <p className="checkout-sub">
                You will be redirected to PayMongo&apos;s encrypted checkout page to complete your payment safely.
              </p>

              <div className="pm-badges">
                {PAYMENT_METHODS.map((pm) => (
                  <span key={pm} className="pm-badge">{pm}</span>
                ))}
              </div>

              {error && (
                <div className="hold-banner" role="alert">
                  <span>{error}</span>
                </div>
              )}

              {booking ? (
                <div className="cancel-note" role="status">
                  <strong>Reservation held — Reference: {booking.reference}</strong>
                  <p>
                    Room {booking.roomNumber} is held for 15 minutes (Total: ₱{booking.totalAmount.toLocaleString("en-PH")}).
                    {error ? " Add your PayMongo test keys in server/.env to open Hosted Checkout." : " Redirecting to PayMongo Hosted Checkout..."}
                  </p>
                </div>
              ) : (
                <Button type="submit" disabled={submitting} style={{ width: "100%" }}>
                  {submitting
                    ? "Holding your room..."
                    : `Proceed to PayMongo Checkout · ₱${total.toLocaleString("en-PH")}`}
                </Button>
              )}
            </section>
          </form>

          <aside className="checkout-card checkout-summary" aria-label="Reservation summary">
            <h2>Reservation Summary</h2>

            <div className="summary-room">
              {cover && <img src={cover.url} alt={cover.altText} />}
              <div>
                <h3>{room.name}</h3>
                <p>{guests} {guests === 1 ? "Guest" : "Guests"} · 1 Room</p>
                <p className="summary-dates">
                  {checkIn} – {checkOut} ({nights} {nights === 1 ? "night" : "nights"})
                </p>
              </div>
            </div>

            <div className="divider" />

            <div className="price-breakdown">
              <div className="price-row">
                <span>Room rate ({nights} nights × ₱{room.basePrice.toLocaleString("en-PH")})</span>
                <strong>₱{subtotal.toLocaleString("en-PH")}</strong>
              </div>
              <div className="price-row">
                <span>Taxes &amp; service fees (10%)</span>
                <strong>₱{taxes.toLocaleString("en-PH")}</strong>
              </div>
              <div className="price-row price-total">
                <span>Total Due Now</span>
                <span className="total-brand">₱{total.toLocaleString("en-PH")}</span>
              </div>
            </div>

            <div className="cancel-note">
              <strong>Free cancellation up to 7 days before check-in</strong>
              <p>Instant confirmation &amp; receipt sent immediately after PayMongo payment.</p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
