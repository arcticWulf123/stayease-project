import { Button } from "../common/Button";
import type { RoomType } from "../../types/room";

interface RoomCardProps {
  room: RoomType;
  onSelect: (room: RoomType) => void;
}

export function RoomCard({ room, onSelect }: RoomCardProps) {
  const cover = room.images[0];

  return (
    <article className="room-card">
      <div className="room-card-media">
        {cover && <img src={cover.url} alt={cover.altText} loading="lazy" />}
        <span className="badge room-card-badge">
          {room.availableRooms} {room.availableRooms === 1 ? "room" : "rooms"} left
        </span>
      </div>

      <div className="room-card-body">
        <div className="room-card-head">
          <h3 className="room-card-title">{room.name}</h3>
          <span className="room-rating" aria-label={`Rated ${room.rating} out of 5`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#0f766e" aria-hidden="true">
              <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" />
            </svg>
            {room.rating.toFixed(1)} ({room.reviewCount})
          </span>
        </div>

        <p className="room-card-meta">{room.specs}</p>
        <p className="room-card-desc">{room.description}</p>

        <div className="room-card-footer">
          <p className="room-card-price">
            <strong>₱{room.basePrice.toLocaleString("en-PH")}</strong>{" "}
            <span>/ night</span>
          </p>
          <Button variant="secondary" onClick={() => onSelect(room)}>
            View Details
          </Button>
        </div>
      </div>
    </article>
  );
}
