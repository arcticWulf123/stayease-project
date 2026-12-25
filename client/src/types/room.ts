export interface RoomImage {
  id: string;
  url: string;
  altText: string;
  caption?: string;
}

export interface RoomType {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  capacity: number;
  specs: string;
  rating: number;
  reviewCount: number;
  amenities: string[];
  availableRooms: number;
  images: RoomImage[];
}
