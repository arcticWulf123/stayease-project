# Entity Relationship Diagram

Single source of truth for the database schema. Prisma schema will live in `server/prisma/schema.prisma`.

## Tables

| Table | Purpose |
| --- | --- |
| `admins` | Administrator accounts |
| `customers` | Guest information |
| `properties` | Accommodation business |
| `room_types` | Room categories (Standard, Family, ...), pricing, capacity, and amenities |
| `room_type_images` | Ordered image URLs and alt text for room type galleries |
| `rooms` | Individual physical room units |
| `bookings` | Reservations and temporary holds |
| `booking_rooms` | Rooms assigned to a booking, with price snapshot |
| `payments` | Payment attempts and transactions |
| `refunds` | Refund records |
| `webhook_events` | Idempotency and audit log for gateway webhooks |

Full ERD and rules: see PLAN.md section 6.

## TODO

- [x] Finalize fields, constraints, and indexes
- [x] Write Prisma schema (`server/prisma/schema.prisma`)
- [x] Create initial migration (plus CHECK constraints migration)
