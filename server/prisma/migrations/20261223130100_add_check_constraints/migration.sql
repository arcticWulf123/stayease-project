-- Business rules that Prisma's schema language cannot express as CHECK constraints.

ALTER TABLE "room_types"
  ADD CONSTRAINT "room_types_base_price_check" CHECK ("base_price" > 0),
  ADD CONSTRAINT "room_types_capacity_check" CHECK ("capacity" > 0);

ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_dates_check" CHECK ("check_out" > "check_in"),
  ADD CONSTRAINT "bookings_total_amount_check" CHECK ("total_amount" > 0);

ALTER TABLE "booking_rooms"
  ADD CONSTRAINT "booking_rooms_price_per_night_check" CHECK ("price_per_night" > 0);

ALTER TABLE "payments"
  ADD CONSTRAINT "payments_amount_check" CHECK ("amount" > 0);

ALTER TABLE "refunds"
  ADD CONSTRAINT "refunds_amount_check" CHECK ("amount" > 0);
