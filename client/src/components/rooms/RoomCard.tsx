import { Button } from "../common/Button";
import type { RoomType } from "../../types/room";

interface RoomCardProps {
  room: RoomType;
  onSelect: (room: RoomType) => void;
}

export function RoomCard({ room, onSelect }: RoomCardProps) {
  const cover = room.images[0];
  const specs = `Up to ${room.capacity} Guests · ${room.amenities.slice(0, 2).join(" · ")}`;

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
        </div>

        <p className="room-card-meta">{specs}</p>
        <p className="room-card-desc">{room.description}</p>

        <div className="room-card-footer">
          <p className="room-card-price">
            <strong>₱{room.basePrice.toLocaleString("en-PH")}</strong>{" "}
            <span>/ night</span>
          </p>
          <Button
            variant="secondary"
            className="room-card-action"
            onClick={() => onSelect(room)}
          >
            View Details
          </Button>
        </div>
      </div>
    </article>
  );
}
