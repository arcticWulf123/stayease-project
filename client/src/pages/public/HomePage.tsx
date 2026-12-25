import { Button } from "../../components/common/Button";
import { RoomCard } from "../../components/rooms/RoomCard";
import type { Property, RoomType } from "../../types/room";

const HIGHLIGHTS = [
  { title: "Instant Availability", desc: "Real-time room inventory with zero double-bookings." },
  { title: "15-Minute Room Hold", desc: "Your room stays reserved while you complete checkout." },
  { title: "PayMongo Checkout", desc: "Pay securely via GCash, Maya, or Credit & Debit Card." },
  { title: "Flexible Cancellation", desc: "Free cancellation up to 7 days before your check-in." },
];

interface HomePageProps {
  property: Property | null;
  rooms: RoomType[];
  loading: boolean;
  error: string | null;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  onCheckInChange: (v: string) => void;
  onCheckOutChange: (v: string) => void;
  onGuestsChange: (v: number) => void;
  onSelectRoom: (room: RoomType) => void;
}

export function HomePage({
  property,
  rooms,
  loading,
  error,
  checkIn,
  checkOut,
  guests,
  nights,
  onCheckInChange,
  onCheckOutChange,
  onGuestsChange,
  onSelectRoom,
}: HomePageProps) {
  return (
    <>
      <section className="container hero-section">
        <div className="hero-banner">
          <img className="hero-bg" src="/images/property-hero.jpg" alt={property?.name ?? "StayEase"} />
          <div className="hero-scrim" />
          <div className="hero-content">
            <span className="location-pill">{property?.address ?? "Boutique Transient Stay · Baguio City"}</span>
            <h1 className="hero-title">{property?.name ?? "Find your calm in the pines."}</h1>
            <p className="hero-subtitle">
              {property?.description ??
                "Thoughtfully designed rooms, real-time availability, and instant PayMongo checkout — with zero hidden fees."}
            </p>

            <form
              className="search-bar"
              onSubmit={(e) => {
                e.preventDefault();
                document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <div className="search-field">
                <span className="search-icon-circle" aria-hidden="true">📅</span>
                <div>
                  <label htmlFor="hero-in">CHECK-IN</label>
                  <input id="hero-in" type="date" value={checkIn} onChange={(e) => onCheckInChange(e.target.value)} />
                </div>
              </div>
              <div className="search-divider" />
              <div className="search-field">
                <span className="search-icon-circle" aria-hidden="true">📅</span>
                <div>
                  <label htmlFor="hero-out">CHECK-OUT</label>
                  <input id="hero-out" type="date" value={checkOut} min={checkIn} onChange={(e) => onCheckOutChange(e.target.value)} />
                </div>
              </div>
              <div className="search-divider" />
              <div className="search-field">
                <span className="search-icon-circle" aria-hidden="true">👥</span>
                <div>
                  <label htmlFor="hero-guests">GUESTS</label>
                  <select id="hero-guests" value={guests} onChange={(e) => onGuestsChange(Number(e.target.value))}>
                    <option value={1}>1 Guest</option>
                    <option value={2}>2 Guests</option>
                    <option value={3}>3 Guests</option>
                    <option value={4}>4 Guests</option>
                    <option value={6}>6 Guests</option>
                  </select>
                </div>
              </div>
              <Button type="submit" className="btn-pill">Check Availability</Button>
            </form>
          </div>
        </div>
      </section>

      <section className="container highlights-grid" aria-label="Property highlights">
        {HIGHLIGHTS.map((h) => (
          <div key={h.title} className="highlight-card">
            <span className="highlight-icon" aria-hidden="true">✓</span>
            <div>
              <h3>{h.title}</h3>
              <p>{h.desc}</p>
            </div>
          </div>
        ))}
      </section>

      <section id="rooms" className="container rooms-section">
        <div className="section-header">
          <div>
            <p className="section-eyebrow">Available for your dates</p>
            <h2 className="section-title">Choose your perfect room</h2>
          </div>
          <span className="date-summary-pill">
            Showing {rooms.length} room types · {nights} {nights === 1 ? "night" : "nights"}
          </span>
        </div>

        {loading && <p className="checkout-sub">Loading available rooms...</p>}
        {error && (
          <div className="hold-banner" role="alert">
            <span>Could not load rooms from the server: {error}</span>
          </div>
        )}
        {!loading && !error && rooms.length === 0 && (
          <p className="checkout-sub">No rooms match your selected dates and guest count. Try adjusting your search.</p>
        )}
        {!loading && !error && rooms.length > 0 && (
          <div className="room-grid">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} onSelect={onSelectRoom} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
