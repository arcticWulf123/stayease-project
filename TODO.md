# StayEase TODO

Progress checklist based on the [PLAN.md](PLAN.md) roadmap.
Checked items exist in the repo; unchecked items are still open.

Last verified: 2026-12-24 (server tests pass; client and server builds pass; Prisma reports the database schema is up to date and a runtime query returns `ok: 1`).

## Documentation and setup

- [x] Add project plan (`PLAN.md`)
- [x] Add README with local setup steps
- [x] Draft requirements (`docs/REQUIREMENTS.md`)
- [x] Draft API contract (`docs/API.md`)
- [x] Document ERD and database rules (`docs/ERD.md`)

## Phase 1 — Foundation and database

- [x] Initialize the monorepo (`client/` and `server/` npm workspaces)
- [x] Configure React, Express, and TypeScript
- [x] Set up PostgreSQL and Prisma
- [x] Design the database schema
- [x] Create and run migrations (initial schema + CHECK constraints)
- [x] Establish API error handling and validation
- [x] Verify startup and API error handling with automated server tests

## Phase 2 — Public accommodation website

- [ ] Create the homepage
- [ ] Display property information
- [ ] Build room listings
- [ ] Create room detail pages
- [ ] Implement room image galleries
- [ ] Make layouts responsive

## Phase 3 — Availability engine

- [ ] Implement date selection
- [ ] Calculate the number of nights
- [ ] Query existing reservations and active holds
- [ ] Filter unavailable rooms
- [ ] Handle room capacity
- [ ] Implement concurrency protection

## Phase 4 — Reservation engine

- [ ] Create customer records
- [ ] Submit booking requests
- [ ] Generate booking references
- [ ] Calculate booking totals
- [ ] Implement temporary reservation holds
- [ ] Implement booking status transitions

## Phase 5 — Payment integration

- [ ] Create a PayMongo test account
- [ ] Configure test API credentials
- [ ] Implement Hosted Checkout
- [ ] Create payment records
- [ ] Configure webhook handling
- [ ] Implement payment verification
- [ ] Test successful, failed, and expired payments

## Phase 6 — Admin dashboard

- [ ] Implement admin authentication
- [ ] Build dashboard statistics
- [ ] Implement room and room-type management
- [ ] Implement reservation management
- [ ] Build the booking calendar
- [ ] Implement check-in and check-out
- [ ] Add payment and refund management

## Phase 7 — Notifications and reports

- [ ] Booking confirmation emails
- [ ] Payment receipts
- [ ] Cancellation notifications
- [ ] Revenue reports
- [ ] Occupancy reports

## Phase 8 — Testing and deployment

- [ ] Unit tests
- [ ] API integration tests
- [ ] Booking concurrency tests
- [ ] Payment webhook tests
- [ ] Security checks
- [ ] Production deployment
- [ ] Database backups and monitoring

## Open business decisions

- [ ] Cancellation/refund policy
- [ ] Hold duration and behavior on expiry
- [ ] Whether admin approval is needed before payment
- [ ] Email provider choice
- [x] Image storage choice (local static assets in `client/public/images/` for demo; URL-based `room_type_images` table supports switching to cloud storage later)

**Phase 1 complete.** Next: start Phase 2 with the public read APIs and seed data.
