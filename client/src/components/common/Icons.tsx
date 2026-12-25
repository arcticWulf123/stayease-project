import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const base = (size = 18): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.65,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
});

// Bespoke StayEase architectural mark: highland peaked roof framing an arched doorway & horizon
export function StayEaseMark({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={1.8} {...props}>
      <path d="M3 12.2 12 4.5l9 7.7" />
      <path d="M5.5 10.5V19.5h13V10.5" />
      <path d="M9.5 19.5v-4.2a2.5 2.5 0 0 1 5 0v4.2" />
      <path d="M12 8.2v1.6" />
    </svg>
  );
}

export function CalendarIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M8 3.2v3.2M16 3.2v3.2M3.5 9.8h17" />
    </svg>
  );
}

export function GuestsIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <circle cx="9.2" cy="8.5" r="3" />
      <path d="M3.8 19.2c.6-3 2.8-4.7 5.4-4.7s4.8 1.7 5.4 4.7" />
      <circle cx="16.4" cy="9.4" r="2.2" />
      <path d="M15.8 14.7c2 .3 3.7 1.6 4.4 4.5" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />
    </svg>
  );
}

export function PinIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M12 20.5s6-5.3 6-10.2a6 6 0 1 0-12 0c0 4.9 6 10.2 6 10.2Z" />
      <circle cx="12" cy="10.2" r="2" />
    </svg>
  );
}

export function KeyHoldIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v4.8l3.2 2" />
    </svg>
  );
}

export function ShieldPayIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M12 3.5 5 6.3v5.4c0 4.4 2.9 7.8 7 9.1 4.1-1.3 7-4.7 7-9.1V6.3L12 3.5Z" />
      <path d="m9.2 12.1 1.9 1.9 3.9-4" />
    </svg>
  );
}

export function FlexibleCancelIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4.5 11.5A7.5 7.5 0 1 1 7 17.4" />
      <path d="M4.5 7v4.5H9" />
    </svg>
  );
}

export function InstantRoomIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <path d="M3.5 9.5h17M9 14.2l1.8 1.8 4-4" />
    </svg>
  );
}

// Amenity-matched one-color hospitality icons
export function AmenityIcon({ name, size = 18 }: { name: string; size?: number }) {
  const key = name.toLowerCase();

  if (key.includes("wi-fi") || key.includes("wifi")) {
    return (
      <svg {...base(size)}>
        <path d="M3.8 9.4a12.5 12.5 0 0 1 16.4 0" />
        <path d="M6.8 12.8a8.2 8.2 0 0 1 10.4 0" />
        <path d="M9.8 16.2a4 4 0 0 1 4.4 0" />
        <circle cx="12" cy="19" r="0.8" fill="currentColor" />
      </svg>
    );
  }
  if (key.includes("air") || key.includes("cooling")) {
    return (
      <svg {...base(size)}>
        <path d="M4 9h12.5a2.5 2.5 0 1 0-2.5-2.5" />
        <path d="M4 13h15a2.5 2.5 0 1 1-2.5 2.5" />
        <path d="M4 17h8" />
      </svg>
    );
  }
  if (key.includes("shower") || key.includes("bathtub") || key.includes("bath")) {
    return (
      <svg {...base(size)}>
        <path d="M5 13h14v2a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4v-2Z" />
        <path d="M7 13V7a2.5 2.5 0 0 1 5 0" />
        <path d="M7 19v1.5M17 19v1.5" />
      </svg>
    );
  }
  if (key.includes("tv")) {
    return (
      <svg {...base(size)}>
        <rect x="3.5" y="5" width="17" height="11.5" rx="2" />
        <path d="M8.5 20h7M12 16.5V20" />
      </svg>
    );
  }
  if (key.includes("desk") || key.includes("work")) {
    return (
      <svg {...base(size)}>
        <path d="M3.5 9.5h17M5.5 9.5v9M18.5 9.5v9M8.5 6.5h7" />
      </svg>
    );
  }
  if (key.includes("coffee") || key.includes("tea") || key.includes("kitchen")) {
    return (
      <svg {...base(size)}>
        <path d="M5 9.5h10.5v5.2a4.3 4.3 0 0 1-4.3 4.3H9.3A4.3 4.3 0 0 1 5 14.7V9.5Z" />
        <path d="M15.5 10.5h2a2 2 0 1 1 0 4h-2" />
        <path d="M8.5 5.5v1.8M12 5.5v1.8" />
      </svg>
    );
  }
  if (key.includes("fridge")) {
    return (
      <svg {...base(size)}>
        <rect x="6" y="3.5" width="12" height="17" rx="2.5" />
        <path d="M6 10.5h12M9.2 7v1.5M9.2 13.5v2.5" />
      </svg>
    );
  }
  if (key.includes("bed") || key.includes("linen") || key.includes("lounge")) {
    return (
      <svg {...base(size)}>
        <path d="M3.5 17.5V11a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v6.5" />
        <path d="M3.5 14.5h17M6.5 9V7.5A1.5 1.5 0 0 1 8 6h8a1.5 1.5 0 0 1 1.5 1.5V9" />
      </svg>
    );
  }

  return (
    <svg {...base(size)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m9 12.2 2 2 4.2-4.2" />
    </svg>
  );
}
