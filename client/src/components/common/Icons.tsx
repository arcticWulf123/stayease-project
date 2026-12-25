import {
  AirVent,
  BedDouble,
  CircleCheck,
  Coffee,
  LampDesk,
  Refrigerator,
  ShowerHead,
  Tv,
  Wifi,
  type LucideIcon,
} from "lucide-react";

const AMENITY_ICONS: [string[], LucideIcon][] = [
  [["wi-fi", "wifi"], Wifi],
  [["air", "cooling"], AirVent],
  [["shower", "bath"], ShowerHead],
  [["tv"], Tv],
  [["desk", "work"], LampDesk],
  [["coffee", "tea", "kitchen"], Coffee],
  [["fridge"], Refrigerator],
  [["bed", "linen", "lounge"], BedDouble],
];

// Picks the Lucide icon that matches an amenity name
export function AmenityIcon({ name, size = 18 }: { name: string; size?: number }) {
  const key = name.toLowerCase();
  const Icon = AMENITY_ICONS.find(([words]) => words.some((w) => key.includes(w)))?.[1] ?? CircleCheck;
  return <Icon size={size} aria-hidden="true" />;
}
