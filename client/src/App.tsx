import { useEffect, useState } from "react";
import { Layout } from "./components/common/Layout";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { CheckoutPage } from "./pages/public/CheckoutPage";
import { HomePage } from "./pages/public/HomePage";
import { MyBookingPage } from "./pages/public/MyBookingPage";
import { RoomDetailsPage } from "./pages/public/RoomDetailsPage";
import { fetchAvailability, fetchProperty } from "./services/public-api";
import type { Property, RoomType } from "./types/room";

export default function App() {
  const [property, setProperty] = useState<Property | null>(null);
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [nights, setNights] = useState(3);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [view, setView] = useState<"home" | "detail" | "checkout" | "my-booking" | "admin">("home");
  const [checkIn, setCheckIn] = useState("2026-12-28");
  const [checkOut, setCheckOut] = useState("2026-12-31");
  const [guests, setGuests] = useState(2);

  useEffect(() => {
    const controller = new AbortController();
    fetchProperty(controller.signal)
      .then(setProperty)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchAvailability({ checkIn, checkOut, guests }, controller.signal)
      .then((res) => {
        setRooms(res.roomTypes);
        setNights(res.nights);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Failed to check availability");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [checkIn, checkOut, guests]);

  function navigateToSection(sectionId: "rooms" | "amenities" | "location") {
    setView("home");
    requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) ?? null;

  if (view === "admin") {
    return <AdminDashboardPage onExit={() => setView("home")} />;
  }

  if (view === "checkout" && selectedRoom) {
    return (
      <CheckoutPage
        room={selectedRoom}
        checkIn={checkIn}
        checkOut={checkOut}
        guests={guests}
        nights={nights}
        onBack={() => setView("detail")}
        onLogoClick={() => setView("home")}
      />
    );
  }

  return (
    <Layout
      activeNav={view === "my-booking" ? "my-booking" : "rooms"}
      onLogoClick={() => setView("home")}
      onNavigateSection={navigateToSection}
      onMyBookingClick={() => setView("my-booking")}
      onAdminClick={() => setView("admin")}
    >
      {view === "my-booking" ? (
        <MyBookingPage
          property={property}
          onBrowseRooms={() => navigateToSection("rooms")}
        />
      ) : view === "detail" && selectedRoom ? (
        <RoomDetailsPage
          room={selectedRoom}
          checkIn={checkIn}
          checkOut={checkOut}
          guests={guests}
          nights={nights}
          onCheckInChange={setCheckIn}
          onCheckOutChange={setCheckOut}
          onGuestsChange={setGuests}
          onBack={() => setView("home")}
          onReserve={() => setView("checkout")}
        />
      ) : (
        <HomePage
          property={property}
          rooms={rooms}
          loading={loading}
          error={error}
          checkIn={checkIn}
          checkOut={checkOut}
          guests={guests}
          nights={nights}
          onCheckInChange={setCheckIn}
          onCheckOutChange={setCheckOut}
          onGuestsChange={setGuests}
          onSelectRoom={(room) => {
            setSelectedRoomId(room.id);
            setView("detail");
          }}
        />
      )}
    </Layout>
  );
}
