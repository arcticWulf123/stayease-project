import type { ReactNode } from "react";
import { Button } from "./Button";

interface LayoutProps {
  children: ReactNode;
  onLogoClick?: () => void;
  onAdminClick?: () => void;
}

export function Layout({ children, onLogoClick, onAdminClick }: LayoutProps) {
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
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 10.5 12 3l9 7.5" />
                <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
                <path d="M9 21v-6h6v6" />
              </svg>
            </span>
            <span>StayEase</span>
          </a>

          <nav className="nav-links" aria-label="Primary">
            <a href="#rooms" aria-current="page">Rooms</a>
            <a href="#amenities">Amenities</a>
            <a href="#location">Location</a>
            <a href="#my-booking">My Booking</a>
          </nav>

          <Button className="btn-pill">Book Now</Button>
        </div>
      </header>

      <main className="layout-main">{children}</main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>© 2026 StayEase Hospitality · Baguio City. All rights reserved.</span>
          <div className="footer-links">
            <a href="#privacy">Privacy Policy</a>
            <a href="#cancellation">Cancellation Policy</a>
            <a href="#contact">Contact Front Desk</a>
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
