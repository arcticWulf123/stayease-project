import { Button } from "../../components/common/Button";
import { RoomGallery } from "../../components/rooms/RoomGallery";
import type { RoomType } from "../../types/room";

interface RoomDetailsPageProps {
  room: RoomType;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  onCheckInChange: (v: string) => void;
  onCheckOutChange: (v: string) => void;
  onGuestsChange: (v: number) => void;
  onBack: () => void;
  onReserve: () => void;
}

export function RoomDetailsPage({
  room,
  checkIn,
  checkOut,
  guests,
  nights,
  onCheckInChange,
  onCheckOutChange,
  onGuestsChange,
  onBack,
  onReserve,
}: RoomDetailsPageProps) {
  const subtotal = room.basePrice * nights;
  const taxes = Math.round(subtotal * 0.1);
  const total = subtotal + taxes;

  return (
    <section className="container detail-section">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <button type="button" onClick={onBack}>Home</button>
        <span>/</span>
        <button type="button" onClick={onBack}>Rooms</button>
        <span>/</span>
        <strong>{room.name}</strong>
      </nav>

      <div className="detail-header">
        <div>
          <h1>{room.name}</h1>
          <div className="detail-meta">
            <span>Up to {room.capacity} Guests</span>
            <span>·</span>
            <span>{room.amenities.slice(0, 3).join(" · ")}</span>
          </div>
        </div>
        <div className="detail-actions">
          <Button variant="secondary">Share</Button>
          <Button variant="secondary">Save</Button>
        </div>
      </div>

      <RoomGallery images={room.images} />

      <div className="detail-columns">
        <div className="detail-info">
          <div>
            <h2>About this room</h2>
            <p>{room.description}</p>
          </div>
          <div className="divider" />
          <div>
            <h2>Included Amenities</h2>
            <ul className="amenities-grid">
              {room.amenities.map((item) => (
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
              <strong>₱{room.basePrice.toLocaleString("en-PH")}</strong>{" "}
              <span>/ night</span>
            </p>
            <span className="badge">{room.availableRooms} rooms available</span>
          </div>

          <div className="booking-inputs">
            <div className="booking-date-row">
              <div className="booking-input-cell">
                <label htmlFor="detail-in">CHECK-IN</label>
                <input id="detail-in" type="date" value={checkIn} onChange={(e) => onCheckInChange(e.target.value)} />
              </div>
              <div className="booking-input-cell">
                <label htmlFor="detail-out">CHECK-OUT</label>
                <input id="detail-out" type="date" value={checkOut} min={checkIn} onChange={(e) => onCheckOutChange(e.target.value)} />
              </div>
            </div>
            <div className="booking-input-cell">
              <label htmlFor="detail-guests">GUESTS</label>
              <select id="detail-guests" value={guests} onChange={(e) => onGuestsChange(Number(e.target.value))}>
                <option value={1}>1 Guest</option>
                <option value={2}>2 Guests</option>
                <option value={3}>3 Guests</option>
                <option value={4}>4 Guests</option>
                <option value={6}>6 Guests</option>
              </select>
            </div>
          </div>

          <Button style={{ width: "100%" }} onClick={onReserve}>Reserve Now</Button>
          <p className="booking-note">You won&apos;t be charged yet · 15-minute hold starts on next step</p>

          <div className="price-breakdown">
            <div className="price-row">
              <span>₱{room.basePrice.toLocaleString("en-PH")} × {nights} nights</span>
              <strong>₱{subtotal.toLocaleString("en-PH")}</strong>
            </div>
            <div className="price-row">
              <span>Service &amp; local taxes (10%)</span>
              <strong>₱{taxes.toLocaleString("en-PH")}</strong>
            </div>
            <div className="price-row price-total">
              <span>Total</span>
              <span>₱{total.toLocaleString("en-PH")}</span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
