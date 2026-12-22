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

## TODO

- [ ] Document request/response shapes per endpoint
- [ ] Add auth requirements and error format
- [ ] Keep in sync with Zod validation schemas
