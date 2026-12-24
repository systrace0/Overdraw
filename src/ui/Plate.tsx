import { useRef, type ReactNode, type Ref } from "react";

interface PlateProps {
  ref?: Ref<HTMLButtonElement>;
  autoFocus?: boolean;
  /** The accessible name, if the visible text is not enough. */
  label?: string;
  disabled?: boolean;
  onClick(): void;
  /** Called when the pointer or the keyboard focus arrives or leaves. */
  onMark?: (isMarked: boolean) => void;
  children: ReactNode;
}

/** A button that looks like a wooden sign. */
export function Plate({ ref, autoFocus, label, disabled, onClick, onMark, children }: PlateProps) {
  const isMarkedByFocus = useRef(false);
  return (
    <button
      ref={ref}
      autoFocus={autoFocus}
      type="button"
      className="plate"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      onPointerEnter={() => onMark?.(true)}
      onPointerLeave={() => onMark?.(false)}
      // After a mouse click the focus is not shown, so it does not mark anything either.
      onFocus={({ target }) => {
        isMarkedByFocus.current = target.matches(":focus-visible");
        if (isMarkedByFocus.current) onMark?.(true);
      }}
      onBlur={() => {
        // The pointer may already be on something else that it has marked.
        if (isMarkedByFocus.current) onMark?.(false);
        isMarkedByFocus.current = false;
      }}
    >
      {children}
    </button>
  );
}
