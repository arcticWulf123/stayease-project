import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

const GUEST_OPTIONS = [
  { value: 1, label: "1 Guest", hint: "Solo stay" },
  { value: 2, label: "2 Guests", hint: "Standard or Deluxe" },
  { value: 3, label: "3 Guests", hint: "Deluxe or Family" },
  { value: 4, label: "4 Guests", hint: "Family Suite" },
  { value: 6, label: "6 Guests", hint: "Full Family Suite" },
];

interface GuestDropdownProps {
  value: number;
  onChange: (value: number) => void;
  align?: "left" | "right";
}

export function GuestDropdown({ value, onChange, align = "left" }: GuestDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = GUEST_OPTIONS.find((o) => o.value === value) ?? GUEST_OPTIONS[1];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="guest-dropdown" ref={rootRef}>
      <button
        type="button"
        className={`guest-trigger ${open ? "is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{current.label}</span>
        <ChevronDown size={15} aria-hidden="true" className={`guest-chevron ${open ? "is-open" : ""}`} />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className={`guest-menu ${align === "right" ? "guest-menu-right" : ""}`}
        >
          {GUEST_OPTIONS.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  className={`guest-option ${active ? "is-active" : ""}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <span className="guest-option-label">{opt.label}</span>
                  <span className="guest-option-hint">{opt.hint}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
