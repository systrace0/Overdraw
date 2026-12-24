import type { Card } from "../engine/cards";
import type { HandValue } from "../engine/hand";
import { formatCard } from "./format";

interface HandDescriptionProps {
  name: string;
  /** The accessible name of the whole hand. */
  label: string;
  /** Null stands for a face-down card. */
  cards: readonly (Card | null)[];
  /** What the visible cards count, from the engine. */
  value: HandValue;
}

/** Describes the cards of the 3D scene for screen readers and tests. It cannot be seen. */
export function HandDescription({ name, label, cards, value }: HandDescriptionProps) {
  const hasVisible = cards.some((card) => card !== null);
  const hasHidden = cards.includes(null);
  return (
    <div className="sr-only" role="group" aria-label={label}>
      {cards.map((card, i) => (
        <span
          key={card?.id ?? `hidden-${i}`}
          role="img"
          aria-label={card ? formatCard(card) : "Verdeckte Karte"}
        />
      ))}
      <p>
        {name}
        {hasVisible && `: ${value.total}`}
        {value.isSoft && !value.isComplete && " (Ass als 11)"}
        {hasHidden && (hasVisible ? " + ?" : ": ?")}
      </p>
    </div>
  );
}
