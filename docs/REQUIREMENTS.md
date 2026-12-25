# Requirements

Derived from PLAN.md sections 2, 9, 14.

## MVP must-haves

- Public accommodation website (property info, room types, room details)
- Room types and individual room management
- Room availability checking (uses bookings, active holds, maintenance status)
- Reservation creation with temporary holds (expire after 15 minutes)
- PayMongo Hosted Checkout
- Payment webhook verification (signature + idempotency)
- Admin authentication (secure cookie sessions)
- Admin booking management (approve/reject, cancel, check-in/out)
- Basic booking calendar

## Open business decisions

- [ ] Cancellation/refund policy (plan example: 7+ days full, 3-6 days partial, <3 days none)
- [ ] Hold duration and behavior on expiry
- [ ] Whether admin approval is needed before payment or only for special cases
- [ ] Email provider choice
- [x] Image storage choice (local static assets in `client/public/images/` for demo; URL-based `room_type_images` table supports switching to Cloudinary/object storage later)
