# StayEase TODO

Progress checklist based on the [PLAN.md](PLAN.md) roadmap.
Checked items exist in the repo; unchecked items are still open.

Last verified: 2026-12-25 (client TypeScript & Vite build passes with all 3 public guest screens: Home, Room Details, and Checkout; server tests & Prisma schema verified previously).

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

- [x] Create the homepage
- [x] Display property information
- [x] Build room listings
- [x] Create room detail pages
- [x] Implement room image galleries
- [x] Make layouts responsive

## Phase 3 — Availability engine

- [x] Implement date selection
- [x] Calculate the number of nights
- [x] Query existing reservations and active holds
- [x] Filter unavailable rooms
- [x] Handle room capacity
- [x] Implement concurrency protection

## Phase 4 — Reservation engine

- [x] Create customer records
- [x] Submit booking requests
- [x] Generate booking references
- [x] Calculate booking totals
- [x] Implement temporary reservation holds
- [x] Implement booking status transitions

## Phase 5 — Payment integration

- [ ] Create a PayMongo test account
- [ ] Configure test API credentials
- [x] Implement Hosted Checkout
- [x] Create payment records
- [x] Configure webhook handling
- [x] Implement payment verification
- [ ] Test successful, failed, and expired payments

## Phase 6 — Admin dashboard

- [x] Implement admin authentication
- [x] Build dashboard statistics
- [x] Implement room and room-type management
- [x] Implement reservation management
- [x] Build the booking calendar
- [x] Implement check-in and check-out
- [x] Add payment and refund management

## Phase 7 — Notifications and reports

- [x] Booking confirmation emails
- [x] Payment receipts
- [x] Cancellation notifications
- [x] Revenue reports
- [x] Occupancy reports

## Phase 8 — Testing and deployment

- [x] Unit tests
- [x] API integration tests
- [ ] Booking concurrency tests (live DB multi-client race test pending)
- [x] Payment webhook tests
- [x] Security checks
- [ ] Production deployment
- [ ] Database backups and monitoring

## Open business decisions

- [ ] Cancellation/refund policy
- [ ] Hold duration and behavior on expiry
- [ ] Whether admin approval is needed before payment
- [ ] Email provider choice
- [x] Image storage choice (local static assets in `client/public/images/` for demo; URL-based `room_type_images` table supports switching to cloud storage later)

**Phases 1–7 code complete + Phase 8 unit/API/webhook/security checks in place.** Remaining: live PayMongo test-key verification, live PostgreSQL concurrency stress test, and production hosting/backup setup.
