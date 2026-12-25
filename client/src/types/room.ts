export interface Property {
  id: string;
  name: string;
  description: string | null;
  address: string | null;
  contactNumber: string | null;
  email: string | null;
}

export interface RoomImage {
  id: string;
  url: string;
  altText: string;
  sortOrder?: number;
  caption?: string;
}

export interface RoomType {
  id: string;
  propertyId?: string;
  name: string;
  description: string;
  basePrice: number;
  capacity: number;
  amenities: string[];
  availableRooms: number;
  images: RoomImage[];
}
