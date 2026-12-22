# StayEase --- Transient Accommodation Booking System

## 1. Project Overview

**StayEase** is a full-stack booking and reservation management platform
for a small transient accommodation business.

### Goals

-   Let guests browse rooms, check availability, reserve rooms, and pay
    online.
-   Let administrators manage rooms, reservations, payments, check-ins,
    check-outs, and reports.
-   Demonstrate production-minded full-stack engineering: API design,
    relational data modeling, concurrency control, authentication,
    payment processing, and deployment.

### Selected Stack

  Layer              Technology
  ------------------ --------------------------------
  Frontend           React + TypeScript
  Backend            Node.js + Express + TypeScript
  Database           PostgreSQL
  ORM                Prisma
  API                REST (`/api/v1`)
  Validation         Zod
  Authentication     Secure cookie-based sessions
  Payments           PayMongo Hosted Checkout
  Frontend hosting   Vercel
  Backend hosting    Render
  Database hosting   Managed PostgreSQL

The first release targets **one accommodation business**. The schema can
include a `properties` table, but multi-tenant SaaS functionality is out
of scope for the MVP.

------------------------------------------------------------------------

## 2. Users and Main Workflows

### Guest / Customer

1.  Browse the accommodation and room listings.
2.  View room details, amenities, capacity, and prices.
3.  Select check-in/check-out dates and guest count.
4.  Check room availability.
5.  Submit a reservation.
6.  Complete payment through the payment gateway.
7.  Receive a booking confirmation.
8.  Look up a reservation or request cancellation.

### Administrator / Business Owner

1.  Log in to the admin dashboard.
2.  View business and reservation summaries.
3.  Manage room types and individual rooms.
4.  View, approve, reject, and manage reservations.
5.  Review payment and refund statuses.
6.  Manage guest check-ins and check-outs.
7.  View the booking calendar.
8.  Generate revenue and occupancy reports.

------------------------------------------------------------------------

## 3. High-Level System Architecture

``` mermaid
flowchart TB
    Guest["Guest / Customer"]
    Admin["Administrator"]

    subgraph Frontend["React + TypeScript Frontend"]
        Public["Public Website"]
        Dashboard["Admin Dashboard"]
        BookingUI["Booking Interface"]
    end

    subgraph Backend["Express REST API"]
        Auth["Authentication Module"]
        Room["Accommodation Module"]
        Availability["Availability Module"]
        Booking["Booking Module"]
        Payment["Payment Module"]
        AdminAPI["Admin / Reports Module"]
        Notification["Notification Module"]
    end

    DB[("PostgreSQL Database")]
    Gateway["PayMongo"]
    Email["Email Service"]

    Guest --> Public
    Guest --> BookingUI
    Admin --> Dashboard

    Public --> Room
    BookingUI --> Availability
    BookingUI --> Booking
    Dashboard --> Auth
    Dashboard --> AdminAPI

    Auth --> DB
    Room --> DB
    Availability --> DB
    Booking --> DB
    Payment --> DB
    AdminAPI --> DB

    Payment <--> Gateway
    Notification --> Email
    Booking --> Notification
    Payment --> Notification
```

### Request and payment flow

1.  The guest selects a room and dates in React.
2.  React sends a request to the Express API.
3.  Express validates the input and checks room availability.
4.  The backend creates a temporary reservation hold.
5.  The backend creates a payment checkout session.
6.  The guest is redirected to the payment provider.
7.  The payment provider sends a webhook to Express.
8.  Express verifies the webhook and updates payment/booking records.
9.  React retrieves the current booking status and displays the result.

**Security boundary:** The frontend must never connect directly to
PostgreSQL or hold payment-provider secret keys. All privileged
operations go through the backend.

------------------------------------------------------------------------

## 4. Recommended Repository Structure

Use a monorepo with independently organized frontend and backend
applications.

``` text
stayease/
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── common/
│       │   ├── rooms/
│       │   ├── booking/
│       │   └── dashboard/
│       ├── pages/
│       │   ├── public/
│       │   └── admin/
│       ├── hooks/
│       ├── services/
│       ├── contexts/
│       ├── types/
│       ├── utils/
│       └── App.tsx
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── properties/
│   │   │   ├── rooms/
│   │   │   ├── availability/
│   │   │   ├── customers/
│   │   │   ├── bookings/
│   │   │   ├── payments/
│   │   │   ├── reports/
│   │   │   └── notifications/
│   │   ├── database/
│   │   ├── utils/
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests/
│
├── docs/
│   ├── ERD.md
│   ├── API.md
│   └── REQUIREMENTS.md
├── .gitignore
└── README.md
```

### Backend module structure

Example:

``` text
bookings/
├── booking.routes.ts
├── booking.controller.ts
├── booking.service.ts
├── booking.repository.ts
├── booking.validation.ts
└── booking.types.ts
```

  -----------------------------------------------------------------------
  Layer                               Responsibility
  ----------------------------------- -----------------------------------
  Routes                              Declare API endpoints and
                                      middleware.

  Controller                          Translate HTTP requests into
                                      service calls and HTTP responses.

  Service                             Implement business rules and
                                      workflows.

  Repository                          Encapsulate database queries.

  Validation                          Validate incoming request data.

  Types                               Define TypeScript types and
                                      contracts.
  -----------------------------------------------------------------------

Keep business logic out of controllers. For example, room-overlap
calculations belong in the availability or booking service.

------------------------------------------------------------------------

## 5. Application Modules

  -----------------------------------------------------------------------
  Module                              Responsibilities
  ----------------------------------- -----------------------------------
  Authentication                      Admin login/logout, sessions,
                                      authorization

  Properties                          Accommodation details and contact
                                      information

  Accommodation / Rooms               Room types, physical rooms,
                                      amenities, pricing

  Availability                        Date validation, overlap checks,
                                      capacity, availability results

  Booking                             Reservation creation, status
                                      transitions, cancellation,
                                      check-in/out

  Customer                            Guest details and secure
                                      reservation lookup

  Payment                             Checkout creation, payment
                                      verification, refunds

  Dashboard / Reports                 Booking calendar, business
                                      statistics, revenue and occupancy

  Notifications                       Booking confirmations, receipts,
                                      reminders, cancellation messages
  -----------------------------------------------------------------------

Modules should communicate through service-level interfaces rather than
depending on each other's internal HTTP implementation. For example, the
booking workflow can call a payment service abstraction without knowing
the payment provider's implementation details.

------------------------------------------------------------------------

## 6. Database Design

### Core tables

The initial design uses ten tables.

  ---------------------------------------------------------------------------
  Table                   Important fields            Purpose
  ----------------------- --------------------------- -----------------------
  `admins`                `id`, `email`,              Administrator accounts
                          `password_hash`, `role`     

  `customers`             `id`, `full_name`, `email`, Guest information
                          `phone`                     

  `properties`            `id`, `name`, `address`,    Accommodation business
                          `contact_number`, `email`   

  `room_types`            `id`, `property_id`,        Categories such as
                          `name`, `description`,      Standard or Family Room
                          `base_price`, `capacity`    

  `rooms`                 `id`, `room_type_id`,       Individual physical
                          `room_number`, `status`     room units

  `bookings`              `id`, `customer_id`,        Reservation record
                          `reference`, `check_in`,    
                          `check_out`,                
                          `total_amount`, `status`,   
                          `reservation_expires_at`,   
                          `managed_by`                

  `booking_rooms`         `id`, `booking_id`,         Rooms assigned to a
                          `room_id`,                  booking
                          `price_per_night`           

  `payments`              `id`, `booking_id`,         Payment attempts and
                          `gateway_reference`,        transactions
                          `amount`, `status`,         
                          `payment_method`            

  `refunds`               `id`, `payment_id`,         Refund processing
                          `amount`, `status`,         records
                          `gateway_reference`         

  `webhook_events`        `id`, `event_id`,           Idempotency and webhook
                          `event_type`,               audit records
                          `processed_at`              
  ---------------------------------------------------------------------------

### Room types versus physical rooms

Keep these concepts separate:

-   **Room type:** Standard Room, Deluxe Room, Family Room.
-   **Room unit:** Room 101, Room 102, Room 201.

A business may have several physical rooms of the same type. Room types
hold shared descriptions, capacity, and base pricing; room units
represent the actual inventory that can be assigned to reservations.

### Entity Relationship Diagram

``` mermaid
erDiagram
    PROPERTIES {
        uuid id PK
        string name
        string address
        string contact_number
        string email
    }

    ADMINS {
        uuid id PK
        string email UK
        string password_hash
        string role
    }

    CUSTOMERS {
        uuid id PK
        string full_name
        string email
        string phone
    }

    ROOM_TYPES {
        uuid id PK
        uuid property_id FK
        string name
        text description
        decimal base_price
        int capacity
    }

    ROOMS {
        uuid id PK
        uuid room_type_id FK
        string room_number
        string status
    }

    BOOKINGS {
        uuid id PK
        uuid customer_id FK
        uuid managed_by FK
        string reference UK
        date check_in
        date check_out
        decimal total_amount
        string status
        datetime reservation_expires_at
    }

    BOOKING_ROOMS {
        uuid id PK
        uuid booking_id FK
        uuid room_id FK
        decimal price_per_night
    }

    PAYMENTS {
        uuid id PK
        uuid booking_id FK
        string gateway_reference
        decimal amount
        string status
        string payment_method
    }

    REFUNDS {
        uuid id PK
        uuid payment_id FK
        decimal amount
        string status
        string gateway_reference
    }

    WEBHOOK_EVENTS {
        uuid id PK
        string event_id UK
        string event_type
        datetime processed_at
    }

    PROPERTIES ||--o{ ROOM_TYPES : offers
    ROOM_TYPES ||--o{ ROOMS : contains
    CUSTOMERS ||--o{ BOOKINGS : makes
    ADMINS o|--o{ BOOKINGS : manages
    BOOKINGS ||--|{ BOOKING_ROOMS : contains
    ROOMS ||--o{ BOOKING_ROOMS : assigned
    BOOKINGS ||--o{ PAYMENTS : receives
    PAYMENTS ||--o{ REFUNDS : may_have
```

### Important database rules

-   Use UUID primary keys.
-   Use `NUMERIC(12,2)` for monetary amounts, not floating-point types.
-   Use `DATE` for calendar check-in/check-out dates.
-   Enforce unique booking references.
-   Enforce unique room numbers within a property.
-   Require positive prices and valid capacities.
-   Require `check_out > check_in`.
-   Use foreign keys and appropriate indexes.
-   Store payment-provider references and webhook event IDs.
-   Consider PostgreSQL exclusion constraints to prevent overlapping
    active room reservations.

The `managed_by` field in `bookings` is an optional foreign key to
`admins`, preserving which administrator handled a reservation.

### Booking-to-room relationship

One booking can contain multiple room assignments. Each `booking_rooms`
record connects one booking to one physical room and stores the
price-per-night snapshot for that reservation.

For example, a guest reserving two Standard Rooms for three nights at
₱1,500 per room per night has a total of:

`2 rooms × 3 nights × ₱1,500 = ₱9,000`

------------------------------------------------------------------------

## 7. REST API Design

Use `/api/v1` as the API base path.

### Authentication

  Method   Endpoint          Description                      Access
  -------- ----------------- -------------------------------- ---------
  POST     `/auth/login`     Admin login                      Public
  POST     `/auth/logout`    End admin session                Admin
  GET      `/auth/me`        Current admin details            Admin
  POST     `/auth/refresh`   Refresh session, if applicable   Session

For the MVP, only administrators need accounts. Guests can book using
contact information and a booking reference.

### Properties and rooms

  Method   Endpoint            Description              Access
  -------- ------------------- ------------------------ --------
  GET      `/properties`       List properties          Public
  GET      `/properties/:id`   Property details         Public
  GET      `/room-types`       List room categories     Public
  GET      `/room-types/:id`   Room type details        Public
  GET      `/rooms`            List physical rooms      Admin
  POST     `/rooms`            Create room              Admin
  PATCH    `/rooms/:id`        Update room              Admin
  DELETE   `/rooms/:id`        Remove/deactivate room   Admin

Add corresponding create, update, and delete endpoints for room types.

### Availability

  Method   Endpoint                   Description                  Access
  -------- -------------------------- ---------------------------- --------
  GET      `/availability`            Search available rooms       Public
  GET      `/availability/calendar`   Room availability calendar   Admin

Example request:

``` http
GET /api/v1/availability?checkIn=2026-12-25&checkOut=2026-12-28&guests=2
```

Example response:

``` json
{
  "available": true,
  "rooms": [
    {
      "id": "room-101",
      "roomType": "Standard Room",
      "pricePerNight": 1500,
      "available": true
    }
  ]
}
```

Availability must be calculated using actual reservations, temporary
holds, and room maintenance status---not just a static room status
field.

### Bookings

  --------------------------------------------------------------------------------------
  Method            Endpoint                        Description        Access
  ----------------- ------------------------------- ------------------ -----------------
  POST              `/bookings`                     Create             Public
                                                    reservation/hold   

  GET               `/bookings/:reference`          Retrieve           Verified guest
                                                    reservation        

  GET               `/bookings`                     List reservations  Admin

  PATCH             `/bookings/:id/status`          Update permitted   Admin
                                                    booking status     

  POST              `/bookings/:reference/cancel`   Request            Verified guest
                                                    cancellation       

  POST              `/bookings/:id/check-in`        Check in guest     Admin

  POST              `/bookings/:id/check-out`       Check out guest    Admin
  --------------------------------------------------------------------------------------

Public reservation lookup must require additional verification, such as
a verified email or secure one-time code. Do not expose a booking merely
because someone knows its reference.

### Payments

  ------------------------------------------------------------------------------
  Method            Endpoint                 Description       Access
  ----------------- ------------------------ ----------------- -----------------
  POST              `/payments/checkout`     Create checkout   Booking owner
                                             session           

  GET               `/payments/:id`          Retrieve payment  Authorized
                                             status            

  POST              `/payments/:id/refund`   Initiate refund   Admin

  POST              `/webhooks/paymongo`     Receive payment   Payment gateway
                                             events            
  ------------------------------------------------------------------------------

The webhook endpoint must verify the provider's signature and handle the
raw request body as required by the provider's documentation.

### Dashboard and reports

  Method   Endpoint                     Description         Access
  -------- ---------------------------- ------------------- --------
  GET      `/admin/dashboard`           Dashboard summary   Admin
  GET      `/admin/reports/revenue`     Revenue report      Admin
  GET      `/admin/reports/occupancy`   Occupancy report    Admin
  GET      `/admin/bookings/calendar`   Booking calendar    Admin

These endpoints are a proposed contract. Implement them as their
corresponding modules are developed.

------------------------------------------------------------------------

## 8. Payment Integration --- PayMongo

For a Philippine accommodation business, investigate **PayMongo** and
its supported payment methods, which may include GCash, Maya, cards, QR
Ph, and online banking. Confirm current availability and account
eligibility in the provider's documentation.

Use **PayMongo Hosted Checkout** for the initial integration. This
avoids building a card-entry form and keeps sensitive payment details
outside the application.

### Payment sequence

``` mermaid
sequenceDiagram
    participant C as Customer
    participant F as React
    participant B as Express API
    participant D as PostgreSQL
    participant P as PayMongo

    C->>F: Submit reservation
    F->>B: POST /bookings
    B->>D: Validate and create pending booking
    D-->>B: Booking created
    B-->>F: Booking reference
    F->>B: POST /payments/checkout
    B->>D: Verify booking and amount
    B->>P: Create Checkout Session
    P-->>B: Checkout URL
    B->>D: Save payment attempt
    B-->>F: Return checkout URL
    F->>C: Redirect to PayMongo
    C->>P: Complete payment
    P->>B: Payment webhook
    B->>B: Verify signature
    B->>D: Record payment and confirm booking
    B-->>P: HTTP 200
    C->>F: Return to result page
    F->>B: Retrieve booking status
    B-->>F: Current verified status
```

### Booking statuses

-   `PENDING_PAYMENT`
-   `CONFIRMED`
-   `CANCELLED`
-   `CHECKED_IN`
-   `CHECKED_OUT`
-   `REJECTED`

### Payment statuses

-   `PENDING`
-   `PAID`
-   `FAILED`
-   `EXPIRED`
-   `REFUNDED`
-   `PARTIALLY_REFUNDED`

Do not combine booking and payment statuses. A booking can be pending
payment while a payment attempt has failed.

### Payment implementation rules

1.  Calculate the amount on the backend.
2.  Never trust an amount supplied by the React frontend.
3.  Store the gateway checkout-session ID and transaction reference.
4.  Verify webhook signatures before processing events.
5.  Make webhook processing idempotent. The same event must not confirm
    a booking twice.
6.  Do not mark a booking as paid just because the customer reaches the
    success page.
7.  Update payment status only after a verified webhook or authoritative
    gateway verification.
8.  Handle refunds separately from cancellations.
9.  Keep secret keys in backend environment variables.
10. Use test credentials and test payment methods during development.

Documentation: - [PayMongo Hosted
Checkout](https://developers.paymongo.com/docs/hosted-checkout) -
[PayMongo Developer Documentation](https://developers.paymongo.com/) -
[PayMongo Webhooks](https://developers.paymongo.com/docs/webhooks)

Check the current API version, request format, webhook event names, and
signature-verification requirements before implementation.

------------------------------------------------------------------------

## 9. Critical Business Logic

### A. Prevent double bookings

Two guests may attempt to reserve the same room for overlapping dates at
nearly the same time. A simple availability check followed by an insert
is not sufficient.

Use:

1.  A database transaction.
2.  Safe coordination/locking of the selected room.
3.  An overlap check inside the transaction.
4.  Reservation creation only if the room is still available.
5.  A transaction commit.

PostgreSQL date-range exclusion constraints are worth investigating as
an additional database-level safeguard.

The overlap condition is:

``` sql
existing_check_in < requested_check_out
AND existing_check_out > requested_check_in
```

Check only reservations that block availability.

Check-out dates are exclusive: a guest checking out on December 28
should not prevent another guest from checking in on December 28.

### B. Temporary reservation holds

A guest may create a reservation but abandon payment. The room should
not remain unavailable indefinitely.

Suggested flow:

1.  Guest selects a room.
2.  Backend creates a pending booking and temporary hold.
3.  The hold expires after a defined period, such as 15 minutes.
4.  Guest completes payment.
5.  A verified successful payment confirms the booking.
6.  An expired or failed payment releases the hold according to the
    business policy.

Add:

``` sql
reservation_expires_at TIMESTAMPTZ
```

Use a scheduled background worker to expire abandoned holds. Do not rely
on an in-memory `setTimeout`, because the server can restart.

Before releasing a hold, reconcile any payment that may still be
processing with the gateway. Do not release a room while its payment
outcome is uncertain.

### C. Price calculation

Example:

-   Room price: ₱1,500 per night
-   Check-in: December 25
-   Check-out: December 28
-   Duration: 3 nights

`₱1,500 × 3 = ₱4,500`

The backend calculates and stores the total. Store a price snapshot in
`booking_rooms` so later room-price changes do not rewrite historical
booking amounts.

### D. Cancellation and refunds

A cancellation does not automatically mean a full refund.

Example policy for demonstration only:

  Cancellation timing         Example policy
  --------------------------- ----------------
  7+ days before check-in     Full refund
  3--6 days before check-in   Partial refund
  Less than 3 days            Non-refundable

The real policy must be configurable and approved by the business.

The system should record the cancellation request, calculate the
applicable refund, request the refund from the gateway, record the
result, and update booking/payment statuses appropriately. A successful
refund API request does not necessarily mean funds have already reached
the customer.

### E. Booking lifecycle

``` mermaid
flowchart TD
    A["Customer submits booking"] --> B["Pending Payment"]
    B --> C{"Payment result"}
    C -->|Successful| D["Confirmed"]
    C -->|Failed or expired| E["Payment Failed / Hold Released"]
    D --> F["Checked In"]
    F --> G["Checked Out"]
    D --> H["Cancellation Requested"]
    H --> I{"Cancellation policy"}
    I -->|Eligible| J["Refund Processing"]
    I -->|Not eligible| K["Cancellation Without Refund"]
    J --> L["Cancelled / Refund Recorded"]
    K --> L
```

Implement explicit, validated status transitions rather than allowing
arbitrary status changes.

------------------------------------------------------------------------

## 10. Additional Technical Decisions

  Concern                 Recommendation
  ----------------------- -------------------------------------
  Language                TypeScript throughout
  API style               REST
  API versioning          `/api/v1`
  Database                PostgreSQL
  ORM                     Prisma
  Authentication          Secure cookie-based sessions
  Password hashing        Argon2id or bcrypt
  Validation              Zod
  Frontend routing        React Router
  Server-state fetching   TanStack Query
  Forms                   React Hook Form
  Background jobs         Scheduled worker for expiring holds
  Image storage           Cloudinary or object storage
  Email                   Transactional email provider
  Testing                 Vitest and Supertest
  API documentation       OpenAPI / Swagger

Prisma is a productive starting ORM. Advanced PostgreSQL features such
as exclusion constraints may require custom SQL migrations.

------------------------------------------------------------------------

## 11. Development Roadmap

### Phase 1 --- Foundation and database

-   [ ] Initialize the monorepo.
-   [ ] Configure React, Express, and TypeScript.
-   [ ] Set up PostgreSQL and Prisma.
-   [ ] Design the database schema.
-   [ ] Create and run migrations.
-   [ ] Establish API error handling and validation.

**Deliverable:** Working frontend, backend, and database connection.

### Phase 2 --- Public accommodation website

-   [ ] Create the homepage.
-   [ ] Display property information.
-   [ ] Build room listings.
-   [ ] Create room detail pages.
-   [ ] Implement room image galleries.
-   [ ] Make layouts responsive.

**Deliverable:** Guests can browse the accommodation.

### Phase 3 --- Availability engine

-   [ ] Implement date selection.
-   [ ] Calculate the number of nights.
-   [ ] Query existing reservations and active holds.
-   [ ] Filter unavailable rooms.
-   [ ] Handle room capacity.
-   [ ] Implement concurrency protection.

**Deliverable:** Guests can search for available rooms accurately.

### Phase 4 --- Reservation engine

-   [ ] Create customer records.
-   [ ] Submit booking requests.
-   [ ] Generate booking references.
-   [ ] Calculate booking totals.
-   [ ] Implement temporary reservation holds.
-   [ ] Implement booking status transitions.

**Deliverable:** Guests can reserve rooms.

### Phase 5 --- Payment integration

-   [ ] Create a PayMongo test account.
-   [ ] Configure test API credentials.
-   [ ] Implement Hosted Checkout.
-   [ ] Create payment records.
-   [ ] Configure webhook handling.
-   [ ] Implement payment verification.
-   [ ] Test successful, failed, and expired payments.

**Deliverable:** Guests can complete test payments.

### Phase 6 --- Admin dashboard

-   [ ] Implement admin authentication.
-   [ ] Build dashboard statistics.
-   [ ] Implement room and room-type management.
-   [ ] Implement reservation management.
-   [ ] Build the booking calendar.
-   [ ] Implement check-in and check-out.
-   [ ] Add payment and refund management.

**Deliverable:** The owner can manage the accommodation.

### Phase 7 --- Notifications and reports

-   [ ] Booking confirmation emails.
-   [ ] Payment receipts.
-   [ ] Cancellation notifications.
-   [ ] Revenue reports.
-   [ ] Occupancy reports.

**Deliverable:** A more complete business management platform.

### Phase 8 --- Testing and deployment

-   [ ] Unit tests.
-   [ ] API integration tests.
-   [ ] Booking concurrency tests.
-   [ ] Payment webhook tests.
-   [ ] Security checks.
-   [ ] Production deployment.
-   [ ] Database backups and monitoring.

**Deliverable:** A deployed, demonstrable application.

------------------------------------------------------------------------

## 12. Testing Strategy

Test business-critical cases throughout development, not only at the
end.

  -----------------------------------------------------------------------
  Test scenario                       Expected result
  ----------------------------------- -----------------------------------
  Guest books an available room       Booking/hold is created

  Guest books an unavailable room     Request is rejected

  Check-out is before or equal to     Validation error
  check-in                            

  Guest count exceeds room capacity   Validation error

  Two guests book the same room       Only one reservation succeeds
  simultaneously                      

  Guest abandons payment              Hold eventually expires safely

  Payment succeeds                    Booking becomes confirmed

  Payment fails                       Booking is not confirmed

  Same webhook arrives twice          Payment is recorded only once

  Unauthenticated user accesses admin HTTP 401
  API                                 

  Authenticated non-admin accesses    HTTP 403
  admin API                           

  Guest attempts to view another      Access denied
  guest's booking                     
  -----------------------------------------------------------------------

Prioritize availability, concurrency, and payment tests because errors
in these areas can cause financial and operational problems.

------------------------------------------------------------------------

## 13. Deployment Architecture

Suggested initial deployment:

``` mermaid
flowchart TB
    Browser["Customer / Admin Browser"]
    Frontend["Vercel — React Frontend"]
    Backend["Render — Express API + Background Worker"]
    Database[("Managed PostgreSQL")]
    Payment["PayMongo"]
    Email["Email Provider"]
    Storage["Image / Object Storage"]

    Browser --> Frontend
    Frontend -->|"HTTPS REST API"| Backend
    Backend --> Database
    Backend <--> Payment
    Backend --> Email
    Backend --> Storage
    Payment -->|"Verified Webhooks"| Backend
```

Deployment requirements:

-   HTTPS on frontend and backend.
-   Correct CORS configuration.
-   Secure cookie configuration.
-   Separate development and production environment variables.
-   Automated database backups.
-   Monitoring for backend errors and failed webhook processing.
-   Persistent background worker or scheduled job support.
-   Never commit `.env` files or secrets to source control.

------------------------------------------------------------------------

## 14. MVP Scope

Keep the first release focused.

### Must-have features

-   Public accommodation website.
-   Room types and individual room management.
-   Room availability checking.
-   Reservation creation.
-   Temporary booking holds.
-   PayMongo Hosted Checkout.
-   Payment webhook verification.
-   Admin authentication.
-   Admin booking management.
-   Basic booking calendar.

### Future enhancements

-   Multiple accommodation properties.
-   Promotional codes and discounts.
-   Seasonal room pricing.
-   Advanced revenue analytics.
-   Customer accounts.
-   Automated SMS notifications.
-   Configurable cancellation policies.
-   Housekeeping management.

Build for one accommodation business first. Do not build a complete
multi-tenant SaaS platform in the MVP.

------------------------------------------------------------------------

## 15. Immediate Next Steps

Recommended implementation order:

1.  Finalize requirements and business rules.
2.  Finalize the ERD and database schema.
3.  Initialize React and Express applications.
4.  Configure PostgreSQL and Prisma.
5.  Implement room and room-type management.
6.  Build and test the availability engine.
7.  Implement booking creation and temporary holds.
8.  Integrate PayMongo test checkout and webhooks.
9.  Build the admin dashboard.
10. Test and deploy the MVP.

**Start with the database and business logic, not the dashboard UI.** A
sound data model and reliable reservation lifecycle will make the rest
of the application easier to build.

## 16. Architecture Decisions Summary

  Component          Decision
  ------------------ ------------------------------
  Project            StayEase
  Business target    Transient accommodation
  Frontend           React + TypeScript
  Backend            Express + TypeScript
  Database           PostgreSQL
  ORM                Prisma
  API                REST
  Authentication     Secure cookie-based sessions
  Payments           PayMongo Hosted Checkout
  Frontend hosting   Vercel
  Backend hosting    Render
  Database hosting   Managed PostgreSQL

### Core engineering priorities

The availability engine and reservation lifecycle are the heart of this
application. Focus on:

-   Correct date and overlap handling.
-   Preventing double bookings under concurrency.
-   Safe temporary reservation holds.
-   Reliable payment verification through webhooks.
-   Clear separation between booking and payment states.
-   Secure guest-data access and administrator authorization.

Once these foundations work correctly, the remaining features can be
developed incrementally.
