import { useState } from "react";
import { Button } from "./components/common/Button";
import { Layout } from "./components/common/Layout";
import { RoomCard } from "./components/rooms/RoomCard";
import { RoomGallery } from "./components/rooms/RoomGallery";
import type { RoomType } from "./types/room";

// shortcut: mirrors server/prisma/seed.ts until public rooms API is wired
const DEMO_ROOMS: RoomType[] = [
  {
    id: "20000000-0000-4000-8000-000000000002",
    name: "Deluxe Room",
    specs: "Up to 3 Guests · 42 m² · Queen Bed",
    rating: 4.9,
    reviewCount: 48,
    description:
      "Extra space and elevated comfort for weekend getaways or business stays. Includes a queen-size bed, cozy window lounge seating, mini fridge, and a spacious modern bathroom.",
    basePrice: 2400,
    capacity: 3,
    availableRooms: 2,
    amenities: ["Free Wi-Fi", "Air Conditioning", "Hot & Cold Shower", "Queen Bed", "Lounge Seating", "Mini Fridge"],
    images: [
      { id: "dlx-1", url: "/images/rooms/deluxe-1.jpg", altText: "Deluxe Room — queen bed", caption: "Queen Bed · Floor 2" },
      { id: "dlx-2", url: "/images/rooms/deluxe-2.jpg", altText: "Deluxe Room — lounge chair", caption: "Window Lounge" },
      { id: "dlx-3", url: "/images/rooms/deluxe-3.jpg", altText: "Deluxe Room — bathroom vanity", caption: "Modern En-Suite" },
    ],
  },
  {
    id: "20000000-0000-4000-8000-000000000003",
    name: "Family Suite",
    specs: "Up to 6 Guests · 68 m² · 2 Queen Beds",
    rating: 5.0,
    reviewCount: 32,
    description:
      "Our largest accommodation tailored for families and small groups. Features a spacious sleeping and living area, dining and kitchenette nook, and a full bathroom with soaking tub.",
    basePrice: 3800,
    capacity: 6,
    availableRooms: 2,
    amenities: ["Free Wi-Fi", "Air Conditioning", "Hot & Cold Shower", "Bathtub", "Kitchenette & Dining Area", "Smart TV"],
    images: [
      { id: "fam-1", url: "/images/rooms/family-1.jpg", altText: "Family Suite — living area", caption: "Living & Sleeping Area" },
      { id: "fam-2", url: "/images/rooms/family-2.jpg", altText: "Family Suite — dining nook", caption: "Dining & Kitchenette" },
      { id: "fam-3", url: "/images/rooms/family-3.jpg", altText: "Family Suite — bathroom", caption: "Soaking Tub & Shower" },
    ],
  },
  {
    id: "20000000-0000-4000-8000-000000000001",
    name: "Standard Room",
    specs: "Up to 2 Guests · 32 m² · Double Bed",
    rating: 4.8,
    reviewCount: 61,
    description:
      "A bright, comfortable room ideal for solo travelers or couples. Features a plush double bed, dedicated work desk, high-speed Wi-Fi, and a private bathroom with hot and cold shower.",
    basePrice: 1500,
    capacity: 2,
    availableRooms: 3,
    amenities: ["Free Wi-Fi", "Air Conditioning", "Hot & Cold Shower", "Work Desk", "Smart TV", "Fresh Linens & Towels"],
    images: [
      { id: "std-1", url: "/images/rooms/standard-1.jpg", altText: "Standard Room — double bed", caption: "Double Bed · Floor 1" },
      { id: "std-2", url: "/images/rooms/standard-2.jpg", altText: "Standard Room — workspace", caption: "Dedicated Workspace" },
      { id: "std-3", url: "/images/rooms/standard-3.jpg", altText: "Standard Room — bathroom", caption: "Private Glass Shower" },
    ],
  },
];

const HIGHLIGHTS = [
  { title: "Instant Availability", desc: "Real-time room inventory with zero double-bookings." },
  { title: "15-Minute Room Hold", desc: "Your room stays reserved while you complete checkout." },
  { title: "PayMongo Checkout", desc: "Pay securely via GCash, Maya, or Credit & Debit Card." },
  { title: "Flexible Cancellation", desc: "Free cancellation up to 7 days before your check-in." },
];

function calcNights(checkIn: string, checkOut: string) {
  const diff = (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86_400_000;
  return Number.isFinite(diff) && diff > 0 ? Math.round(diff) : 1;
}

export default function App() {
  const [selectedRoom, setSelectedRoom] = useState<RoomType | null>(null);
  const [checkIn, setCheckIn] = useState("2026-12-28");
  const [checkOut, setCheckOut] = useState("2026-12-31");
  const [guests, setGuests] = useState("2 Adults, 1 Room");

  const nights = calcNights(checkIn, checkOut);

  return (
    <Layout onLogoClick={() => setSelectedRoom(null)}>
      {selectedRoom ? (
        <section className="container detail-section">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <button type="button" onClick={() => setSelectedRoom(null)}>Home</button>
            <span>/</span>
            <button type="button" onClick={() => setSelectedRoom(null)}>Rooms</button>
            <span>/</span>
            <strong>{selectedRoom.name}</strong>
          </nav>

          <div className="detail-header">
            <div>
              <h1>{selectedRoom.name}</h1>
              <div className="detail-meta">
                <span className="room-rating">
                  ★ {selectedRoom.rating.toFixed(1)} ({selectedRoom.reviewCount} reviews)
                </span>
                <span>·</span>
                <span>{selectedRoom.specs}</span>
              </div>
            </div>
            <div className="detail-actions">
              <Button variant="secondary">Share</Button>
              <Button variant="secondary">Save</Button>
            </div>
          </div>

          <RoomGallery images={selectedRoom.images} />

          <div className="detail-columns">
            <div className="detail-info">
              <div>
                <h2>About this room</h2>
                <p>{selectedRoom.description}</p>
              </div>
              <div className="divider" />
              <div>
                <h2>Included Amenities</h2>
                <ul className="amenities-grid">
                  {selectedRoom.amenities.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="policy-box">
                <h3>House Rules &amp; Cancellation Policy</h3>
                <ul>
                  <li>Check-in from 2:00 PM · Check-out by 12:00 PM · Non-smoking room</li>
                  <li>Free full refund when cancelled 7+ days before check-in; 50% refund 3–6 days prior.</li>
                </ul>
              </div>
            </div>

            <aside className="booking-card" aria-label="Booking summary">
              <div className="booking-card-head">
                <p className="room-card-price">
                  <strong>₱{selectedRoom.basePrice.toLocaleString("en-PH")}</strong>{" "}
                  <span>/ night</span>
                </p>
                <span className="badge">{selectedRoom.availableRooms} rooms available</span>
              </div>

              <div className="booking-inputs">
                <div className="booking-date-row">
                  <div className="booking-input-cell">
                    <label htmlFor="detail-in">CHECK-IN</label>
                    <input id="detail-in" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
                  </div>
                  <div className="booking-input-cell">
                    <label htmlFor="detail-out">CHECK-OUT</label>
                    <input id="detail-out" type="date" value={checkOut} min={checkIn} onChange={(e) => setCheckOut(e.target.value)} />
                  </div>
                </div>
                <div className="booking-input-cell">
                  <label htmlFor="detail-guests">GUESTS</label>
                  <select id="detail-guests" value={guests} onChange={(e) => setGuests(e.target.value)}>
                    <option>1 Adult, 1 Room</option>
                    <option>2 Adults, 1 Room</option>
                    <option>4 Guests, 1 Room</option>
                  </select>
                </div>
              </div>

              <Button style={{ width: "100%" }}>Reserve Now</Button>
              <p className="booking-note">You won&apos;t be charged yet · 15-minute hold starts on next step</p>

              <div className="price-breakdown">
                <div className="price-row">
                  <span>₱{selectedRoom.basePrice.toLocaleString("en-PH")} × {nights} nights</span>
                  <strong>₱{(selectedRoom.basePrice * nights).toLocaleString("en-PH")}</strong>
                </div>
                <div className="price-row">
                  <span>Service &amp; local taxes (10%)</span>
                  <strong>₱{Math.round(selectedRoom.basePrice * nights * 0.1).toLocaleString("en-PH")}</strong>
                </div>
                <div className="price-row price-total">
                  <span>Total</span>
                  <span>₱{Math.round(selectedRoom.basePrice * nights * 1.1).toLocaleString("en-PH")}</span>
                </div>
              </div>
            </aside>
          </div>
        </section>
      ) : (
        <>
          <section className="container hero-section">
            <div className="hero-banner">
              <img className="hero-bg" src="/images/property-hero.jpg" alt="StayEase Transient House" />
              <div className="hero-scrim" />
              <div className="hero-content">
                <span className="location-pill">Boutique Transient Stay · Baguio City</span>
                <h1 className="hero-title">Find your calm in the pines.</h1>
                <p className="hero-subtitle">
                  Thoughtfully designed rooms, real-time availability, and instant PayMongo checkout — with zero hidden fees.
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
                      <input id="hero-in" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
                    </div>
                  </div>
                  <div className="search-divider" />
                  <div className="search-field">
                    <span className="search-icon-circle" aria-hidden="true">📅</span>
                    <div>
                      <label htmlFor="hero-out">CHECK-OUT</label>
                      <input id="hero-out" type="date" value={checkOut} min={checkIn} onChange={(e) => setCheckOut(e.target.value)} />
                    </div>
                  </div>
                  <div className="search-divider" />
                  <div className="search-field">
                    <span className="search-icon-circle" aria-hidden="true">👥</span>
                    <div>
                      <label htmlFor="hero-guests">GUESTS</label>
                      <select id="hero-guests" value={guests} onChange={(e) => setGuests(e.target.value)}>
                        <option>1 Adult, 1 Room</option>
                        <option>2 Adults, 1 Room</option>
                        <option>4 Guests, 1 Room</option>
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
                Showing {DEMO_ROOMS.length} room types · {nights} {nights === 1 ? "night" : "nights"}
              </span>
            </div>

            <div className="room-grid">
              {DEMO_ROOMS.map((room) => (
                <RoomCard key={room.id} room={room} onSelect={setSelectedRoom} />
              ))}
            </div>
          </section>
        </>
      )}
    </Layout>
  );
}
