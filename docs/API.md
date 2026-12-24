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
