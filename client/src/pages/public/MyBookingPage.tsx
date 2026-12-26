import { useState, type FormEvent } from "react";
import {
  CalendarDays,
  Check,
  Clock,
  Copy,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  Ticket,
  X,
} from "lucide-react";
import { Button } from "../../components/common/Button";
import {
  cancelBookingByReference,
  createPayMongoCheckout,
  fetchBookingByReference,
  type BookingLookup,
} from "../../services/public-api";
import type { Property } from "../../types/room";

interface MyBookingPageProps {
  property?: Property | null;
  onBrowseRooms?: () => void;
}

type StatusTone = "confirmed" | "pending" | "muted";

interface StatusMeta {
  label: string;
  tone: StatusTone;
  description: (expiresAt: string | null) => string;
}

function formatStayDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatHoldTime(isoTimestamp: string): string | null {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function isHoldExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  const parsed = new Date(expiresAt);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() <= Date.now();
}

function getStatusMeta(status: string): StatusMeta {
  switch (status) {
    case "CONFIRMED":
      return {
        label: "Confirmed",
        tone: "confirmed",
        description: () => "Your room is reserved. Check-in starts at 2:00 PM.",
      };
    case "PENDING_PAYMENT":
      return {
        label: "Payment pending",
        tone: "pending",
        description: (expiresAt) => {
          if (expiresAt && isHoldExpired(expiresAt)) {
            return "The 15-minute room hold has expired. Contact the front desk or book again.";
          }
          const until = expiresAt ? formatHoldTime(expiresAt) : null;
          return until
            ? `Your room is held until ${until}. Complete payment to confirm your stay.`
            : "Your room is temporarily held. Complete payment to confirm your stay.";
        },
      };
    case "CHECKED_IN":
      return {
        label: "Checked in",
        tone: "confirmed",
        description: () => "You are currently checked in. Check-out is by 12:00 PM.",
      };
    case "CHECKED_OUT":
      return {
        label: "Completed",
        tone: "muted",
        description: () => "This stay has ended. Thank you for staying with us.",
      };
    case "CANCELLED":
      return {
        label: "Cancelled",
        tone: "muted",
        description: () => "This reservation has been cancelled and the room has been released.",
      };
    case "REJECTED":
      return {
        label: "Not confirmed",
        tone: "muted",
        description: () => "This reservation could not be confirmed. Contact the front desk for help.",
      };
    default:
      return {
        label: status.replace(/_/g, " ").toLowerCase(),
        tone: "muted",
        description: () => "Contact the front desk if you need help with this reservation.",
      };
  }
}

export function MyBookingPage({ property, onBrowseRooms }: MyBookingPageProps) {
  const [reference, setReference] = useState("");
  const [booking, setBooking] = useState<BookingLookup | null>(null);
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const propertyName = property?.name ?? "StayEase Transient House";
  const address =
    property?.address ?? "42 Pinewood Lane, Upper Session Road, Baguio City, Benguet 2600";
  const phone = property?.contactNumber ?? "+63 917 555 0142";
  const email = property?.email ?? "hello@stayease.ph";

  async function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = reference.trim().toUpperCase();
    if (!trimmed) return;

    setReference(trimmed);
    setLoading(true);
    setError(null);
    setNotice(null);
    setConfirmingCancel(false);

    try {
      const found = await fetchBookingByReference(trimmed);
      setBooking(found);
    } catch (err: unknown) {
      setBooking(null);
      const message = err instanceof Error ? err.message : "Booking not found";
      setError(
        message.toLowerCase().includes("not found")
          ? `No booking matched "${trimmed}". Check the code in your confirmation email or call the front desk.`
          : message,
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleContinuePayment() {
    if (!booking) return;
    setPaying(true);
    setError(null);
    try {
      const checkout = await createPayMongoCheckout(booking.reference);
      window.location.assign(checkout.checkoutUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not open payment checkout");
    } finally {
      setPaying(false);
    }
  }

  async function handleCancel() {
    if (!booking) return;
    setLoading(true);
    setError(null);
    try {
      const updated = await cancelBookingByReference(booking.reference);
      setBooking({ ...booking, status: updated.status });
      setConfirmingCancel(false);
      setNotice("Your reservation has been cancelled. A confirmation email has been sent.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not cancel booking");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyReference() {
    if (!booking) return;
    try {
      await navigator.clipboard.writeText(booking.reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const canCancel =
    booking?.status === "PENDING_PAYMENT" || booking?.status === "CONFIRMED";
  const canResumePayment =
    booking?.status === "PENDING_PAYMENT" && !isHoldExpired(booking.reservationExpiresAt);
  const statusMeta = booking ? getStatusMeta(booking.status) : null;

  return (
    <section className="container my-booking-page" aria-labelledby="my-booking-title">
      <div className="my-booking-layout">
        <div className="booking-workspace">
          <header className="my-booking-header">
            <h1 id="my-booking-title" className="my-booking-title">
              Manage your booking
            </h1>
            <p className="my-booking-lead">
              Enter your booking reference to check your room assignment, finish payment, or cancel your stay.
            </p>
          </header>

          <form
            className="booking-lookup-bar"
            onSubmit={handleSearch}
            aria-label="Look up a booking by reference"
          >
            <div className="booking-lookup-field">
              <Search size={19} aria-hidden="true" />
              <div className="booking-lookup-input-wrap">
                <label htmlFor="booking-ref">Booking reference</label>
                <input
                  id="booking-ref"
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="SE-20261225-A1B2C3"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
              </div>
              {reference && (
                <button
                  type="button"
                  className="booking-lookup-clear"
                  aria-label="Clear reference"
                  onClick={() => {
                    setReference("");
                    setError(null);
                    setNotice(null);
                  }}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
            <Button type="submit" className="btn-pill booking-lookup-submit" disabled={loading}>
              {loading ? "Searching..." : "Find booking"}
            </Button>
          </form>

          {error && (
            <div className="hold-banner" role="alert">
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="cancel-note" role="status">
              <strong>Reservation updated</strong>
              <p>{notice}</p>
            </div>
          )}

          {booking && statusMeta ? (
            <article className="booking-folio" aria-label={`Booking ${booking.reference}`}>
              <div className="folio-head">
                <div className="folio-ref-block">
                  <span className="folio-label">Reservation reference</span>
                  <div className="folio-ref-row">
                    <h2>{booking.reference}</h2>
                    <button
                      type="button"
                      className="folio-copy-btn"
                      onClick={handleCopyReference}
                      aria-label="Copy booking reference"
                    >
                      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                      <span>{copied ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>

                <span className={`folio-status folio-status-${statusMeta.tone}`}>
                  {statusMeta.label}
                </span>
              </div>

              <p className={`folio-status-note folio-status-note-${statusMeta.tone}`}>
                {statusMeta.description(booking.reservationExpiresAt)}
              </p>

              <div className="folio-dates">
                <div className="folio-date-cell">
                  <span className="folio-label">Check-in</span>
                  <strong>{formatStayDate(booking.checkIn)}</strong>
                  <span className="folio-sub">From 2:00 PM</span>
                </div>
                <div className="folio-date-cell">
                  <span className="folio-label">Check-out</span>
                  <strong>{formatStayDate(booking.checkOut)}</strong>
                  <span className="folio-sub">By 12:00 PM</span>
                </div>
                <div className="folio-nights-cell">
                  <span className="folio-label">Stay length</span>
                  <strong>
                    {booking.nights} {booking.nights === 1 ? "night" : "nights"}
                  </strong>
                  <span className="folio-sub">1 room</span>
                </div>
              </div>

              <dl className="folio-details">
                <div className="folio-detail-item">
                  <dt>Room</dt>
                  <dd>
                    {booking.roomType?.name ?? "Assigned room"}
                    {booking.roomNumber ? ` · Room ${booking.roomNumber}` : ""}
                  </dd>
                </div>
                <div className="folio-detail-item">
                  <dt>Guest name</dt>
                  <dd>{booking.customer.fullName}</dd>
                </div>
                <div className="folio-detail-item">
                  <dt>Email</dt>
                  <dd>{booking.customer.email}</dd>
                </div>
                <div className="folio-detail-item">
                  <dt>Phone</dt>
                  <dd>{booking.customer.phone}</dd>
                </div>
              </dl>

              <div className="folio-total-bar">
                <div>
                  <span className="folio-label">Total amount</span>
                  {booking.roomType?.basePrice ? (
                    <span className="folio-sub">
                      Base rate ₱{booking.roomType.basePrice.toLocaleString("en-PH")} / night + 10% taxes
                    </span>
                  ) : null}
                </div>
                <strong className="folio-total-value">
                  ₱{booking.totalAmount.toLocaleString("en-PH")}
                </strong>
              </div>

              {(canResumePayment || canCancel) && (
                <div className="folio-actions">
                  {confirmingCancel ? (
                    <div className="folio-cancel-confirm" role="region" aria-label="Confirm cancellation">
                      <p>
                        <strong>Cancel {booking.reference}?</strong> Your room will be released immediately.
                      </p>
                      <div className="folio-action-buttons">
                        <Button
                          variant="secondary"
                          disabled={loading}
                          onClick={() => setConfirmingCancel(false)}
                        >
                          Keep booking
                        </Button>
                        <Button
                          className="btn-danger"
                          disabled={loading}
                          onClick={handleCancel}
                        >
                          {loading ? "Cancelling..." : "Confirm cancellation"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="folio-policy-hint">
                        Full refund 7+ days before check-in; 50% refund 3–6 days prior.
                      </p>
                      <div className="folio-action-buttons">
                        {canResumePayment && (
                          <Button
                            className="btn-pill"
                            disabled={paying || loading}
                            onClick={handleContinuePayment}
                          >
                            {paying ? "Opening checkout..." : "Complete payment"}
                          </Button>
                        )}
                        {canCancel && (
                          <Button
                            variant="secondary"
                            className="btn-pill"
                            disabled={loading || paying}
                            onClick={() => setConfirmingCancel(true)}
                          >
                            Cancel booking
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </article>
          ) : (
            <div className="booking-guide">
              <h2>Before you look up your stay</h2>
              <ul className="booking-guide-list">
                <li className="booking-guide-row">
                  <Ticket size={20} className="guarantee-icon" aria-hidden="true" />
                  <div>
                    <h3>Where to find your reference</h3>
                    <p>
                      Check your booking confirmation email. References start with{" "}
                      <code>SE-</code> followed by the booking date and six characters.
                    </p>
                  </div>
                </li>
                <li className="booking-guide-row">
                  <Clock size={20} className="guarantee-icon" aria-hidden="true" />
                  <div>
                    <h3>Check-in and check-out</h3>
                    <p>Check-in starts at 2:00 PM and check-out is by 12:00 PM at the front desk.</p>
                  </div>
                </li>
                <li className="booking-guide-row">
                  <RotateCcw size={20} className="guarantee-icon" aria-hidden="true" />
                  <div>
                    <h3>Cancellation terms</h3>
                    <p>
                      Cancel at least 7 days before check-in for a full refund, or 3–6 days prior for a 50% refund.
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          )}
        </div>

        <aside className="booking-aside" aria-label="Property and front desk contact">
          <figure className="booking-aside-media">
            <img
              src="/images/property-hero.jpg"
              alt={`${propertyName} in Baguio City`}
            />
          </figure>

          <div className="booking-aside-body">
            <div>
              <h2>{propertyName}</h2>
              <p className="booking-aside-address">
                <MapPin size={17} aria-hidden="true" />
                <span>{address}</span>
              </p>
            </div>

            <div className="booking-aside-contacts">
              <a className="booking-aside-link" href={`tel:${phone.replace(/\s+/g, "")}`}>
                <Phone size={18} aria-hidden="true" />
                <span>
                  <small>Front desk phone</small>
                  <strong>{phone}</strong>
                </span>
              </a>
              <a className="booking-aside-link" href={`mailto:${email}`}>
                <Mail size={18} aria-hidden="true" />
                <span>
                  <small>Email support</small>
                  <strong>{email}</strong>
                </span>
              </a>
            </div>

            {onBrowseRooms && (
              <Button
                className="btn-pill booking-aside-cta"
                onClick={onBrowseRooms}
              >
                <CalendarDays size={17} aria-hidden="true" />
                <span>Browse available rooms</span>
              </Button>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
