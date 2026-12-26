import { Button } from "../../components/common/Button";
import { GuestDropdown } from "../../components/common/GuestDropdown";
import { AmenityIcon } from "../../components/common/Icons";
import {
  ArrowUpRight,
  CalendarCheck,
  CalendarDays,
  Clock,
  Mail,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { RoomCard } from "../../components/rooms/RoomCard";
import type { Property, RoomType } from "../../types/room";

const HIGHLIGHTS = [
  {
    icon: CalendarCheck,
    title: "Real-Time Room Inventory",
    desc: "Live availability checked against confirmed stays and holds.",
  },
  {
    icon: Clock,
    title: "15-Minute Room Hold",
    desc: "Your selected room stays reserved while you complete payment.",
  },
  {
    icon: ShieldCheck,
    title: "PayMongo Checkout",
    desc: "Pay via GCash, Maya, Visa, Mastercard, or online banking.",
  },
  {
    icon: RotateCcw,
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
  const propertyName = property?.name ?? "StayEase Transient House";
  const address = property?.address ?? "42 Pinewood Lane, Upper Session Road, Baguio City, Benguet 2600";
  const phone = property?.contactNumber ?? "+63 917 555 0142";
  const email = property?.email ?? "hello@stayease.ph";
  const mapQuery = encodeURIComponent(address);

  return (
    <>
      <section id="top" className="home-section hero-pano" aria-labelledby="hero-title">
        <div className="hero-pano-copy">
          <h1 id="hero-title" className="hero-pano-title">
            Book a calm room in Baguio City
          </h1>
          <p className="hero-pano-context">
            Pick your dates, see which rooms are free right now, and pay online with GCash, Maya or card.
          </p>
          <p className="hero-pano-place">
            <MapPin size={18} aria-hidden="true" />
            <span>{address}</span>
          </p>
        </div>

        <figure className="hero-pano-work">
          <img src="/images/property-hero.jpg" alt={`${propertyName} at dusk, with its lit arched terrace and balconies`} />
        </figure>

        <form
          className="hero-pano-action booking-bar"
          aria-label="Check room availability"
          onSubmit={(e) => {
            e.preventDefault();
            document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        >
          <div className="booking-field">
            <CalendarDays size={20} aria-hidden="true" />
            <div>
              <label htmlFor="hero-in">Check-in</label>
              <input id="hero-in" type="date" value={checkIn} onChange={(e) => onCheckInChange(e.target.value)} />
            </div>
          </div>
          <div className="booking-field">
            <CalendarDays size={20} aria-hidden="true" />
            <div>
              <label htmlFor="hero-out">Check-out</label>
              <input id="hero-out" type="date" value={checkOut} min={checkIn} onChange={(e) => onCheckOutChange(e.target.value)} />
            </div>
          </div>
          <div className="booking-field">
            <Users size={20} aria-hidden="true" />
            <div>
              <span className="booking-label">Guests</span>
              <GuestDropdown value={guests} onChange={onGuestsChange} align="right" />
            </div>
          </div>
          <Button type="submit" className="btn-pill hero-submit">
            <Search size={18} aria-hidden="true" />
            <span>Check availability</span>
          </Button>
        </form>
      </section>

      <section id="rooms" className="home-section rooms-band">
        <div className="container rooms-section">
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
        </div>
      </section>

      <section id="amenities" className="home-section amenities-band" aria-labelledby="amenities-title">
        <div className="container amenities-layout">
          <div className="amenities-intro">
            <h2 id="amenities-title" className="section-title">What comes with every stay</h2>
            <p className="section-lead">
              Every room is stocked with warm essentials, backed by live room availability and clear booking terms.
            </p>

            <ul className="booking-guarantees">
              {HIGHLIGHTS.map((h) => {
                const Icon = h.icon;
                return (
                  <li key={h.title} className="guarantee-row">
                    <Icon size={20} className="guarantee-icon" aria-hidden="true" />
                    <div>
                      <h3>{h.title}</h3>
                      <p>{h.desc}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="amenities-board" aria-label="In-room amenities">
            {SIGNATURE_AMENITIES.map((item) => (
              <div key={item.name} className="amenity-cell">
                <span className="amenity-cell-icon" aria-hidden="true">
                  <AmenityIcon name={item.name} size={22} />
                </span>
                <h3>{item.name}</h3>
                <p>{item.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="location" className="container home-section contact-section" aria-labelledby="contact-title">
        <div className="section-header">
          <div>
            <h2 id="contact-title" className="section-title">Visit or contact us</h2>
            <p className="section-lead">
              Our front desk can help with bookings, directions, and special requests before you arrive.
            </p>
          </div>
        </div>

        <div className="contact-grid">
          <div className="contact-panel">
            <div>
              <h3 className="contact-name">{propertyName}</h3>
              <p className="contact-address">
                <MapPin size={18} aria-hidden="true" />
                <span>{address}</span>
              </p>
            </div>

            <div className="contact-methods">
              <a className="contact-method" href={`tel:${phone.replace(/\s+/g, "")}`}>
                <span className="contact-method-icon" aria-hidden="true">
                  <Phone size={20} />
                </span>
                <span className="contact-method-text">
                  <span>Call the front desk</span>
                  <strong>{phone}</strong>
                </span>
              </a>
              <a className="contact-method" href={`mailto:${email}`}>
                <span className="contact-method-icon" aria-hidden="true">
                  <Mail size={20} />
                </span>
                <span className="contact-method-text">
                  <span>Send us an email</span>
                  <strong>{email}</strong>
                </span>
              </a>
              <a
                className="contact-method"
                href={`https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`}
                target="_blank"
                rel="noreferrer"
              >
                <span className="contact-method-icon" aria-hidden="true">
                  <Navigation size={20} />
                </span>
                <span className="contact-method-text">
                  <span>Get directions</span>
                  <strong>Open in Google Maps</strong>
                </span>
                <ArrowUpRight className="contact-method-arrow" size={18} aria-hidden="true" />
              </a>
            </div>

            <Button
              className="btn-pill contact-cta"
              onClick={() => document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              Check room availability
            </Button>
          </div>

          <div className="contact-map">
            <iframe
              title={`Map showing ${propertyName}`}
              src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </>
  );
}
