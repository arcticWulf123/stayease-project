import type { RoomImage } from "../../types/room";

interface RoomGalleryProps {
  images: RoomImage[];
}

export function RoomGallery({ images }: RoomGalleryProps) {
  if (images.length === 0) return null;
  const [main, ...rest] = images;

  return (
    <div className="room-gallery">
      <figure>
        <img src={main.url} alt={main.altText} />
        {main.caption && <figcaption>{main.caption}</figcaption>}
      </figure>
      {rest.length > 0 && (
        <div className="room-gallery-side">
          {rest.slice(0, 2).map((img) => (
            <figure key={img.id}>
              <img src={img.url} alt={img.altText} loading="lazy" />
              {img.caption && <figcaption>{img.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
