import { Button } from "../../components/common/Button";
import { GuestDropdown } from "../../components/common/GuestDropdown";
import {
  AmenityIcon,
  CalendarIcon,
  FlexibleCancelIcon,
  GuestsIcon,
  InstantRoomIcon,
  KeyHoldIcon,
  PinIcon,
  ShieldPayIcon,
} from "../../components/common/Icons";
import { RoomCard } from "../../components/rooms/RoomCard";
import type { Property, RoomType } from "../../types/room";

const HIGHLIGHTS = [
  {
    icon: InstantRoomIcon,
    title: "Real-Time Room Inventory",
    desc: "Live availability checked against confirmed stays and holds.",
  },
  {
    icon: KeyHoldIcon,
    title: "15-Minute Room Hold",
    desc: "Your selected room stays reserved while you complete payment.",
  },
  {
    icon: ShieldPayIcon,
    title: "PayMongo Checkout",
    desc: "Pay via GCash, Maya, Visa, Mastercard, or online banking.",
  },
  {
    icon: FlexibleCancelIcon,
    title: "Flexible Cancellation",
    desc: "Full refund when cancelled at least 7 days before check-in.",
  },
];

const SIGNATURE_AMENITIES = [
  { name: "Free Wi-Fi", note: "Fiber connection in every room" },
  { name: "Hot & Cold Shower", note: "Private bath with fresh towels" },
  { name: "Air Conditioning", note: "Quiet climate control year-round" },
  { name: "Coffee & Tea Setup", note: "Complimentary warm highland brews" },
  { name: "Work Desk", note: "Dedicated space for remote stays" },
  { name: "Smart TV", note: "Streaming-ready in-room entertainment" },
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
      <section id="top" className="container home-section hero-section">
        <div className="hero-banner">
          <img className="hero-bg" src="/images/property-hero.jpg" alt={property?.name ?? "StayEase"} />
          <div className="hero-scrim" />
          <div className="hero-content">
            <span className="location-pill">
              <PinIcon size={14} />
              <span>{property?.address ?? "Upper Session Road · Baguio City"}</span>
            </span>
            <h1 className="hero-title">{property?.name ?? "Find your calm in the pines."}</h1>
            <p className="hero-subtitle">
              {property?.description ??
                "Warm, modern transient rooms with real-time availability and instant PayMongo checkout."}
            </p>

            <form
              className="search-bar"
              onSubmit={(e) => {
                e.preventDefault();
                document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              <div className="search-field">
                <span className="search-icon-circle" aria-hidden="true">
                  <CalendarIcon size={16} />
                </span>
                <div>
                  <label htmlFor="hero-in">Check-in</label>
                  <input id="hero-in" type="date" value={checkIn} onChange={(e) => onCheckInChange(e.target.value)} />
                </div>
              </div>
              <div className="search-divider" />
              <div className="search-field">
                <span className="search-icon-circle" aria-hidden="true">
                  <CalendarIcon size={16} />
                </span>
                <div>
                  <label htmlFor="hero-out">Check-out</label>
                  <input id="hero-out" type="date" value={checkOut} min={checkIn} onChange={(e) => onCheckOutChange(e.target.value)} />
                </div>
              </div>
              <div className="search-divider" />
              <div className="search-field search-field-guests">
                <span className="search-icon-circle" aria-hidden="true">
                  <GuestsIcon size={16} />
                </span>
                <div>
                  <span className="search-field-label">Guests</span>
                  <GuestDropdown value={guests} onChange={onGuestsChange} />
                </div>
              </div>
              <Button type="submit" className="btn-pill">Check Availability</Button>
            </form>
          </div>
        </div>
      </section>

      <section id="rooms" className="container home-section rooms-section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Choose your room</h2>
            <p className="section-lead">Thoughtfully prepared spaces for solo travelers, couples, and families.</p>
          </div>
          <span className="date-summary-pill">
            {rooms.length} room {rooms.length === 1 ? "type" : "types"} · {nights} {nights === 1 ? "night" : "nights"}
          </span>
        </div>

        {loading && <p className="checkout-sub">Checking live room availability...</p>}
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

      <section id="amenities" className="home-section amenities-band" aria-label="Property amenities and stay highlights">
        <div className="container amenities-band-inner">
          <div className="section-header">
            <div>
              <h2 className="section-title">Crafted for effortless stays</h2>
              <p className="section-lead">Every room is stocked with warm essentials and backed by transparent booking.</p>
            </div>
          </div>

          <div className="signature-amenities-grid">
            {SIGNATURE_AMENITIES.map((item) => (
              <div key={item.name} className="amenity-showcase-card">
                <span className="amenity-icon-box" aria-hidden="true">
                  <AmenityIcon name={item.name} size={19} />
                </span>
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.note}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="highlights-grid">
            {HIGHLIGHTS.map((h) => {
              const Icon = h.icon;
              return (
                <div key={h.title} className="highlight-card">
                  <span className="highlight-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <div>
                    <h3>{h.title}</h3>
                    <p>{h.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="location" className="container home-section location-section" aria-label="Location and contact">
        <div className="location-card">
          <div>
            <h2 className="section-title" style={{ fontSize: 26, marginBottom: 8 }}>
              {property?.name ?? "StayEase Transient House"}
            </h2>
            <p className="location-address">
              <PinIcon size={16} />
              <span>{property?.address ?? "42 Pinewood Lane, Upper Session Road, Baguio City, Benguet 2600"}</span>
            </p>
          </div>
          <div className="location-contact">
            <span>Front Desk</span>
            <strong>{property?.contactNumber ?? "+63 917 555 0142"}</strong>
            <a href={`mailto:${property?.email ?? "hello@stayease.ph"}`}>
              {property?.email ?? "hello@stayease.ph"}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
