# API Contract

Base path: `/api/v1`

Planned endpoints (see PLAN.md section 7):

- **Auth:** `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/refresh`
- **Properties & rooms:** `/properties`, `/room-types`, `/rooms`
- **Availability:** `GET /availability`, `GET /availability/calendar`
- **Bookings:** `POST /bookings`, `GET /bookings/:reference`, `GET /bookings`, `PATCH /bookings/:id/status`, `POST /bookings/:reference/cancel`, `POST /bookings/:id/check-in`, `POST /bookings/:id/check-out`
- **Payments:** `POST /payments/checkout`, `GET /payments/:id`, `POST /payments/:id/refund`, `POST /webhooks/paymongo`
- **Reports:** `GET /admin/dashboard`, `GET /admin/reports/revenue`, `GET /admin/reports/occupancy`, `GET /admin/bookings/calendar`
- **Health:** `GET /health`

## Health

`GET /api/v1/health` is public and returns `200`:

```json
{ "status": "ok" }
```

## Public Properties & Room Types

- `GET /api/v1/properties` — Returns `{ properties: [...] }` ordered by creation date.
- `GET /api/v1/room-types` — Returns `{ roomTypes: [...] }` ordered by `basePrice`, including `images` (ordered by `sortOrder`), `amenities`, and `availableRooms` count.
- `GET /api/v1/room-types/:id` — Validates `:id` as UUID (`400 VALIDATION_ERROR` if invalid) and returns `{ roomType }` or `404 NOT_FOUND`.

## Availability

- `GET /api/v1/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD[&guests=N][&roomTypeId=UUID]`
  - Validates dates (`checkOut > checkIn`) and optional `guests` (`1..20`) and `roomTypeId` (UUID).
  - Excludes `MAINTENANCE`/`INACTIVE` rooms and rooms overlapping `CONFIRMED`/`CHECKED_IN` bookings or unexpired `PENDING_PAYMENT` holds (`reservationExpiresAt > now`).
  - Filters out room types with `0` available rooms and rooms below `guests` capacity.
  - Returns `{ checkIn, checkOut, nights, guests, roomTypes }`.

## Bookings

- `POST /api/v1/bookings` — Creates a customer + `PENDING_PAYMENT` booking with a 15-minute `reservationExpiresAt` hold inside a `Serializable` Prisma transaction (retries serialization conflicts). Returns `201` with `{ booking }`, `400` on invalid input/capacity exceeded, `404` on unknown room type, or `409 NO_ROOMS_AVAILABLE` when sold out.
- `GET /api/v1/bookings/:reference` — Returns `{ booking }` by unique booking reference (`SE-YYYYMMDD-XXXXXX`) or `404 NOT_FOUND`.
- `POST /api/v1/bookings/:reference/cancel` — Transitions an eligible booking (`PENDING_PAYMENT` or `CONFIRMED`) to `CANCELLED`, or returns `409 INVALID_STATUS_TRANSITION`.

## Payments & Webhooks

- `POST /api/v1/payments/checkout` — Creates a PayMongo Hosted Checkout session for a `PENDING_PAYMENT` booking (verifying hold expiry) and saves a `PENDING` `Payment` record. Returns `201` with `{ checkout: { paymentId, checkoutSessionId, checkoutUrl, bookingReference, amount } }`, or `503 PAYMENT_GATEWAY_NOT_CONFIGURED` if `PAYMONGO_SECRET_KEY` is unset.
- `GET /api/v1/payments/:id` — Returns `{ payment }` by UUID or `404 NOT_FOUND`.
- `POST /api/v1/webhooks/paymongo` — Verifies `Paymongo-Signature` HMAC-SHA256 against the raw request body using `PAYMONGO_WEBHOOK_SECRET`, enforces idempotency via `webhook_events.event_id`, and updates `Payment` (`PAID`/`FAILED`/`EXPIRED`) and `Booking` (`CONFIRMED` on paid).

## Admin Auth & Dashboard (HttpOnly Cookie Session)

- `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` — Signed `HttpOnly` cookie session (`stayease_session`).
- `GET /api/v1/admin/dashboard` & `GET /api/v1/admin/bookings/calendar?month=YYYY-MM` — Dashboard KPIs and monthly booking calendar.
- `GET /api/v1/bookings`, `PATCH /api/v1/bookings/:id/status`, `POST /api/v1/bookings/:id/check-in`, `POST /api/v1/bookings/:id/check-out` — Admin reservation management.
- `GET /api/v1/rooms`, `POST /api/v1/rooms`, `PATCH /api/v1/rooms/:id/status`, `POST /api/v1/room-types`, `PATCH /api/v1/room-types/:id` — Room and room-type management.
- `GET /api/v1/payments`, `POST /api/v1/payments/:id/refund` — Payment history and refund recording.
- `GET /api/v1/admin/reports/revenue?from=YYYY-MM-DD&to=YYYY-MM-DD` — Gross, refunded, and net revenue with breakdown by payment method.
- `GET /api/v1/admin/reports/occupancy?month=YYYY-MM` — Monthly booked vs. available room-nights and occupancy rate percentage.

## Errors

All error responses use the same JSON envelope. `details` is optional and is
currently included for validation failures only.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": {
      "formErrors": [],
      "fieldErrors": {
        "name": ["String must contain at least 1 character(s)"]
      }
    }
  }
}
```

| Status | Code | When |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Zod validation fails for the request body, query, or params |
| 400 | `INVALID_JSON` | Request body is not valid JSON |
| 404 | `NOT_FOUND` | No route matches the request |
| 413 | `PAYLOAD_TOO_LARGE` | JSON request body exceeds the body-parser limit |
| 500 | `INTERNAL_ERROR` | Unexpected server error; details are logged, not returned |

## Validation

Request inputs are validated with Zod through the `validate(schema, source)`
middleware in `server/src/middleware/validate.ts`; `source` defaults to `body`.
Handlers must read parsed data from `res.locals.validated[source]`, not from raw
`req.body`, `req.query`, or `req.params`.

## TODO

- [ ] Document request/response shapes per endpoint
- [ ] Add auth requirements per endpoint
- [x] Document error format and validation behavior
- [ ] Keep in sync with Zod validation schemas
