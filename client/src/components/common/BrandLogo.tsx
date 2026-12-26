interface BrandMarkProps {
  size?: number;
}

export function BrandMark({ size = 22 }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M 32 232 V 120 A 96 96 0 0 1 224 120 V 232 H 192 V 120 A 64 64 0 0 0 64 120 V 232 Z" />
      <path d="M 90 232 V 120 A 38 38 0 0 1 166 120 V 232 Z" />
    </svg>
  );
}

interface BrandLogoProps {
  label?: string;
}

export function BrandLogo({ label = "StayEase" }: BrandLogoProps) {
  return (
    <>
      <span className="brand-mark" aria-hidden="true">
        <BrandMark size={22} />
      </span>
      <span>{label}</span>
    </>
  );
}
