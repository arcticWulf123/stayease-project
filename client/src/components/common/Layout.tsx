import type { ReactNode } from "react";
import { Button } from "./Button";
import { StayEaseMark } from "./Icons";

interface LayoutProps {
  children: ReactNode;
  activeNav?: "rooms" | "my-booking";
  onLogoClick?: () => void;
  onNavigateSection?: (sectionId: "rooms" | "amenities" | "location") => void;
  onMyBookingClick?: () => void;
  onAdminClick?: () => void;
}

export function Layout({
  children,
  activeNav = "rooms",
  onLogoClick,
  onNavigateSection,
  onMyBookingClick,
  onAdminClick,
}: LayoutProps) {
  function handleSection(e: React.MouseEvent, id: "rooms" | "amenities" | "location") {
    if (!onNavigateSection) return;
    e.preventDefault();
    onNavigateSection(id);
  }

  return (
    <div className="layout">
      <header className="navbar">
        <div className="container navbar-inner">
          <a
            href="#top"
            className="brand-logo"
            onClick={(e) => {
              if (!onLogoClick) return;
              e.preventDefault();
              onLogoClick();
            }}
          >
            <span className="brand-mark" aria-hidden="true">
              <StayEaseMark size={20} />
            </span>
            <span>StayEase</span>
          </a>

          <nav className="nav-links" aria-label="Primary">
            <a
              href="#rooms"
              aria-current={activeNav === "rooms" ? "page" : undefined}
              onClick={(e) => handleSection(e, "rooms")}
            >
              Rooms
            </a>
            <a href="#amenities" onClick={(e) => handleSection(e, "amenities")}>
              Amenities
            </a>
            <a href="#location" onClick={(e) => handleSection(e, "location")}>
              Location
            </a>
            <a
              href="#my-booking"
              aria-current={activeNav === "my-booking" ? "page" : undefined}
              onClick={(e) => {
                if (!onMyBookingClick) return;
                e.preventDefault();
                onMyBookingClick();
              }}
            >
              My Booking
            </a>
          </nav>

          <Button className="btn-pill" onClick={() => onNavigateSection?.("rooms")}>
            Book Now
          </Button>
        </div>
      </header>

      <main className="layout-main">{children}</main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>© 2026 StayEase Hospitality · Baguio City. All rights reserved.</span>
          <div className="footer-links">
            <a href="#location" onClick={(e) => handleSection(e, "location")}>
              Contact Front Desk
            </a>
            {onAdminClick && (
              <a
                href="#admin"
                onClick={(e) => {
                  e.preventDefault();
                  onAdminClick();
                }}
              >
                Admin Portal
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
