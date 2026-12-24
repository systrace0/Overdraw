import type { Card } from "../engine/cards";
import type { HandValue } from "../engine/hand";
import { CardView } from "./CardView";

interface HandViewProps {
  name: string;
  /** The accessible name of the whole hand. */
  label: string;
  /** Null stands for a face-down card. */
  cards: readonly (Card | null)[];
  /** What the visible cards count, from the engine. */
  value: HandValue;
  /** Makes every card clickable. */
  onPick?: ((cardId: string) => void) | undefined;
}

export function HandView({ name, label, cards, value, onPick }: HandViewProps) {
  const hasVisible = cards.some((card) => card !== null);
  const hasHidden = cards.includes(null);
  return (
    <div className="hand" role="group" aria-label={label}>
      <div className="cards">
        {cards.map((card, i) => (
          // The slot carries the deal animation, so that it does not restart in swap mode.
          <div key={card?.id ?? `hidden-${i}`} className="card-slot">
            <CardView card={card} onPick={onPick} />
          </div>
        ))}
      </div>
      <p className="total">
        {name}
        {hasVisible && `: ${value.total}`}
        {value.isSoft && !value.isComplete && " (Ass als 11)"}
        {hasHidden && (hasVisible ? " + ?" : ": ?")}
      </p>
    </div>
  );
}
