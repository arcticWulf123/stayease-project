import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { AdminRole, PrismaClient, RoomStatus } from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/modules/auth/auth.service.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL environment variable is required to run the seed script.');
}

const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

const IDS = {
  property: '10000000-0000-4000-8000-000000000001',
  roomTypes: {
    standard: '20000000-0000-4000-8000-000000000001',
    deluxe: '20000000-0000-4000-8000-000000000002',
    family: '20000000-0000-4000-8000-000000000003',
  },
  images: {
    standard1: '30000000-0000-4000-8000-000000000001',
    standard2: '30000000-0000-4000-8000-000000000002',
    standard3: '30000000-0000-4000-8000-000000000003',
    deluxe1: '30000000-0000-4000-8000-000000000004',
    deluxe2: '30000000-0000-4000-8000-000000000005',
    deluxe3: '30000000-0000-4000-8000-000000000006',
    family1: '30000000-0000-4000-8000-000000000007',
    family2: '30000000-0000-4000-8000-000000000008',
    family3: '30000000-0000-4000-8000-000000000009',
  },
};

async function main() {
  const property = await prisma.property.upsert({
    where: { id: IDS.property },
    update: {
      name: 'StayEase Transient House',
      description:
        'A warm, modern transient accommodation nestled in Baguio City. Designed for solo travelers, couples, and families looking for clean rooms, fast Wi-Fi, and easy access to Session Road and Burnham Park.',
      address: '42 Pinewood Lane, Upper Session Road, Baguio City, Benguet 2600',
      contactNumber: '+63 917 555 0142',
      email: 'hello@stayease.ph',
    },
    create: {
      id: IDS.property,
      name: 'StayEase Transient House',
      description:
        'A warm, modern transient accommodation nestled in Baguio City. Designed for solo travelers, couples, and families looking for clean rooms, fast Wi-Fi, and easy access to Session Road and Burnham Park.',
      address: '42 Pinewood Lane, Upper Session Road, Baguio City, Benguet 2600',
      contactNumber: '+63 917 555 0142',
      email: 'hello@stayease.ph',
    },
  });

  const roomTypeDefs = [
    {
      id: IDS.roomTypes.standard,
      name: 'Standard Room',
      description:
        'A bright, comfortable room ideal for solo travelers or couples. Features a plush double bed, dedicated work desk, high-speed Wi-Fi, and a private bathroom with hot and cold shower.',
      basePrice: '1500.00',
      capacity: 2,
      amenities: [
        'Free Wi-Fi',
        'Air Conditioning',
        'Hot & Cold Shower',
        'Work Desk',
        'Smart TV',
        'Fresh Linens & Towels',
      ],
      rooms: ['101', '102', '103'],
      images: [
        {
          id: IDS.images.standard1,
          url: '/images/rooms/standard-1.jpg',
          altText: 'Standard Room — main bedroom with double bed and natural light',
          sortOrder: 0,
        },
        {
          id: IDS.images.standard2,
          url: '/images/rooms/standard-2.jpg',
          altText: 'Standard Room — minimalist workspace and seating corner',
          sortOrder: 1,
        },
        {
          id: IDS.images.standard3,
          url: '/images/rooms/standard-3.jpg',
          altText: 'Standard Room — clean private bathroom with glass shower',
          sortOrder: 2,
        },
      ],
    },
    {
      id: IDS.roomTypes.deluxe,
      name: 'Deluxe Room',
      description:
        'Extra space and elevated comfort for weekend getaways or business stays. Includes a queen-size bed, cozy window lounge seating, mini fridge, and a spacious modern bathroom.',
      basePrice: '2400.00',
      capacity: 3,
      amenities: [
        'Free Wi-Fi',
        'Air Conditioning',
        'Hot & Cold Shower',
        'Queen Bed',
        'Lounge Seating',
        'Mini Fridge',
        'Smart TV',
        'Coffee & Tea Setup',
      ],
      rooms: ['201', '202'],
      images: [
        {
          id: IDS.images.deluxe1,
          url: '/images/rooms/deluxe-1.jpg',
          altText: 'Deluxe Room — plush queen bed with warm boutique lighting',
          sortOrder: 0,
        },
        {
          id: IDS.images.deluxe2,
          url: '/images/rooms/deluxe-2.jpg',
          altText: 'Deluxe Room — cozy window lounge chair and reading area',
          sortOrder: 1,
        },
        {
          id: IDS.images.deluxe3,
          url: '/images/rooms/deluxe-3.jpg',
          altText: 'Deluxe Room — modern bathroom vanity and illuminated mirror',
          sortOrder: 2,
        },
      ],
    },
    {
      id: IDS.roomTypes.family,
      name: 'Family Suite',
      description:
        'Our largest accommodation tailored for families and small groups. Features a spacious sleeping and living area, dining and kitchenette nook, and a full bathroom with soaking tub.',
      basePrice: '3800.00',
      capacity: 6,
      amenities: [
        'Free Wi-Fi',
        'Air Conditioning',
        'Hot & Cold Shower',
        'Bathtub',
        'Kitchenette & Dining Area',
        'Mini Fridge',
        'Smart TV',
        'Extra Bedding Available',
      ],
      rooms: ['301', '302'],
      images: [
        {
          id: IDS.images.family1,
          url: '/images/rooms/family-1.jpg',
          altText: 'Family Suite — spacious bedroom and living area',
          sortOrder: 0,
        },
        {
          id: IDS.images.family2,
          url: '/images/rooms/family-2.jpg',
          altText: 'Family Suite — dining table and kitchenette nook',
          sortOrder: 1,
        },
        {
          id: IDS.images.family3,
          url: '/images/rooms/family-3.jpg',
          altText: 'Family Suite — large bathroom with bathtub and shower',
          sortOrder: 2,
        },
      ],
    },
  ];

  for (const rt of roomTypeDefs) {
    await prisma.roomType.upsert({
      where: { id: rt.id },
      update: {
        propertyId: property.id,
        name: rt.name,
        description: rt.description,
        basePrice: rt.basePrice,
        capacity: rt.capacity,
        amenities: rt.amenities,
      },
      create: {
        id: rt.id,
        propertyId: property.id,
        name: rt.name,
        description: rt.description,
        basePrice: rt.basePrice,
        capacity: rt.capacity,
        amenities: rt.amenities,
      },
    });

    for (const roomNumber of rt.rooms) {
      await prisma.room.upsert({
        where: {
          propertyId_roomNumber: {
            propertyId: property.id,
            roomNumber,
          },
        },
        update: {
          roomTypeId: rt.id,
          status: RoomStatus.AVAILABLE,
        },
        create: {
          propertyId: property.id,
          roomTypeId: rt.id,
          roomNumber,
          status: RoomStatus.AVAILABLE,
        },
      });
    }

    for (const img of rt.images) {
      await prisma.roomTypeImage.upsert({
        where: { id: img.id },
        update: {
          roomTypeId: rt.id,
          url: img.url,
          altText: img.altText,
          sortOrder: img.sortOrder,
        },
        create: {
          id: img.id,
          roomTypeId: rt.id,
          url: img.url,
          altText: img.altText,
          sortOrder: img.sortOrder,
        },
      });
    }
  }

  await prisma.admin.upsert({
    where: { email: 'admin@stayease.ph' },
    update: {},
    create: {
      email: 'admin@stayease.ph',
      passwordHash: hashPassword('StayEaseAdmin123!'),
      role: AdminRole.OWNER,
    },
  });

  const [propertyCount, roomTypeCount, roomCount, imageCount] = await Promise.all([
    prisma.property.count(),
    prisma.roomType.count(),
    prisma.room.count(),
    prisma.roomTypeImage.count(),
  ]);

  console.log(
    `Seeded StayEase database: ${propertyCount} property, ${roomTypeCount} room types, ${roomCount} rooms, ${imageCount} images.`,
  );
}

main()
  .catch((error) => {
    console.error('Failed to seed database:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
