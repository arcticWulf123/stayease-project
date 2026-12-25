import { useEffect, useState } from "react";

interface HoldCountdownBannerProps {
  roomName: string;
  durationSeconds?: number;
}

export function HoldCountdownBanner({ roomName, durationSeconds = 15 * 60 }: HoldCountdownBannerProps) {
  const [remaining, setRemaining] = useState(durationSeconds);
  const [expiresAt] = useState(() =>
    new Date(Date.now() + durationSeconds * 1000).toLocaleTimeString("en-PH", {
      hour: "numeric",
      minute: "2-digit",
    }),
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setRemaining((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const mins = String(Math.floor(remaining / 60)).padStart(2, "0");
  const secs = String(remaining % 60).padStart(2, "0");

  return (
    <div className="hold-banner" role="status" aria-live="polite">
      <div className="hold-banner-left">
        <span className="hold-timer-pill">
          {remaining > 0 ? `${mins}:${secs} remaining` : "Hold expired"}
        </span>
        <span>
          {remaining > 0
            ? `Your ${roomName} is temporarily held while you complete checkout.`
            : "Your temporary room hold has expired. Please re-check availability."}
        </span>
      </div>
      <strong className="hold-expiry">Hold expires at {expiresAt}</strong>
    </div>
  );
}
