import type { ReactNode } from "react";

interface PlateProps {
  /** The accessible name, if the visible text is not enough. */
  label?: string;
  disabled?: boolean;
  onClick(): void;
  /** Called when the pointer or the keyboard focus arrives or leaves. */
  onMark?: (isMarked: boolean) => void;
  children: ReactNode;
}

/** A button that looks like a wooden sign. */
export function Plate({ label, disabled, onClick, onMark, children }: PlateProps) {
  return (
    <button
      type="button"
      className="plate"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      onPointerEnter={() => onMark?.(true)}
      onPointerLeave={() => onMark?.(false)}
      onFocus={() => onMark?.(true)}
      onBlur={() => onMark?.(false)}
    >
      {children}
    </button>
  );
}
